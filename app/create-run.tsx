import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { ScreenBackButton } from "@/components/screen-back-button";
import {
  RunItColors,
  RunItRadius,
  RunItSpacing,
  RunItTypography,
  runItCardActive,
  runItPrimaryButton,
} from "@/constants/runItTheme";
import { AuthRequiredError, createRun, DuplicateRunError, getCourts } from "@/services/live-runs";
import { shareRun } from "@/utils/run-share";

function getMinimumDate(): Date {
  const now = new Date();
  const minPlusThirty = new Date(now.getTime() + 30 * 60 * 1000);
  const thirtyMinutesMs = 30 * 60 * 1000;
  const roundedUpMs =
    Math.ceil(minPlusThirty.getTime() / thirtyMinutesMs) * thirtyMinutesMs;
  return new Date(roundedUpMs);
}

function getMaximumDate(): Date {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    23,
    30,
    0,
    0
  );
}

function normalizeCourtId(
  courtId: string | string[] | undefined
): string | undefined {
  if (typeof courtId === "string") {
    return courtId;
  }
  if (Array.isArray(courtId)) {
    return courtId[0];
  }
  return undefined;
}

function formatRunTimePreview(date: Date): string {
  return date.toLocaleString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function CreateRunScreen() {
  const router = useRouter();
  const { requireAuth, refreshProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const { courtId, latitude, longitude } = useLocalSearchParams<{
    courtId?: string | string[];
    latitude?: string;
    longitude?: string;
  }>();
  const normalizedCourtId = useMemo(() => normalizeCourtId(courtId), [courtId]);
  const minimumDate = useMemo(() => getMinimumDate(), []);
  const maximumDate = useMemo(() => getMaximumDate(), []);
  const [selectedDate, setSelectedDate] = useState<Date>(minimumDate);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(true);

  const navigateToCourt = () => {
    if (!normalizedCourtId) {
      return;
    }
    router.replace({
      pathname: "/court/[id]",
      params: {
        id: normalizedCourtId,
        ...(latitude ? { latitude: String(latitude) } : {}),
        ...(longitude ? { longitude: String(longitude) } : {}),
      },
    });
  };

  const submitCreateRun = async () => {
    if (!normalizedCourtId) {
      return;
    }

    setSaving(true);
    try {
      const runId = await createRun(normalizedCourtId, selectedDate.toISOString());
      const courts = await getCourts();
      const court = courts.find((c) => c.id === normalizedCourtId);
      const courtName = court?.name ?? "this court";
      const timeLabel = formatRunTimePreview(selectedDate);

      if (runId) {
        Alert.alert("Run posted. Invite hoopers.", undefined, [
          {
            text: "Share Run",
            onPress: () => {
              void shareRun(runId, courtName, timeLabel);
              navigateToCourt();
            },
          },
          {
            text: "Done",
            onPress: navigateToCourt,
          },
        ]);
        return;
      }

      navigateToCourt();
    } catch (e) {
      if (e instanceof AuthRequiredError) {
        await refreshProfile();
        requireAuth(() => {
          void submitCreateRun();
        });
        return;
      }
      if (e instanceof DuplicateRunError) {
        Alert.alert("Already posted", e.message);
        return;
      }
      const message =
        e instanceof Error ? e.message : "Could not create run. Try again.";
      Alert.alert("Create run failed", message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRun = () => {
    requireAuth(() => {
      void submitCreateRun();
    });
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: RunItColors.background,
        paddingHorizontal: RunItSpacing.xl,
        paddingTop: insets.top + RunItSpacing.lg,
        paddingBottom: Math.max(insets.bottom, RunItSpacing.lg),
      }}
    >
      <ScreenBackButton />
      <Text style={{ ...RunItTypography.title, marginTop: RunItSpacing.xs }}>
        Post a Run
      </Text>
      <Text style={{ ...RunItTypography.subtitle, marginTop: RunItSpacing.sm }}>
        Post a run so nearby hoopers can RSVP.
      </Text>

      {!normalizedCourtId ? (
        <Text style={{ color: RunItColors.error, fontSize: 14, marginTop: RunItSpacing.md }}>
          Missing court id. Go back and try again.
        </Text>
      ) : null}

      <Pressable
        onPress={() => setPickerOpen((v) => !v)}
        style={({ pressed }) => ({
          ...runItCardActive({
            marginTop: RunItSpacing.xxl,
            opacity: pressed ? 0.92 : 1,
          }),
        })}
      >
        <Text style={RunItTypography.label}>Your run time</Text>
        <Text
          style={{
            color: RunItColors.accent,
            fontSize: 24,
            fontWeight: "900",
            marginTop: RunItSpacing.sm,
            lineHeight: 32,
            letterSpacing: -0.4,
          }}
        >
          {formatRunTimePreview(selectedDate)}
        </Text>
        <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.sm }}>
          Tap to {pickerOpen ? "hide" : "change"} time · 30 min from now through tomorrow 11:30 PM
        </Text>
      </Pressable>

      {pickerOpen ? (
        <View
          style={{
            marginTop: RunItSpacing.lg,
            borderRadius: RunItRadius.xl,
            borderWidth: 1,
            borderColor: RunItColors.border,
            backgroundColor: RunItColors.surface,
            paddingVertical: RunItSpacing.xs,
            alignItems: "center",
            overflow: "hidden",
          }}
        >
          <DateTimePicker
            value={selectedDate}
            mode="datetime"
            display="spinner"
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onChange={(_, date) => {
              if (date) {
                setSelectedDate(date);
              }
            }}
            themeVariant="light"
            textColor={RunItColors.text}
          />
        </View>
      ) : null}

      <Pressable
        onPress={() => handleCreateRun()}
        disabled={!normalizedCourtId || saving}
        style={({ pressed }) => ({
          ...runItPrimaryButton(pressed, !normalizedCourtId || saving),
          marginTop: RunItSpacing.xxl,
        })}
      >
        <Text style={RunItTypography.button}>
          {saving ? "Posting…" : "Post Run"}
        </Text>
      </Pressable>
    </View>
  );
}
