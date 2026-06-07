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
        backgroundColor: RunItColors.placeholderBackground,
        borderWidth: 1,
        borderColor: RunItColors.border,
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          top: "36%",
          left: "10%",
          right: "10%",
          height: 2,
          backgroundColor: "rgba(0,0,0,0.08)",
          borderRadius: 1,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: "36%",
          left: "50%",
          width: 52,
          height: 52,
          marginLeft: -26,
          marginTop: -26,
          borderRadius: 26,
          borderWidth: 2,
          borderColor: "rgba(249,115,22,0.35)",
        }}
      />
      <View style={{ alignItems: "center", paddingHorizontal: 24 }}>
        <Text style={{ fontSize: 32, marginBottom: 8 }}>🏀</Text>
        <Text
          style={{
            color: RunItColors.text,
            fontSize: 15,
            fontWeight: "800",
          }}
        >
          Venue preview
        </Text>
        <Text
          style={{
            color: RunItColors.textDim,
            fontSize: 12,
            marginTop: 4,
            fontWeight: "600",
          }}
        >
          Photo coming soon
        </Text>
        <Text
          style={{
            color: RunItColors.muted,
            fontSize: 11,
            marginTop: 6,
            fontWeight: "500",
          }}
          numberOfLines={1}
        >
          {court.name} · {court.type}
        </Text>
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
          backgroundColor: RunItColors.placeholderBackground,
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
