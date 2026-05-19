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
          backgroundColor: "#0B0B0B",
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "700" }}>
          Run not found
        </Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#0B0B0B",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator color="#F97316" size="large" />
      </View>
    );
  }

  if (!run) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#0B0B0B",
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "700" }}>
          Run not found
        </Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: "#F97316", fontSize: 16, fontWeight: "600" }}>
            Go back
          </Text>
        </Pressable>
      </View>
    );
  }

  const runPhase = getRunStatusPhase(run.startsAt);
  const runEnded = !isRunVisible(run.startsAt);
  const statusLabel = getRunStatusLabel(run.startsAt);

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0B" }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 16,
          paddingBottom: Math.max(insets.bottom, 20) + 24,
        }}
      >
        <ScreenBackButton />

        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 26,
            fontWeight: "700",
            marginTop: 4,
          }}
        >
          Run
        </Text>

        <View
          style={{
            marginTop: 20,
            padding: 16,
            backgroundColor: "#171717",
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#27272A",
          }}
        >
          <Text style={{ color: "#9CA3AF", fontSize: 13 }}>Court</Text>
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 18,
              fontWeight: "700",
              marginTop: 4,
            }}
          >
            {run.court?.name ?? "Unknown court"}
          </Text>

          <Text style={{ color: "#9CA3AF", fontSize: 13, marginTop: 14 }}>
            Time
          </Text>
          <Text
            style={{
              color: "#F97316",
              fontSize: 16,
              fontWeight: "600",
              marginTop: 4,
            }}
          >
            {run.time}
          </Text>
          <Text
            style={{
              color:
                runPhase === "live" || runPhase === "likely-active"
                  ? "#F97316"
                  : "#9CA3AF",
              fontSize: 14,
              marginTop: 6,
              fontWeight:
                runPhase === "live" || runPhase === "likely-active"
                  ? "600"
                  : "400",
            }}
          >
            {statusLabel}
          </Text>

          <Text style={{ color: "#9CA3AF", fontSize: 13, marginTop: 14 }}>
            Players RSVPed
          </Text>
          <Text
            style={{
              color: "#F3F4F6",
              fontSize: 16,
              fontWeight: "600",
              marginTop: 4,
            }}
          >
            {run.players}
          </Text>
        </View>

        <View
          style={{
            marginTop: 16,
            padding: 16,
            backgroundColor: "#171717",
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#27272A",
          }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
            Who&apos;s Going
          </Text>
          <RunAttendees attendees={run.attendees} />
        </View>

        <View style={{ marginTop: 16, gap: 10 }}>
          {runEnded ? (
            <Text
              style={{
                color: "#9CA3AF",
                fontSize: 15,
                textAlign: "center",
                marginBottom: 4,
              }}
            >
              This run has ended.
            </Text>
          ) : null}

          <Pressable
            onPress={handleRsvp}
            disabled={rsvpBusy || runEnded}
            style={({ pressed }) => ({
              backgroundColor:
                rsvpBusy || runEnded
                  ? "#3F3F46"
                  : pressed
                    ? "#EA580C"
                    : "#F97316",
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: "center",
            })}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
              {rsvpBusy ? "RSVP'ing…" : "RSVP"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleShare()}
            style={({ pressed }) => ({
              backgroundColor: pressed ? "#262626" : "#171717",
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#3F3F46",
            })}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}>
              Share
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
              style={({ pressed }) => ({
                backgroundColor: pressed ? "#262626" : "#171717",
                paddingVertical: 14,
                borderRadius: 12,
                alignItems: "center",
                borderWidth: 1,
                borderColor: "#3F3F46",
              })}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}>
                View Court
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
