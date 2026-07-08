import { Alert, Share } from "react-native";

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
  const shareUrl = getRunShareUrl(runId);
  return `Pull up to this run on UP Next: ${safeCourtName} at ${safeTimeLabel} — ${shareUrl}`;
}

export async function shareRun(
  runId: string,
  courtName: string,
  timeLabel: string
): Promise<void> {
  try {
    const safeRunId = String(runId ?? "").trim();
    if (!safeRunId) {
      Alert.alert("Unable to share", "This run is missing a valid link.");
      return;
    }

    const shareUrl = getRunShareUrl(runId);
    console.log("Sharing run URL:", shareUrl);
    await Share.share({
      message: buildRunShareMessage(courtName, timeLabel, runId),
      url: shareUrl,
    });
  } catch (error) {
    console.warn("Failed to share run", error);
    Alert.alert("Unable to share", "Please try again.");
  }
}
