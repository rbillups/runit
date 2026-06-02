import { Image } from "expo-image";
import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { RunItColors, RunItRadius } from "@/constants/runItTheme";
import type { LiveCourt } from "@/services/live-runs";
import { supabaseAnonKey, supabaseUrl } from "@/services/supabase";

type CourtHeroImageProps = {
  court: Pick<LiveCourt, "name" | "type" | "image_url" | "photo_name">;
  height?: number;
  rounded?: boolean;
};

function resolveCourtImageUrl(
  court: Pick<LiveCourt, "image_url" | "photo_name">
): { uri: string; viaPhotoProxy: boolean } | null {
  const photoName = court.photo_name?.trim();
  if (photoName && supabaseUrl) {
    const base = supabaseUrl.replace(/\/$/, "");
    return {
      uri: `${base}/functions/v1/place-photo?photoName=${encodeURIComponent(photoName)}`,
      viaPhotoProxy: true,
    };
  }

  const imageUrl = court.image_url?.trim();
  if (imageUrl) {
    return { uri: imageUrl, viaPhotoProxy: false };
  }

  return null;
}

function CourtHeroPlaceholder({
  court,
  height,
  radius,
}: {
  court: Pick<LiveCourt, "name" | "type">;
  height: number;
  radius: number;
}) {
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

export function CourtHeroImage({
  court,
  height = 220,
  rounded = true,
}: CourtHeroImageProps) {
  const radius = rounded ? RunItRadius.xl : 0;
  const imageSource = useMemo(() => resolveCourtImageUrl(court), [court]);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [court.photo_name, court.image_url]);

  if (imageSource && !imageFailed) {
    const { uri, viaPhotoProxy } = imageSource;
    return (
      <Image
        source={{
          uri,
          ...(viaPhotoProxy && supabaseAnonKey
            ? {
                headers: {
                  Authorization: `Bearer ${supabaseAnonKey}`,
                  apikey: supabaseAnonKey,
                },
              }
            : {}),
        }}
        style={{
          width: "100%",
          height,
          borderRadius: radius,
          backgroundColor: RunItColors.darkCard,
        }}
        contentFit="cover"
        transition={200}
        onLoad={() => {
          console.log("Court image loaded", uri);
        }}
        onError={(error) => {
          console.warn("Court image failed", uri, error);
          setImageFailed(true);
        }}
      />
    );
  }

  return (
    <CourtHeroPlaceholder court={court} height={height} radius={radius} />
  );
}
