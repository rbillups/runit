export type Run = {
  id: string;
  courtId: string;
  time: string;
  players: number;
};

type Listener = () => void;

const runs: Run[] = [];
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function getRuns(): Run[] {
  return [...runs];
}

export function getRunsForCourt(courtId: string): Run[] {
  return runs
    .filter((run) => run.courtId === courtId)
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function createRun(courtId: string, time: string): Run {
  const run: Run = {
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    courtId,
    time,
    players: 1,
  };

  runs.push(run);
  notify();
  return run;
}

export function rsvpToRun(runId: string): void {
  const run = runs.find((item) => item.id === runId);
  if (!run) {
    return;
  }

  run.players += 1;
  notify();
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getNextRunForCourt(courtId: string): Run | null {
  const courtRuns = getRunsForCourt(courtId);
  return courtRuns[0] ?? null;
}

export function getPlayersGoingForCourt(courtId: string): number {
  return getRunsForCourt(courtId).reduce((sum, run) => sum + run.players, 0);
}
