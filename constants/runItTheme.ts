import type { TextStyle, ViewStyle } from "react-native";

/** UP Next design tokens (internal file name unchanged for imports). */
export const RunItColors = {
  background: "#000000",
  surface: "#111111",
  darkCard: "#151515",
  lightCard: "#FFFFFF",
  card: "#151515",
  cardElevated: "#111111",
  cardPressed: "#1A1A1A",
  border: "#262626",
  borderSubtle: "#262626",
  borderAccent: "#404040",
  text: "#FFFFFF",
  darkText: "#111111",
  textSecondary: "#F5F5F5",
  textMuted: "#A3A3A3",
  muted: "#A3A3A3",
  textDim: "#737373",
  accent: "#F97316",
  accentPressed: "#EA580C",
  accentSoft: "rgba(249, 115, 22, 0.14)",
  accentBorder: "rgba(249, 115, 22, 0.45)",
  live: "#22C55E",
  success: "#22C55E",
  liveSoft: "rgba(34, 197, 94, 0.14)",
  liveBorder: "rgba(34, 197, 94, 0.4)",
  warning: "#FACC15",
  error: "#EF4444",
  danger: "#EF4444",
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
  xl: 24,
  pill: 999,
} as const;

export const RunItTypography = {
  brand: {
    fontSize: 52,
    fontWeight: "900",
    color: RunItColors.text,
    letterSpacing: -2,
    lineHeight: 56,
  } satisfies TextStyle,
  brandSm: {
    fontSize: 36,
    fontWeight: "900",
    color: RunItColors.text,
    letterSpacing: -1.2,
  } satisfies TextStyle,
  hero: {
    fontSize: 44,
    fontWeight: "900",
    color: RunItColors.text,
    letterSpacing: -1.5,
  } satisfies TextStyle,
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: RunItColors.text,
    letterSpacing: -0.5,
  } satisfies TextStyle,
  titleSm: {
    fontSize: 22,
    fontWeight: "800",
    color: RunItColors.text,
    letterSpacing: -0.3,
  } satisfies TextStyle,
  subtitle: {
    fontSize: 16,
    color: RunItColors.muted,
    lineHeight: 24,
  } satisfies TextStyle,
  body: {
    fontSize: 15,
    color: RunItColors.muted,
    lineHeight: 22,
  } satisfies TextStyle,
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: RunItColors.muted,
    textTransform: "uppercase",
    letterSpacing: 1,
  } satisfies TextStyle,
  caption: {
    fontSize: 13,
    color: RunItColors.textDim,
  } satisfies TextStyle,
  button: {
    fontSize: 16,
    fontWeight: "800",
    color: RunItColors.text,
  } satisfies TextStyle,
  buttonSm: {
    fontSize: 14,
    fontWeight: "700",
    color: RunItColors.text,
  } satisfies TextStyle,
  link: {
    fontSize: 15,
    fontWeight: "700",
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
    backgroundColor: RunItColors.darkCard,
    borderRadius: RunItRadius.xl,
    borderWidth: 1,
    borderColor: RunItColors.border,
    padding: RunItSpacing.lg,
    ...extra,
  };
}

export function runItCardActive(extra?: ViewStyle): ViewStyle {
  return runItCard({
    borderColor: RunItColors.accentBorder,
    backgroundColor: RunItColors.surface,
    ...extra,
  });
}

export function runItEventCard(extra?: ViewStyle): ViewStyle {
  return {
    backgroundColor: RunItColors.lightCard,
    borderRadius: RunItRadius.xl,
    overflow: "hidden",
    ...extra,
  };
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
    paddingVertical: 16,
    paddingHorizontal: RunItSpacing.xl,
    borderRadius: RunItRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 54,
  };
}

export function runItSecondaryButton(pressed: boolean): ViewStyle {
  return {
    backgroundColor: pressed ? RunItColors.cardPressed : RunItColors.surface,
    paddingVertical: 14,
    borderRadius: RunItRadius.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: RunItColors.borderAccent,
  };
}

export function runItGhostButton(pressed: boolean): ViewStyle {
  return {
    paddingVertical: RunItSpacing.md,
    paddingHorizontal: RunItSpacing.lg,
    borderRadius: RunItRadius.lg,
    alignItems: "center",
    backgroundColor: pressed ? RunItColors.cardPressed : "transparent",
    borderWidth: 1,
    borderColor: RunItColors.border,
  };
}

export function runItInput(extra?: TextStyle): TextStyle {
  return {
    marginTop: RunItSpacing.sm,
    backgroundColor: RunItColors.surface,
    borderWidth: 1,
    borderColor: RunItColors.border,
    borderRadius: RunItRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: RunItColors.text,
    fontSize: 16,
    ...extra,
  };
}

export function runItSearchInput(focused?: boolean): TextStyle {
  return runItInput({
    marginTop: RunItSpacing.md,
    borderRadius: RunItRadius.lg,
    backgroundColor: RunItColors.surface,
    borderColor: focused ? RunItColors.accentBorder : RunItColors.border,
  });
}

export type RunStatusBadgeVariant = "live" | "active" | "upcoming" | "muted" | "type";

export function runItBadgeStyle(
  variant: RunStatusBadgeVariant,
  onLight?: boolean
): ViewStyle {
  if (onLight) {
    switch (variant) {
      case "live":
        return { backgroundColor: "rgba(34,197,94,0.12)", borderColor: "#86EFAC" };
      case "active":
      case "upcoming":
        return { backgroundColor: "rgba(249,115,22,0.12)", borderColor: "#FDBA74" };
      default:
        return { backgroundColor: "#F5F5F5", borderColor: "#E5E5E5" };
    }
  }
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
        backgroundColor: RunItColors.surface,
        borderColor: RunItColors.borderAccent,
      };
    case "type":
      return {
        backgroundColor: RunItColors.chip,
        borderColor: RunItColors.border,
      };
    default:
      return {
        backgroundColor: RunItColors.surface,
        borderColor: RunItColors.border,
      };
  }
}

export function runItBadgeTextStyle(
  variant: RunStatusBadgeVariant,
  onLight?: boolean
): TextStyle {
  if (onLight) {
    switch (variant) {
      case "live":
        return { color: "#15803D", fontWeight: "700" };
      case "active":
      case "upcoming":
        return { color: "#C2410C", fontWeight: "700" };
      default:
        return { color: "#525252", fontWeight: "600" };
    }
  }
  switch (variant) {
    case "live":
      return { color: RunItColors.live, fontWeight: "700" };
    case "active":
    case "upcoming":
      return { color: RunItColors.accent, fontWeight: "700" };
    default:
      return { color: RunItColors.muted, fontWeight: "600" };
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
