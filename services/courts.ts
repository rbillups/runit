import { COURTS, type Court } from "@/data/courts";
import { getDistanceMiles } from "@/utils/distance";

export type NearbyCourt = Court & {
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
