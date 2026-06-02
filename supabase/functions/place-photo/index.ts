/**
 * place-photo — Supabase Edge Function
 *
 * Resolves a stable Google Places photo_name to a fresh photoUri via redirect.
 * GOOGLE_PLACES_API_KEY: Supabase Edge Function secrets only (never in Expo .env).
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const PHOTO_MAX_WIDTH_PX = 800;

function jsonResponse(
  body: Record<string, unknown>,
  status = 200
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isValidPhotoName(photoName: string): boolean {
  return (
    photoName.startsWith("places/") &&
    photoName.includes("/photos/") &&
    !photoName.includes("..")
  );
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const photoName = new URL(req.url).searchParams.get("photoName")?.trim() ?? "";

  if (!photoName) {
    return jsonResponse({ error: "photoName is required" }, 400);
  }

  if (!isValidPhotoName(photoName)) {
    return jsonResponse({ error: "Invalid photoName" }, 400);
  }

  const apiKey = Deno.env.get("GOOGLE_PLACES_API_KEY") ?? "";
  if (!apiKey) {
    console.error("GOOGLE_PLACES_API_KEY not set");
    return jsonResponse({ error: "Photo service is not configured" }, 500);
  }

  const mediaUrl =
    `https://places.googleapis.com/v1/${photoName}/media` +
    `?maxWidthPx=${PHOTO_MAX_WIDTH_PX}&skipHttpRedirect=true`;

  try {
    const response = await fetch(mediaUrl, {
      headers: { "X-Goog-Api-Key": apiKey },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn("Google Place Photo fetch failed", {
        photoName,
        status: response.status,
        errorText: errorText.slice(0, 300),
      });
      return jsonResponse({ error: "Could not load venue photo" }, 502);
    }

    const rawText = await response.text();
    let json: { photoUri?: string };
    try {
      json = JSON.parse(rawText) as { photoUri?: string };
    } catch {
      console.warn("Google Place Photo response was not JSON", {
        photoName,
        rawText: rawText.slice(0, 300),
      });
      return jsonResponse({ error: "Invalid photo response" }, 502);
    }

    const photoUri = json.photoUri?.trim();
    if (!photoUri) {
      console.warn("Google Place Photo response missing photoUri", {
        photoName,
        responseBody: json,
      });
      return jsonResponse({ error: "Photo URL unavailable" }, 502);
    }

    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        Location: photoUri,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.warn("Google Place Photo fetch exception", { photoName, message });
    return jsonResponse({ error: "Could not load venue photo" }, 502);
  }
});
