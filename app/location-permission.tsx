import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenBackButton } from "@/components/screen-back-button";
import {
  getGrantedGpsCoords,
  LocationPermissionError,
  LocationUnavailableError,
  requestGpsCoords,
} from "@/services/location";

function goToNearbyCourts(
  router: ReturnType<typeof useRouter>,
  latitude: number,
  longitude: number
) {
  router.replace({
    pathname: "/nearby-courts",
    params: {
      latitude: String(latitude),
      longitude: String(longitude),
    },
  });
}

export default function LocationPermissionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [error, setError] = useState("");
  const [checkingExisting, setCheckingExisting] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const coords = await getGrantedGpsCoords();
      if (cancelled) {
        return;
      }
      if (coords) {
        goToNearbyCourts(router, coords.latitude, coords.longitude);
        return;
      }
      setCheckingExisting(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleAllowLocation = async () => {
    setError("");

    try {
      const coords = await requestGpsCoords();
      goToNearbyCourts(router, coords.latitude, coords.longitude);
    } catch (e) {
      if (e instanceof LocationPermissionError) {
        setError(e.message);
        return;
      }
      if (e instanceof LocationUnavailableError) {
        setError(e.message);
        return;
      }
      setError("Could not get your location. Try again or enter a city manually.");
    }
  };

  if (checkingExisting) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#0B0B0B",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator color="#F97316" size="large" />
      </View>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0B",
        paddingTop: insets.top + 8,
        paddingHorizontal: 24,
        paddingBottom: Math.max(insets.bottom, 24),
      }}
    >
      <ScreenBackButton />
      <View style={{ flex: 1, justifyContent: "center" }}>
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
    </View>
  );
}