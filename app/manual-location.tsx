import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenBackButton } from "@/components/screen-back-button";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItCard,
  runItInput,
  runItPrimaryButton,
} from "@/constants/runItTheme";
import {
  GeocodeLocationError,
  geocodeManualLocation,
} from "@/services/location";

export default function ManualLocationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFindCourts = async () => {
    setErrorMessage(null);

    if (!query.trim()) {
      setErrorMessage("Please enter a city, state, or ZIP code.");
      return;
    }

    setLoading(true);
    try {
      const result = await geocodeManualLocation(query);
      router.push({
        pathname: "/nearby-courts",
        params: {
          latitude: String(result.latitude),
          longitude: String(result.longitude),
          locationLabel: result.label,
          manualLocation: "true",
        },
      });
    } catch (e) {
      const message =
        e instanceof GeocodeLocationError
          ? e.message
          : "We couldn't find that location. Please try again.";
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: RunItColors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + RunItSpacing.lg,
          paddingHorizontal: RunItSpacing.xl,
          paddingBottom: Math.max(insets.bottom, RunItSpacing.lg) + RunItSpacing.sm,
        }}
      >
        <ScreenBackButton />

        <Text style={{ ...RunItTypography.title, marginTop: RunItSpacing.lg }}>
          Enter your city
        </Text>
        <Text style={{ ...RunItTypography.subtitle, marginTop: RunItSpacing.sm }}>
          We&apos;ll find basketball courts and runs near you.
        </Text>

        <View style={{ ...runItCard(), marginTop: RunItSpacing.xxl }}>
          <Text style={RunItTypography.label}>City, state, or ZIP</Text>
          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              if (errorMessage) {
                setErrorMessage(null);
              }
            }}
            autoCapitalize="words"
            autoCorrect={false}
            placeholder="Atlanta, GA or 90210"
            placeholderTextColor={RunItColors.textDim}
            editable={!loading}
            style={runItInput({
              borderColor: errorMessage
                ? "rgba(239, 68, 68, 0.5)"
                : RunItColors.borderSubtle,
            })}
          />
          <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.sm }}>
            Try: Atlanta, GA or 90210
          </Text>
        </View>

        {errorMessage ? (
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
              {errorMessage}
            </Text>
          </View>
        ) : null}

        <Pressable
          onPress={() => void handleFindCourts()}
          disabled={loading}
          style={({ pressed }) => ({
            ...runItPrimaryButton(pressed, loading),
            marginTop: RunItSpacing.xxl,
          })}
        >
          {loading ? (
            <ActivityIndicator color={RunItColors.text} />
          ) : (
            <Text style={RunItTypography.button}>Find Courts</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
