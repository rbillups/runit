import type { TextStyle, ViewStyle } from "react-native";

export const RunItColors = {
  background: "#0B0B0B",
  card: "#151515",
  cardElevated: "#171717",
  cardPressed: "#1F1F1F",
  border: "#262626",
  borderSubtle: "#27272A",
  borderAccent: "#3F3F46",
  text: "#FFFFFF",
  textSecondary: "#E5E7EB",
  textMuted: "#A3A3A3",
  textDim: "#6B7280",
  accent: "#F97316",
  accentPressed: "#EA580C",
  accentSoft: "rgba(249, 115, 22, 0.14)",
  accentBorder: "rgba(249, 115, 22, 0.45)",
  live: "#22C55E",
  liveSoft: "rgba(34, 197, 94, 0.14)",
  liveBorder: "rgba(34, 197, 94, 0.4)",
  error: "#EF4444",
  errorSoft: "rgba(239, 68, 68, 0.12)",
  disabled: "#3F3F46",
  chip: "#262626",
} as const;

export const RunItSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RunItRadius = {
  sm: 10,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const RunItTypography = {
  hero: {
    fontSize: 44,
    fontWeight: "800",
    color: RunItColors.text,
    letterSpacing: -1,
  } satisfies TextStyle,
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: RunItColors.text,
  } satisfies TextStyle,
  titleSm: {
    fontSize: 22,
    fontWeight: "700",
    color: RunItColors.text,
  } satisfies TextStyle,
  subtitle: {
    fontSize: 16,
    color: RunItColors.textMuted,
    lineHeight: 24,
  } satisfies TextStyle,
  body: {
    fontSize: 15,
    color: RunItColors.textMuted,
    lineHeight: 22,
  } satisfies TextStyle,
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: RunItColors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  } satisfies TextStyle,
  caption: {
    fontSize: 13,
    color: RunItColors.textDim,
  } satisfies TextStyle,
  button: {
    fontSize: 16,
    fontWeight: "700",
    color: RunItColors.text,
  } satisfies TextStyle,
  buttonSm: {
    fontSize: 14,
    fontWeight: "600",
    color: RunItColors.text,
  } satisfies TextStyle,
  link: {
    fontSize: 15,
    fontWeight: "600",
    color: RunItColors.accent,
  } satisfies TextStyle,
} as const;

export function runItScreenPadding(insets: {
  top: number;
  bottom: number;
}): ViewStyle {
  return {
    flex: 1,
    backgroundColor: RunItColors.background,
    paddingTop: insets.top + RunItSpacing.sm,
    paddingHorizontal: RunItSpacing.xl,
    paddingBottom: Math.max(insets.bottom, RunItSpacing.lg) + RunItSpacing.sm,
  };
}

export function runItCard(extra?: ViewStyle): ViewStyle {
  return {
    backgroundColor: RunItColors.cardElevated,
    borderRadius: RunItRadius.md,
    borderWidth: 1,
    borderColor: RunItColors.borderSubtle,
    padding: RunItSpacing.lg,
    ...extra,
  };
}

export function runItCardActive(extra?: ViewStyle): ViewStyle {
  return runItCard({
    borderColor: RunItColors.accentBorder,
    backgroundColor: RunItColors.card,
    ...extra,
  });
}

export function runItPrimaryButton(
  pressed: boolean,
  disabled?: boolean
): ViewStyle {
  return {
    backgroundColor: disabled
      ? RunItColors.disabled
      : pressed
        ? RunItColors.accentPressed
        : RunItColors.accent,
    paddingVertical: 15,
    paddingHorizontal: RunItSpacing.xl,
    borderRadius: RunItRadius.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  };
}

export function runItSecondaryButton(pressed: boolean): ViewStyle {
  return {
    backgroundColor: pressed ? RunItColors.cardPressed : RunItColors.cardElevated,
    paddingVertical: 14,
    borderRadius: RunItRadius.md,
    alignItems: "center",
    borderWidth: 1,
    borderColor: RunItColors.borderAccent,
  };
}

export function runItGhostButton(pressed: boolean): ViewStyle {
  return {
    paddingVertical: RunItSpacing.md,
    paddingHorizontal: RunItSpacing.lg,
    borderRadius: RunItRadius.sm,
    alignItems: "center",
    backgroundColor: pressed ? RunItColors.cardPressed : "transparent",
    borderWidth: 1,
    borderColor: RunItColors.border,
  };
}

export function runItInput(extra?: TextStyle): TextStyle {
  return {
    marginTop: RunItSpacing.sm,
    backgroundColor: RunItColors.cardElevated,
    borderWidth: 1,
    borderColor: RunItColors.borderSubtle,
    borderRadius: RunItRadius.sm,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: RunItColors.text,
    fontSize: 16,
    ...extra,
  };
}

export function runItSearchInput(focused?: boolean): TextStyle {
  return runItInput({
    marginTop: RunItSpacing.lg,
    borderColor: focused ? RunItColors.accentBorder : RunItColors.borderSubtle,
  });
}

export type RunStatusBadgeVariant = "live" | "active" | "upcoming" | "muted" | "type";

export function runItBadgeStyle(variant: RunStatusBadgeVariant): ViewStyle {
  switch (variant) {
    case "live":
      return {
        backgroundColor: RunItColors.liveSoft,
        borderColor: RunItColors.liveBorder,
      };
    case "active":
      return {
        backgroundColor: RunItColors.accentSoft,
        borderColor: RunItColors.accentBorder,
      };
    case "upcoming":
      return {
        backgroundColor: RunItColors.card,
        borderColor: RunItColors.borderAccent,
      };
    case "type":
      return {
        backgroundColor: RunItColors.card,
        borderColor: RunItColors.border,
      };
    default:
      return {
        backgroundColor: RunItColors.card,
        borderColor: RunItColors.borderSubtle,
      };
  }
}

export function runItBadgeTextStyle(variant: RunStatusBadgeVariant): TextStyle {
  switch (variant) {
    case "live":
      return { color: RunItColors.live, fontWeight: "700" };
    case "active":
    case "upcoming":
      return { color: RunItColors.accent, fontWeight: "700" };
    default:
      return { color: RunItColors.textMuted, fontWeight: "600" };
  }
}

export function getCourtListBadgeVariant(
  nextRunTime: string | null
): RunStatusBadgeVariant {
  if (!nextRunTime) {
    return "muted";
  }
  if (nextRunTime === "Live now") {
    return "live";
  }
  if (nextRunTime === "Likely active") {
    return "active";
  }
  return "upcoming";
}
