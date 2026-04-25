import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  ListRenderItem,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COURTS } from "@/data/courts";
import { getNearbyCourts, type NearbyCourt } from "@/services/courts";
import { subscribe } from "@/services/runs-store";

export default function NearbyCourtsScreen() {
  const router = useRouter();
  const { latitude, longitude } = useLocalSearchParams<{
    latitude?: string;
    longitude?: string;
  }>();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16) + 72;
  const [courts, setCourts] = useState<NearbyCourt[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fallbackLat = COURTS[0]?.latitude ?? 0;
  const fallbackLon = COURTS[0]?.longitude ?? 0;

  const userLat = useMemo(() => {
    const parsed = Number(latitude);
    return Number.isFinite(parsed) ? parsed : fallbackLat;
  }, [fallbackLat, latitude]);

  const userLon = useMemo(() => {
    const parsed = Number(longitude);
    return Number.isFinite(parsed) ? parsed : fallbackLon;
  }, [fallbackLon, longitude]);

  const refreshNearbyCourts = useCallback(() => {
    setCourts(getNearbyCourts(userLat, userLon));
  }, [userLat, userLon]);

  useEffect(() => {
    refreshNearbyCourts();
  }, [refreshNearbyCourts]);

  useEffect(() => {
    const unsubscribe = subscribe(() => {
      refreshNearbyCourts();
    });
    return unsubscribe;
  }, [refreshNearbyCourts]);

  const handleRefresh = () => {
    setRefreshing(true);
    refreshNearbyCourts();
    setRefreshing(false);
  };

  const renderItem: ListRenderItem<NearbyCourt> = ({ item }) => (
    <Pressable
      onPress={() => router.push(`/court/${item.id}`)}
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
