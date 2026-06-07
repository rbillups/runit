import { Pressable, Text, View } from "react-native";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
  runItPrimaryButton,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import type { RsvpStatus } from "@/services/live-runs";

type RunRsvpActionsProps = {
  disabled?: boolean;
  busy?: boolean;
  userRsvpStatus: RsvpStatus | null;
  onGoing: () => void;
  onMaybe: () => void;
  onCancel: () => void;
};

export function RunRsvpActions({
  disabled,
  busy,
  userRsvpStatus,
  onGoing,
  onMaybe,
  onCancel,
}: RunRsvpActionsProps) {
  const locked = disabled || busy;

  return (
    <View style={{ marginTop: RunItSpacing.md, gap: RunItSpacing.sm }}>
      <View style={{ flexDirection: "row", gap: RunItSpacing.sm }}>
        <Pressable
          onPress={onGoing}
          disabled={locked}
          style={({ pressed }) => ({
            flex: 1,
            ...runItPrimaryButton(pressed, locked),
            paddingVertical: 11,
            minHeight: 44,
            opacity: userRsvpStatus === "going" ? 1 : locked ? 0.5 : 0.95,
            borderWidth: userRsvpStatus === "going" ? 2 : 0,
            borderColor: userRsvpStatus === "going" ? RunItColors.textOnPrimary : "transparent",
          })}
        >
          <Text
            style={{
              ...RunItTypography.buttonSm,
              color: RunItColors.textOnPrimary,
            }}
          >
            {busy ? "Saving…" : userRsvpStatus === "going" ? "Going ✓" : "Going"}
          </Text>
        </Pressable>

        <Pressable
          onPress={onMaybe}
          disabled={locked}
          style={({ pressed }) => ({
            flex: 1,
            ...runItSecondaryButton(pressed),
            paddingVertical: 11,
            minHeight: 44,
            opacity: userRsvpStatus === "maybe" ? 1 : locked ? 0.5 : 0.95,
            borderWidth: userRsvpStatus === "maybe" ? 2 : 1,
            borderColor:
              userRsvpStatus === "maybe"
                ? RunItColors.accent
                : RunItColors.borderAccent,
          })}
        >
          <Text
            style={{
              ...RunItTypography.buttonSm,
              color:
                userRsvpStatus === "maybe"
                  ? RunItColors.accent
                  : RunItColors.text,
            }}
          >
            {userRsvpStatus === "maybe" ? "Maybe ✓" : "Maybe"}
          </Text>
        </Pressable>
      </View>

      {userRsvpStatus ? (
        <Pressable
          onPress={onCancel}
          disabled={locked}
          style={{ alignItems: "center", paddingVertical: RunItSpacing.xs }}
        >
          <Text style={{ color: RunItColors.textMuted, fontSize: 14, fontWeight: "600" }}>
            Cancel RSVP
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
