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
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItCard,
  runItInput,
  runItPrimaryButton,
  runItScreenPadding,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import {
  getAuthSession,
  getAuthErrorMessage,
  getCurrentProfile,
  deleteAccount,
  signIn,
  signOut,
  signUp,
} from "@/services/auth";
import {
  LocationPermissionError,
  LocationUnavailableError,
  requestGpsCoords,
} from "@/services/location";
import { OpenLinkButton } from "@/components/open-link-button";
import {
  PRIVACY_POLICY_URL,
  SUPPORT_URL,
  TERMS_OF_USE_URL,
} from "@/constants/appLinks";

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

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete account?",
      "This permanently deletes your UP Next account and profile. Your posted runs and RSVPs will be removed. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setBusy(true);
              setErrorMessage(null);
              try {
                const result = await deleteAccount();
                if (result.status === "deleted") {
                  router.replace("/(tabs)");
                  Alert.alert(
                    "Account deleted",
                    "Your account has been removed."
                  );
                  return;
                }
                router.replace("/(tabs)");
                Alert.alert(
                  "Deletion requested",
                  "We received your account deletion request and will finish removing your data shortly."
                );
              } catch (e) {
                setErrorMessage(getAuthErrorMessage(e));
              } finally {
                setBusy(false);
              }
            })();
          },
        },
      ]
    );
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
      <ScrollView
        style={{ flex: 1, backgroundColor: RunItColors.background }}
        contentContainerStyle={{
          ...runItScreenPadding(insets),
          paddingBottom: Math.max(insets.bottom, 16) + RunItSpacing.xxl,
        }}
      >
        <Text style={{ fontSize: 36, marginBottom: RunItSpacing.sm }}>👤</Text>
        <Text style={RunItTypography.title}>Account</Text>
        <Text style={{ ...RunItTypography.subtitle, marginTop: RunItSpacing.sm }}>
          Manage your profile and location.
        </Text>

        <View style={{ ...runItCard(), marginTop: RunItSpacing.xxl }}>
          <Text style={RunItTypography.label}>Email</Text>
          <Text
            style={{
              color: RunItColors.text,
              fontSize: 16,
              fontWeight: "600",
              marginTop: 4,
            }}
          >
            {user.email ?? "—"}
          </Text>

          <Text style={{ ...RunItTypography.label, marginTop: RunItSpacing.lg }}>
            Username
          </Text>
          <Text
            style={{
              color: profile?.username ? RunItColors.accent : RunItColors.textDim,
              fontSize: 16,
              fontWeight: "700",
              marginTop: 4,
            }}
          >
            {profile?.username ?? "Not set yet"}
          </Text>
        </View>

        <Text
          style={{
            ...RunItTypography.titleSm,
            fontSize: 18,
            marginTop: RunItSpacing.xxl,
          }}
        >
          Location
        </Text>
        <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.sm }}>
          Refresh nearby courts using your current location, or enter a city manually.
        </Text>

        <Pressable
          onPress={() => void handleUpdateLocation()}
          disabled={locationBusy || busy}
          style={({ pressed }) => ({
            ...runItSecondaryButton(pressed),
            marginTop: RunItSpacing.lg,
            opacity: locationBusy || busy ? 0.6 : 1,
          })}
        >
          {locationBusy ? (
            <ActivityIndicator color={RunItColors.accent} />
          ) : (
            <Text style={RunItTypography.link}>Update with current location</Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push("/manual-location")}
          disabled={locationBusy || busy}
          style={{ marginTop: RunItSpacing.md, alignItems: "center" }}
        >
          <Text style={{ color: RunItColors.textMuted, fontSize: 14 }}>
            Enter city manually
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/manual-location")}
          disabled={locationBusy || busy}
          style={{ marginTop: RunItSpacing.md, alignItems: "center" }}
        >
          <Text style={{ color: RunItColors.textMuted, fontSize: 14 }}>
            Enter city manually
          </Text>
        </Pressable>

        <Text
          style={{
            ...RunItTypography.titleSm,
            fontSize: 18,
            marginTop: RunItSpacing.xxxl,
          }}
        >
          Legal & support
        </Text>
        <View style={{ ...runItCard(), marginTop: RunItSpacing.lg }}>
          <OpenLinkButton label="Privacy Policy" url={PRIVACY_POLICY_URL} />
          <View
            style={{
              height: 1,
              backgroundColor: RunItColors.border,
              marginVertical: RunItSpacing.xs,
            }}
          />
          <OpenLinkButton label="Terms of Use" url={TERMS_OF_USE_URL} />
          <View
            style={{
              height: 1,
              backgroundColor: RunItColors.border,
              marginVertical: RunItSpacing.xs,
            }}
          />
          <OpenLinkButton label="Support" url={SUPPORT_URL} />
        </View>

        <Pressable
          onPress={() => void handleSignOut()}
          disabled={busy}
          style={({ pressed }) => ({
            ...runItPrimaryButton(pressed, busy),
            marginTop: RunItSpacing.xxl,
          })}
        >
          {busy ? (
            <ActivityIndicator color={RunItColors.textOnPrimary} />
          ) : (
            <Text style={RunItTypography.button}>Sign Out</Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleDeleteAccount}
          disabled={busy}
          style={{ marginTop: RunItSpacing.lg, alignItems: "center" }}
        >
          <Text style={{ color: RunItColors.error, fontSize: 15, fontWeight: "600" }}>
            Delete Account
          </Text>
        </Pressable>

        <Pressable onPress={() => router.back()} style={{ marginTop: RunItSpacing.lg }}>
          <Text
            style={{
              color: RunItColors.textMuted,
              fontSize: 15,
              textAlign: "center",
            }}
          >
            Close
          </Text>
        </Pressable>
      </ScrollView>
    );
  }

  if (screenState === "confirm-email") {
    return (
      <View style={runItScreenPadding(insets)}>
        <Text style={{ fontSize: 40, marginBottom: RunItSpacing.sm }}>✉️</Text>
        <Text style={RunItTypography.title}>Check your email</Text>
        <Text style={{ ...RunItTypography.subtitle, marginTop: RunItSpacing.md }}>
          We sent a confirmation link to{" "}
          <Text style={{ color: RunItColors.text, fontWeight: "700" }}>
            {pendingConfirmEmail || email.trim()}
          </Text>
          . Confirm your email, then come back and sign in.
        </Text>

        {errorMessage ? (
          <Text style={{ color: RunItColors.error, fontSize: 14, marginTop: RunItSpacing.lg }}>
            {errorMessage}
          </Text>
        ) : null}

        <Pressable
          onPress={() => void handleConfirmedEmail()}
          disabled={busy}
          style={({ pressed }) => ({
            ...runItPrimaryButton(pressed, busy),
            marginTop: RunItSpacing.xxxl,
          })}
        >
          {busy ? (
            <ActivityIndicator color={RunItColors.text} />
          ) : (
            <Text style={RunItTypography.button}>I confirmed my email</Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleBackToSignIn}
          style={({ pressed }) => ({
            ...runItSecondaryButton(pressed),
            marginTop: RunItSpacing.md,
          })}
        >
          <Text style={RunItTypography.buttonSm}>Back to Sign In</Text>
        </Pressable>

        <Pressable onPress={() => router.back()} style={{ marginTop: RunItSpacing.xl }}>
          <Text style={{ color: RunItColors.textDim, fontSize: 14, textAlign: "center" }}>
            Cancel
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: RunItColors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + RunItSpacing.lg,
          paddingHorizontal: RunItSpacing.xl,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
      >
        <Text style={{ ...RunItTypography.brandSm, marginBottom: RunItSpacing.sm }}>
          UP Next
        </Text>
        <Text style={RunItTypography.title}>
          {authMode === "signin" ? "Welcome back" : "Join UP Next"}
        </Text>
        <Text style={{ ...RunItTypography.subtitle, marginTop: RunItSpacing.sm }}>
          {authMode === "signin"
            ? "Sign in to RSVP and post runs at courts near you."
            : "Create an account to RSVP and start runs."}
        </Text>

        <View style={{ ...runItCard(), marginTop: RunItSpacing.xxl }}>
          <Text style={RunItTypography.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="you@example.com"
            placeholderTextColor={RunItColors.textDim}
            style={runItInput()}
          />

          <Text style={{ ...RunItTypography.label, marginTop: RunItSpacing.lg }}>
            Password
          </Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={RunItColors.textDim}
            style={runItInput()}
          />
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
            <Text style={{ color: RunItColors.error, fontSize: 14 }}>{errorMessage}</Text>
          </View>
        ) : null}

        {infoMessage ? (
          <Text
            style={{
              color: RunItColors.accent,
              fontSize: 14,
              marginTop: RunItSpacing.lg,
              lineHeight: 20,
            }}
          >
            {infoMessage}
          </Text>
        ) : null}

        <Pressable
          onPress={() => void handleSubmit()}
          disabled={busy || !email.trim() || !password}
          style={({ pressed }) => ({
            ...runItPrimaryButton(pressed, busy || !email.trim() || !password),
            marginTop: RunItSpacing.xxl,
          })}
        >
          {busy ? (
            <ActivityIndicator color={RunItColors.text} />
          ) : (
            <Text style={RunItTypography.button}>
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
          style={{ marginTop: RunItSpacing.lg }}
        >
          <Text style={{ color: RunItColors.textMuted, fontSize: 14, textAlign: "center" }}>
            {authMode === "signin"
              ? "Need an account? Sign up"
              : "Already have an account? Sign in"}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.back()} style={{ marginTop: RunItSpacing.xl }}>
          <Text style={{ color: RunItColors.textDim, fontSize: 14, textAlign: "center" }}>
            Cancel
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
