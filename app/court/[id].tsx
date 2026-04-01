import { useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type MockCourt = {
  name: string;
  address: string;
  indoorOutdoor: "Indoor" | "Outdoor";
  playersGoingToday: number;
  nextRunTime: string;
  whosGoing: { name: string; initials: string }[];
};

function getMockCourt(id: string | undefined): MockCourt {
  const suffix = id ?? "1";
  const name =
    suffix === "1"
      ? "Sunset Park Courts"
      : `Sunset Park Courts #${suffix}`;
  return {
    name,
    address: "420 Park West Dr, Brooklyn, NY 11220",
    indoorOutdoor: "Outdoor",
    playersGoingToday: 6,
    nextRunTime: "Tonight · 7:30 PM",
    whosGoing: [
      { name: "Alex M.", initials: "AM" },
      { name: "Jordan K.", initials: "JK" },
      { name: "Sam R.", initials: "SR" },
      { name: "Taylor P.", initials: "TP" },
    ],
  };
}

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
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const idStr =
    typeof id === "string" ? id : Array.isArray(id) ? id[0] : undefined;
  const court = getMockCourt(idStr);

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
          <Row label="Address" value={court.address} />
          <Row label="Indoor / outdoor" value={court.indoorOutdoor} />
          <Row
            label="Players going today"
            value={String(court.playersGoingToday)}
          />
          <Row label="Next run" value={court.nextRunTime} valueAccent />
        </View>

        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 18,
            fontWeight: "700",
            marginTop: 28,
          }}
        >
          Who's Going
        </Text>

        <View style={{ marginTop: 14, gap: 10 }}>
          {court.whosGoing.map((p) => (
            <View
              key={p.name}
              style={{
                flexDirection: "row",
                alignItems: "center",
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
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "#374151",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: "#E5E7EB", fontSize: 13, fontWeight: "700" }}>
                  {p.initials}
                </Text>
              </View>
              <Text
                style={{
                  color: "#F3F4F6",
                  fontSize: 16,
                  fontWeight: "600",
                  marginLeft: 12,
                }}
              >
                {p.name}
              </Text>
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
          onPress={() => {}}
          style={({ pressed }) => ({
            backgroundColor: pressed ? "#EA580C" : "#F97316",
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: "center",
          })}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
            RSVP
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {}}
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
            Start a Run
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
