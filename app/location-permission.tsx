import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

export default function LocationPermissionScreen() {
  const router = useRouter();
  const [error, setError] = useState("");

  const handleAllowLocation = async () => {
    setError("");

    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== "granted") {
      setError("Location permission is required to find nearby courts");
      return;
    }

    const location = await Location.getCurrentPositionAsync({});
    console.log("Latitude:", location.coords.latitude);
    console.log("Longitude:", location.coords.longitude);

    router.push({
      pathname: "/nearby-courts",
      params: {
        latitude: String(location.coords.latitude),
        longitude: String(location.coords.longitude),
      },
    });
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0B",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Text style={{ color: "white", fontSize: 30, fontWeight: "bold" }}>
        Find runs near you
      </Text>

      <Text
        style={{
          color: "#9CA3AF",
          fontSize: 16,
          marginTop: 12,
          lineHeight: 22,
        }}
      >
        We use your location to show nearby basketball courts and active runs.
      </Text>

      {error ? (
        <Text style={{ color: "#EF4444", marginTop: 16 }}>{error}</Text>
      ) : null}

      <Pressable
        onPress={handleAllowLocation}
        style={{
          marginTop: 28,
          backgroundColor: "#F97316",
          paddingVertical: 14,
          borderRadius: 10,
          alignItems: "center",
        }}
      >
        <Text style={{ color: "white", fontSize: 16, fontWeight: "600" }}>
          Allow Location
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push("/manual-location")}
        style={{
          marginTop: 18,
          alignItems: "center",
        }}
      >
        <Text style={{ color: "#9CA3AF", fontSize: 15 }}>
          Enter City Manually
        </Text>
      </Pressable>
    </View>
  );
}