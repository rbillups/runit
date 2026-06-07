/**
 * discover-courts — Supabase Edge Function
 *
 * GOOGLE_PLACES_API_KEY: Supabase Edge Function secrets only (never in Expo .env).
 * The mobile app calls this function via supabase.functions.invoke only.
 *
 * image_url from Google Place Photos is a short-lived photoUri; prefer photo_name
 * and resolve fresh URLs via the place-photo edge function at render time.
 *
 * Required courts columns (apply in Supabase SQL editor if missing):
 *   image_url text
 *   photo_name text
 *   photo_attributions jsonb
 *   image_updated_at timestamptz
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
  "id,name,latitude,longitude,type,address,source,source_place_id,verified,image_url,photo_name,photo_attributions,image_updated_at";
const COURT_SELECT_MINIMAL = "id,name,latitude,longitude,type";

const PHOTO_MAX_WIDTH_PX = 800;
const PHOTO_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PHOTO_FETCHES_PER_REQUEST = 20;

const GOOGLE_TEXT_QUERIES = [
  "basketball court",
  "outdoor basketball court",
  "public basketball court",
];

type GooglePhoto = {
  name?: string;
  authorAttributions?: unknown[];
};

type GooglePlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  photos?: GooglePhoto[];
};

type CourtRow = {
  id?: string;
  name: string;
  latitude: number;
  longitude: number;
  type: string;
  address?: string | null;
  source?: string;
  source_place_id?: string | null;
  verified?: boolean;
  image_url?: string | null;
  photo_name?: string | null;
  photo_attributions?: unknown | null;
  image_updated_at?: string | null;
};

type ExistingCourtImage = {
  source_place_id: string;
  image_url?: string | null;
  image_updated_at?: string | null;
  photo_name?: string | null;
};

type PhotoDebug = {
  normalizedRows: number;
  rowsWithPhotoName: number;
  rowsWithImageUrl: number;
  firstPhotoName: string | null;
  firstImageUrl: string | null;
};

function buildPhotoDebug(rows: CourtRow[]): PhotoDebug {
  const firstWithPhotoName = rows.find((row) => row.photo_name?.trim());
  const firstWithImageUrl = rows.find((row) => row.image_url?.trim());
  return {
    normalizedRows: rows.length,
    rowsWithPhotoName: rows.filter((row) => row.photo_name?.trim()).length,
    rowsWithImageUrl: rows.filter((row) => row.image_url?.trim()).length,
    firstPhotoName: firstWithPhotoName?.photo_name?.trim() ?? null,
    firstImageUrl: firstWithImageUrl?.image_url?.trim() ?? null,
  };
}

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

function mapGooglePlaceToCourtRow(place: GooglePlace): CourtRow | null {
  const placeId = place.id?.replace(/^places\//, "") ?? "";
  const name = place.displayName?.text?.trim() ?? "Basketball court";
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;

  if (!placeId || lat == null || lng == null) {
    return null;
  }

  const firstPhoto = place.photos?.[0];

  return {
    name,
    latitude: lat,
    longitude: lng,
    type: "Outdoor",
    address: place.formattedAddress ?? null,
    source: GOOGLE_SOURCE,
    source_place_id: placeId,
    verified: false,
    photo_name: firstPhoto?.name?.trim() ?? null,
    photo_attributions: firstPhoto?.authorAttributions ?? null,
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
            "places.id,places.displayName,places.formattedAddress,places.location,places.photos,places.photos.name,places.photos.authorAttributions",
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
      if (!key) {
        continue;
      }
      const existing = byPlaceId.get(key);
      const existingPhotoCount = existing?.photos?.length ?? 0;
      const incomingPhotoCount = place.photos?.length ?? 0;
      if (!existing || incomingPhotoCount > existingPhotoCount) {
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

function needsPhotoRefresh(existing: ExistingCourtImage | undefined): boolean {
  if (!existing?.image_url?.trim()) {
    return true;
  }
  if (!existing.image_updated_at) {
    return true;
  }
  const updatedAt = new Date(existing.image_updated_at).getTime();
  if (Number.isNaN(updatedAt)) {
    return true;
  }
  return Date.now() - updatedAt > PHOTO_MAX_AGE_MS;
}

function buildPhotoMediaUrl(photoName: string): string {
  return (
    `https://places.googleapis.com/v1/${photoName}/media` +
    `?maxWidthPx=${PHOTO_MAX_WIDTH_PX}&skipHttpRedirect=true`
  );
}

function logGooglePlacesPhotoDiagnostics(places: GooglePlace[]): void {
  const placesWithPhotos = places.filter((p) => (p.photos?.length ?? 0) > 0);
  console.log("Google places photo diagnostics", {
    placesReturned: places.length,
    placesWithPhotos: placesWithPhotos.length,
  });

  for (const [index, place] of places.slice(0, 5).entries()) {
    const placeId = place.id ?? null;
    const displayName = place.displayName?.text ?? null;
    const photos = place.photos;
    const hasPhotos = Boolean(photos && photos.length > 0);
    console.log("Google place photo sample", {
      index,
      placeId,
      displayName,
      hasPhotos,
      photosLength: photos?.length ?? 0,
      firstPhotoName: photos?.[0]?.name ?? null,
    });
  }
}

async function fetchPlaceDetailsFirstPhoto(
  sourcePlaceId: string,
  apiKey: string
): Promise<GooglePhoto | null> {
  const resourceName = sourcePlaceId.startsWith("places/")
    ? sourcePlaceId
    : `places/${sourcePlaceId}`;

  try {
    const response = await fetch(
      `https://places.googleapis.com/v1/${resourceName}`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "photos,photos.name,photos.authorAttributions",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.warn("Place Details photo lookup failed", {
        resourceName,
        status: response.status,
        errorText: errorText.slice(0, 200),
      });
      return null;
    }

    const json = (await response.json()) as { photos?: GooglePhoto[] };
    return json.photos?.[0] ?? null;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.warn("Place Details photo lookup exception", {
      resourceName,
      message,
    });
    return null;
  }
}

async function fetchPlacePhotoUri(
  photoName: string,
  apiKey: string
): Promise<string | null> {
  const mediaUrl = buildPhotoMediaUrl(photoName);

  try {
    const response = await fetch(mediaUrl, {
      headers: { "X-Goog-Api-Key": apiKey },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn("Place photo fetch failed", {
        photoName,
        mediaUrl,
        status: response.status,
        errorText: errorText.slice(0, 300),
      });
      return null;
    }

    const rawText = await response.text();
    let json: { photoUri?: string };
    try {
      json = JSON.parse(rawText) as { photoUri?: string };
    } catch {
      console.warn("Place photo response was not JSON", {
        photoName,
        mediaUrl,
        rawText: rawText.slice(0, 300),
      });
      return null;
    }

    const photoUri = json.photoUri?.trim();
    if (!photoUri) {
      console.warn("Place photo response missing photoUri", {
        photoName,
        mediaUrl,
        responseBody: json,
      });
      return null;
    }
    return photoUri;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.warn("Place photo fetch exception", { photoName, mediaUrl, message });
    return null;
  }
}

async function loadExistingCourtImages(
  supabase: ServiceSupabaseClient,
  sourcePlaceIds: string[]
): Promise<Map<string, ExistingCourtImage>> {
  const bySourcePlaceId = new Map<string, ExistingCourtImage>();
  const uniqueIds = [...new Set(sourcePlaceIds.filter((id) => id.length > 0))];
  if (uniqueIds.length === 0) {
    return bySourcePlaceId;
  }

  const chunkSize = 100;
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    const chunk = uniqueIds.slice(i, i + chunkSize);
    const { data, error } = await supabase
      .from("courts")
      .select("source_place_id,image_url,image_updated_at,photo_name")
      .eq("source", GOOGLE_SOURCE)
      .in("source_place_id", chunk);

    if (error) {
      console.warn("Could not load existing court images", {
        message: error.message,
        chunkSize: chunk.length,
      });
      continue;
    }

    for (const row of (data ?? []) as ExistingCourtImage[]) {
      if (row.source_place_id) {
        bySourcePlaceId.set(row.source_place_id, row);
      }
    }
  }

  return bySourcePlaceId;
}

async function enrichRowsWithGooglePhotos(
  places: GooglePlace[],
  rows: CourtRow[],
  supabase: ServiceSupabaseClient,
  apiKey: string
): Promise<CourtRow[]> {
  const existingBySourcePlaceId = await loadExistingCourtImages(
    supabase,
    rows
      .map((row) => row.source_place_id)
      .filter((id): id is string => Boolean(id))
  );

  const enriched: CourtRow[] = [];
  let photoFetchAttempts = 0;
  let photoSuccessCount = 0;
  let placeDetailsPhotoLookups = 0;
  const MAX_PLACE_DETAILS_PHOTO_LOOKUPS = 10;

  for (const row of rows) {
    let workingRow: CourtRow = { ...row };
    let photoName = workingRow.photo_name?.trim() ?? "";
    let photoAttributions = workingRow.photo_attributions ?? null;

    if (!photoName && workingRow.source_place_id) {
      if (placeDetailsPhotoLookups < MAX_PLACE_DETAILS_PHOTO_LOOKUPS) {
        placeDetailsPhotoLookups += 1;
        const detailsPhoto = await fetchPlaceDetailsFirstPhoto(
          workingRow.source_place_id,
          apiKey
        );
        if (detailsPhoto?.name?.trim()) {
          photoName = detailsPhoto.name.trim();
          photoAttributions = detailsPhoto.authorAttributions ?? null;
          workingRow = {
            ...workingRow,
            photo_name: photoName,
            photo_attributions: photoAttributions,
          };
        }
      }
    }

    const existing = workingRow.source_place_id
      ? existingBySourcePlaceId.get(workingRow.source_place_id)
      : undefined;

    if (!photoName) {
      enriched.push(workingRow);
      continue;
    }

    if (!needsPhotoRefresh(existing)) {
      enriched.push(workingRow);
      continue;
    }

    if (photoFetchAttempts >= MAX_PHOTO_FETCHES_PER_REQUEST) {
      console.log("Photo fetch cap reached for this request", {
        cap: MAX_PHOTO_FETCHES_PER_REQUEST,
        sourcePlaceId: workingRow.source_place_id,
      });
      enriched.push(workingRow);
      continue;
    }

    photoFetchAttempts += 1;
    const photoUri = await fetchPlacePhotoUri(photoName, apiKey);

    if (!photoUri) {
      enriched.push(workingRow);
      continue;
    }

    photoSuccessCount += 1;
    enriched.push({
      ...workingRow,
      image_url: photoUri,
      photo_name: photoName,
      photo_attributions: photoAttributions,
      image_updated_at: new Date().toISOString(),
    });
  }

  const upsertImageUrls = enriched
    .filter((row) => Boolean(row.image_url?.trim()))
    .map((row) => ({
      source_place_id: row.source_place_id,
      image_url: row.image_url,
      photo_name: row.photo_name,
    }));

  console.log("Photo enrichment finished", {
    courtsConsidered: rows.length,
    photoFetchAttempts,
    photoSuccessCount,
    placeDetailsPhotoLookups,
    rowsWithPhotoName: enriched.filter((r) => r.photo_name).length,
    rowsWithImageUrl: upsertImageUrls.length,
    upsertImageUrlSample: upsertImageUrls.slice(0, 5),
  });

  return enriched;
}

async function upsertDiscoveredCourts(
  supabase: ServiceSupabaseClient,
  rows: CourtRow[]
): Promise<{ upsertedCount: number; errorMessage: string | null }> {
  if (rows.length === 0) {
    return { upsertedCount: 0, errorMessage: null };
  }

  const payload = rows.map((row) => {
    const entry: Record<string, unknown> = {
      name: row.name,
      latitude: row.latitude,
      longitude: row.longitude,
      type: row.type,
      address: row.address ?? null,
      source: GOOGLE_SOURCE,
      source_place_id: row.source_place_id,
      verified: row.verified ?? false,
      updated_at: new Date().toISOString(),
    };
    if (row.photo_name) {
      entry.photo_name = row.photo_name;
      entry.photo_attributions = row.photo_attributions ?? null;
    }
    if (row.image_url) {
      entry.image_url = row.image_url;
      entry.image_updated_at = row.image_updated_at ?? new Date().toISOString();
    }
    return entry;
  });

  const imageFieldsInPayload = payload.filter(
    (row) => typeof row.image_url === "string" && row.image_url
  );

  console.log("Upsert payload image fields", {
    rowsAttempted: payload.length,
    rowsWithImageUrl: imageFieldsInPayload.length,
    imageUrlSample: imageFieldsInPayload.slice(0, 5).map((row) => ({
      source_place_id: row.source_place_id,
      image_url: row.image_url,
      photo_name: row.photo_name,
    })),
  });

  const { error: upsertError } = await supabase
    .from("courts")
    .upsert(payload, { onConflict: "source,source_place_id" });

  if (!upsertError) {
    console.log("Supabase upsert success (onConflict: source,source_place_id)", {
      rowsAttempted: payload.length,
      rowsWithImageUrl: imageFieldsInPayload.length,
    });
    return { upsertedCount: payload.length, errorMessage: null };
  }

  console.warn(
    "Supabase upsert by source,source_place_id failed, retrying row-by-row",
    {
      message: upsertError.message,
      code: upsertError.code,
      details: upsertError.details,
      hint: upsertError.hint,
    }
  );

  let upsertedCount = 0;
  const rowErrors: string[] = [];

  for (const row of payload) {
    const { error } = await supabase.from("courts").upsert(row, {
      onConflict: "source,source_place_id",
    });
    if (error) {
      rowErrors.push(`${String(row.source_place_id)}: ${error.message}`);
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
    errorMessage: upsertError.message,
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
  let photoDebug: PhotoDebug = buildPhotoDebug([]);

  if (googleKey) {
    const { places, queryResults } = await fetchAllGooglePlaces(
      latitude,
      longitude,
      googleKey
    );
    googleQueryResults = queryResults;
    normalizedRows = normalizeGoogleRows(places);
    discoveredCount = normalizedRows.length;

    logGooglePlacesPhotoDiagnostics(places);

    console.log("Google aggregation", {
      googlePlacesReturned: places.length,
      placesWithPhotos: places.filter((p) => (p.photos?.length ?? 0) > 0)
        .length,
      normalizedCourts: normalizedRows.length,
      normalizedWithPhotoName: normalizedRows.filter((r) => r.photo_name).length,
    });

    if (normalizedRows.length > 0) {
      normalizedRows = await enrichRowsWithGooglePhotos(
        places,
        normalizedRows,
        supabase,
        googleKey
      );
      photoDebug = buildPhotoDebug(normalizedRows);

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
        photoDebug,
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
    photoDebug,
    ...(upsertErrorMessage ? { warning: upsertErrorMessage } : {}),
  });
});
