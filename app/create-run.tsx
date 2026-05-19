import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { ScreenBackButton } from "@/components/screen-back-button";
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
        backgroundColor: "#0B0B0B",
        paddingHorizontal: 20,
        paddingTop: insets.top + 16,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
    >
      <ScreenBackButton />
      <Text style={{ color: "#FFFFFF", fontSize: 28, fontWeight: "700" }}>
        Create Run
      </Text>
      <Text style={{ color: "#9CA3AF", fontSize: 14, marginTop: 8 }}>
        Pick a date and time between now + 30 minutes and tomorrow at 11:30 PM.
      </Text>

      {!normalizedCourtId ? (
        <Text style={{ color: "#EF4444", fontSize: 14, marginTop: 12 }}>
          Missing court id. Go back and try again.
        </Text>
      ) : null}

      <View
        style={{
          marginTop: 16,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: "#27272A",
          backgroundColor: "#171717",
          paddingVertical: 6,
          alignItems: "center",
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
          textColor="#FFFFFF"
        />
      </View>

      <Pressable
        onPress={() => handleCreateRun()}
        disabled={!normalizedCourtId || saving}
        style={({ pressed }) => ({
          marginTop: 24,
          backgroundColor: !normalizedCourtId || saving
            ? "#3F3F46"
            : pressed
              ? "#EA580C"
              : "#F97316",
          paddingVertical: 15,
          borderRadius: 12,
          alignItems: "center",
        })}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "700" }}>
          {saving ? "Creating…" : "Create Run"}
        </Text>
      </Pressable>
    </View>
  );
}
