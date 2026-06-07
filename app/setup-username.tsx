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
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItCard,
  runItInput,
  runItPrimaryButton,
  runItScreenPadding,
} from "@/constants/runItTheme";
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
    <View style={runItScreenPadding(insets)}>
      <Text style={{ ...RunItTypography.brandSm, marginBottom: RunItSpacing.sm }}>
        UP Next
      </Text>
      <Text style={RunItTypography.title}>Pick your handle</Text>
      <Text style={{ ...RunItTypography.subtitle, marginTop: RunItSpacing.sm }}>
        Other players will see this when you RSVP to runs.
      </Text>

      <View style={{ ...runItCard(), marginTop: RunItSpacing.xxl }}>
        <Text style={RunItTypography.label}>Username</Text>
        <TextInput
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="hooper23"
          placeholderTextColor={RunItColors.textDim}
          style={runItInput()}
        />
        <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.sm }}>
          Letters and numbers — keep it court-friendly.
        </Text>
      </View>

      {errorMessage ? (
        <View
          style={{
            marginTop: RunItSpacing.lg,
            padding: RunItSpacing.md,
            borderRadius: 12,
            backgroundColor: RunItColors.errorSoft,
            borderWidth: 1,
            borderColor: "rgba(239, 68, 68, 0.35)",
          }}
        >
          <Text style={{ color: RunItColors.error, fontSize: 14 }}>{errorMessage}</Text>
        </View>
      ) : null}

      <Pressable
        onPress={() => void handleSave()}
        disabled={busy || !username.trim()}
        style={({ pressed }) => ({
          ...runItPrimaryButton(pressed, busy || !username.trim()),
          marginTop: RunItSpacing.xxl,
        })}
      >
        {busy ? (
          <ActivityIndicator color={RunItColors.text} />
        ) : (
          <Text style={RunItTypography.button}>Save Username</Text>
        )}
      </Pressable>
    </View>
  );
}
