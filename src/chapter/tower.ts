import { floorHeight, type Obstacle } from "../world-layout.ts";
import type { Encounter } from "./encounter.ts";

export const HOUND: Encounter = {
  actor: "hound",
  weapon: "fangs",
  name: "Гончая звонаря",
  hp: 88,
  strike: 16,
  skill: 40,
  heal: 45,
  reward: 4,
  intents: [
    { label: "Прыжок", damage: 8 },
    { label: "Рваная рана", damage: 10 },
    { label: "Укус в горло", damage: 34, breakable: true },
  ],
};
export const MOTH: Encounter = {
  actor: "moth",
  weapon: "claws",
  name: "Сумеречный шелкопряд",
  hp: 98,
  strike: 16,
  skill: 40,
  heal: 45,
  reward: 7,
  intents: [
    { label: "Режущее крыло", damage: 10 },
    { label: "Мёртвый шёлк", damage: 9 },
    { label: "Удар жала", damage: 38, breakable: true },
    { label: "Взмах", damage: 7 },
  ],
};
export const GARDEN = 6.6,
  HALL = 11.4,
  ROOF = 14.1;
export const STAIRS = [
  {
    x: 2.7,
    start: -138,
    end: -148,
    foot: 2.4,
    top: GARDEN,
    steps: 24,
    width: 3.64,
  },
  {
    x: -2.7,
    start: -172,
    end: -184,
    foot: GARDEN,
    top: HALL,
    steps: 28,
    width: 4,
  },
  {
    x: 0,
    start: -208,
    end: -215,
    foot: HALL,
    top: ROOF,
    steps: 16,
    width: 4.2,
  },
];
export function castleHeight(x: number, z: number) {
  if (z >= -133) return floorHeight(x, z);
  for (const s of STAIRS) {
    if (z >= s.start) return s.foot;
    if (z > s.end)
      return s.foot + ((s.top - s.foot) * (s.start - z)) / (s.start - s.end);
  }
  return ROOF;
}
export const DOG = { x: 0.22, y: GARDEN, z: -164 };
export const SILK = { x: 0.28, y: HALL, z: -196 };
export const SPRING = { x: 4.2, y: GARDEN, z: -154 };
export const YEW = { x: -2.8, y: GARDEN, z: -155.7 };
export const RELIEF = { x: -4.6, y: GARDEN, z: -161.5 };
export const LAMP = { x: 4.55, y: HALL, z: -190.25 };
export const DIAL = { x: 0, y: HALL, z: -205 };
export const PEAL = { x: 0, y: ROOF, z: -227 };
export const PORTALS = [
  { id: "tower", x: 2.7, y: 2.4, z: -133.24, half: 1.04, h: 2.82 },
  { id: "kennel", x: -2.7, y: GARDEN, z: -168, half: 1.84, h: 4.2 },
  { id: "clock", x: 0, y: HALL, z: -205, half: 1.95, h: 4.45 },
];
export const slabs = [
  { x: 2.7, y: 2.4, start: -133, end: -138, width: 3.64 },
  { x: 0, y: GARDEN, start: -148, end: -168, width: 14.6 },
  { x: -2.7, y: GARDEN, start: -168, end: -172, width: 4 },
  { x: 0, y: HALL, start: -184, end: -205, width: 14.6 },
  { x: 0, y: HALL, start: -205, end: -208, width: 4.2 },
  { x: 0, y: ROOF, start: -215, end: -231, width: 12.8 },
];
const rect = (
  left: number,
  right: number,
  near: number,
  far: number,
  minY: number,
  maxY: number,
): Obstacle => ({
  x: (right + left) / 2,
  hx: (right - left) / 2,
  z: (near + far) / 2,
  hz: (near - far) / 2,
  minY,
  maxY,
});
const solid = (p: typeof YEW, hx: number, hz: number, h: number): Obstacle => ({
  ...p,
  hx,
  hz,
  minY: p.y - 0.1,
  maxY: p.y + h,
});
export const TOWER_WALLS: Obstacle[] = [
  ...PORTALS.flatMap(({ id, x, y, z, half, h }) => [
    rect(-7.6, x - half, z + 0.24, z - 0.24, y - 0.2, y + 14),
    rect(x + half, 7.6, z + 0.24, z - 0.24, y - 0.2, y + 14),
    { ...rect(x - half, x + half, z + 0.2, z - 0.2, y - 0.2, y + h), door: id },
    rect(x - half, x + half, z + 0.24, z - 0.24, y + h, y + 14),
  ]),
  ...STAIRS.flatMap((s, i) => {
    const step = slabs[2 * i];
    const left = s.x - s.width / 2,
      right = s.x + s.width / 2;
    return [
      rect(-7.8, left, step.start, s.end, 1.8, s.top + 1.05),
      rect(right, 7.8, step.start, s.end, 1.8, s.top + 1.05),
      rect(-7.6, left, s.end, s.end - 0.28, s.top - 0.1, s.top + 1.15),
      rect(right, 7.6, s.end, s.end - 0.28, s.top - 0.1, s.top + 1.15),
    ];
  }),
  ...[slabs[1], slabs[3], slabs[5]].flatMap(({ width, y, start, end }) =>
    [-1, 1].map((side) => ({
      x: (side * width) / 2,
      z: (start + end) / 2,
      hx: 0.26,
      hz: (start - end) / 2,
      minY: y - 0.1,
      maxY: y + (y === ROOF ? 1.12 : 12),
    })),
  ),
  rect(-7, 7, -230.72, -231, ROOF - 0.1, ROOF + 1.1),
  ...[1.32, 3.54, 5.73].map((x) =>
    solid({ x, y: GARDEN, z: -167.6 }, 0.96, 0.29, 5.4),
  ),
  solid(YEW, 1.28, 1.28, 6.1),
  solid(SPRING, 0.94, 0.94, 1.15),
  solid(RELIEF, 0.9, 0.42, 2.4),
  solid(LAMP, 0.68, 0.52, 1.3),
  solid(PEAL, 2.01, 0.71, 7),
  ...[-1, 1].flatMap((side) => [
    ...[-150, -155, -160, -165].map((z) =>
      solid({ x: side * 6.28, y: GARDEN, z }, 0.45, 0.49, 9),
    ),
    ...[-186, -191, -196, -201].map((z) =>
      solid({ x: side * 5.96, y: HALL, z }, 0.72, 0.7, 12),
    ),
    ...[-217, -222, -227].map((z) =>
      solid({ x: side * 5.71, y: ROOF, z }, 0.44, 0.45, 4),
    ),
    { ...solid({ x: side * 6.82, y: HALL, z: -194.5 }, 0.6, 10.45, 12) },
  ]),
];
export type TowerScreen =
  "spring" | "relief" | "lamp" | "dial" | "chiming" | "sunrise";
export function floorName(z: number) {
  if (z < -214.9) return "Высокая звонница";
  if (z < -205) return "Небесный мост";
  if (z < -183.9) return "Часовой зал";
  if (z < -168) return "Западная лестница";
  if (z < -147.9) return "Сад пепла";
  if (z < -133) return "Восточный подъём";
  return "";
}
export const DAWN_TIME = 7.5;
export class Tower {
  drank = false;
  read = false;
  oil = false;
  sun = 0;
  moon = 3;
  // Absolute turns keep the brass hands moving forward across midnight.
  progress = 0;
  dawn = 0;
  get solved() {
    return this.sun % 12 === 6 && this.moon % 12 === 0;
  }
  turn(which: "sun" | "moon") {
    if (this.solved || this.progress > 0) return false;
    if (which === "sun") {
      this.sun += 2;
      this.moon++;
    } else this.moon += 3;
    this.progress = 0.36;
    return true;
  }
}
