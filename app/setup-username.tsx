import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { ensureProfile } from "@/services/auth";

export default function SetupUsernameScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { runPendingAction, setProfile } = useAuth();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSave = async () => {
    setErrorMessage(null);
    setBusy(true);
    try {
      const profile = await ensureProfile(username);
      setProfile(profile);
      await runPendingAction();
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
      }
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Could not save username. Try again.";
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0B",
        paddingTop: insets.top + 16,
        paddingHorizontal: 20,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
    >
      <Text style={{ color: "#FFFFFF", fontSize: 28, fontWeight: "700" }}>
        Choose a username
      </Text>
      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 8 }}>
        This is how other players will see you on runs.
      </Text>

      <TextInput
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="hooper23"
        placeholderTextColor="#6B7280"
        style={{
          marginTop: 20,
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
        onPress={handleSave}
        disabled={busy || !username.trim()}
        style={({ pressed }) => ({
          marginTop: 24,
          backgroundColor:
            busy || !username.trim()
              ? "#3F3F46"
              : pressed
                ? "#EA580C"
                : "#F97316",
          paddingVertical: 14,
          borderRadius: 12,
          alignItems: "center",
        })}
      >
        {busy ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
            Save Username
          </Text>
        )}
      </Pressable>
    </View>
  );
}
