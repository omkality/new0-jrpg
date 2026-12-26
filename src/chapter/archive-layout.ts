import type { Obstacle } from "../world-layout.ts";

// The paired piers stand on the curbs. The lowered water leaves a dry,
// eight-metre-wide causeway between the two deep stacks.
export const ARCHIVE_PIERS = [-104, -108, -113, -118, -123, -128, -132];
export const ARCHIVE_WALLS: Obstacle[] = [
  { x: 0, z: -113, hx: 2.2, hz: 0.16, minY: 2.3, maxY: 6.6, door: "sluice" },
  ...[-1, 1].flatMap((side) => [
    { x: side * 4.12, z: -118, hx: 0.12, hz: 15, minY: 2, maxY: 2.59 },
    { x: side * 7.67, z: -118, hx: 0.22, hz: 15, minY: 2, maxY: 14 },
    { x: side * 4.85, z: -113, hx: 2.65, hz: 0.46, minY: 2, maxY: 6.6 },
    ...ARCHIVE_PIERS.map((z) => ({
      x: side * 4.46,
      z,
      hx: 0.5,
      hz: 0.5,
      minY: 2,
      maxY: 9,
    })),
  ]),
];
