import type { TextStyle, ViewStyle } from "react-native";

/** UP Next design tokens — light mode (internal file name unchanged for imports). */
export const RunItColors = {
  background: "#F7F7F5",
  surface: "#FFFFFF",
  card: "#FFFFFF",
  darkCard: "#F2F2F0",
  lightCard: "#FFFFFF",
  cardElevated: "#FFFFFF",
  cardPressed: "#EFEFEF",
  border: "#E5E5E5",
  borderSubtle: "#EFEFEF",
  borderAccent: "#D4D4D4",
  text: "#111111",
  darkText: "#111111",
  textSecondary: "#111111",
  textMuted: "#666666",
  muted: "#666666",
  textDim: "#8A8A8A",
  textOnPrimary: "#FFFFFF",
  accent: "#F97316",
  accentPressed: "#C2410C",
  accentSoft: "rgba(249, 115, 22, 0.12)",
  accentBorder: "rgba(249, 115, 22, 0.35)",
  live: "#15803D",
  success: "#22C55E",
  liveSoft: "rgba(34, 197, 94, 0.12)",
  liveBorder: "#86EFAC",
  warning: "#CA8A04",
  error: "#DC2626",
  danger: "#DC2626",
  errorSoft: "rgba(220, 38, 38, 0.08)",
  disabled: "#D4D4D4",
  chip: "#F3F3F3",
  placeholderBackground: "#F2F2F0",
  pillBackground: "#F3F3F3",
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
    color: RunItColors.textDim,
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
    color: RunItColors.textOnPrimary,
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
    backgroundColor: RunItColors.card,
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
    borderWidth: 1,
    borderColor: RunItColors.border,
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
    borderColor: RunItColors.border,
  };
}

export function runItGhostButton(pressed: boolean): ViewStyle {
  return {
    paddingVertical: RunItSpacing.md,
    paddingHorizontal: RunItSpacing.lg,
    borderRadius: RunItRadius.lg,
    alignItems: "center",
    backgroundColor: pressed ? RunItColors.cardPressed : RunItColors.surface,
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
  _onLight?: boolean
): ViewStyle {
  switch (variant) {
    case "live":
      return { backgroundColor: RunItColors.liveSoft, borderColor: RunItColors.liveBorder };
    case "active":
    case "upcoming":
      return { backgroundColor: RunItColors.accentSoft, borderColor: "#FDBA74" };
    case "type":
      return { backgroundColor: RunItColors.chip, borderColor: RunItColors.border };
    default:
      return { backgroundColor: RunItColors.chip, borderColor: RunItColors.border };
  }
}

export function runItBadgeTextStyle(
  variant: RunStatusBadgeVariant,
  _onLight?: boolean
): TextStyle {
  switch (variant) {
    case "live":
      return { color: RunItColors.live, fontWeight: "700" };
    case "active":
    case "upcoming":
      return { color: RunItColors.accentPressed, fontWeight: "700" };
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
  if (nextRunTime.startsWith("Live now")) {
    return "live";
  }
  if (nextRunTime.startsWith("Likely active")) {
    return "active";
  }
  return "upcoming";
}
