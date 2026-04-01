import { useRouter } from "expo-router";
import {
  FlatList,
  ListRenderItem,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Court = {
  id: string;
  name: string;
  distance: string;
  indoorOutdoor: "Indoor" | "Outdoor";
  playersGoing: number;
  nextRunTime: string;
};

const MOCK_COURTS: Court[] = [
  {
    id: "1",
    name: "Sunset Park Courts",
    distance: "0.8 mi",
    indoorOutdoor: "Outdoor",
    playersGoing: 6,
    nextRunTime: "Tonight · 7:30 PM",
  },
  {
    id: "2",
    name: "Metro Rec Center",
    distance: "1.2 mi",
    indoorOutdoor: "Indoor",
    playersGoing: 4,
    nextRunTime: "Tomorrow · 6:00 PM",
  },
  {
    id: "3",
    name: "Riverside Hoops",
    distance: "2.1 mi",
    indoorOutdoor: "Outdoor",
    playersGoing: 9,
    nextRunTime: "Today · 5:45 PM",
  },
  {
    id: "4",
    name: "Westside Gymnasium",
    distance: "3.0 mi",
    indoorOutdoor: "Indoor",
    playersGoing: 2,
    nextRunTime: "Sat · 10:00 AM",
  },
];

export default function NearbyCourtsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16) + 72;

  const renderItem: ListRenderItem<Court> = ({ item }) => (
    <Pressable
      onPress={() => router.push("/court/1")}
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
          {item.distance}
        </Text>
      </Text>

      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6 }}>
        Setting ·{" "}
        <Text style={{ color: "#E5E7EB", fontWeight: "600" }}>
          {item.indoorOutdoor}
        </Text>
      </Text>

      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6 }}>
        Players going ·{" "}
        <Text style={{ color: "#E5E7EB", fontWeight: "600" }}>
          {item.playersGoing}
        </Text>
      </Text>

      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6 }}>
        Next run ·{" "}
        <Text style={{ color: "#F97316", fontWeight: "600" }}>
          {item.nextRunTime}
        </Text>
      </Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0B" }}>
      <FlatList
        data={MOCK_COURTS}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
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
