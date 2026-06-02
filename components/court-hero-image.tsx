import { Image } from "expo-image";
import { Text, View } from "react-native";
import { RunItColors, RunItRadius } from "@/constants/runItTheme";
import type { LiveCourt } from "@/services/live-runs";

type CourtHeroImageProps = {
  court: Pick<LiveCourt, "name" | "type" | "image_url">;
  height?: number;
  rounded?: boolean;
};

export function CourtHeroImage({
  court,
  height = 220,
  rounded = true,
}: CourtHeroImageProps) {
  const uri = court.image_url?.trim();
  const radius = rounded ? RunItRadius.xl : 0;

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{
          width: "100%",
          height,
          borderRadius: radius,
          backgroundColor: RunItColors.darkCard,
        }}
        contentFit="cover"
        transition={200}
      />
    );
  }

  return (
    <View
      style={{
        width: "100%",
        height,
        borderRadius: radius,
        backgroundColor: RunItColors.darkCard,
        borderWidth: 1,
        borderColor: RunItColors.border,
        overflow: "hidden",
        justifyContent: "flex-end",
      }}
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "#0a0a0a",
        }}
      />
      <View
        style={{
          position: "absolute",
          top: "38%",
          left: "8%",
          right: "8%",
          height: 2,
          backgroundColor: "rgba(255,255,255,0.12)",
          borderRadius: 1,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: "38%",
          left: "50%",
          width: 56,
          height: 56,
          marginLeft: -28,
          marginTop: -28,
          borderRadius: 28,
          borderWidth: 2,
          borderColor: "rgba(249,115,22,0.45)",
        }}
      />
      <View
        style={{
          padding: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          backgroundColor: "rgba(0,0,0,0.55)",
        }}
      >
        <Text style={{ fontSize: 28 }}>🏀</Text>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: RunItColors.text,
              fontSize: 15,
              fontWeight: "800",
            }}
            numberOfLines={1}
          >
            {court.name}
          </Text>
          <Text
            style={{
              color: RunItColors.muted,
              fontSize: 12,
              marginTop: 2,
              fontWeight: "600",
            }}
          >
            {court.type} court · Venue preview
          </Text>
        </View>
      </View>
    </View>
  );
}
