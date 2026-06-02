import { Text, View } from "react-native";
import {
  runItBadgeStyle,
  runItBadgeTextStyle,
  RunItRadius,
  type RunStatusBadgeVariant,
} from "@/constants/runItTheme";

type RunItBadgeProps = {
  label: string;
  variant?: RunStatusBadgeVariant;
  onLight?: boolean;
};

export function RunItBadge({
  label,
  variant = "muted",
  onLight,
}: RunItBadgeProps) {
  return (
    <View
      style={{
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: RunItRadius.pill,
        borderWidth: 1,
        ...runItBadgeStyle(variant, onLight),
      }}
    >
      <Text style={{ fontSize: 12, ...runItBadgeTextStyle(variant, onLight) }}>
        {label}
      </Text>
    </View>
  );
}
