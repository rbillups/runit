/**
 * discover-courts — Supabase Edge Function
 *
 * GOOGLE_PLACES_API_KEY: Supabase Edge Function secrets only (never in Expo .env).
 * The mobile app calls this function via supabase.functions.invoke only.
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import {
  createClient,
  type ServiceSupabaseClient,
} from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const MAX_DISTANCE_MILES = 150;
const GOOGLE_SOURCE = "google";

const COURT_SELECT_FULL =
  "id,name,latitude,longitude,type,address,source,source_place_id,verified";
const COURT_SELECT_MINIMAL = "id,name,latitude,longitude,type";

const GOOGLE_TEXT_QUERIES = [
  "basketball court",
  "outdoor basketball court",
  "public basketball court",
];

type GooglePlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
};

type CourtRow = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  type: string;
  address?: string | null;
  source?: string;
  source_place_id?: string | null;
  verified?: boolean;
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function distanceMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusMiles = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const normalizedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(normalizedA), Math.sqrt(1 - normalizedA));
  return earthRadiusMiles * c;
}

function courtIdForPlace(placeId: string): string {
  return `google:${placeId}`;
}

function mapGooglePlaceToCourtRow(place: GooglePlace): CourtRow | null {
  const placeId = place.id?.replace(/^places\//, "") ?? "";
  const name = place.displayName?.text?.trim() ?? "Basketball court";
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;

  if (!placeId || lat == null || lng == null) {
    return null;
  }

  return {
    id: courtIdForPlace(placeId),
    name,
    latitude: lat,
    longitude: lng,
    type: "Outdoor",
    address: place.formattedAddress ?? null,
    source: GOOGLE_SOURCE,
    source_place_id: placeId,
    verified: false,
  };
}

async function fetchGooglePlacesForQuery(
  textQuery: string,
  latitude: number,
  longitude: number,
  apiKey: string
): Promise<{ places: GooglePlace[]; status: number; errorText?: string }> {
  console.log("Google query start", { textQuery, latitude, longitude });

  try {
    const response = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.location",
        },
        body: JSON.stringify({
          textQuery,
          maxResultCount: 20,
          locationBias: {
            circle: {
              center: { latitude, longitude },
              radius: 50000,
            },
          },
        }),
      }
    );

    const status = response.status;
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Google Places HTTP error", {
        textQuery,
        status,
        errorText,
      });
      return { places: [], status, errorText };
    }

    const json = (await response.json()) as { places?: GooglePlace[] };
    const places = json.places ?? [];
    console.log("Google query success", {
      textQuery,
      status,
      placesReturned: places.length,
    });
    return { places, status };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("Google query exception", { textQuery, message });
    return { places: [], status: 0, errorText: message };
  }
}

async function fetchAllGooglePlaces(
  latitude: number,
  longitude: number,
  apiKey: string
): Promise<{ places: GooglePlace[]; queryResults: unknown[] }> {
  const byPlaceId = new Map<string, GooglePlace>();
  const queryResults: unknown[] = [];

  for (const textQuery of GOOGLE_TEXT_QUERIES) {
    const result = await fetchGooglePlacesForQuery(
      textQuery,
      latitude,
      longitude,
      apiKey
    );
    queryResults.push({
      textQuery,
      status: result.status,
      placesReturned: result.places.length,
      errorText: result.errorText ?? null,
    });

    for (const place of result.places) {
      const key = place.id?.replace(/^places\//, "") ?? "";
      if (key) {
        byPlaceId.set(key, place);
      }
    }
  }

  return { places: [...byPlaceId.values()], queryResults };
}

function normalizeGoogleRows(places: GooglePlace[]): CourtRow[] {
  const rows: CourtRow[] = [];
  for (const place of places) {
    const row = mapGooglePlaceToCourtRow(place);
    if (row) {
      rows.push(row);
    }
  }
  return rows;
}

async function upsertDiscoveredCourts(
  supabase: ServiceSupabaseClient,
  rows: CourtRow[]
): Promise<{ upsertedCount: number; errorMessage: string | null }> {
  if (rows.length === 0) {
    return { upsertedCount: 0, errorMessage: null };
  }

  const payload = rows.map((row) => ({
    ...row,
    updated_at: new Date().toISOString(),
  }));

  const { error: upsertByIdError } = await supabase
    .from("courts")
    .upsert(payload, { onConflict: "id" });

  if (!upsertByIdError) {
    console.log("Supabase upsert success (onConflict: id)", {
      rowsAttempted: payload.length,
    });
    return { upsertedCount: payload.length, errorMessage: null };
  }

  console.warn("Supabase upsert by id failed, retrying row-by-row", {
    message: upsertByIdError.message,
    code: upsertByIdError.code,
    details: upsertByIdError.details,
    hint: upsertByIdError.hint,
  });

  let upsertedCount = 0;
  const rowErrors: string[] = [];

  for (const row of payload) {
    const { error } = await supabase.from("courts").upsert(row, {
      onConflict: "id",
    });
    if (error) {
      rowErrors.push(`${row.id}: ${error.message}`);
    } else {
      upsertedCount += 1;
    }
  }

  console.log("Supabase row-by-row upsert finished", {
    upsertedCount,
    failedCount: rowErrors.length,
  });

  if (upsertedCount > 0) {
    return {
      upsertedCount,
      errorMessage:
        rowErrors.length > 0 ? rowErrors.slice(0, 3).join("; ") : null,
    };
  }

  return {
    upsertedCount: 0,
    errorMessage: upsertByIdError.message,
  };
}

function filterNearbyCourts(
  courts: CourtRow[],
  latitude: number,
  longitude: number
): CourtRow[] {
  return courts.filter(
    (row) =>
      distanceMiles(
        latitude,
        longitude,
        Number(row.latitude),
        Number(row.longitude)
      ) <= MAX_DISTANCE_MILES
  );
}

async function queryCourtsNear(
  supabase: ServiceSupabaseClient,
  latitude: number,
  longitude: number
): Promise<{ courts: CourtRow[]; errorMessage: string | null }> {
  const deltaLat = 2.8;
  const deltaLng = 3.8;

  const { data: fullData, error: fullError } = await supabase
    .from("courts")
    .select(COURT_SELECT_FULL)
    .gte("latitude", latitude - deltaLat)
    .lte("latitude", latitude + deltaLat)
    .gte("longitude", longitude - deltaLng)
    .lte("longitude", longitude + deltaLng);

  if (!fullError) {
    const courts = filterNearbyCourts(
      (fullData ?? []) as CourtRow[],
      latitude,
      longitude
    );
    console.log("Supabase select success (full columns)", {
      rowsFetched: fullData?.length ?? 0,
      rowsWithinRadius: courts.length,
    });
    return { courts, errorMessage: null };
  }

  console.warn("Supabase select full columns failed, trying minimal", {
    message: fullError.message,
    code: fullError.code,
    details: fullError.details,
    hint: fullError.hint,
  });

  const { data: minimalData, error: minimalError } = await supabase
    .from("courts")
    .select(COURT_SELECT_MINIMAL)
    .gte("latitude", latitude - deltaLat)
    .lte("latitude", latitude + deltaLat)
    .gte("longitude", longitude - deltaLng)
    .lte("longitude", longitude + deltaLng);

  if (minimalError) {
    console.error("Supabase select minimal columns failed", {
      message: minimalError.message,
      code: minimalError.code,
      details: minimalError.details,
      hint: minimalError.hint,
    });
    return { courts: [], errorMessage: minimalError.message };
  }

  const courts = filterNearbyCourts(
    (minimalData ?? []) as CourtRow[],
    latitude,
    longitude
  );
  console.log("Supabase select success (minimal columns)", {
    rowsFetched: minimalData?.length ?? 0,
    rowsWithinRadius: courts.length,
  });
  return { courts, errorMessage: null };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let latitude = NaN;
  let longitude = NaN;

  try {
    const body = await req.json();
    latitude = Number(body.latitude);
    longitude = Number(body.longitude);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("Invalid JSON body", message);
    return jsonResponse({ error: `Invalid JSON body: ${message}` }, 400);
  }

  console.log("discover-courts request", { latitude, longitude });

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return jsonResponse(
      { error: "Invalid latitude or longitude" },
      400
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!supabaseUrl || !serviceKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return jsonResponse(
      { error: "Server misconfiguration: missing Supabase credentials" },
      500
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  const googleKey = Deno.env.get("GOOGLE_PLACES_API_KEY") ?? "";

  console.log("Environment", {
    hasGoogleKey: Boolean(googleKey),
    hasSupabaseUrl: Boolean(supabaseUrl),
    hasServiceKey: Boolean(serviceKey),
  });

  let discoveredCount = 0;
  let discoverySource: "google" | "database" = "database";
  let googleQueryResults: unknown[] = [];
  let upsertErrorMessage: string | null = null;
  let normalizedRows: CourtRow[] = [];

  if (googleKey) {
    const { places, queryResults } = await fetchAllGooglePlaces(
      latitude,
      longitude,
      googleKey
    );
    googleQueryResults = queryResults;
    normalizedRows = normalizeGoogleRows(places);
    discoveredCount = normalizedRows.length;

    console.log("Google aggregation", {
      googlePlacesReturned: places.length,
      normalizedCourts: normalizedRows.length,
    });

    if (normalizedRows.length > 0) {
      const upsertResult = await upsertDiscoveredCourts(supabase, normalizedRows);
      discoveredCount = upsertResult.upsertedCount;
      upsertErrorMessage = upsertResult.errorMessage;
      discoverySource = "google";

      console.log("Upsert result", {
        upsertedCount: upsertResult.upsertedCount,
        upsertErrorMessage: upsertResult.errorMessage,
      });
    }
  } else {
    console.warn(
      "GOOGLE_PLACES_API_KEY not set — returning nearby courts from database only"
    );
  }

  const { courts, errorMessage: selectError } = await queryCourtsNear(
    supabase,
    latitude,
    longitude
  );

  if (selectError) {
    if (normalizedRows.length > 0) {
      const fallbackCourts = filterNearbyCourts(
        normalizedRows,
        latitude,
        longitude
      );
      console.warn(
        "Select failed after discovery; returning normalized upsert rows",
        { selectError, fallbackCount: fallbackCourts.length }
      );
      return jsonResponse({
        courts: fallbackCourts,
        discoveredCount,
        source: discoverySource,
        warning: `Courts saved but select failed: ${selectError}`,
        googleQueryResults,
        upsertErrorMessage,
      });
    }

    const allGoogleQueriesFailed =
      googleKey.length > 0 &&
      Array.isArray(googleQueryResults) &&
      googleQueryResults.length > 0 &&
      googleQueryResults.every(
        (q) =>
          typeof q === "object" &&
          q !== null &&
          (q as { placesReturned?: number }).placesReturned === 0
      );

    if (allGoogleQueriesFailed && discoveredCount === 0) {
      return jsonResponse(
        {
          error: `Discovery failed: ${selectError}`,
          googleQueryResults,
        },
        500
      );
    }

    return jsonResponse(
      {
        error: `Failed to load nearby courts: ${selectError}`,
        googleQueryResults,
        upsertErrorMessage,
      },
      500
    );
  }

  console.log("discover-courts success", {
    finalResponseCount: courts.length,
    discoveredCount,
    source: discoverySource,
  });

  return jsonResponse({
    courts,
    discoveredCount,
    source: discoverySource,
    ...(upsertErrorMessage ? { warning: upsertErrorMessage } : {}),
  });
});
