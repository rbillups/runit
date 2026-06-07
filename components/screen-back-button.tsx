import { useRouter } from "expo-router";
import { Pressable, Text } from "react-native";
import { RunItColors } from "@/constants/runItTheme";

type ScreenBackButtonProps = {
  /** Extra space below the button (default 12). */
  marginBottom?: number;
};

export function ScreenBackButton({ marginBottom = 12 }: ScreenBackButtonProps) {
  const router = useRouter();

  if (!router.canGoBack()) {
    return null;
  }

  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={({ pressed }) => ({
        alignSelf: "flex-start",
        marginBottom,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ color: RunItColors.textDim, fontSize: 28, lineHeight: 32 }}>←</Text>
    </Pressable>
  );
}
