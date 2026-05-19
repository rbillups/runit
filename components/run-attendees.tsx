import { Text, View } from "react-native";
import {
  RunItColors,
  RunItRadius,
  RunItSpacing,
  RunItTypography,
} from "@/constants/runItTheme";
import type { RunAttendee } from "@/services/live-runs";
import { getAttendeeDisplayName } from "@/services/live-runs";

type RunAttendeesProps = {
  attendees: RunAttendee[];
  compact?: boolean;
  label?: string;
};

export function RunAttendees({ attendees, compact, label }: RunAttendeesProps) {
  if (attendees.length === 0) {
    return (
      <Text
        style={{
          color: RunItColors.textMuted,
          fontSize: compact ? 13 : 14,
          marginTop: compact ? RunItSpacing.sm : 0,
          fontStyle: "italic",
        }}
      >
        No RSVPs yet
      </Text>
    );
  }

  const names = attendees.map((a) => getAttendeeDisplayName(a.username)).join(", ");

  if (compact) {
    return (
      <View style={{ marginTop: RunItSpacing.sm }}>
        {label ? (
          <Text style={{ ...RunItTypography.label, marginBottom: 4 }}>{label}</Text>
        ) : null}
        <Text
          style={{
            color: RunItColors.textSecondary,
            fontSize: 13,
            lineHeight: 18,
          }}
          numberOfLines={2}
        >
          {names}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ marginTop: label ? RunItSpacing.sm : RunItSpacing.md }}>
      {label ? (
        <Text style={{ ...RunItTypography.label, marginBottom: RunItSpacing.sm }}>
          {label}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: RunItSpacing.sm }}>
        {attendees.map((attendee) => (
          <View
            key={attendee.userId}
            style={{
              backgroundColor: RunItColors.chip,
              borderRadius: RunItRadius.pill,
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderWidth: 1,
              borderColor: RunItColors.borderAccent,
            }}
          >
            <Text style={{ color: RunItColors.text, fontSize: 13, fontWeight: "700" }}>
              {getAttendeeDisplayName(attendee.username)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
