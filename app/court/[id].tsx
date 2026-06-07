import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { RunAttendees } from "@/components/run-attendees";
import { RunRsvpActions } from "@/components/run-rsvp-actions";
import {
  AuthRequiredError,
  cancelRsvp,
  formatRsvpCounts,
  getCourts,
  getRunsForCourt,
  getUserRsvpStatus,
  rsvpToRun,
  subscribeToRsvps,
  subscribeToRuns,
  type LiveCourt,
  type LiveRun,
  type RsvpStatus,
} from "@/services/live-runs";
import { getDistanceMiles } from "@/utils/distance";
import {
  getRunStatusLabel,
  getRunStatusPhase,
  partitionVisibleRuns,
} from "@/utils/run-visibility";
import { CopyAddress } from "@/components/copy-address";
import { CourtHeroImage } from "@/components/court-hero-image";
import { RunItBadge } from "@/components/run-it-badge";
import { RunActivityMeter } from "@/components/run-activity-meter";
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

function OutlineButton({
  label,
  onPress,
  flex,
}: {
  label: string;
  onPress: () => void;
  flex?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: flex ?? 1,
        ...(runItSecondaryButton(pressed) as object),
        paddingVertical: 10,
      })}
    >
      <Text style={RunItTypography.buttonSm}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function CourtDetailScreen() {
  const router = useRouter();
  const { user, requireAuth, refreshProfile } = useAuth();
  const { id, latitude, longitude } = useLocalSearchParams<{
    id: string;
    latitude?: string;
    longitude?: string;
  }>();
  const insets = useSafeAreaInsets();
  const idStr =
    typeof id === "string" ? id : Array.isArray(id) ? id[0] : undefined;

  const [court, setCourt] = useState<LiveCourt | null>(null);
  const [runs, setRuns] = useState<LiveRun[]>([]);
  const [ready, setReady] = useState(false);
  const [rsvpRunId, setRsvpRunId] = useState<string | null>(null);

  const userLat = Number(latitude);
  const userLon = Number(longitude);
  const hasUserCoords = Number.isFinite(userLat) && Number.isFinite(userLon);
  const distanceMiles =
    court && hasUserCoords
      ? getDistanceMiles(userLat, userLon, court.latitude, court.longitude)
      : null;

  const refreshCourt = useCallback(async () => {
    if (!idStr) {
      setCourt(null);
      return;
    }
    const courts = await getCourts();
    setCourt(courts.find((c) => c.id === idStr) ?? null);
  }, [idStr]);

  const refreshRuns = useCallback(async () => {
    if (!idStr) {
      setRuns([]);
      return;
    }
    const list = await getRunsForCourt(idStr);
    setRuns(list);
  }, [idStr]);

  const refreshAll = useCallback(async () => {
    try {
      await Promise.all([refreshCourt(), refreshRuns()]);
    } finally {
      setReady(true);
    }
  }, [refreshCourt, refreshRuns]);

  useEffect(() => {
    setReady(false);
  }, [idStr]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const unsubRuns = subscribeToRuns(() => {
      void refreshRuns();
    });
    const unsubRsvps = subscribeToRsvps(() => {
      void refreshRuns();
    });
    return () => {
      unsubRuns();
      unsubRsvps();
    };
  }, [refreshRuns]);

  const performRsvpAction = async (
    runId: string,
    action: RsvpStatus | "cancel"
  ) => {
    setRsvpRunId(runId);
    try {
      if (action === "cancel") {
        await cancelRsvp(runId);
      } else {
        await rsvpToRun(runId, action);
      }
      await refreshRuns();
    } catch (e) {
      if (e instanceof AuthRequiredError) {
        await refreshProfile();
        requireAuth(() => {
          void performRsvpAction(runId, action);
        });
        return;
      }
      const message =
        e instanceof Error ? e.message : "Could not update RSVP. Try again.";
      Alert.alert("RSVP failed", message);
    } finally {
      setRsvpRunId(null);
    }
  };

  const handleRsvpAction = (runId: string, action: RsvpStatus | "cancel") => {
    requireAuth(() => {
      void performRsvpAction(runId, action);
    });
  };

  const { upcoming: upcomingRuns, active: activeRuns } =
    partitionVisibleRuns(runs);

  const totalGoing = runs.reduce((sum, run) => sum + run.goingCount, 0);
  const totalMaybe = runs.reduce((sum, run) => sum + run.maybeCount, 0);

  const renderRunCard = (run: LiveRun) => {
    const statusLabel = getRunStatusLabel(run.startsAt);
    const phase = getRunStatusPhase(run.startsAt);
    const statusAccent = phase === "live" || phase === "likely-active";
    const userRsvpStatus = getUserRsvpStatus(run.attendees, user?.id);
    const rsvpBusy = rsvpRunId === run.id;

    return (
      <View
        key={run.id}
        style={
          statusAccent
            ? runItCardActive({ paddingVertical: 14, paddingHorizontal: 14 })
            : runItCard({ paddingVertical: 14, paddingHorizontal: 14 })
        }
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: RunItSpacing.sm,
          }}
        >
          <Text
            style={{
              color: RunItColors.text,
              fontSize: 17,
              fontWeight: "800",
              flex: 1,
            }}
          >
            {run.time}
          </Text>
          {statusAccent ? (
            <RunItBadge
              label={statusLabel}
              variant={phase === "live" ? "live" : "active"}
              onLight
            />
          ) : (
            <Text
              style={{
                color: RunItColors.textMuted,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              {statusLabel}
            </Text>
          )}
        </View>

        <Text style={{ color: RunItColors.textMuted, fontSize: 14, marginTop: RunItSpacing.sm }}>
          {formatRsvpCounts(run.goingCount, run.maybeCount)}
        </Text>
        <RunAttendees attendees={run.attendees} compact grouped />

        <RunRsvpActions
          disabled={false}
          busy={rsvpBusy}
          userRsvpStatus={userRsvpStatus}
          onGoing={() => handleRsvpAction(run.id, "going")}
          onMaybe={() => handleRsvpAction(run.id, "maybe")}
          onCancel={() => handleRsvpAction(run.id, "cancel")}
        />

        <View
          style={{
            flexDirection: "row",
            gap: 8,
            marginTop: 8,
          }}
        >
          <OutlineButton
            label="Share"
            onPress={() => {
              void handleShare(run);
            }}
          />
          <OutlineButton
            label="View Run"
            onPress={() =>
              router.push({
                pathname: "/run/[id]",
                params: { id: run.id },
              })
            }
          />
        </View>
      </View>
    );
  };

  const handleShare = async (run: LiveRun) => {
    if (!court) {
      return;
    }
    await shareRun(run.id, court.name, run.time);
  };

  const handleImHere = () => {
    if (!court) {
      return;
    }
    router.push({
      pathname: "/check-in/[courtId]",
      params: {
        courtId: court.id,
        ...(hasUserCoords
          ? {
              latitude: String(userLat),
              longitude: String(userLon),
            }
          : {}),
      },
    });
  };

  const handleStartRun = () => {
    if (!court) {
      return;
    }
    requireAuth(() => {
      router.push({
        pathname: "/create-run",
        params: {
          courtId: court.id,
          ...(hasUserCoords
            ? {
                latitude: String(userLat),
                longitude: String(userLon),
              }
            : {}),
        },
      });
    });
  };

  if (!idStr) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
        }}
      >
        <ScreenBackButton />
        <Text style={{ ...RunItTypography.titleSm, color: RunItColors.text }}>
          Court not found
        </Text>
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
          padding: 24,
        }}
      >
        <Text style={{ fontSize: 32, marginBottom: RunItSpacing.md }}>🏀</Text>
        <Text style={RunItTypography.body}>Loading court…</Text>
      </View>
    );
  }

  if (!court) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
        }}
      >
        <ScreenBackButton />
        <Text style={{ ...RunItTypography.titleSm, color: RunItColors.text }}>
          Court not found
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: RunItColors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 20) + 100,
        }}
      >
        <View style={{ paddingHorizontal: RunItSpacing.xl, paddingTop: insets.top + RunItSpacing.lg }}>
          <ScreenBackButton />
        </View>

        <View style={{ marginTop: RunItSpacing.sm }}>
          <CourtHeroImage court={court} height={260} rounded={false} />
        </View>

        <View style={{ paddingHorizontal: RunItSpacing.xl, marginTop: RunItSpacing.lg }}>
          <Text style={{ ...RunItTypography.title, letterSpacing: -0.5 }}>
            {court.name}
          </Text>

          <CopyAddress
            address={court.address}
            variant="light"
            showUnavailable
            label="Address"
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
            <RunItBadge label={court.type} variant="type" onLight />
            {distanceMiles != null ? (
              <RunItBadge
                label={`${distanceMiles.toFixed(1)} mi away`}
                variant="type"
                onLight
              />
            ) : null}
          </View>

          <View style={{ ...runItCard(), marginTop: RunItSpacing.lg }}>
            <RunActivityMeter
              goingCount={totalGoing}
              maybeCount={totalMaybe}
              onDark={false}
            />
          </View>
        </View>

        <View style={{ paddingHorizontal: RunItSpacing.xl }}>
        <Text
          style={{
            ...RunItTypography.titleSm,
            fontSize: 20,
            marginTop: RunItSpacing.xxl,
          }}
        >
          Runs at this court
        </Text>
        <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.xs }}>
          RSVP to let others know you&apos;re pulling up.
        </Text>

        <View style={{ marginTop: RunItSpacing.lg, gap: RunItSpacing.md }}>
          {runs.length === 0 ? (
            <View style={runItCard()}>
              <Text style={{ fontSize: 28, marginBottom: RunItSpacing.sm }}>🏀</Text>
              <Text style={{ color: RunItColors.text, fontWeight: "700", fontSize: 16 }}>
                No runs yet. Be the first to start one.
              </Text>
              <Pressable
                onPress={handleStartRun}
                style={({ pressed }) => ({
                  ...runItPrimaryButton(pressed),
                  marginTop: RunItSpacing.lg,
                })}
              >
                <Text style={RunItTypography.button}>Start a Run</Text>
              </Pressable>
            </View>
          ) : null}

          {activeRuns.length > 0 ? (
            <>
              <Text
                style={{
                  color: RunItColors.accent,
                  fontSize: 13,
                  fontWeight: "800",
                  letterSpacing: 0.8,
                  textTransform: "uppercase",
                }}
              >
                🔥 Active now
              </Text>
              {activeRuns.map((run) => renderRunCard(run))}
            </>
          ) : null}

          {upcomingRuns.length > 0 ? (
            <>
              <Text
                style={{
                  ...RunItTypography.label,
                  marginTop: activeRuns.length > 0 ? RunItSpacing.sm : 0,
                }}
              >
                Upcoming
              </Text>
              {upcomingRuns.map((run) => renderRunCard(run))}
            </>
          ) : null}
        </View>
        </View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: RunItSpacing.xl,
          paddingBottom: Math.max(insets.bottom, RunItSpacing.lg),
          paddingTop: RunItSpacing.md,
          borderTopWidth: 1,
          borderTopColor: RunItColors.border,
          backgroundColor: RunItColors.background,
          gap: RunItSpacing.sm,
        }}
      >
        <Pressable
          onPress={handleImHere}
          style={({ pressed }) => runItSecondaryButton(pressed)}
        >
          <Text style={RunItTypography.buttonSm}>I&apos;m Here</Text>
        </Pressable>
        <Pressable
          onPress={handleStartRun}
          style={({ pressed }) => runItPrimaryButton(pressed)}
        >
          <Text style={RunItTypography.button}>Post a Run</Text>
        </Pressable>
      </View>
    </View>
  );
}
