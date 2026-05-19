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
import { RunItBadge } from "@/components/run-it-badge";
import { RunAttendees } from "@/components/run-attendees";
import {
  AuthRequiredError,
  DuplicateRsvpError,
  getRunById,
  rsvpToRun,
  subscribeToRsvps,
  subscribeToRuns,
  type RunDetail,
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
  runItPrimaryButton,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import { shareRun } from "@/utils/run-share";

export default function RunDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { requireAuth, refreshProfile } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const runId =
    typeof id === "string" ? id : Array.isArray(id) ? id[0] : undefined;

  const [run, setRun] = useState<RunDetail | null>(null);
  const [ready, setReady] = useState(false);
  const [rsvpBusy, setRsvpBusy] = useState(false);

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

  const performRsvp = async () => {
    if (!runId) {
      return;
    }
    setRsvpBusy(true);
    try {
      await rsvpToRun(runId);
      await refreshRun();
    } catch (e) {
      if (e instanceof DuplicateRsvpError) {
        Alert.alert("Already RSVP'd", "You already RSVP'd to this run.");
        return;
      }
      if (e instanceof AuthRequiredError) {
        await refreshProfile();
        requireAuth(() => {
          void performRsvp();
        });
        return;
      }
      const message =
        e instanceof Error ? e.message : "Could not RSVP. Try again.";
      Alert.alert("RSVP failed", message);
    } finally {
      setRsvpBusy(false);
    }
  };

  const handleRsvp = () => {
    requireAuth(() => {
      void performRsvp();
    });
  };

  const handleShare = async () => {
    if (!run?.court) {
      return;
    }
    await shareRun(run.id, run.court.name, run.time);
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

  return (
    <View style={{ flex: 1, backgroundColor: RunItColors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: RunItSpacing.xl,
          paddingTop: insets.top + RunItSpacing.lg,
          paddingBottom: Math.max(insets.bottom, 20) + RunItSpacing.xxl,
        }}
      >
        <ScreenBackButton />

        <Text style={{ fontSize: 40, marginTop: RunItSpacing.xs }}>🏀</Text>
        <Text style={{ ...RunItTypography.title, marginTop: RunItSpacing.sm }}>
          Run Details
        </Text>

        <View
          style={
            statusAccent
              ? { ...runItCardActive(), marginTop: RunItSpacing.xxl }
              : { ...runItCard(), marginTop: RunItSpacing.xxl }
          }
        >
          <Text style={RunItTypography.label}>Court</Text>
          <Text
            style={{
              color: RunItColors.text,
              fontSize: 20,
              fontWeight: "800",
              marginTop: 4,
            }}
          >
            {run.court?.name ?? "Unknown court"}
          </Text>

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
            />
            <RunItBadge
              label={`${run.players} ${run.players === 1 ? "player" : "players"}`}
              variant="type"
            />
          </View>

          <Text style={{ ...RunItTypography.label, marginTop: RunItSpacing.lg }}>
            Run time
          </Text>
          <Text
            style={{
              color: RunItColors.accent,
              fontSize: 18,
              fontWeight: "800",
              marginTop: 4,
            }}
          >
            {run.time}
          </Text>
        </View>

        <View style={{ ...runItCard(), marginTop: RunItSpacing.lg }}>
          <Text style={{ ...RunItTypography.titleSm, fontSize: 18 }}>
            Who&apos;s Going
          </Text>
          <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.xs }}>
            Pull up with the squad — RSVP so others know.
          </Text>
          <RunAttendees attendees={run.attendees} />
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
          ) : null}

          <Pressable
            onPress={handleRsvp}
            disabled={rsvpBusy || runEnded}
            style={({ pressed }) =>
              runItPrimaryButton(pressed, rsvpBusy || runEnded)
            }
          >
            <Text style={RunItTypography.button}>
              {rsvpBusy ? "RSVP'ing…" : "RSVP to This Run"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleShare()}
            style={({ pressed }) => runItSecondaryButton(pressed)}
          >
            <Text style={{ ...RunItTypography.buttonSm, color: RunItColors.text }}>
              Share Run
            </Text>
          </Pressable>

          {run.court ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/court/[id]",
                  params: { id: run.courtId },
                })
              }
              style={({ pressed }) => runItSecondaryButton(pressed)}
            >
              <Text style={{ ...RunItTypography.buttonSm, color: RunItColors.textMuted }}>
                View Court
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
