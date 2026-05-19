import { supabase } from "@/services/supabase";

export type ManualLocationResult = {
  latitude: number;
  longitude: number;
  label: string;
};

export class GeocodeLocationError extends Error {
  override name = "GeocodeLocationError";
}

type GeocodeLocationResponse = {
  latitude?: number;
  longitude?: number;
  label?: string;
  error?: string;
};

async function getInvokeErrorMessage(error: unknown): Promise<string> {
  const err = error as {
    message?: string;
    context?: Response;
  };

  try {
    if (err.context && typeof err.context.json === "function") {
      const body = (await err.context.json()) as { error?: string } | null;
      if (body?.error) {
        return body.error;
      }
    }
  } catch {
    // ignore parse errors
  }

  return err.message ?? "Could not look up that location. Please try again.";
}

/**
 * Resolves a city, state, or ZIP string to coordinates via the geocode-location Edge Function.
 */
export async function geocodeManualLocation(
  query: string
): Promise<ManualLocationResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new GeocodeLocationError("Please enter a city, state, or ZIP code.");
  }

  const { data, error } = await supabase.functions.invoke("geocode-location", {
    body: { query: trimmed },
  });

  if (error) {
    const message = await getInvokeErrorMessage(error);
    throw new GeocodeLocationError(message);
  }

  const payload = data as GeocodeLocationResponse | null;
  if (payload?.error) {
    throw new GeocodeLocationError(payload.error);
  }

  const latitude = Number(payload?.latitude);
  const longitude = Number(payload?.longitude);
  const label = payload?.label?.trim();

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !label
  ) {
    throw new GeocodeLocationError(
      "We couldn't find that city or ZIP. Try something like Atlanta, GA or 90210."
    );
  }

  return { latitude, longitude, label };
}
