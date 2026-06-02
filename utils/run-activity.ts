export type RunActivityLevel = "low" | "light" | "active" | "packed";

export function getRunActivityLevel(goingCount: number): RunActivityLevel {
  if (goingCount >= 10) {
    return "packed";
  }
  if (goingCount >= 5) {
    return "active";
  }
  if (goingCount >= 1) {
    return "light";
  }
  return "low";
}

export function getRunActivityLabel(
  goingCount: number,
  maybeCount: number
): string {
  const level = getRunActivityLevel(goingCount);
  const base =
    level === "packed"
      ? "Packed"
      : level === "active"
        ? "Active"
        : level === "light"
          ? "Light"
          : "Quiet";

  if (maybeCount > 0 && goingCount < 10) {
    return `${base} · ${maybeCount} maybe`;
  }
  return base;
}

export function getRunActivitySegmentCount(level: RunActivityLevel): number {
  switch (level) {
    case "packed":
      return 4;
    case "active":
      return 3;
    case "light":
      return 2;
    default:
      return 1;
  }
}
