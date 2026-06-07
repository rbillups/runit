import { Share } from "react-native";

export function getRunShareUrl(runId: string): string {
  return `https://runit.app/run/${runId}`;
}

export function buildRunShareMessage(
  courtName: string,
  timeLabel: string,
  runId: string
): string {
  return `I'm hooping at ${courtName} at ${timeLabel}. RSVP on RunIt: ${getRunShareUrl(runId)}`;
}

export async function shareRun(
  runId: string,
  courtName: string,
  timeLabel: string
): Promise<void> {
  await Share.share({
    message: buildRunShareMessage(courtName, timeLabel, runId),
  });
}
