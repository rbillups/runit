import { Share } from "react-native";
import { publicWebBaseUrl } from "@/constants/appLinks";

export function getRunShareUrl(runId: string): string {
  return `${publicWebBaseUrl}/runs/${runId}`;
}

export function buildRunShareMessage(
  courtName: string,
  timeLabel: string,
  runId: string
): string {
  const shareUrl = getRunShareUrl(runId);
  return `Pull up to this run on UP Next: ${courtName} at ${timeLabel} — ${shareUrl}`;
}

export async function shareRun(
  runId: string,
  courtName: string,
  timeLabel: string
): Promise<void> {
  const shareUrl = getRunShareUrl(runId);
  console.log("Sharing run URL:", shareUrl);
  await Share.share({
    message: buildRunShareMessage(courtName, timeLabel, runId),
  });
}
