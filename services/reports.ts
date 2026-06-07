import { AuthRequiredError, getCurrentUser } from "@/services/auth";
import { supabase } from "@/services/supabase";

export const REPORT_REASONS = [
  "Spam",
  "Inappropriate",
  "Unsafe",
  "Wrong information",
  "Other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export type SubmitReportInput = {
  runId?: string;
  reportedUserId?: string;
  reason: ReportReason;
  details?: string;
};

export async function submitReport(input: SubmitReportInput): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthRequiredError();
  }

  if (!input.runId && !input.reportedUserId) {
    throw new Error("Report must include a run or user.");
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    run_id: input.runId ?? null,
    reported_user_id: input.reportedUserId ?? null,
    reason: input.reason,
    details: input.details?.trim() || null,
  });

  if (error) {
    console.error("submitReport", error.message);
    throw error;
  }
}
