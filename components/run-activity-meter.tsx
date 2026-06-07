import { Text, View } from "react-native";
import {
  RunItColors,
  RunItSpacing,
  RunItTypography,
} from "@/constants/runItTheme";
import {
  getRunActivityLabel,
  getRunActivityLevel,
  getRunActivitySegmentCount,
} from "@/utils/run-activity";

type RunActivityMeterProps = {
  goingCount: number;
  maybeCount?: number;
  compact?: boolean;
  onDark?: boolean;
};

export function RunActivityMeter({
  goingCount,
  maybeCount = 0,
  compact,
  onDark = false,
}: RunActivityMeterProps) {
  const level = getRunActivityLevel(goingCount);
  const filled = getRunActivitySegmentCount(level);
  const label = getRunActivityLabel(goingCount, maybeCount);
  const track = onDark ? RunItColors.border : "#E5E5E5";
  const fill =
    level === "packed"
      ? RunItColors.accent
      : level === "active"
        ? RunItColors.success
        : level === "light"
          ? RunItColors.warning
          : RunItColors.muted;

  return (
    <View style={{ gap: compact ? 4 : 6 }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text
          style={{
            ...RunItTypography.label,
            fontSize: compact ? 10 : 11,
            color: onDark ? RunItColors.muted : RunItColors.darkText,
            opacity: onDark ? 1 : 0.55,
          }}
        >
          Run Activity
        </Text>
        <Text
          style={{
            fontSize: compact ? 11 : 12,
            fontWeight: "700",
            color: onDark ? RunItColors.textSecondary : RunItColors.darkText,
          }}
        >
          {label}
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: compact ? 5 : 6,
              borderRadius: 999,
              backgroundColor: i < filled ? fill : track,
            }}
          />
        ))}
      </View>
    </View>
  );
}
