import { Text, View } from "react-native";
import type { RunAttendee } from "@/services/live-runs";
import { getAttendeeDisplayName } from "@/services/live-runs";

type RunAttendeesProps = {
  attendees: RunAttendee[];
  compact?: boolean;
};

export function RunAttendees({ attendees, compact }: RunAttendeesProps) {
  if (attendees.length === 0) {
    return (
      <Text
        style={{
          color: "#9CA3AF",
          fontSize: compact ? 13 : 14,
          marginTop: compact ? 6 : 0,
        }}
      >
        No RSVPs yet
      </Text>
    );
  }

  const label = attendees.map((a) => getAttendeeDisplayName(a.username)).join(", ");

  if (compact) {
    return (
      <Text
        style={{
          color: "#D1D5DB",
          fontSize: 13,
          marginTop: 6,
          lineHeight: 18,
        }}
        numberOfLines={2}
      >
        {label}
      </Text>
    );
  }

  return (
    <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {attendees.map((attendee) => (
        <View
          key={attendee.userId}
          style={{
            backgroundColor: "#262626",
            borderRadius: 999,
            paddingVertical: 6,
            paddingHorizontal: 10,
            borderWidth: 1,
            borderColor: "#3F3F46",
          }}
        >
          <Text style={{ color: "#F3F4F6", fontSize: 13, fontWeight: "600" }}>
            {getAttendeeDisplayName(attendee.username)}
          </Text>
        </View>
      ))}
    </View>
  );
}
