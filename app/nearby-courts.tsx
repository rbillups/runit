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
  CourtEventCard,
  type CourtEventCardData,
} from "@/components/court-event-card";
import { ScreenBackButton } from "@/components/screen-back-button";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItPrimaryButton,
  runItSearchInput,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import {
  discoverCourts,
  getRunsForCourt,
  subscribeToRsvps,
  subscribeToRuns,
} from "@/services/live-runs";
import { getDistanceMiles } from "@/utils/distance";
import { getCourtRunSummaryLabel, partitionVisibleRuns } from "@/utils/run-visibility";

function sortByDistance(a: CourtEventCardData, b: CourtEventCardData): number {
  const da = Number.isFinite(a.distanceMiles)
    ? a.distanceMiles
    : Number.POSITIVE_INFINITY;
  const db = Number.isFinite(b.distanceMiles)
    ? b.distanceMiles
    : Number.POSITIVE_INFINITY;
  return da - db;
}

function matchesCourtSearch(court: CourtEventCardData, query: string): boolean {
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
  const [courts, setCourts] = useState<CourtEventCardData[]>([]);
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

    const enriched: CourtEventCardData[] = await Promise.all(
      base.map(async (court) => {
        const runs = await getRunsForCourt(court.id);
        const playersGoing = runs.reduce((sum, run) => sum + run.goingCount, 0);
        const maybeGoing = runs.reduce((sum, run) => sum + run.maybeCount, 0);
        const nextRunTime = getCourtRunSummaryLabel(runs);
        const { upcoming, active } = partitionVisibleRuns(runs);
        const primaryRun = active[0] ?? upcoming[0] ?? null;
        return {
          ...court,
          playersGoing,
          maybeGoing,
          nextRunTime,
          primaryRunId: primaryRun?.id ?? null,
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

  const sortLat = sortCenter?.lat ?? 40.7128;
  const sortLon = sortCenter?.lon ?? -74.006;

  const renderItem: ListRenderItem<CourtEventCardData> = ({ item }) => (
    <CourtEventCard court={item} sortLat={sortLat} sortLon={sortLon} />
  );

  const listEmpty = loading ? (
    <View style={{ alignItems: "center", paddingVertical: 56 }}>
      <ActivityIndicator color={RunItColors.accent} size="large" />
      <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.lg }}>
        Finding courts near you…
      </Text>
    </View>
  ) : courts.length === 0 ? (
    <View style={{ paddingVertical: 40, alignItems: "center", paddingHorizontal: 12 }}>
      <Text style={{ ...RunItTypography.titleSm, textAlign: "center" }}>
        No courts found. Try another location.
      </Text>
      <Pressable
        onPress={() => router.push("/manual-location")}
        style={({ pressed }) => ({
          ...runItPrimaryButton(pressed),
          marginTop: RunItSpacing.xl,
          paddingHorizontal: RunItSpacing.xl,
        })}
      >
        <Text style={RunItTypography.button}>Enter City Manually</Text>
      </Pressable>
    </View>
  ) : (
    <View style={{ paddingVertical: 32, paddingHorizontal: 8, alignItems: "center" }}>
      <Text style={{ ...RunItTypography.titleSm, textAlign: "center" }}>
        No matching courts
      </Text>
      <Text
        style={{
          ...RunItTypography.body,
          textAlign: "center",
          marginTop: RunItSpacing.sm,
        }}
      >
        Nothing matches &quot;{trimmedSearch}&quot;. Try another name or address.
      </Text>
      <Pressable
        onPress={() => setSearchQuery("")}
        style={({ pressed }) => ({
          ...runItSecondaryButton(pressed),
          marginTop: RunItSpacing.lg,
          paddingHorizontal: RunItSpacing.xl,
        })}
      >
        <Text style={RunItTypography.link}>Clear search</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: RunItColors.background }}>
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
          paddingHorizontal: RunItSpacing.lg,
          paddingTop: insets.top + RunItSpacing.lg,
          paddingBottom: bottomPad,
        }}
        ListHeaderComponent={
          <View style={{ marginBottom: RunItSpacing.lg }}>
            <ScreenBackButton />
            <Text
              style={{
                ...RunItTypography.brandSm,
                marginTop: RunItSpacing.sm,
              }}
            >
              UP Next
            </Text>
            <Text style={{ ...RunItTypography.label, marginTop: RunItSpacing.lg }}>
              This Week Near Me
            </Text>
            {locationLabelStr ? (
              <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.xs }}>
                Near {locationLabelStr}
              </Text>
            ) : null}
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search courts"
              placeholderTextColor={RunItColors.textDim}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={runItSearchInput(showSearchEmpty)}
            />
            {showSearchEmpty ? (
              <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.sm }}>
                No results for &quot;{trimmedSearch}&quot;
              </Text>
            ) : null}
            {!loading && courts.length > 0 && trimmedSearch.length === 0 ? (
              <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.sm }}>
                {courts.length} court{courts.length === 1 ? "" : "s"} nearby
              </Text>
            ) : null}
          </View>
        }
      />
    </View>
  );
}
