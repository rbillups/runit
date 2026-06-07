/**
 * geocode-location — Supabase Edge Function
 *
 * Converts city / state / ZIP text to coordinates via Google Places Text Search.
 * GOOGLE_PLACES_API_KEY: Supabase Edge Function secrets only (never in Expo .env).
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type GooglePlace = {
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let query = "";
  try {
    const body = await req.json();
    query = typeof body.query === "string" ? body.query.trim() : "";
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("geocode-location invalid JSON", message);
    return jsonResponse({ error: "Invalid request body" }, 400);
  }

  console.log("geocode-location request", { query });

  if (!query) {
    return jsonResponse({ error: "Please enter a city, state, or ZIP code." }, 400);
  }

  const apiKey = Deno.env.get("GOOGLE_PLACES_API_KEY") ?? "";
  if (!apiKey) {
    console.error("GOOGLE_PLACES_API_KEY not set");
    return jsonResponse(
      { error: "Location search is not configured on the server." },
      500
    );
  }

  try {
    const response = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.location,places.displayName,places.formattedAddress",
        },
        body: JSON.stringify({
          textQuery: query,
          maxResultCount: 1,
        }),
      }
    );

    const status = response.status;
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Google Places geocode HTTP error", {
        query,
        status,
        errorText,
      });
      return jsonResponse(
        {
          error:
            "We couldn't find that city or ZIP. Try something like Atlanta, GA or 90210.",
        },
        status === 404 ? 404 : 502
      );
    }

    const json = (await response.json()) as { places?: GooglePlace[] };
    const place = json.places?.[0];
    const lat = place?.location?.latitude;
    const lng = place?.location?.longitude;

    if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      console.warn("geocode-location no results", { query, placesReturned: json.places?.length ?? 0 });
      return jsonResponse(
        {
          error:
            "We couldn't find that city or ZIP. Try something like Atlanta, GA or 90210.",
        },
        404
      );
    }

    const label =
      place.formattedAddress?.trim() ||
      place.displayName?.text?.trim() ||
      query;

    console.log("geocode-location success", { query, label, latitude: lat, longitude: lng });

    return jsonResponse({
      latitude: lat,
      longitude: lng,
      label,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("geocode-location exception", { query, message });
    return jsonResponse(
      {
        error: "Something went wrong while looking up that location. Please try again.",
      },
      500
    );
  }
});
