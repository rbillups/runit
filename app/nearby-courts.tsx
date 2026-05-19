import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  Text,
  TextInput,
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
import { ScreenBackButton } from "@/components/screen-back-button";
import { getCourtRunSummaryLabel } from "@/utils/run-visibility";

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

function matchesCourtSearch(court: NearbyCourtRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) {
    return true;
  }
  const haystack = [court.name, court.address, court.type]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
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
  const bottomPad = Math.max(insets.bottom, 16) + 24;
  const [courts, setCourts] = useState<NearbyCourtRow[]>([]);
  const [sortCenter, setSortCenter] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const isFirstFocus = useRef(true);

  const trimmedSearch = searchQuery.trim();
  const filteredCourts = useMemo(() => {
    if (!trimmedSearch) {
      return courts;
    }
    return courts.filter((court) => matchesCourtSearch(court, trimmedSearch));
  }, [courts, trimmedSearch]);

  const showSearchEmpty =
    !loading && courts.length > 0 && trimmedSearch.length > 0 && filteredCourts.length === 0;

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
        const nextRunTime = getCourtRunSummaryLabel(runs);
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
          {item.nextRunTime === "Live now" ||
          item.nextRunTime === "Likely active" ? null : (
            <>Next run · </>
          )}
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
  ) : courts.length === 0 ? (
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
    </View>
  ) : (
    <View style={{ paddingVertical: 32, paddingHorizontal: 8, alignItems: "center" }}>
      <Text
        style={{
          color: "#FFFFFF",
          fontSize: 17,
          fontWeight: "600",
          textAlign: "center",
        }}
      >
        No matching courts
      </Text>
      <Text
        style={{
          color: "#9CA3AF",
          fontSize: 15,
          textAlign: "center",
          lineHeight: 22,
          marginTop: 8,
        }}
      >
        Nothing matches "{trimmedSearch}". Try another name or address.
      </Text>
      <Pressable
        onPress={() => setSearchQuery("")}
        style={({ pressed }) => ({
          marginTop: 16,
          paddingVertical: 10,
          paddingHorizontal: 16,
          borderRadius: 10,
          backgroundColor: pressed ? "#262626" : "#171717",
          borderWidth: 1,
          borderColor: "#3F3F46",
        })}
      >
        <Text style={{ color: "#F97316", fontSize: 14, fontWeight: "600" }}>
          Clear search
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0B" }}>
      <FlatList
        data={filteredCourts}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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
            <ScreenBackButton />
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
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search courts by name or address"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={{
                marginTop: 16,
                backgroundColor: "#171717",
                borderWidth: 1,
                borderColor: showSearchEmpty ? "#EA580C" : "#27272A",
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: "#FFFFFF",
                fontSize: 16,
              }}
            />
            {showSearchEmpty ? (
              <View
                style={{
                  marginTop: 12,
                  padding: 14,
                  backgroundColor: "#171717",
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: "#27272A",
                }}
              >
                <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "600" }}>
                  No matching courts
                </Text>
                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 14,
                    marginTop: 6,
                    lineHeight: 20,
                  }}
                >
                  Nothing matches "{trimmedSearch}". Try a different name or
                  address.
                </Text>
                <Pressable
                  onPress={() => setSearchQuery("")}
                  style={{ marginTop: 12, alignSelf: "flex-start" }}
                >
                  <Text style={{ color: "#F97316", fontSize: 14, fontWeight: "600" }}>
                    Clear search
                  </Text>
                </Pressable>
              </View>
            ) : null}
            {!loading && courts.length > 0 && trimmedSearch.length === 0 ? (
              <Text style={{ color: "#6B7280", fontSize: 13, marginTop: 8 }}>
                {courts.length} court{courts.length === 1 ? "" : "s"} nearby
              </Text>
            ) : null}
          </View>
        }
      />
    </View>
  );
}
