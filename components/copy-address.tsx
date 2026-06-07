import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import {
  type GestureResponderEvent,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  RunItColors,
  RunItRadius,
  RunItSpacing,
  RunItTypography,
} from "@/constants/runItTheme";

type CopyAddressProps = {
  address: string | null | undefined;
  label?: string;
  /** Use `light` on white event cards; default is dark screens. */
  variant?: "dark" | "light";
  /** When true and address is missing, show muted unavailable text. */
  showUnavailable?: boolean;
  /** Button label before copy; defaults to "Copy". */
  buttonLabel?: string;
  /** Tighter layout for event cards in the nearby feed. */
  compact?: boolean;
};

function stopPressPropagation(event: GestureResponderEvent) {
  event.stopPropagation?.();
}

export function CopyAddress({
  address,
  label,
  variant = "light",
  showUnavailable = false,
  buttonLabel = "Copy",
  compact = false,
}: CopyAddressProps) {
  const [copied, setCopied] = useState(false);
  const trimmed = address?.trim();

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const onLight = variant === "light";
  const labelColor = onLight ? RunItColors.textDim : RunItColors.textDim;
  const addressColor = onLight ? RunItColors.muted : RunItColors.text;

  if (!trimmed) {
    if (!showUnavailable) {
      return null;
    }
    return (
      <View style={{ marginTop: RunItSpacing.sm }}>
        {label ? (
          <Text
            style={{
              ...RunItTypography.label,
              color: labelColor,
              marginBottom: RunItSpacing.xs,
            }}
          >
            {label}
          </Text>
        ) : null}
        <Text style={{ color: labelColor, fontSize: 13 }}>Address unavailable</Text>
      </View>
    );
  }

  const handleCopy = async (event?: GestureResponderEvent) => {
    if (event) {
      stopPressPropagation(event);
    }
    await Clipboard.setStringAsync(trimmed);
    console.log("Address copied", trimmed);
    setCopied(true);
  };

  const copyButtonLabel = copied ? "Copied" : buttonLabel;

  const copyPillStyle = (pressed: boolean) => {
    if (copied) {
      return {
        backgroundColor: onLight ? "rgba(34, 197, 94, 0.18)" : RunItColors.liveSoft,
        borderColor: onLight ? "#15803D" : RunItColors.live,
      };
    }
    return {
      backgroundColor: onLight
        ? RunItColors.accentSoft
        : "rgba(249, 115, 22, 0.22)",
      borderColor: RunItColors.accent,
      opacity: pressed ? 0.85 : 1,
    };
  };

  const copyTextColor = copied
    ? onLight
      ? "#15803D"
      : RunItColors.live
    : RunItColors.accent;

  const pillPadding = compact
    ? { paddingVertical: 6, paddingHorizontal: 12 }
    : { paddingVertical: 10, paddingHorizontal: 16 };

  const pillFontSize = compact ? 12 : 14;

  if (compact) {
    return (
      <View style={{ marginTop: RunItSpacing.sm }}>
        <Pressable
          onPress={(e) => void handleCopy(e)}
          accessibilityRole="button"
          accessibilityLabel={`Copy address: ${trimmed}`}
          style={({ pressed }) => ({
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text
            style={{
              color: addressColor,
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "500",
            }}
            numberOfLines={2}
          >
            {trimmed}
          </Text>
        </Pressable>

        <Pressable
          onPress={(e) => void handleCopy(e)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={copyButtonLabel}
          style={({ pressed }) => ({
            alignSelf: "flex-start",
            marginTop: RunItSpacing.sm,
            borderRadius: RunItRadius.pill,
            borderWidth: 1.5,
            ...pillPadding,
            ...copyPillStyle(pressed),
          })}
        >
          <Text
            style={{
              color: copyTextColor,
              fontSize: pillFontSize,
              fontWeight: "800",
              letterSpacing: 0.3,
            }}
          >
            {copyButtonLabel}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View
      style={{
        marginTop: RunItSpacing.md,
        padding: RunItSpacing.md,
        borderRadius: RunItRadius.lg,
        borderWidth: 1,
        borderColor: onLight ? RunItColors.border : RunItColors.border,
        backgroundColor: onLight ? RunItColors.surface : RunItColors.surface,
      }}
    >
      {label ? (
        <Text
          style={{
            ...RunItTypography.label,
            color: labelColor,
            marginBottom: RunItSpacing.sm,
          }}
        >
          {label}
        </Text>
      ) : null}

      <Pressable
        onPress={(e) => void handleCopy(e)}
        accessibilityRole="button"
        accessibilityLabel={`Copy address: ${trimmed}`}
        style={({ pressed }) => ({
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Text
          style={{
            color: addressColor,
            fontSize: 15,
            lineHeight: 22,
            fontWeight: "500",
          }}
        >
          {trimmed}
        </Text>
        <Text
          style={{
            color: labelColor,
            fontSize: 12,
            marginTop: RunItSpacing.xs,
          }}
        >
          Tap address to copy
        </Text>
      </Pressable>

      <Pressable
        onPress={(e) => void handleCopy(e)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={copyButtonLabel}
        style={({ pressed }) => ({
          alignSelf: "flex-start",
          marginTop: RunItSpacing.md,
          borderRadius: RunItRadius.pill,
          borderWidth: 1.5,
          ...pillPadding,
          ...copyPillStyle(pressed),
        })}
      >
        <Text
          style={{
            color: copyTextColor,
            fontSize: pillFontSize,
            fontWeight: "800",
            letterSpacing: 0.3,
          }}
        >
          {copyButtonLabel}
        </Text>
      </Pressable>
    </View>
  );
}
