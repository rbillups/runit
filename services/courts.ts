import { COURTS, type Court } from "@/data/courts";
import {
  getNextRunForCourt,
  getPlayersGoingForCourt,
} from "@/services/runs-store";
import { getDistanceMiles } from "@/utils/distance";

export type NearbyCourt = Omit<Court, "playersGoing" | "nextRunTime"> & {
  playersGoing: number;
  nextRunTime: string | null;
  distanceMiles: number;
};

export function getNearbyCourts(
  userLat: number,
  userLon: number
): NearbyCourt[] {
  const toSortableDistance = (distance: number) =>
    Number.isFinite(distance) ? distance : Number.POSITIVE_INFINITY;

  return COURTS.map((court) => ({
    ...court,
    playersGoing: getPlayersGoingForCourt(court.id),
    nextRunTime: getNextRunForCourt(court.id)?.time ?? null,
    distanceMiles: getDistanceMiles(
      userLat,
      userLon,
      court.latitude,
      court.longitude
    ),
  })).sort(
    (a, b) =>
      toSortableDistance(a.distanceMiles) - toSortableDistance(b.distanceMiles)
  );
}
