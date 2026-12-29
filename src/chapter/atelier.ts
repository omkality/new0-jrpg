import type { Obstacle } from "../world-layout.ts";
import { INSCRIPTION, type ViewShot, type Sign } from "./bell-quest.ts";

// Both branches meet behind a bolt that can only be lifted from the workshop.
// Wall segments describe the inner edge of the masonry, in world coordinates.
function slab(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  door?: string,
  top = 11,
): Obstacle {
  return {
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    hx: (x1 - x0) / 2,
    hz: (z1 - z0) / 2,
    minY: 2.25,
    maxY: top,
    door,
  };
}
const lintel = (o: Obstacle, height: number) => [
  o,
  { ...o, door: undefined, minY: 2.4 + height, maxY: 11 },
];
export const WING_WALLS: Obstacle[] = [
  // Keep the original east boundary everywhere except the two entrances.
  { ...slab(7.43, 7.85, -24, 14), minY: -2 },
  slab(7.43, 7.85, -43.7, -28),
  { ...slab(7.43, 7.85, -232, -47.7), maxY: 30 },
  { ...slab(7.43, 7.85, -47.7, -43.7), minY: 5.6 },
  slab(7.1, 14, -24, -23.65),
  slab(7.1, 14, -28.35, -28),
  slab(7.1, 21.3, -48, -47.7),
  slab(7.1, 17, -43.7, -43.4),
  slab(16.7, 17, -43.7, -34),
  slab(21, 21.3, -47.7, -34),
  slab(13.7, 14, -24.5, -21.7),
  slab(13.7, 14, -34.3, -27.5),
  ...lintel(slab(13.7, 14, -27.5, -24.5, "atelier", 5.5), 3.1),
  slab(14, 24.3, -22, -21.7),
  slab(14, 17.5, -34.3, -34),
  slab(20.5, 24.3, -34.3, -34),
  ...lintel(slab(17.5, 20.5, -34.3, -34, "grille", 5.5), 3.1),
  slab(24, 24.3, -34, -29.5),
  slab(24, 24.3, -26.5, -22),
  ...lintel(slab(24, 24.3, -29.5, -26.5, "curtain", 6.7), 4.3),
  slab(24, 32.3, -24, -23.7),
  slab(24, 32.3, -32.3, -32),
  slab(32, 32.3, -32, -24),
  slab(19.82, 20.74, -46.56, -45.04, undefined, 3.44),
  slab(16.9, 19.1, -29, -26, undefined, 3.38),
  slab(28.9, 30.5, -28.8, -27.2, undefined, 3.59),
];
export type WingSite =
  "locked" | "door" | "shears" | "bolt" | "pattern" | "seam" | "spindle";
export type WingScreen = WingSite | "tailoring" | "unstitched";
type TraceEvent =
  | "promise"
  | "solo"
  | "release"
  | "cloak"
  | "gift"
  | "choir"
  | "key"
  | "atelier"
  | "curtain"
  | "spindle"
  | "mimic"
  | "hint"
  | "bell"
  | "archive"
  | "tower"
  | "dawn"
  | Sign;
export const STITCHES = [0, 2, 4, 1, 3, 0];
export const WING_SHOTS: Record<WingScreen, ViewShot> = {
  locked: {
    eye: { x: 9.55, y: 4.08, z: -26.15 },
    target: { x: 13.9, y: 3.98, z: -26 },
  },
  door: {
    eye: { x: 9.55, y: 4.08, z: -26.15 },
    target: { x: 13.9, y: 3.98, z: -26 },
  },
  shears: {
    eye: { x: 18.5, y: 4.28, z: -45.52 },
    target: { x: 20.28, y: 3.54, z: -45.8 },
  },
  tailoring: {
    eye: { x: 20.33, y: 5.94, z: -27.6 },
    target: { x: 18, y: 3.37, z: -27.5 },
  },
  pattern: {
    eye: { x: 15.61, y: 5.39, z: -26.67 },
    target: { x: 18, y: 3.45, z: -27.5 },
  },
  seam: {
    eye: { x: 19.8, y: 4.39, z: -28 },
    target: { x: 23.87, y: 4.39, z: -28 },
  },
  unstitched: {
    eye: { x: 20.2, y: 4.18, z: -28 },
    target: { x: 24, y: 4.08, z: -28 },
  },
  bolt: {
    eye: { x: 19, y: 4.16, z: -30.18 },
    target: { x: 19, y: 3.9, z: -34 },
  },
  spindle: {
    eye: { x: 27.43, y: 4.55, z: -27.73 },
    target: { x: 29.7, y: 4.12, z: -28 },
  },
};
const THREADS = ["spindle", "seals", "mimic", "cloak", "gift"] as const;
type DemoReward = { threads: (typeof THREADS)[number][] } & (
  | { reward: "none"; percent: 0; code: null }
  | { reward: "shipping"; percent: 0; code: "DEMO-NEW0-SHIP" }
  | { reward: "discount"; percent: 10; code: "DEMO-NEW0-10" }
);

// Match the receipt to this run, even if a cached API still awards the spindle 10%.
export function isDemoReward(
  data: unknown,
  events: readonly TraceEvent[],
): data is DemoReward {
  if (!data || typeof data !== "object" || events.at(-1) !== "dawn")
    return false;
  const { reward, percent, code, threads } = data as Partial<DemoReward>;
  if (!Array.isArray(threads)) return false;
  const presses = events.filter((event) =>
    INSCRIPTION.some((sign) => sign === event),
  );
  const seals =
    !events.includes("hint") &&
    presses.length === INSCRIPTION.length &&
    INSCRIPTION.every((sign, i) => sign === presses[i]);
  const earned = THREADS.filter((id) =>
    id === "seals" ? seals : events.includes(id),
  );
  if (
    threads.length !== earned.length ||
    !earned.every((id) => threads.includes(id))
  )
    return false;
  if (earned.includes("gift"))
    return reward === "discount" && percent === 10 && code === "DEMO-NEW0-10";
  if (earned.length)
    return reward === "shipping" && percent === 0 && code === "DEMO-NEW0-SHIP";
  return reward === "none" && percent === 0 && code === null;
}

export class Atelier {
  seenDoor = false;
  key = false;
  read = false;
  taken = false;
  readonly turns = [3, 2, 1, 3];
  get cloak() {
    return this.turns.every((n) => n % 4 === 0);
  }
  gift = false;
  rotate(i: number) {
    if (this.cloak || !Number.isInteger(i) || i < 0 || i > 3) return;
    this.turns[i]++;
    if (this.cloak) {
      this.trace("cloak");
      this.busy = 1.5;
    }
  }
  stitches = 0;
  snag = false;
  hinted = false;
  busy = 0;
  private trail: TraceEvent[] = [];
  get events(): readonly TraceEvent[] {
    return this.trail;
  }
  trace(event: TraceEvent) {
    if (this.trail.at(-1) === "dawn") return;
    if (event === "hint") {
      if (this.hinted) return;
      this.hinted = true;
    }
    this.trail.push(event);
  }
  // An unlimited number of misses mustn't overflow the bounded preview payload.
  // Keep the first failed attempt, then just the currently engaged tumblers.
  press(sign: Sign, wrong: boolean, progress: number) {
    this.trace(sign);
    if (wrong && this.trail.length > 210) {
      this.trail = this.trail.filter(
        (s) => s !== "sun" && s !== "wave" && s !== "thorn",
      );
      // The failed key alone may be wave, i.e. valid as a first key. Keep
      // its actual preceding partial attempt too, in that case.
      if (progress > 0) this.trace("wave");
      if (progress > 1) this.trace("thorn");
      this.trace(sign);
    }
  }
  sew(eyelet: number) {
    if (
      this.busy ||
      this.stitches >= STITCHES.length - 1 ||
      !Number.isInteger(eyelet) ||
      eyelet < 0 ||
      eyelet > 4
    )
      return false;
    this.snag = eyelet !== STITCHES[this.stitches + 1];
    this.stitches = this.snag ? 0 : this.stitches + 1;
    return this.stitches === STITCHES.length - 1;
  }
}
export function wingPlace(x: number, z: number) {
  if (x <= 7.25) return "";
  if (z < -43.7) return "Коридор портных";
  if (z < -34) return "Чёрный ход";
  if (x < 14) return "Красный проход";
  if (x < 24) return "Мастерская";
  return "Тайная прядильня";
}
