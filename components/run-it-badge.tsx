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
};

export function RunItBadge({ label, variant = "muted" }: RunItBadgeProps) {
  return (
    <View
      style={{
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: RunItRadius.pill,
        borderWidth: 1,
        ...runItBadgeStyle(variant),
      }}
    >
      <Text style={{ fontSize: 12, ...runItBadgeTextStyle(variant) }}>{label}</Text>
    </View>
  );
}
