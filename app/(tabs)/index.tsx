import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getGrantedGpsCoords } from "@/services/location";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [starting, setStarting] = useState(false);

  const handleGetStarted = async () => {
    setStarting(true);
    try {
      const coords = await getGrantedGpsCoords();
      if (coords) {
        router.push({
          pathname: "/nearby-courts",
          params: {
            latitude: String(coords.latitude),
            longitude: String(coords.longitude),
          },
        });
        return;
      }
      router.push("/location-permission");
    } finally {
      setStarting(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0B",
        paddingTop: insets.top + 8,
        paddingHorizontal: 20,
        paddingBottom: insets.bottom + 24,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Pressable
          onPress={() => router.push("/auth")}
          style={({ pressed }) => ({
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderRadius: 10,
            backgroundColor: pressed ? "#262626" : "#171717",
            borderWidth: 1,
            borderColor: "#3F3F46",
          })}
        >
          <Text style={{ color: "#F97316", fontSize: 14, fontWeight: "600" }}>
            Account
          </Text>
        </Pressable>
      </View>

      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 4,
        }}
      >
      <Text style={{ color: "white", fontSize: 34, fontWeight: "bold" }}>
        RunIt
      </Text>

      <Text
        style={{
          color: "#9CA3AF",
          fontSize: 16,
          marginTop: 12,
          textAlign: "center",
        }}
      >
        Never pull up to an empty court again
      </Text>

      <Pressable
        onPress={() => void handleGetStarted()}
        disabled={starting}
        style={{
          marginTop: 28,
          backgroundColor: starting ? "#3F3F46" : "#F97316",
          paddingVertical: 14,
          paddingHorizontal: 28,
          borderRadius: 10,
          minWidth: 160,
          alignItems: "center",
        }}
      >
        {starting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{ color: "white", fontSize: 16, fontWeight: "600" }}>
            Get Started
          </Text>
        )}
      </Pressable>
      </View>
    </View>
  );
}