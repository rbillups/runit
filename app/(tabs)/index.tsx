import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  RunItColors,
  RunItRadius,
  RunItSpacing,
  RunItTypography,
  runItGhostButton,
  runItPrimaryButton,
  runItScreenPadding,
} from "@/constants/runItTheme";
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
    <View style={runItScreenPadding(insets)}>
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Pressable
          onPress={() => router.push("/auth")}
          style={({ pressed }) => ({
            paddingVertical: RunItSpacing.sm,
            paddingHorizontal: 14,
            borderRadius: RunItRadius.sm,
            backgroundColor: pressed ? RunItColors.cardPressed : RunItColors.cardElevated,
            borderWidth: 1,
            borderColor: RunItColors.borderAccent,
          })}
        >
          <Text style={RunItTypography.link}>Account</Text>
        </Pressable>
      </View>

      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: RunItSpacing.xs,
        }}
      >
        <Text style={{ fontSize: 56, marginBottom: RunItSpacing.sm }}>🏀</Text>
        <Text style={[RunItTypography.hero, { textAlign: "center" }]}>RunIt</Text>
        <Text
          style={{
            ...RunItTypography.subtitle,
            marginTop: RunItSpacing.md,
            textAlign: "center",
            fontWeight: "600",
            color: RunItColors.textSecondary,
          }}
        >
          Find pickup runs at courts near you
        </Text>
        <Text
          style={{
            ...RunItTypography.body,
            marginTop: RunItSpacing.sm,
            textAlign: "center",
            maxWidth: 300,
          }}
        >
          See who&apos;s hooping before you leave the house.
        </Text>

        <Pressable
          onPress={() => void handleGetStarted()}
          disabled={starting}
          style={({ pressed }) => ({
            ...runItPrimaryButton(pressed, starting),
            marginTop: RunItSpacing.xxxl,
            width: "100%",
            maxWidth: 320,
          })}
        >
          {starting ? (
            <ActivityIndicator color={RunItColors.text} />
          ) : (
            <Text style={RunItTypography.button}>Find Runs Near Me</Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push("/manual-location")}
          disabled={starting}
          style={({ pressed }) => ({
            ...runItGhostButton(pressed),
            marginTop: RunItSpacing.md,
            width: "100%",
            maxWidth: 320,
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
