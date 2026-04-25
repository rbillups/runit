import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COURTS } from "@/data/courts";
import { getDistanceMiles } from "@/utils/distance";
import { getRunsForCourt, rsvpToRun, subscribe, type Run } from "@/services/runs-store";

function Row({
  label,
  value,
  valueAccent,
  first,
}: {
  label: string;
  value: string;
  valueAccent?: boolean;
  first?: boolean;
}) {
  return (
    <View style={{ marginTop: first ? 0 : 12 }}>
      <Text style={{ color: "#9CA3AF", fontSize: 13 }}>{label}</Text>
      <Text
        style={{
          color: valueAccent ? "#F97316" : "#F3F4F6",
          fontSize: 16,
          fontWeight: "600",
          marginTop: 4,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

export default function CourtDetailScreen() {
  const router = useRouter();
  const { id, latitude, longitude } = useLocalSearchParams<{
    id: string;
    latitude?: string;
    longitude?: string;
  }>();
  const insets = useSafeAreaInsets();
  const idStr =
    typeof id === "string" ? id : Array.isArray(id) ? id[0] : undefined;
  const court = useMemo(
    () => COURTS.find((item) => item.id === idStr) ?? null,
    [idStr]
  );
  const [runs, setRuns] = useState<Run[]>([]);

  const userLat = Number(latitude);
  const userLon = Number(longitude);
  const hasUserCoords = Number.isFinite(userLat) && Number.isFinite(userLon);
  const distanceMiles =
    court && hasUserCoords
      ? getDistanceMiles(userLat, userLon, court.latitude, court.longitude)
      : null;

  useEffect(() => {
    if (!idStr) {
      setRuns([]);
      return;
    }

    const refreshRuns = () => {
      setRuns(getRunsForCourt(idStr));
    };

    refreshRuns();
    const unsubscribe = subscribe(refreshRuns);
    return unsubscribe;
  }, [idStr]);

  if (!court) {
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
          Court not found
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0B" }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 16,
          paddingBottom: Math.max(insets.bottom, 20) + 24,
        }}
      >
        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 24,
            fontWeight: "700",
          }}
        >
          Court detail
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
          <Row first label="Court name" value={court.name} />
          <Row label="Type" value={court.type} />
          {distanceMiles != null ? (
            <Row label="Distance" value={`${distanceMiles.toFixed(1)} mi`} />
          ) : null}
        </View>

        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 18,
            fontWeight: "700",
            marginTop: 28,
          }}
        >
          Runs
        </Text>

        <View style={{ marginTop: 14, gap: 10 }}>
          {runs.length === 0 ? (
            <Text style={{ color: "#9CA3AF", fontSize: 14 }}>
              No runs posted yet. Start one.
            </Text>
          ) : null}

          {runs.map((run) => (
            <View
              key={run.id}
              style={{
                backgroundColor: "#171717",
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "#27272A",
                paddingVertical: 10,
                paddingHorizontal: 12,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
                  {run.time}
                </Text>
                <Text style={{ color: "#D1D5DB", fontSize: 14 }}>
                  Players: {run.players}
                </Text>
              </View>

              <Pressable
                onPress={() => rsvpToRun(run.id)}
                style={({ pressed }) => ({
                  marginTop: 10,
                  backgroundColor: pressed ? "#EA580C" : "#F97316",
                  paddingVertical: 10,
                  borderRadius: 10,
                  alignItems: "center",
                })}
              >
                <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "700" }}>
                  RSVP
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 20,
          paddingBottom: Math.max(insets.bottom, 16),
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: "#27272A",
          backgroundColor: "#0B0B0B",
          gap: 10,
        }}
      >
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/create-run",
              params: { courtId: court.id },
            })
          }
          style={({ pressed }) => ({
            backgroundColor: pressed ? "#EA580C" : "#F97316",
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: "center",
          })}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
            Start a Run
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
