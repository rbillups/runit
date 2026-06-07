/** How long after start time a run stays visible (2.5 hours). */
export const RUN_VISIBLE_AFTER_START_MS = 2.5 * 60 * 60 * 1000;

/** Within this window after start, label as "Live now". */
export const RUN_LIVE_NOW_MS = 30 * 60 * 1000;

export type RunStatusPhase = "upcoming" | "live" | "likely-active" | "ended";

type RunWithStartsAt = { startsAt: string };

function parseStart(startsAt: string): Date | null {
  const start = new Date(startsAt);
  return Number.isNaN(start.getTime()) ? null : start;
}

export function isRunVisible(startsAt: string, now: Date = new Date()): boolean {
  const start = parseStart(startsAt);
  if (!start) {
    return false;
  }
  const msSinceStart = now.getTime() - start.getTime();
  if (msSinceStart < 0) {
    return true;
  }
  return msSinceStart <= RUN_VISIBLE_AFTER_START_MS;
}

/** Started but still within the visible window (not upcoming, not ended). */
export function isRunActive(startsAt: string, now: Date = new Date()): boolean {
  const start = parseStart(startsAt);
  if (!start) {
    return false;
  }
  const msSinceStart = now.getTime() - start.getTime();
  return msSinceStart >= 0 && msSinceStart <= RUN_VISIBLE_AFTER_START_MS;
}

export function getRunStatusPhase(
  startsAt: string,
  now: Date = new Date()
): RunStatusPhase {
  const start = parseStart(startsAt);
  if (!start) {
    return "ended";
  }
  const msSinceStart = now.getTime() - start.getTime();
  if (msSinceStart < 0) {
    return "upcoming";
  }
  if (msSinceStart > RUN_VISIBLE_AFTER_START_MS) {
    return "ended";
  }
  if (msSinceStart < RUN_LIVE_NOW_MS) {
    return "live";
  }
  return "likely-active";
}

function formatStartsAtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatElapsedAgo(msSinceStart: number): string {
  const mins = Math.max(0, Math.floor(msSinceStart / 60_000));
  if (mins < 60) {
    return `${mins} min ago`;
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (remMins === 0) {
    return hours === 1 ? "1 hr ago" : `${hours} hr ago`;
  }
  return `${hours} hr ${remMins} min ago`;
}

export function getRunStatusLabel(
  startsAt: string,
  now: Date = new Date()
): string {
  const phase = getRunStatusPhase(startsAt, now);
  const start = parseStart(startsAt);
  if (!start) {
    return "Ended";
  }
  const msSinceStart = now.getTime() - start.getTime();

  switch (phase) {
    case "upcoming":
      return `Starts at ${formatStartsAtTime(startsAt)}`;
    case "live": {
      const mins = Math.max(0, Math.floor(msSinceStart / 60_000));
      return `Live now · started ${mins} min ago`;
    }
    case "likely-active":
      return `Likely active · started ${formatElapsedAgo(msSinceStart)}`;
    case "ended":
      return "Ended";
  }
}

/** Short label for nearby court cards (Live now / Likely active / upcoming time). */
export function getCourtRunSummaryLabel(
  runs: RunWithStartsAt[],
  now: Date = new Date()
): string | null {
  const visible = runs.filter((r) => isRunVisible(r.startsAt, now));
  if (visible.length === 0) {
    return null;
  }

  const extraSuffix =
    visible.length > 1 ? ` · +${visible.length - 1} more` : "";

  const hasLive = visible.some(
    (r) => getRunStatusPhase(r.startsAt, now) === "live"
  );
  if (hasLive) {
    return `Live now${extraSuffix}`;
  }

  const hasLikelyActive = visible.some(
    (r) => getRunStatusPhase(r.startsAt, now) === "likely-active"
  );
  if (hasLikelyActive) {
    return `Likely active${extraSuffix}`;
  }

  const upcoming = visible
    .filter((r) => getRunStatusPhase(r.startsAt, now) === "upcoming")
    .sort(
      (a, b) =>
        new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
    );

  if (upcoming[0]) {
    return `${getRunStatusLabel(upcoming[0].startsAt, now)}${extraSuffix}`;
  }

  return null;
}

export function partitionVisibleRuns<T extends RunWithStartsAt>(
  runs: T[],
  now: Date = new Date()
): { upcoming: T[]; active: T[] } {
  const upcoming: T[] = [];
  const active: T[] = [];

  for (const run of runs) {
    if (!isRunVisible(run.startsAt, now)) {
      continue;
    }
    const phase = getRunStatusPhase(run.startsAt, now);
    if (phase === "upcoming") {
      upcoming.push(run);
    } else if (phase === "live" || phase === "likely-active") {
      active.push(run);
    }
  }

  upcoming.sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
  );
  active.sort(
    (a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()
  );

  return { upcoming, active };
}
