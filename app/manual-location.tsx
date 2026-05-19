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
      style={{ flex: 1, backgroundColor: "#0B0B0B" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: "#9CA3AF", fontSize: 15 }}>← Back</Text>
        </Pressable>

        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 28,
            fontWeight: "700",
            marginTop: 16,
          }}
        >
          Enter your city
        </Text>
        <Text style={{ color: "#9CA3AF", fontSize: 15, marginTop: 8, lineHeight: 22 }}>
          We'll use this to find courts near you.
        </Text>

        <Text style={{ color: "#9CA3AF", fontSize: 13, marginTop: 24 }}>
          City, state, or ZIP
        </Text>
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
          placeholderTextColor="#6B7280"
          editable={!loading}
          style={{
            marginTop: 8,
            backgroundColor: "#171717",
            borderWidth: 1,
            borderColor: "#27272A",
            borderRadius: 10,
            paddingHorizontal: 14,
            paddingVertical: 12,
            color: "#FFFFFF",
            fontSize: 16,
          }}
        />

        {errorMessage ? (
          <Text style={{ color: "#EF4444", fontSize: 14, marginTop: 12 }}>
            {errorMessage}
          </Text>
        ) : null}

        <Pressable
          onPress={() => void handleFindCourts()}
          disabled={loading}
          style={({ pressed }) => ({
            marginTop: 24,
            backgroundColor: loading
              ? "#3F3F46"
              : pressed
                ? "#EA580C"
                : "#F97316",
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: "center",
          })}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
              Find Courts
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
