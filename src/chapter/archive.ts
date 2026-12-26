import type { ViewShot } from "./bell-quest.ts";

export const FLOOD_SECONDS = 5.2;
export const OUTFALL = { x: 0.49, z: -117.22, radius: 1.24 };
function ease(seconds: number, from: number, to: number) {
  const x = Math.max(0, Math.min(1, (seconds - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

// The grate starts drawing water as the winch turns. The high end by the
// font empties first. A shrinking pool feeds the last spiral under the bars.
export function sluiceState(t: number) {
  const lift = ease(t, 0.21, 1.54);
  const retreat = Math.min(1, Math.max(0, (t - 0.72) / (FLOOD_SECONDS - 1.1)));
  return {
    lift,
    winch: ease(t, 0.04, 0.58),
    throat: ease(t, 0.14, 1.53),
    fall: ease(t, 0.18, 3.32),
    edge: 18 * Math.pow(1 - retreat, 1.31) - 0.62,
    flow: ease(t, 0.19, 1.32) * (1 - ease(t, 4.0, 4.86)),
  };
}

export function floodShot(seconds: number): ViewShot {
  // Clear the raised portcullis at eye level, then lean over the drain.
  const approach = ease(seconds, 0.48, 3.98);
  const lean = ease(seconds, 2.88, 4.88);
  return {
    eye: {
      x: 0.08 - 0.74 * approach,
      y: 4.85 + 0.17 * approach + 1.05 * lean,
      z: -106.6 - 7.91 * approach,
    },
    target: {
      x: OUTFALL.x * approach,
      y: 3.34 - 0.82 * approach - 0.11 * lean,
      z: -115 + (OUTFALL.z + 115 - 0.28) * approach,
    },
  };
}

export const LOCK = { x: -2, y: 2.4, z: -109 };
export const VESSELS = { x: 2, y: 2.4, z: -119 };
export const FONT = { x: 0, y: 2.4, z: -129 };
export const ARCHIVE_PROPS = [
  { ...LOCK, hx: 0.9, hz: 0.42, minY: 2.3, maxY: 4.64 },
  { ...VESSELS, hx: 0.97, hz: 0.47, minY: 2.3, maxY: 4.35 },
  { ...FONT, hx: 1.32, hz: 0.94, minY: 2.3, maxY: 3.52 },
];
export const ARCHIVE_SHOTS = {
  channels: {
    eye: { x: -2, y: 3.85, z: -105.5 },
    target: { x: -2, y: 3.68, z: -109 },
  },
  flood: floodShot(0),
  vessels: {
    eye: { x: 2.06, y: 3.83, z: -115.74 },
    target: { x: 2, y: 3.48, z: -119 },
  },
  letter: {
    eye: { x: 0.43, y: 4.76, z: -126.73 },
    target: { x: 0, y: 3.45, z: -129 },
  },
} satisfies Record<string, ViewShot>;

export type ArchiveScreen = keyof typeof ARCHIVE_SHOTS | "aftermath";
export const POURS = [
  "fillLarge",
  "fillSmall",
  "pourLarge",
  "pourSmall",
  "emptyLarge",
  "emptySmall",
] as const;
export type Pour = (typeof POURS)[number];
export type Fate = "release" | "keep";
export type ArchiveAction = Pour | Fate | "hint" | number;
export const straight = (i: number) => i % 3 === 1;

// A turn is clockwise. Zero joins north to east (or north to south).
// Trace from the spring, so an isolated loop can never power the drain.
export function trace(turns: readonly number[]) {
  const wet: number[] = [];
  let i = 0,
    from = 0;
  while (!wet.includes(i)) {
    const a = turns[i] % 4,
      b = (a + (straight(i) ? 2 : 1)) % 4;
    if (from !== a && from !== b) break;
    wet.push(i);
    const to = from === a ? b : a;
    if (i === 8 && to === 2) return { wet, solved: true };
    if ((to === 1 && i % 3 === 2) || (to === 3 && i % 3 === 0)) break;
    i += [-3, 1, 3, -1][to];
    if (i < 0 || i >= turns.length) break;
    from = (to + 2) % 4;
  }
  return { wet, solved: false };
}

export function transfer(
  large: number,
  small: number,
  move: Pour,
): [number, number] {
  switch (move) {
    case "fillLarge":
      return [5, small];
    case "fillSmall":
      return [large, 3];
    case "emptyLarge":
      return [0, small];
    case "emptySmall":
      return [large, 0];
    case "pourLarge": {
      const n = Math.min(large, 3 - small);
      return [large - n, small + n];
    }
    case "pourSmall": {
      const n = Math.min(small, 5 - large);
      return [large + n, small - n];
    }
  }
}
// Find just the next useful step even if the player already took a detour.
export function nextPour(large: number, small: number): Pour | undefined {
  const queue: [number, number, Pour?][] = [[large, small]];
  const seen = new Set<number>();
  for (const [a, b, first] of queue) {
    if (a === 4) return first;
    const key = a * 4 + b;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const move of POURS)
      queue.push([...transfer(a, b, move), first ?? move]);
  }
}
export class Archive {
  readonly turns = [0, 0, 1, 0, 2, 2, 3, 2, 1];
  path = trace(this.turns);
  lastDisk = -1;
  // Same clock for the touch overlay and the physical copper discs, including pauses.
  angle(i: number) {
    const t =
      i === this.lastDisk && this.busy > 0
        ? Math.min(1, ((this.path.solved ? 0.83 : 0.2) - this.busy) / 0.18)
        : 1;
    return this.turns[i] + (t - 1) * (t - 1) * (2.2 * (t - 1) + 1.2);
  }
  large = 0;
  small = 0;
  pourIndex = 0;
  lastPour?: Pour;
  fate?: Fate;
  busy = 0;
  hint = false;
  get balanced() {
    return this.large === 4;
  }
  get nextDisk() {
    // The three straight stretches run east-west between the bends.
    const route = [0, 1, 2, 5, 4, 3, 6, 7, 8];
    const goal = [0, 1, 2, 1, 1, 3, 0, 1, 2];
    return route.find((i) => this.turns[i] % (straight(i) ? 2 : 4) !== goal[i]);
  }
  canPour(move: Pour) {
    const [a, b] = transfer(this.large, this.small, move);
    return !this.balanced && (a !== this.large || b !== this.small);
  }
  act(screen: string, action: ArchiveAction) {
    if (this.busy > 0 || this.fate) return false;
    if (screen === "channels" && !this.path.solved) {
      if (action === "hint") {
        this.hint = !this.hint;
        return true;
      }
      if (
        typeof action !== "number" ||
        !Number.isInteger(action) ||
        action < 0 ||
        action >= 9
      )
        return false;
      this.lastDisk = action;
      this.turns[action]++;
      this.path = trace(this.turns);
      this.busy = this.path.solved ? 0.83 : 0.2;
    } else if (screen === "vessels" && this.path.solved && !this.balanced) {
      if (action === "hint") {
        this.hint = !this.hint;
        return true;
      }
      if (
        typeof action === "number" ||
        action === "release" ||
        action === "keep" ||
        !this.canPour(action)
      )
        return false;
      [this.large, this.small] = transfer(this.large, this.small, action);
      this.lastPour = action;
      this.pourIndex++;
      this.busy = 0.62;
    } else if (
      screen === "letter" &&
      this.balanced &&
      (action === "keep" || action === "release")
    ) {
      this.fate = action;
      this.busy = 4.2;
    } else return false;
    this.hint = false;
    return true;
  }
}
