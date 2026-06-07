import { openBrowserAsync, WebBrowserPresentationStyle } from "expo-web-browser";
import { Pressable, Text } from "react-native";
import { RunItColors, RunItSpacing, RunItTypography } from "@/constants/runItTheme";

type OpenLinkButtonProps = {
  label: string;
  url: string;
};

export function OpenLinkButton({ label, url }: OpenLinkButtonProps) {
  return (
    <Pressable
      onPress={() =>
        void openBrowserAsync(url, {
          presentationStyle: WebBrowserPresentationStyle.AUTOMATIC,
        })
      }
      style={({ pressed }) => ({
        paddingVertical: RunItSpacing.md,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ ...RunItTypography.link, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function OpenLinkText({
  label,
  url,
  muted,
}: OpenLinkButtonProps & { muted?: boolean }) {
  return (
    <Pressable
      onPress={() =>
        void openBrowserAsync(url, {
          presentationStyle: WebBrowserPresentationStyle.AUTOMATIC,
        })
      }
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Text
        style={{
          color: muted ? RunItColors.textMuted : RunItColors.accent,
          fontSize: 14,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
