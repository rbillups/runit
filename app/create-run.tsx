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
  runItCard,
  runItCardActive,
  runItPrimaryButton,
} from "@/constants/runItTheme";
import { AuthRequiredError, createRun } from "@/services/live-runs";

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

  const submitCreateRun = async () => {
    if (!normalizedCourtId) {
      return;
    }

    setSaving(true);
    try {
      await createRun(normalizedCourtId, selectedDate.toISOString());
      router.replace({
        pathname: "/court/[id]",
        params: {
          id: normalizedCourtId,
          ...(latitude ? { latitude: String(latitude) } : {}),
          ...(longitude ? { longitude: String(longitude) } : {}),
        },
      });
    } catch (e) {
      if (e instanceof AuthRequiredError) {
        await refreshProfile();
        requireAuth(() => {
          void submitCreateRun();
        });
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
        Pick when you&apos;re hitting the court. Runs show up for players nearby.
      </Text>

      {!normalizedCourtId ? (
        <Text style={{ color: RunItColors.error, fontSize: 14, marginTop: RunItSpacing.md }}>
          Missing court id. Go back and try again.
        </Text>
      ) : null}

      <View style={{ ...runItCardActive(), marginTop: RunItSpacing.xxl }}>
        <Text style={RunItTypography.label}>Your run time</Text>
        <Text
          style={{
            color: RunItColors.accent,
            fontSize: 20,
            fontWeight: "800",
            marginTop: RunItSpacing.sm,
            lineHeight: 28,
          }}
        >
          {formatRunTimePreview(selectedDate)}
        </Text>
        <Text style={{ ...RunItTypography.caption, marginTop: RunItSpacing.xs }}>
          Scroll to adjust — between 30 min from now and tomorrow 11:30 PM
        </Text>
      </View>

      <View
        style={{
          marginTop: RunItSpacing.lg,
          borderRadius: RunItRadius.md,
          borderWidth: 1,
          borderColor: RunItColors.borderSubtle,
          backgroundColor: RunItColors.cardElevated,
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
          themeVariant="dark"
          textColor={RunItColors.text}
        />
      </View>

      <Text
        style={{
          ...RunItTypography.body,
          marginTop: RunItSpacing.lg,
          textAlign: "center",
        }}
      >
        People nearby will be able to RSVP and see who&apos;s going.
      </Text>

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
