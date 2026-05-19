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
import { RunItBadge } from "@/components/run-it-badge";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  getCourtListBadgeVariant,
  runItCard,
  runItSearchInput,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import {
  discoverCourts,
  getRunsForCourt,
  subscribeToRsvps,
  subscribeToRuns,
  type LiveCourt,
} from "@/services/live-runs";
import { getDistanceMiles } from "@/utils/distance";
import { ScreenBackButton } from "@/components/screen-back-button";
import { formatRsvpCounts } from "@/services/live-runs";
import { getCourtRunSummaryLabel } from "@/utils/run-visibility";

type NearbyCourtRow = LiveCourt & {
  playersGoing: number;
  maybeGoing: number;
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

function getRunStatusLabel(nextRunTime: string | null): string {
  if (!nextRunTime) {
    return "No runs yet";
  }
  return nextRunTime;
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
        const playersGoing = runs.reduce((sum, run) => sum + run.goingCount, 0);
        const maybeGoing = runs.reduce((sum, run) => sum + run.maybeCount, 0);
        const nextRunTime = getCourtRunSummaryLabel(runs);
        return {
          ...court,
          playersGoing,
          maybeGoing,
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

  const renderItem: ListRenderItem<NearbyCourtRow> = ({ item }) => {
    const statusVariant = getCourtListBadgeVariant(item.nextRunTime);
    const isHot =
      item.nextRunTime === "Live now" || item.nextRunTime === "Likely active";

    return (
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
          ...runItCard({
            marginBottom: RunItSpacing.md,
            borderColor: isHot ? RunItColors.accentBorder : RunItColors.borderSubtle,
            backgroundColor: pressed ? RunItColors.cardPressed : RunItColors.cardElevated,
          }),
        })}
      >
        <Text
          style={{
            color: RunItColors.text,
            fontSize: 19,
            fontWeight: "800",
            letterSpacing: -0.3,
          }}
        >
          {item.name}
        </Text>

        {item.address ? (
          <Text
            style={{ color: RunItColors.textMuted, fontSize: 13, marginTop: 6, lineHeight: 18 }}
            numberOfLines={2}
          >
            {item.address}
          </Text>
        ) : null}

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: RunItSpacing.sm,
            marginTop: RunItSpacing.md,
          }}
        >
          <RunItBadge
            label={`${item.distanceMiles.toFixed(1)} mi`}
            variant="type"
          />
          <RunItBadge label={item.type} variant="type" />
          <RunItBadge
            label={getRunStatusLabel(item.nextRunTime)}
            variant={statusVariant}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginTop: RunItSpacing.md,
            paddingTop: RunItSpacing.md,
            borderTopWidth: 1,
            borderTopColor: RunItColors.border,
          }}
        >
          <Text style={{ color: RunItColors.textMuted, fontSize: 14 }}>
            {item.playersGoing > 0 || item.maybeGoing > 0
              ? formatRsvpCounts(item.playersGoing, item.maybeGoing)
              : "No RSVPs yet"}
          </Text>
        </View>
      </Pressable>
    );
  };

  const listEmpty = loading ? (
    <View style={{ alignItems: "center", paddingVertical: 56 }}>
      <Text style={{ fontSize: 36, marginBottom: RunItSpacing.md }}>🏀</Text>
      <ActivityIndicator color={RunItColors.accent} size="large" />
      <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.lg }}>
        Finding courts near you…
      </Text>
    </View>
  ) : courts.length === 0 ? (
    <View style={{ paddingVertical: 40, alignItems: "center", paddingHorizontal: 12 }}>
      <Text style={{ fontSize: 40, marginBottom: RunItSpacing.md }}>🏟️</Text>
      <Text style={{ ...RunItTypography.titleSm, textAlign: "center" }}>
        No courts found yet
      </Text>
      <Text
        style={{
          ...RunItTypography.body,
          marginTop: RunItSpacing.sm,
          textAlign: "center",
        }}
      >
        Try another city or check back later as more courts are added.
      </Text>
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
          paddingHorizontal: RunItSpacing.xl,
          paddingTop: insets.top + RunItSpacing.lg,
          paddingBottom: bottomPad,
        }}
        ListHeaderComponent={
          <View style={{ marginBottom: RunItSpacing.xl }}>
            <ScreenBackButton />
            <Text style={{ ...RunItTypography.title, marginTop: RunItSpacing.xs }}>
              Nearby Courts
            </Text>
            {locationLabelStr ? (
              <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.sm }}>
                Showing courts near{" "}
                <Text style={{ color: RunItColors.accent, fontWeight: "700" }}>
                  {locationLabelStr}
                </Text>
              </Text>
            ) : (
              <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.sm }}>
                Pick a court to see runs and RSVP.
              </Text>
            )}
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by name or address"
              placeholderTextColor={RunItColors.textDim}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={runItSearchInput(showSearchEmpty)}
            />
            {showSearchEmpty ? (
              <View
                style={{
                  ...runItCard(),
                  marginTop: RunItSpacing.md,
                  borderColor: RunItColors.accentBorder,
                }}
              >
                <Text style={{ color: RunItColors.text, fontSize: 15, fontWeight: "700" }}>
                  No matching courts
                </Text>
                <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.xs }}>
                  Try a different search or clear the filter.
                </Text>
                <Pressable
                  onPress={() => setSearchQuery("")}
                  style={{ marginTop: RunItSpacing.md, alignSelf: "flex-start" }}
                >
                  <Text style={RunItTypography.link}>Clear search</Text>
                </Pressable>
              </View>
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
