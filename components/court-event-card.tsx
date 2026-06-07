import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { CopyAddress } from "@/components/copy-address";
import { CourtHeroImage } from "@/components/court-hero-image";
import { RunActivityMeter } from "@/components/run-activity-meter";
import { RunItBadge } from "@/components/run-it-badge";
import {
  RunItColors,
  RunItRadius,
  RunItSpacing,
  RunItTypography,
  getCourtListBadgeVariant,
  runItPrimaryButton,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import { formatRsvpCounts } from "@/services/live-runs";
import type { LiveCourt } from "@/services/live-runs";

export type CourtEventCardData = LiveCourt & {
  playersGoing: number;
  maybeGoing: number;
  nextRunTime: string | null;
  distanceMiles: number;
  primaryRunId: string | null;
};

type CourtEventCardProps = {
  court: CourtEventCardData;
  sortLat: number;
  sortLon: number;
};

function getRunStatusLabel(nextRunTime: string | null): string {
  if (!nextRunTime) {
    return "No runs posted";
  }
  return nextRunTime;
}

export function CourtEventCard({ court, sortLat, sortLon }: CourtEventCardProps) {
  const router = useRouter();
  const hasRun = Boolean(court.primaryRunId);
  const statusVariant = getCourtListBadgeVariant(court.nextRunTime);

  const openCourt = () => {
    router.push({
      pathname: "/court/[id]",
      params: {
        id: court.id,
        latitude: String(sortLat),
        longitude: String(sortLon),
      },
    });
  };

  const openRun = () => {
    if (court.primaryRunId) {
      router.push({
        pathname: "/run/[id]",
        params: { id: court.primaryRunId },
      });
      return;
    }
    openCourt();
  };

  const startRun = () => {
    router.push({
      pathname: "/create-run",
      params: {
        courtId: court.id,
        latitude: String(sortLat),
        longitude: String(sortLon),
      },
    });
  };

  return (
    <View
      style={{
        backgroundColor: RunItColors.lightCard,
        borderRadius: RunItRadius.xl,
        overflow: "hidden",
        marginBottom: RunItSpacing.lg,
      }}
    >
      <Pressable onPress={openCourt}>
        <CourtHeroImage court={court} height={200} rounded={false} />
      </Pressable>

      <View style={{ padding: RunItSpacing.lg }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: RunItSpacing.sm,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: RunItColors.darkText,
                fontSize: 22,
                fontWeight: "900",
                letterSpacing: -0.5,
              }}
              numberOfLines={2}
            >
              {court.name}
            </Text>
            <CopyAddress
              address={court.address}
              variant="light"
              showUnavailable={false}
              compact
            />
          </View>
          <View
            style={{
              backgroundColor: RunItColors.darkText,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: RunItRadius.sm,
            }}
          >
            <Text
              style={{
                color: RunItColors.lightCard,
                fontSize: 12,
                fontWeight: "800",
              }}
            >
              Free
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: RunItSpacing.sm,
            marginTop: RunItSpacing.md,
          }}
        >
          <RunItBadge
            label={`${court.distanceMiles.toFixed(1)} mi`}
            variant="type"
            onLight
          />
          <RunItBadge label={court.type} variant="type" onLight />
          <RunItBadge
            label={getRunStatusLabel(court.nextRunTime)}
            variant={statusVariant}
            onLight
          />
        </View>

        <Text
          style={{
            color: RunItColors.darkText,
            fontSize: 14,
            fontWeight: "600",
            marginTop: RunItSpacing.md,
          }}
        >
          {court.playersGoing > 0 || court.maybeGoing > 0
            ? formatRsvpCounts(court.playersGoing, court.maybeGoing)
            : "Be the first to RSVP"}
        </Text>

        <View style={{ marginTop: RunItSpacing.md }}>
          <RunActivityMeter
            goingCount={court.playersGoing}
            maybeCount={court.maybeGoing}
            compact
            onDark={false}
          />
        </View>

        <View style={{ marginTop: RunItSpacing.lg, gap: RunItSpacing.sm }}>
          {hasRun ? (
            <>
              <Pressable
                onPress={openRun}
                style={({ pressed }) => ({
                  ...runItPrimaryButton(pressed),
                  borderRadius: RunItRadius.lg,
                })}
              >
                <Text style={RunItTypography.button}>RSVP</Text>
              </Pressable>
              <Pressable
                onPress={openCourt}
                style={({ pressed }) => ({
                  ...runItSecondaryButton(pressed),
                  borderRadius: RunItRadius.lg,
                  borderColor: "#D4D4D4",
                  backgroundColor: pressed ? "#F5F5F5" : "#FAFAFA",
                })}
              >
                <Text
                  style={{
                    ...RunItTypography.buttonSm,
                    color: RunItColors.darkText,
                  }}
                >
                  View Court
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                onPress={startRun}
                style={({ pressed }) => ({
                  ...runItPrimaryButton(pressed),
                  borderRadius: RunItRadius.lg,
                })}
              >
                <Text style={RunItTypography.button}>Start Run</Text>
              </Pressable>
              <Pressable
                onPress={openCourt}
                style={({ pressed }) => ({
                  ...runItSecondaryButton(pressed),
                  borderRadius: RunItRadius.lg,
                  borderColor: "#D4D4D4",
                  backgroundColor: pressed ? "#F5F5F5" : "#FAFAFA",
                })}
              >
                <Text
                  style={{
                    ...RunItTypography.buttonSm,
                    color: RunItColors.darkText,
                  }}
                >
                  View Court
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
