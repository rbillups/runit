import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { CopyAddress } from "@/components/copy-address";
import { CourtHeroImage } from "@/components/court-hero-image";
import { RunItBadge } from "@/components/run-it-badge";
import { RunAttendees } from "@/components/run-attendees";
import { RunActivityMeter } from "@/components/run-activity-meter";
import { RunRsvpActions } from "@/components/run-rsvp-actions";
import {
  AuthRequiredError,
  cancelRsvp,
  formatRsvpCounts,
  getRunById,
  getUserRsvpStatus,
  partitionAttendeesByStatus,
  rsvpToRun,
  subscribeToRsvps,
  subscribeToRuns,
  type RunDetail,
  type RsvpStatus,
} from "@/services/live-runs";
import {
  getRunStatusLabel,
  getRunStatusPhase,
  isRunVisible,
} from "@/utils/run-visibility";
import { ScreenBackButton } from "@/components/screen-back-button";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItCard,
  runItCardActive,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import { shareRun } from "@/utils/run-share";
import { ReportModal } from "@/components/report-modal";
import type { RunAttendee } from "@/services/live-runs";

export default function RunDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, requireAuth, refreshProfile } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const runId =
    typeof id === "string" ? id : Array.isArray(id) ? id[0] : undefined;

  const [run, setRun] = useState<RunDetail | null>(null);
  const [ready, setReady] = useState(false);
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [reportUserId, setReportUserId] = useState<string | undefined>();

  const refreshRun = useCallback(async () => {
    if (!runId) {
      setRun(null);
      return;
    }
    const detail = await getRunById(runId);
    setRun(detail);
  }, [runId]);

  useEffect(() => {
    setReady(false);
  }, [runId]);

  useEffect(() => {
    void (async () => {
      try {
        await refreshRun();
      } finally {
        setReady(true);
      }
    })();
  }, [refreshRun]);

  useEffect(() => {
    const unsubRuns = subscribeToRuns(() => {
      void refreshRun();
    });
    const unsubRsvps = subscribeToRsvps(() => {
      void refreshRun();
    });
    return () => {
      unsubRuns();
      unsubRsvps();
    };
  }, [refreshRun]);

  const performRsvpAction = async (action: RsvpStatus | "cancel") => {
    if (!runId) {
      return;
    }
    setRsvpBusy(true);
    try {
      if (action === "cancel") {
        await cancelRsvp(runId);
      } else {
        await rsvpToRun(runId, action);
      }
      await refreshRun();
    } catch (e) {
      if (e instanceof AuthRequiredError) {
        await refreshProfile();
        requireAuth(() => {
          void performRsvpAction(action);
        });
        return;
      }
      const message =
        e instanceof Error ? e.message : "Could not update RSVP. Try again.";
      Alert.alert("RSVP failed", message);
    } finally {
      setRsvpBusy(false);
    }
  };

  const handleRsvpAction = (action: RsvpStatus | "cancel") => {
    requireAuth(() => {
      void performRsvpAction(action);
    });
  };

  const handleShare = async () => {
    if (!run?.court) {
      return;
    }
    await shareRun(run.id, run.court.name, run.time);
  };

  const openReportRun = () => {
    setReportUserId(undefined);
    setReportVisible(true);
  };

  const openReportUser = (attendee: RunAttendee) => {
    setReportUserId(attendee.userId);
    setReportVisible(true);
  };

  const handleReportSubmitted = () => {
    setReportVisible(false);
    setReportUserId(undefined);
    Alert.alert("Report submitted", "Thanks for helping keep UP Next safe.");
  };

  if (!runId) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <Text style={RunItTypography.titleSm}>Run not found</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator color={RunItColors.accent} size="large" />
      </View>
    );
  }

  if (!run) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <Text style={RunItTypography.titleSm}>Run not found</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: RunItSpacing.lg }}>
          <Text style={RunItTypography.link}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const runPhase = getRunStatusPhase(run.startsAt);
  const runEnded = !isRunVisible(run.startsAt);
  const statusLabel = getRunStatusLabel(run.startsAt);
  const statusAccent = runPhase === "live" || runPhase === "likely-active";
  const userRsvpStatus = getUserRsvpStatus(run.attendees, user?.id);
  const { going, maybe } = partitionAttendeesByStatus(run.attendees);
  const court = run.court;

  return (
    <View style={{ flex: 1, backgroundColor: RunItColors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + RunItSpacing.xxl }}>
        <View style={{ paddingHorizontal: RunItSpacing.xl, paddingTop: insets.top + RunItSpacing.lg }}>
          <ScreenBackButton />
        </View>

        {court ? (
          <View style={{ marginTop: RunItSpacing.sm }}>
            <CourtHeroImage court={court} height={280} rounded={false} />
          </View>
        ) : null}

        <View style={{ paddingHorizontal: RunItSpacing.xl, marginTop: RunItSpacing.lg }}>
          <Text style={{ ...RunItTypography.label }}>UP Next · Run</Text>
          <Text style={{ ...RunItTypography.title, marginTop: RunItSpacing.sm }}>
            {court?.name ?? "Pickup run"}
          </Text>

          <CopyAddress
            address={court?.address}
            variant="light"
            label="Address"
            showUnavailable
            buttonLabel="Copy Address"
          />

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: RunItSpacing.sm,
              marginTop: RunItSpacing.md,
            }}
          >
            <RunItBadge
              label={statusLabel}
              variant={
                runPhase === "live"
                  ? "live"
                  : runPhase === "likely-active"
                    ? "active"
                    : "muted"
              }
              onLight
            />
            <RunItBadge
              label={formatRsvpCounts(run.goingCount, run.maybeCount)}
              variant="type"
              onLight
            />
          </View>

          <View
            style={
              statusAccent
                ? { ...runItCardActive(), marginTop: RunItSpacing.lg }
                : { ...runItCard(), marginTop: RunItSpacing.lg }
            }
          >
            <Text style={RunItTypography.label}>Date & time</Text>
            <Text
              style={{
                color: RunItColors.accent,
                fontSize: 22,
                fontWeight: "900",
                marginTop: 6,
                letterSpacing: -0.3,
              }}
            >
              {run.time}
            </Text>
            <View style={{ marginTop: RunItSpacing.lg }}>
              <RunActivityMeter
                goingCount={run.goingCount}
                maybeCount={run.maybeCount}
                onDark={false}
              />
            </View>
          </View>

          <View style={{ ...runItCard(), marginTop: RunItSpacing.md }}>
            <Text style={{ ...RunItTypography.titleSm, fontSize: 18 }}>Going</Text>
            <RunAttendees
              attendees={going}
              reportable
              currentUserId={user?.id}
              onReportUser={openReportUser}
            />
          </View>

          <View style={{ ...runItCard(), marginTop: RunItSpacing.md }}>
            <Text style={{ ...RunItTypography.titleSm, fontSize: 18 }}>Maybe</Text>
            <RunAttendees
              attendees={maybe}
              reportable
              currentUserId={user?.id}
              onReportUser={openReportUser}
            />
          </View>

          <View style={{ marginTop: RunItSpacing.xl, gap: RunItSpacing.md }}>
            {runEnded ? (
              <Text
                style={{
                  ...RunItTypography.body,
                  textAlign: "center",
                  marginBottom: RunItSpacing.xs,
                }}
              >
                This run has ended.
              </Text>
            ) : (
              <RunRsvpActions
                disabled={runEnded}
                busy={rsvpBusy}
                userRsvpStatus={userRsvpStatus}
                onGoing={() => handleRsvpAction("going")}
                onMaybe={() => handleRsvpAction("maybe")}
                onCancel={() => handleRsvpAction("cancel")}
              />
            )}

            <Pressable
              onPress={() => void handleShare()}
              style={({ pressed }) => runItSecondaryButton(pressed)}
            >
              <Text style={{ ...RunItTypography.buttonSm, color: RunItColors.text }}>
                Share
              </Text>
            </Pressable>

            <Pressable
              onPress={openReportRun}
              style={({ pressed }) => ({
                ...runItSecondaryButton(pressed),
                borderColor: RunItColors.border,
              })}
            >
              <Text style={{ ...RunItTypography.buttonSm, color: RunItColors.textMuted }}>
                Report Run
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <ReportModal
        visible={reportVisible}
        title={reportUserId ? "Report user" : "Report run"}
        subtitle={
          reportUserId
            ? "Tell us what happened. We review reports to keep the community safe."
            : "Flag spam, unsafe behavior, or wrong information about this run."
        }
        runId={reportUserId ? undefined : run.id}
        reportedUserId={reportUserId}
        onClose={() => {
          setReportVisible(false);
          setReportUserId(undefined);
        }}
        onSubmitted={handleReportSubmitted}
        requireAuth={requireAuth}
      />
    </View>
  );
}
