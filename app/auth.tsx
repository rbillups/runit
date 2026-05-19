import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import {
  getAuthSession,
  getAuthErrorMessage,
  getCurrentProfile,
  signIn,
  signOut,
  signUp,
} from "@/services/auth";
import {
  LocationPermissionError,
  LocationUnavailableError,
  requestGpsCoords,
} from "@/services/location";

type AuthMode = "signin" | "signup";
type AuthScreenState = "form" | "confirm-email";

export default function AuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, runPendingAction, refreshProfile } = useAuth();
  const { mode } = useLocalSearchParams<{ mode?: string }>();

  const [screenState, setScreenState] = useState<AuthScreenState>("form");
  const [authMode, setAuthMode] = useState<AuthMode>(
    mode === "signup" ? "signup" : "signin"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const finishSignedInFlow = async () => {
    const session = await getAuthSession();
    if (!session) {
      return;
    }

    await refreshProfile();
    const profile = await getCurrentProfile();
    if (!profile?.username) {
      router.replace("/setup-username");
      return;
    }
    await runPendingAction();
    if (router.canGoBack()) {
      router.back();
    }
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      if (authMode === "signin") {
        await signIn(email, password);
        await finishSignedInFlow();
        return;
      }

      const result = await signUp(email, password);
      if (result.needsEmailConfirmation) {
        setPendingConfirmEmail(email.trim());
        setScreenState("confirm-email");
        return;
      }

      await finishSignedInFlow();
    } catch (e) {
      setErrorMessage(getAuthErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmedEmail = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setBusy(true);
    try {
      const session = await getAuthSession();
      if (!session) {
        setInfoMessage("After confirming your email, please sign in.");
        setScreenState("form");
        setAuthMode("signin");
        return;
      }

      await finishSignedInFlow();
    } catch (e) {
      setErrorMessage(getAuthErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleBackToSignIn = () => {
    setScreenState("form");
    setAuthMode("signin");
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
      router.replace("/(tabs)");
    } catch (e) {
      setErrorMessage(getAuthErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateLocation = async () => {
    setLocationBusy(true);
    try {
      const coords = await requestGpsCoords();
      router.push({
        pathname: "/nearby-courts",
        params: {
          latitude: String(coords.latitude),
          longitude: String(coords.longitude),
        },
      });
    } catch (e) {
      if (e instanceof LocationPermissionError) {
        Alert.alert("Location access needed", e.message, [
          { text: "Enter city manually", onPress: () => router.push("/manual-location") },
          { text: "Cancel", style: "cancel" },
        ]);
        return;
      }
      const message =
        e instanceof LocationUnavailableError
          ? e.message
          : "Could not update your location. Try again or enter a city manually.";
      Alert.alert("Location unavailable", message, [
        { text: "Enter city manually", onPress: () => router.push("/manual-location") },
        { text: "OK" },
      ]);
    } finally {
      setLocationBusy(false);
    }
  };

  if (user) {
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
          Account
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
          <Text style={{ color: "#9CA3AF", fontSize: 13 }}>Email</Text>
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 16,
              fontWeight: "600",
              marginTop: 4,
            }}
          >
            {user.email ?? "—"}
          </Text>

          <Text style={{ color: "#9CA3AF", fontSize: 13, marginTop: 14 }}>
            Username
          </Text>
          <Text
            style={{
              color: profile?.username ? "#F97316" : "#6B7280",
              fontSize: 16,
              fontWeight: "600",
              marginTop: 4,
            }}
          >
            {profile?.username ?? "Not set yet"}
          </Text>
        </View>

        <Text
          style={{
            color: "#FFFFFF",
            fontSize: 16,
            fontWeight: "700",
            marginTop: 24,
          }}
        >
          Location
        </Text>
        <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6, lineHeight: 20 }}>
          Refresh nearby courts using your current location, or enter a city manually.
        </Text>

        <Pressable
          onPress={() => void handleUpdateLocation()}
          disabled={locationBusy || busy}
          style={({ pressed }) => ({
            marginTop: 14,
            backgroundColor:
              locationBusy || busy
                ? "#3F3F46"
                : pressed
                  ? "#262626"
                  : "#171717",
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: "center",
            borderWidth: 1,
            borderColor: "#3F3F46",
          })}
        >
          {locationBusy ? (
            <ActivityIndicator color="#F97316" />
          ) : (
            <Text style={{ color: "#F97316", fontSize: 15, fontWeight: "600" }}>
              Update with current location
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push("/manual-location")}
          disabled={locationBusy || busy}
          style={{ marginTop: 10, alignItems: "center" }}
        >
          <Text style={{ color: "#9CA3AF", fontSize: 14 }}>Enter city manually</Text>
        </Pressable>

        <Pressable
          onPress={() => void handleSignOut()}
          disabled={busy}
          style={({ pressed }) => ({
            marginTop: 24,
            backgroundColor: busy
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
              Sign Out
            </Text>
          )}
        </Pressable>

        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: "#9CA3AF", fontSize: 15, textAlign: "center" }}>
            Close
          </Text>
        </Pressable>
      </View>
    );
  }

  if (screenState === "confirm-email") {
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
          Check your email
        </Text>
        <Text
          style={{
            color: "#9CA3AF",
            fontSize: 15,
            marginTop: 12,
            lineHeight: 22,
          }}
        >
          We sent a confirmation link to{" "}
          <Text style={{ color: "#F3F4F6", fontWeight: "600" }}>
            {pendingConfirmEmail || email.trim()}
          </Text>
          . Confirm your email, then come back and sign in.
        </Text>

        {errorMessage ? (
          <Text style={{ color: "#EF4444", fontSize: 14, marginTop: 16 }}>
            {errorMessage}
          </Text>
        ) : null}

        <Pressable
          onPress={() => void handleConfirmedEmail()}
          disabled={busy}
          style={({ pressed }) => ({
            marginTop: 28,
            backgroundColor: busy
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
              I confirmed my email
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleBackToSignIn}
          style={({ pressed }) => ({
            marginTop: 12,
            backgroundColor: pressed ? "#262626" : "#171717",
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: "center",
            borderWidth: 1,
            borderColor: "#3F3F46",
          })}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}>
            Back to Sign In
          </Text>
        </Pressable>

        <Pressable onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: "#6B7280", fontSize: 14, textAlign: "center" }}>
            Cancel
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#0B0B0B" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 28, fontWeight: "700" }}>
          {authMode === "signin" ? "Sign In" : "Sign Up"}
        </Text>
        <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 8 }}>
          Use email and password to RSVP and start runs.
        </Text>

        <Text style={{ color: "#9CA3AF", fontSize: 13, marginTop: 20 }}>
          Email
        </Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="you@example.com"
          placeholderTextColor="#6B7280"
          style={{
            marginTop: 6,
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

        <Text style={{ color: "#9CA3AF", fontSize: 13, marginTop: 14 }}>
          Password
        </Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor="#6B7280"
          style={{
            marginTop: 6,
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

        {infoMessage ? (
          <Text style={{ color: "#F97316", fontSize: 14, marginTop: 12 }}>
            {infoMessage}
          </Text>
        ) : null}

        <Pressable
          onPress={() => void handleSubmit()}
          disabled={busy || !email.trim() || !password}
          style={({ pressed }) => ({
            marginTop: 24,
            backgroundColor:
              busy || !email.trim() || !password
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
              {authMode === "signin" ? "Sign In" : "Create Account"}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => {
            setAuthMode(authMode === "signin" ? "signup" : "signin");
            setErrorMessage(null);
            setInfoMessage(null);
          }}
          style={{ marginTop: 16 }}
        >
          <Text style={{ color: "#9CA3AF", fontSize: 14, textAlign: "center" }}>
            {authMode === "signin"
              ? "Need an account? Sign up"
              : "Already have an account? Sign in"}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: "#6B7280", fontSize: 14, textAlign: "center" }}>
            Cancel
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
