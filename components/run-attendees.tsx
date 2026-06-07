import { Pressable, Text, View } from "react-native";
import {
  RunItColors,
  RunItRadius,
  RunItSpacing,
  RunItTypography,
} from "@/constants/runItTheme";
import type { RunAttendee } from "@/services/live-runs";
import {
  getAttendeeDisplayName,
  partitionAttendeesByStatus,
} from "@/services/live-runs";

type RunAttendeesProps = {
  attendees: RunAttendee[];
  compact?: boolean;
  grouped?: boolean;
  label?: string;
  reportable?: boolean;
  currentUserId?: string | null;
  onReportUser?: (attendee: RunAttendee) => void;
};

function AttendeeChips({
  list,
  reportable,
  currentUserId,
  onReportUser,
}: {
  list: RunAttendee[];
  reportable?: boolean;
  currentUserId?: string | null;
  onReportUser?: (attendee: RunAttendee) => void;
}) {
  if (list.length === 0) {
    return null;
  }

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: RunItSpacing.sm }}>
      {list.map((attendee) => (
        <View
          key={attendee.userId}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: RunItSpacing.sm,
            flexWrap: "wrap",
          }}
        >
          <View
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
          {reportable &&
          onReportUser &&
          attendee.userId !== currentUserId ? (
            <Pressable onPress={() => onReportUser(attendee)} hitSlop={8}>
              <Text
                style={{
                  color: RunItColors.textMuted,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                Report
              </Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function CompactGroup({
  title,
  attendees,
}: {
  title: string;
  attendees: RunAttendee[];
}) {
  if (attendees.length === 0) {
    return null;
  }

  return (
    <Text
      style={{
        color: RunItColors.textSecondary,
        fontSize: 13,
        lineHeight: 18,
        marginTop: RunItSpacing.xs,
      }}
    >
      <Text style={{ color: RunItColors.textMuted, fontWeight: "700" }}>{title}: </Text>
      {attendees.map((a) => getAttendeeDisplayName(a.username)).join(", ")}
    </Text>
  );
}

export function RunAttendees({
  attendees,
  compact,
  grouped,
  label,
  reportable,
  currentUserId,
  onReportUser,
}: RunAttendeesProps) {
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

  const { going, maybe } = partitionAttendeesByStatus(attendees);

  if (compact && grouped) {
    return (
      <View style={{ marginTop: RunItSpacing.sm }}>
        <CompactGroup title="Going" attendees={going} />
        <CompactGroup title="Maybe" attendees={maybe} />
      </View>
    );
  }

  if (compact) {
    const names = attendees.map((a) => getAttendeeDisplayName(a.username)).join(", ");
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
          numberOfLines={3}
        >
          {names}
        </Text>
      </View>
    );
  }

  if (grouped) {
    return (
      <View style={{ marginTop: label ? RunItSpacing.sm : RunItSpacing.md }}>
        {label ? (
          <Text style={{ ...RunItTypography.label, marginBottom: RunItSpacing.sm }}>
            {label}
          </Text>
        ) : null}
        {going.length > 0 ? (
          <View style={{ marginBottom: maybe.length > 0 ? RunItSpacing.md : 0 }}>
            {!label ? (
              <Text style={{ ...RunItTypography.label, marginBottom: RunItSpacing.sm }}>
                Going
              </Text>
            ) : null}
            <AttendeeChips
              list={going}
              reportable={reportable}
              currentUserId={currentUserId}
              onReportUser={onReportUser}
            />
          </View>
        ) : null}
        {maybe.length > 0 ? (
          <View>
            <Text style={{ ...RunItTypography.label, marginBottom: RunItSpacing.sm }}>
              Maybe
            </Text>
            <AttendeeChips
              list={maybe}
              reportable={reportable}
              currentUserId={currentUserId}
              onReportUser={onReportUser}
            />
          </View>
        ) : null}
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
      <AttendeeChips
        list={attendees}
        reportable={reportable}
        currentUserId={currentUserId}
        onReportUser={onReportUser}
      />
    </View>
  );
}
