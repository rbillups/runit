import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenBackButton } from "@/components/screen-back-button";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItPrimaryButton,
  runItSecondaryButton,
  runItScreenPadding,
} from "@/constants/runItTheme";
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
          backgroundColor: RunItColors.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator color={RunItColors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={runItScreenPadding(insets)}>
      <ScreenBackButton />
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Text style={{ fontSize: 40, marginBottom: RunItSpacing.md }}>📍</Text>
        <Text style={RunItTypography.title}>Find courts near you</Text>

        <Text style={{ ...RunItTypography.subtitle, marginTop: RunItSpacing.md }}>
          We use your location to show nearby basketball courts and who&apos;s
          playing today.
        </Text>

        <Text
          style={{
            ...RunItTypography.body,
            marginTop: RunItSpacing.lg,
            color: RunItColors.textDim,
          }}
        >
          We only use your location to find courts near you. Nothing is shared
          publicly.
        </Text>

        {error ? (
          <View
            style={{
              marginTop: RunItSpacing.lg,
              padding: RunItSpacing.md,
              borderRadius: 10,
              backgroundColor: RunItColors.errorSoft,
              borderWidth: 1,
              borderColor: "rgba(239, 68, 68, 0.35)",
            }}
          >
            <Text style={{ color: RunItColors.error, fontSize: 14, lineHeight: 20 }}>
              {error}
            </Text>
          </View>
        ) : null}

        <Pressable
          onPress={() => void handleAllowLocation()}
          style={({ pressed }) => ({
            ...runItPrimaryButton(pressed),
            marginTop: RunItSpacing.xxxl,
          })}
        >
          <Text style={RunItTypography.button}>Use My Location</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/manual-location")}
          style={({ pressed }) => ({
            ...runItSecondaryButton(pressed),
            marginTop: RunItSpacing.md,
          })}
        >
          <Text style={{ ...RunItTypography.buttonSm, color: RunItColors.textMuted }}>
            Enter City Manually
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
