import { Share } from "react-native";

const PUBLIC_WEB_BASE_URL = "https://upnext.rkbillups.com";

export function getRunShareUrl(runId: string): string {
  const safeRunId = String(runId ?? "").trim();
  if (!safeRunId) {
    return `${PUBLIC_WEB_BASE_URL}/runs`;
  }
  return `${PUBLIC_WEB_BASE_URL}/runs/${encodeURIComponent(safeRunId)}`;
}

export function buildRunShareMessage(
  courtName: string,
  timeLabel: string,
  runId: string
): string {
  const safeCourtName = courtName?.trim() || "a pickup run";
  const safeTimeLabel = timeLabel?.trim() || "soon";
  return `I'm hooping at ${safeCourtName} at ${safeTimeLabel}. RSVP on UP Next: ${getRunShareUrl(runId)}`;
}

export async function shareRun(
  runId: string,
  courtName: string,
  timeLabel: string
): Promise<void> {
  try {
    await Share.share({
      message: buildRunShareMessage(courtName, timeLabel, runId),
    });
  } catch (error) {
    console.warn("Failed to share run", error);
  }
}
