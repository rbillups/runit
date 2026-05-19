import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  discoverCourts,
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
  const { latitude, longitude, locationLabel } = useLocalSearchParams<{
    latitude?: string;
    longitude?: string;
    locationLabel?: string;
    manualLocation?: string;
  }>();
  const locationLabelStr =
    typeof locationLabel === "string"
      ? locationLabel
      : Array.isArray(locationLabel)
        ? locationLabel[0]
        : undefined;
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16) + 72;
  const [courts, setCourts] = useState<NearbyCourtRow[]>([]);
  const [sortCenter, setSortCenter] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const isFirstFocus = useRef(true);

  const refreshNearbyCourts = useCallback(async () => {
    const parsedLat = Number(latitude);
    const parsedLon = Number(longitude);
    const hasUserCoords =
      Number.isFinite(parsedLat) && Number.isFinite(parsedLon);
    const refLat = hasUserCoords ? parsedLat : 40.7128;
    const refLon = hasUserCoords ? parsedLon : -74.006;
    setSortCenter({ lat: refLat, lon: refLon });

    const base = await discoverCourts(refLat, refLon);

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
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        await refreshNearbyCourts();
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshNearbyCourts]);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      void refreshNearbyCourts();
    }, [refreshNearbyCourts])
  );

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

      {item.address ? (
        <Text
          style={{ color: "#9CA3AF", fontSize: 13, marginTop: 6 }}
          numberOfLines={2}
        >
          {item.address}
        </Text>
      ) : null}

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

  const listEmpty = loading ? (
    <View style={{ alignItems: "center", paddingVertical: 48 }}>
      <ActivityIndicator color="#F97316" size="large" />
      <Text style={{ color: "#9CA3AF", marginTop: 16, fontSize: 15 }}>
        Finding courts near you…
      </Text>
    </View>
  ) : (
    <View style={{ paddingVertical: 32, alignItems: "center" }}>
      <Text
        style={{
          color: "#9CA3AF",
          fontSize: 16,
          textAlign: "center",
          lineHeight: 22,
        }}
      >
        No courts found nearby yet
      </Text>
      <Pressable
        onPress={() => {}}
        style={({ pressed }) => ({
          marginTop: 20,
          backgroundColor: pressed ? "#EA580C" : "#F97316",
          paddingVertical: 14,
          paddingHorizontal: 24,
          borderRadius: 12,
        })}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
          Add a Court
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0B" }}>
      <FlatList
        data={courts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListEmptyComponent={listEmpty}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: insets.top + 16,
          paddingBottom: bottomPad,
        }}
        ListHeaderComponent={
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 28,
                fontWeight: "700",
              }}
            >
              Nearby Courts
            </Text>
            {locationLabelStr ? (
              <Text
                style={{
                  color: "#9CA3AF",
                  fontSize: 14,
                  marginTop: 8,
                  lineHeight: 20,
                }}
              >
                Showing courts near{" "}
                <Text style={{ color: "#F97316", fontWeight: "600" }}>
                  {locationLabelStr}
                </Text>
              </Text>
            ) : null}
          </View>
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
