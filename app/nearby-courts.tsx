import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  ListRenderItem,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getCourts,
  getRunsForCourt,
  subscribeToRsvps,
  subscribeToRuns,
  type LiveCourt,
} from "@/services/live-runs";
import { getDistanceMiles } from "@/utils/distance";

type NearbyCourtRow = LiveCourt & {
  playersGoing: number;
  nextRunTime: string | null;
  distanceMiles: number;
};

function sortByDistance(a: NearbyCourtRow, b: NearbyCourtRow): number {
  const da = Number.isFinite(a.distanceMiles)
    ? a.distanceMiles
    : Number.POSITIVE_INFINITY;
  const db = Number.isFinite(b.distanceMiles)
    ? b.distanceMiles
    : Number.POSITIVE_INFINITY;
  return da - db;
}

export default function NearbyCourtsScreen() {
  const router = useRouter();
  const { latitude, longitude } = useLocalSearchParams<{
    latitude?: string;
    longitude?: string;
  }>();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16) + 72;
  const [courts, setCourts] = useState<NearbyCourtRow[]>([]);
  const [sortCenter, setSortCenter] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refreshNearbyCourts = useCallback(async () => {
    const base = await getCourts();
    const parsedLat = Number(latitude);
    const parsedLon = Number(longitude);
    const hasUserCoords =
      Number.isFinite(parsedLat) && Number.isFinite(parsedLon);
    const refLat = hasUserCoords
      ? parsedLat
      : (base[0]?.latitude ?? 40.7128);
    const refLon = hasUserCoords
      ? parsedLon
      : (base[0]?.longitude ?? -74.006);
    setSortCenter({ lat: refLat, lon: refLon });

    const enriched: NearbyCourtRow[] = await Promise.all(
      base.map(async (court) => {
        const runs = await getRunsForCourt(court.id);
        const playersGoing = runs.reduce((sum, run) => sum + run.players, 0);
        const nextRunTime = runs[0]?.time ?? null;
        return {
          ...court,
          playersGoing,
          nextRunTime,
          distanceMiles: getDistanceMiles(
            refLat,
            refLon,
            court.latitude,
            court.longitude
          ),
        };
      })
    );

    enriched.sort(sortByDistance);
    setCourts(enriched);
  }, [latitude, longitude]);

  useEffect(() => {
    void refreshNearbyCourts();
  }, [refreshNearbyCourts]);

  useEffect(() => {
    const unsubRuns = subscribeToRuns(() => {
      void refreshNearbyCourts();
    });
    const unsubRsvps = subscribeToRsvps(() => {
      void refreshNearbyCourts();
    });
    return () => {
      unsubRuns();
      unsubRsvps();
    };
  }, [refreshNearbyCourts]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshNearbyCourts();
    } finally {
      setRefreshing(false);
    }
  };

  const renderItem: ListRenderItem<NearbyCourtRow> = ({ item }) => (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/court/[id]",
          params: {
            id: item.id,
            latitude: String(sortCenter?.lat ?? item.latitude),
            longitude: String(sortCenter?.lon ?? item.longitude),
          },
        })
      }
      style={({ pressed }) => ({
        backgroundColor: pressed ? "#222222" : "#171717",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#27272A",
        padding: 16,
        marginBottom: 12,
      })}
    >
      <Text
        style={{
          color: "#FFFFFF",
          fontSize: 18,
          fontWeight: "700",
        }}
      >
        {item.name}
      </Text>

      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 10 }}>
        Distance ·{" "}
        <Text style={{ color: "#E5E7EB", fontWeight: "600" }}>
          {item.distanceMiles.toFixed(1)} mi
        </Text>
      </Text>

      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6 }}>
        Setting ·{" "}
        <Text style={{ color: "#E5E7EB", fontWeight: "600" }}>
          {item.type}
        </Text>
      </Text>

      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6 }}>
        Players going ·{" "}
        <Text style={{ color: "#E5E7EB", fontWeight: "600" }}>
          {item.playersGoing}
        </Text>
      </Text>

      {item.nextRunTime ? (
        <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6 }}>
          Next run ·{" "}
          <Text style={{ color: "#F97316", fontWeight: "600" }}>
            {item.nextRunTime}
          </Text>
        </Text>
      ) : (
        <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6 }}>
          No active runs yet
        </Text>
      )}
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0B" }}>
      <FlatList
        data={courts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 16,
          paddingBottom: bottomPad,
        }}
        ListHeaderComponent={
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 28,
              fontWeight: "700",
              marginBottom: 20,
            }}
          >
            Nearby Courts
          </Text>
        }
      />

      <View
        style={{
          position: "absolute",
          left: 20,
          right: 20,
          bottom: Math.max(insets.bottom, 16),
        }}
        pointerEvents="box-none"
      >
        <Pressable
          onPress={() => {}}
          style={({ pressed }) => ({
            backgroundColor: pressed ? "#EA580C" : "#F97316",
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: "center",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 6,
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
