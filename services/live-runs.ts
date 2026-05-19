/**
 * Live Supabase API for courts, runs, and RSVPs.
 *
 * Court discovery: the Expo app calls the Supabase Edge Function
 * `discover-courts` via supabase.functions.invoke. Google Places API keys
 * belong ONLY in Supabase Edge Function secrets — never in EXPO_PUBLIC_* env.
 *
 * Expected tables (public schema):
 * - courts: id, name, latitude, longitude, type, address, source,
 *   source_place_id, verified, updated_at
 * - runs: id (uuid), court_id (fk courts), starts_at (timestamptz), creator_id (uuid)
 * - rsvps: id (uuid), run_id (fk runs), user_id (uuid)
 * - profiles: id (uuid), username (text)
 *
 * Enable Realtime on `runs` and `rsvps` for subscriptions. RLS must allow
 * select/insert appropriate for your app (anon insert for rsvps if needed).
 */
import { AuthRequiredError, getCurrentUser } from "@/services/auth";
import { supabase } from "@/services/supabase";
import {
  isRunVisible,
  RUN_VISIBLE_AFTER_START_MS,
} from "@/utils/run-visibility";

export { AuthRequiredError };

export class DuplicateRsvpError extends Error {
  override name = "DuplicateRsvpError";
}

export type RunAttendee = {
  userId: string;
  username: string | null;
};

export type RunDetail = {
  id: string;
  courtId: string;
  startsAt: string;
  time: string;
  players: number;
  attendees: RunAttendee[];
  court: LiveCourt | null;
};

export function getAttendeeDisplayName(username: string | null): string {
  const trimmed = username?.trim();
  return trimmed || "Hooper";
}

export type LiveCourt = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  type: "Indoor" | "Outdoor";
  address?: string | null;
  source?: string | null;
  source_place_id?: string | null;
  verified?: boolean | null;
};

export type LiveRun = {
  id: string;
  startsAt: string;
  time: string;
  players: number;
  attendees: RunAttendee[];
};

type CourtRow = {
  id: string;
  name: string;
  latitude: number | string;
  longitude: number | string;
  type: string | null;
  address?: string | null;
  source?: string | null;
  source_place_id?: string | null;
  verified?: boolean | null;
};

function mapCourtRow(row: CourtRow): LiveCourt {
  const typeRaw = (row.type ?? "Outdoor").trim();
  const type: "Indoor" | "Outdoor" =
    typeRaw === "Indoor" || typeRaw === "Outdoor" ? typeRaw : "Outdoor";
  const addr = row.address?.trim();
  return {
    id: row.id,
    name: row.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    type,
    address: addr ? addr : null,
    source: row.source ?? null,
    source_place_id: row.source_place_id ?? null,
    verified: row.verified ?? null,
  };
}

type DiscoverCourtsResponse = {
  courts?: CourtRow[];
  discoveredCount?: number;
  source?: string;
  error?: string;
  warning?: string;
};

async function logEdgeFunctionError(error: unknown): Promise<void> {
  const err = error as {
    message?: string;
    name?: string;
    context?: Response;
  };

  let responseStatus: number | undefined;
  let responseBody: unknown = null;

  try {
    if (err.context && typeof err.context.json === "function") {
      responseStatus = err.context.status;
      responseBody = await err.context.json();
    }
  } catch (parseError) {
    console.warn("discoverCourts could not parse error response body:", parseError);
  }

  console.warn("discoverCourts Edge Function failed — falling back to getCourts()", {
    message: err.message ?? String(error),
    name: err.name,
    status: responseStatus,
    body: responseBody,
  });
}

/**
 * Discovers courts near a point via the discover-courts Edge Function.
 * On failure, falls back to getCourts() so the app stays usable offline or
 * when the function is not deployed.
 */
async function fallbackCourts(): Promise<LiveCourt[]> {
  try {
    return await getCourts();
  } catch (fallbackError) {
    console.warn("getCourts fallback failed:", fallbackError);
    return [];
  }
}

export async function discoverCourts(
  latitude: number,
  longitude: number
): Promise<LiveCourt[]> {
  try {
    const { data, error } = await supabase.functions.invoke("discover-courts", {
      body: { latitude, longitude },
    });

    if (error) {
      await logEdgeFunctionError(error);
      return fallbackCourts();
    }

    const payload = data as DiscoverCourtsResponse | null;

    if (payload?.error) {
      console.warn(
        "discoverCourts returned error in body, falling back to getCourts():",
        payload.error,
        payload
      );
      return fallbackCourts();
    }

    if (payload && Array.isArray(payload.courts)) {
      console.log("Dynamic discovery succeeded", {
        discoveredCount: payload.discoveredCount ?? payload.courts.length,
        source: payload.source ?? "unknown",
        courtsReturned: payload.courts.length,
        warning: payload.warning ?? null,
      });
      return payload.courts.map(mapCourtRow);
    }

    console.warn(
      "discoverCourts returned unexpected shape, falling back to getCourts():",
      payload
    );
    return fallbackCourts();
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.warn(
      `discoverCourts threw (${message}), falling back to getCourts():`,
      e
    );
    return fallbackCourts();
  }
}

function formatRunTimeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function getCourts(): Promise<LiveCourt[]> {
  const { data, error } = await supabase
    .from("courts")
    .select(
      "id,name,latitude,longitude,type,address,source,source_place_id,verified"
    )
    .order("name");

  if (error) {
    console.error("getCourts", error.message);
    throw error;
  }

  return (data as CourtRow[] | null)?.map(mapCourtRow) ?? [];
}

type RunRow = {
  id: string;
  starts_at: string;
};

type RsvpRow = {
  run_id: string;
  user_id: string;
};

type ProfileRow = {
  id: string;
  username: string | null;
};

async function fetchAttendeesByRunIds(
  runIds: string[]
): Promise<Map<string, RunAttendee[]>> {
  const byRun = new Map<string, RunAttendee[]>();
  if (runIds.length === 0) {
    return byRun;
  }

  const { data: rsvpData, error: rsvpError } = await supabase
    .from("rsvps")
    .select("run_id,user_id")
    .in("run_id", runIds);

  if (rsvpError) {
    console.error("fetchAttendeesByRunIds rsvps", rsvpError.message);
    throw rsvpError;
  }

  const rsvps = (rsvpData as RsvpRow[]) ?? [];
  const userIds = [...new Set(rsvps.map((r) => r.user_id))];

  const profileById = new Map<string, string | null>();
  if (userIds.length > 0) {
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id,username")
      .in("id", userIds);

    if (profileError) {
      console.error("fetchAttendeesByRunIds profiles", profileError.message);
      throw profileError;
    }

    for (const profile of (profileData as ProfileRow[]) ?? []) {
      profileById.set(profile.id, profile.username);
    }
  }

  for (const rsvp of rsvps) {
    const list = byRun.get(rsvp.run_id) ?? [];
    list.push({
      userId: rsvp.user_id,
      username: profileById.get(rsvp.user_id) ?? null,
    });
    byRun.set(rsvp.run_id, list);
  }

  return byRun;
}

function mapRunRow(row: RunRow, attendees: RunAttendee[]): LiveRun {
  return {
    id: row.id,
    startsAt: row.starts_at,
    time: formatRunTimeLabel(row.starts_at),
    players: attendees.length,
    attendees,
  };
}

export async function getRunsForCourt(courtId: string): Promise<LiveRun[]> {
  const visibleCutoff = new Date(
    Date.now() - RUN_VISIBLE_AFTER_START_MS
  ).toISOString();

  const { data, error } = await supabase
    .from("runs")
    .select("id,starts_at")
    .eq("court_id", courtId)
    .gte("starts_at", visibleCutoff)
    .order("starts_at");

  if (error) {
    console.error("getRunsForCourt", error.message);
    throw error;
  }

  const rows = ((data as RunRow[] | null) ?? []).filter((row) =>
    isRunVisible(row.starts_at)
  );
  const attendeesByRun = await fetchAttendeesByRunIds(rows.map((r) => r.id));

  return rows.map((row) =>
    mapRunRow(row, attendeesByRun.get(row.id) ?? [])
  );
}

export async function createRun(
  courtId: string,
  startsAt: string
): Promise<string | null> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthRequiredError();
  }

  const { data, error } = await supabase
    .from("runs")
    .insert({
      court_id: courtId,
      starts_at: startsAt,
      creator_id: user.id,
    })
    .select("id")
    .single();

  if (error) {
    console.error("createRun", error.message);
    throw error;
  }

  return data?.id ?? null;
}

export async function rsvpToRun(runId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthRequiredError();
  }

  const { error } = await supabase.from("rsvps").insert({
    run_id: runId,
    user_id: user.id,
  });

  if (error) {
    if (error.code === "23505") {
      throw new DuplicateRsvpError();
    }
    console.error("rsvpToRun", error.message);
    throw error;
  }
}

export async function getRunById(runId: string): Promise<RunDetail | null> {
  const { data, error } = await supabase
    .from("runs")
    .select("id,court_id,starts_at")
    .eq("id", runId)
    .maybeSingle();

  if (error) {
    console.error("getRunById", error.message);
    throw error;
  }

  if (!data) {
    return null;
  }

  const row = data as {
    id: string;
    court_id: string;
    starts_at: string;
  };

  const attendeesByRun = await fetchAttendeesByRunIds([row.id]);
  const attendees = attendeesByRun.get(row.id) ?? [];

  const { data: courtRow, error: courtError } = await supabase
    .from("courts")
    .select(
      "id,name,latitude,longitude,type,address,source,source_place_id,verified"
    )
    .eq("id", row.court_id)
    .maybeSingle();

  if (courtError) {
    console.error("getRunById court", courtError.message);
    throw courtError;
  }

  const court = courtRow ? mapCourtRow(courtRow as CourtRow) : null;

  return {
    id: row.id,
    courtId: row.court_id,
    startsAt: row.starts_at,
    time: formatRunTimeLabel(row.starts_at),
    players: attendees.length,
    attendees,
    court,
  };
}

function uniqueChannelSuffix(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function subscribeToRuns(callback: () => void): () => void {
  const channel = supabase.channel(`public-runs-${uniqueChannelSuffix()}`);
  channel.on(
    "postgres_changes",
    {
      event: "*",
      schema: "public",
      table: "runs",
    },
    () => {
      callback();
    }
  );
  channel.subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function subscribeToRsvps(callback: () => void): () => void {
  const channel = supabase.channel(`public-rsvps-${uniqueChannelSuffix()}`);
  channel.on(
    "postgres_changes",
    {
      event: "*",
      schema: "public",
      table: "rsvps",
    },
    () => {
      callback();
    }
  );
  channel.subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
