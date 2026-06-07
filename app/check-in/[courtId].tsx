import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { CopyAddress } from "@/components/copy-address";
import { CourtHeroImage } from "@/components/court-hero-image";
import { RunItBadge } from "@/components/run-it-badge";
import { RunRsvpActions } from "@/components/run-rsvp-actions";
import { ScreenBackButton } from "@/components/screen-back-button";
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
import {
  getRunStatusLabel,
  getRunStatusPhase,
  partitionVisibleRuns,
} from "@/utils/run-visibility";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItCard,
  runItCardActive,
  runItPrimaryButton,
  runItSecondaryButton,
} from "@/constants/runItTheme";

function normalizeParam(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    return value[0];
  }
  return undefined;
}

export default function CheckInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, requireAuth, refreshProfile } = useAuth();
  const { courtId, latitude, longitude } = useLocalSearchParams<{
    courtId?: string | string[];
    latitude?: string;
    longitude?: string;
  }>();

  const courtIdStr = normalizeParam(courtId);
  const userLat = Number(latitude);
  const userLon = Number(longitude);
  const hasUserCoords = Number.isFinite(userLat) && Number.isFinite(userLon);

  const [court, setCourt] = useState<LiveCourt | null>(null);
  const [runs, setRuns] = useState<LiveRun[]>([]);
  const [ready, setReady] = useState(false);
  const [rsvpRunId, setRsvpRunId] = useState<string | null>(null);

  const refreshCourt = useCallback(async () => {
    if (!courtIdStr) {
      setCourt(null);
      return;
    }
    const courts = await getCourts();
    setCourt(courts.find((c) => c.id === courtIdStr) ?? null);
  }, [courtIdStr]);

  const refreshRuns = useCallback(async () => {
    if (!courtIdStr) {
      setRuns([]);
      return;
    }
    const list = await getRunsForCourt(courtIdStr);
    setRuns(list);
  }, [courtIdStr]);

  const refreshAll = useCallback(async () => {
    try {
      await Promise.all([refreshCourt(), refreshRuns()]);
    } finally {
      setReady(true);
    }
  }, [refreshCourt, refreshRuns]);

  useEffect(() => {
    setReady(false);
  }, [courtIdStr]);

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

  const { upcoming: upcomingRuns, active: activeRuns } = partitionVisibleRuns(runs);
  const visibleRuns = useMemo(
    () => [...activeRuns, ...upcomingRuns],
    [activeRuns, upcomingRuns]
  );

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

  const handleStartRun = () => {
    if (!courtIdStr) {
      return;
    }
    requireAuth(() => {
      router.push({
        pathname: "/create-run",
        params: {
          courtId: courtIdStr,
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

        <Text
          style={{
            color: RunItColors.textMuted,
            fontSize: 14,
            marginTop: RunItSpacing.sm,
          }}
        >
          {formatRsvpCounts(run.goingCount, run.maybeCount)}
        </Text>

        <RunRsvpActions
          disabled={false}
          busy={rsvpBusy}
          userRsvpStatus={userRsvpStatus}
          onGoing={() => handleRsvpAction(run.id, "going")}
          onMaybe={() => handleRsvpAction(run.id, "maybe")}
          onCancel={() => handleRsvpAction(run.id, "cancel")}
        />

        <Pressable
          onPress={() =>
            router.push({
              pathname: "/run/[id]",
              params: { id: run.id },
            })
          }
          style={({ pressed }) => ({
            ...runItSecondaryButton(pressed),
            marginTop: RunItSpacing.sm,
            paddingVertical: 10,
          })}
        >
          <Text style={RunItTypography.buttonSm}>View Run</Text>
        </Pressable>
      </View>
    );
  };

  if (!courtIdStr) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          paddingTop: insets.top + RunItSpacing.lg,
          paddingHorizontal: RunItSpacing.xl,
        }}
      >
        <ScreenBackButton />
        <Text style={RunItTypography.titleSm}>Venue not found</Text>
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

  if (!court) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          paddingTop: insets.top + RunItSpacing.lg,
          paddingHorizontal: RunItSpacing.xl,
        }}
      >
        <ScreenBackButton />
        <Text style={RunItTypography.titleSm}>Venue not found</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: RunItColors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, RunItSpacing.lg) + RunItSpacing.xxl,
        }}
      >
        <View
          style={{
            paddingHorizontal: RunItSpacing.xl,
            paddingTop: insets.top + RunItSpacing.lg,
          }}
        >
          <ScreenBackButton />
          <Text style={{ ...RunItTypography.brandSm, marginTop: RunItSpacing.sm }}>
            UP Next
          </Text>
          <Text style={{ ...RunItTypography.title, marginTop: RunItSpacing.xs }}>
            You&apos;re Here!
          </Text>
          <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.sm }}>
            Checking in helps others know you&apos;re ready to hoop.
          </Text>
        </View>

        <View style={{ marginTop: RunItSpacing.lg }}>
          <CourtHeroImage court={court} height={220} rounded={false} />
        </View>

        <View style={{ paddingHorizontal: RunItSpacing.xl, marginTop: RunItSpacing.lg }}>
          <Text style={{ ...RunItTypography.titleSm, fontSize: 20 }}>{court.name}</Text>

          <CopyAddress
            address={court.address}
            variant="light"
            showUnavailable
            label="Address"
            buttonLabel="Copy Address"
          />

          <Text
            style={{
              ...RunItTypography.titleSm,
              fontSize: 18,
              marginTop: RunItSpacing.xxl,
            }}
          >
            Runs at this venue
          </Text>
          <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.xs }}>
            Join a run or start something new.
          </Text>

          <View style={{ marginTop: RunItSpacing.lg, gap: RunItSpacing.md }}>
            {visibleRuns.length === 0 ? (
              <View style={runItCard()}>
                <Text style={{ fontSize: 28, marginBottom: RunItSpacing.sm }}>🏀</Text>
                <Text
                  style={{
                    color: RunItColors.text,
                    fontWeight: "700",
                    fontSize: 16,
                  }}
                >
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
            ) : (
              visibleRuns.map((run) => renderRunCard(run))
            )}
          </View>

          <Text
            style={{
              ...RunItTypography.titleSm,
              fontSize: 18,
              marginTop: RunItSpacing.xxl,
            }}
          >
            Start something
          </Text>
          <Pressable
            onPress={handleStartRun}
            style={({ pressed }) => ({
              ...runItPrimaryButton(pressed),
              marginTop: RunItSpacing.lg,
            })}
          >
            <Text style={RunItTypography.button}>Start a New Run</Text>
          </Pressable>

          <Text
            style={{
              ...RunItTypography.caption,
              marginTop: RunItSpacing.xxxl,
              textAlign: "center",
            }}
          >
            Physical court queues are coming soon.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
