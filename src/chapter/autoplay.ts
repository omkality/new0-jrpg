import {
  KEEPER,
  MIMIC,
  SCOUT,
  CHARGE_LIMIT,
  type Command,
  type Encounter,
} from "./encounter.ts";
import { HOUND, MOTH } from "./tower.ts";
import type { ArchiveAction } from "./archive.ts";
import type { CourtOption } from "./bell-quest.ts";
import type { ForestChapter } from "./forest.ts";

type Screen = ForestChapter["screen"];
type Phase =
  | "forest"
  | "court"
  | "chapel"
  | "atelier"
  | "crypt"
  | "archive"
  | "garden"
  | "clock"
  | "belfry";
type Step = { pause?: number } & (
  | { kind: "walk"; x: number; z: number }
  | { kind: "use"; label: string }
  | { kind: "next"; screen: Screen }
  | { kind: "select"; screen: Screen; option: CourtOption }
  | { kind: "duel"; foe: Encounter }
  | { kind: "swipe"; dx: number; dy: number; duration: number }
  | {
      kind: "operate";
      screen: "channels" | "vessels" | "letter";
      action: ArchiveAction;
    }
  | { kind: "stitch" | "rotateCloth"; index: number }
  | { kind: "sunrise" }
);
const walk = (x: number, z: number, pause = 0): Step => ({
  kind: "walk",
  x,
  z,
  pause,
});
const use = (label: string, pause?: number): Step => ({
  kind: "use",
  label,
  pause,
});
const next = (screen: Screen, pause = 0.55): Step => ({
  kind: "next",
  screen,
  pause,
});
const pick = (screen: Screen, option: CourtOption, pause?: number): Step => ({
  kind: "select",
  screen,
  option,
  pause,
});
const duel = (foe: Encounter): Step => ({ kind: "duel", foe });
const swipe = (
  dx: number,
  dy: number,
  pause: number,
  duration = 0.4,
): Step => ({ kind: "swipe", dx, dy, pause, duration });
// The same orbit sensitivity as a swipe in World. The short benchmark
// keeps its original one-second about-face on both visits to the nave.
const turn = (quarters: number, castle = true) =>
  swipe(
    (quarters * Math.PI) / 2 / 0.004,
    0,
    castle ? 0.27 : 0,
    castle ? 0.8 * Math.abs(quarters) : 1,
  );
const operate = (
  screen: "channels" | "vessels" | "letter",
  action: ArchiveAction,
  pause: number,
): Step => ({ kind: "operate", screen, action, pause });

// Match the playable route in scripts/performance/bell-route.mjs. Durations
// are in seconds, independent of RAF timing. They leave room for reading and
// camera moves; the game itself still signals the end of each animated beat.
function itinerary(castle: boolean) {
  const route: (Step & { phase: Phase })[] = [];
  function stage(phase: Phase, ...steps: Step[]) {
    for (const step of steps) route.push({ ...step, phase });
  }
  stage(
    "forest",
    walk(1.5, 4.35),
    use("Заговорить"),
    pick("dialogue", "name", castle ? 1.92 : undefined),
  );
  if (castle)
    stage(
      "forest",
      pick("cantorName", "promise", 2),
      next("remembrance", 0.67),
    );
  else stage("forest", next("cantorName"), duel(SCOUT));
  stage("forest", walk(-2.8, 2.32), use("ключ"), walk(0, 2.5));
  if (castle)
    stage("forest", walk(0, -6.6), swipe(0, -115, 0.87), swipe(0, 115, 0));
  stage("forest", walk(0, -12.8, castle ? 0.8 : 0), use("ворота"));
  if (castle) stage("court", walk(0, -15.9, 0.3));
  stage("court", walk(0, -21.8));
  if (castle)
    stage(
      "court",
      walk(0.4, -25.87),
      turn(1),
      walk(8.7, -26, 0.67),
      walk(12.1, -26),
      use("замок", 2.4),
      next("locked", 0),
      turn(2),
      walk(0.35, -26),
      turn(1),
    );
  stage(
    "court",
    walk(-4.4, -25.8, castle ? 0.6 : 0),
    use("колокол", castle ? 3.33 : undefined),
    next("inscription"),
    walk(-2.35, -26.5),
    walk(-2.35, -30.25),
    walk(-4.5, -30.31),
    use("зарубки"),
    pick("cairn", "speak"),
    pick("cache", "take"),
    walk(-2.35, -30.4),
    walk(1, -38.3),
    use("сторожа", castle ? 3.2 : undefined),
  );
  if (castle)
    stage("court", pick("toll", "ask", 1.67), next("keeperStory", 0.75));
  stage("court", pick("toll", "fight"), duel(KEEPER), walk(2.15, -38.35));
  if (castle) stage("court", use("оружие", 1.1), next("weapon", 0));
  for (let i = 0; i < 3; i++)
    stage(
      "court",
      use("оружие", castle ? 1.1 : undefined),
      pick("weapon", "swap", castle ? 0.5 : undefined),
    );
  stage("court", walk(0, -38.15));
  stage("chapel", walk(0, -44.9));
  if (castle)
    stage(
      "chapel",
      walk(0, -45.76),
      turn(1),
      walk(5.5, -45.78, 0.44),
      walk(12, -45.76),
      walk(18.54, -45.8),
      use("ключ портного", 3),
      next("shears", 0),
      turn(1),
      walk(19, -38.9, 0.68),
      turn(-2),
      walk(19, -45.72),
      turn(-1),
      walk(0.28, -45.74),
      turn(1),
    );
  stage(
    "chapel",
    walk(-3.33, -45.78),
    use("ключ"),
    walk(-2.38, -46.5),
    walk(-2.38, -51.9),
    walk(-3.55, -52.13),
    use("огарок"),
    pick("votive", "shelter"),
    pick("votive", "takeRegen"),
    next("votive"),
    walk(-2.38, -51.9),
    walk(-2.35, -55.65),
    walk(-3.31, -55.76),
  );
  if (castle) stage("chapel", use("сундук", 1.67), next("coffer", 0));
  stage(
    "chapel",
    use("сундук", castle ? 0.35 : undefined),
    pick("coffer", "uncatch"),
    duel(MIMIC),
    walk(-2.35, -55.65),
    walk(-2.38, -51.9),
    walk(-2.38, -46.5),
    walk(0, -46),
    walk(5, -46),
    walk(5, -58.95, castle ? 0.43 : 0),
    use("Открыть"),
    walk(5, -63.55),
    use("ларец", castle ? 1.6 : undefined),
    pick("seals", "wave"),
    pick("seals", "thorn"),
    pick("seals", "sun", castle ? 1.82 : undefined),
    next("relic"),
    turn(-2, castle),
    walk(5, -54.5),
    walk(5, -46),
    walk(0, -44.9),
    walk(0, -38.8),
  );
  if (castle) {
    stage(
      "atelier",
      walk(0, -26.02),
      turn(-1),
      walk(7.7, -26),
      walk(12, -26, 0.55),
      use("мастерскую", 2.75),
      next("door"),
      walk(15.8, -26.83, 0.75),
      use("выкройку", 3.38),
      next("pattern"),
      walk(15.93, -24.86),
      walk(21.33, -24.84),
      turn(-1),
      walk(21.42, -27.72),
      turn(1),
      walk(22.33, -28, 0.67),
      use("шов", 2.03),
    );
    for (const index of [2, 4, 1, 3, 0])
      stage("atelier", {
        kind: "stitch",
        index,
        pause: index === 0 ? 2.88 : 1.02,
      });
    stage(
      "atelier",
      next("unstitched"),
      walk(25.71, -28, 0.55),
      walk(27.93, -28),
      use("веретено", 2.42),
      next("spindle", 0),
      turn(-2),
      walk(20.3, -27.83),
      use("плащ", 2.4),
    );
    for (const index of [0, 3, 1, 1, 2, 2, 2])
      stage("atelier", { kind: "rotateCloth", index, pause: 0.72 });
    stage(
      "atelier",
      next("tailoring", 0),
      turn(1),
      walk(20.46, -30.8),
      walk(19, -32.22),
      use("засов", 2.42),
      next("bolt", 0),
      turn(-1),
      walk(15.72, -31.2),
      turn(-1),
      walk(15.72, -26.1),
      turn(1),
      walk(-2.2, -26),
      turn(-1),
    );
  } else
    stage("court", walk(-4.55, -29.4), walk(-6.55, -29.4), walk(-6.55, -25.6));
  stage(
    "court",
    walk(-4.5, -25.7),
    use("Вернуть", castle ? 3.08 : undefined),
    pick("vow", castle ? "one" : "all"),
    next("ending"),
    turn(2, castle),
  );
  if (castle)
    stage(
      "atelier",
      turn(1),
      walk(12, -26.08, 0.43),
      walk(15.65, -26),
      turn(-1),
      walk(15.73, -30.7),
      walk(18.83, -32.35),
      walk(19, -36),
      walk(19, -45.65),
      turn(-1),
      walk(16, -45.65, 0.37),
      walk(0, -45.76),
      turn(1),
    );
  else
    stage(
      "court",
      walk(-3.05, -25.7),
      walk(-2.4, -29.4),
      walk(0, -38.6),
      walk(0, -45),
    );
  stage("chapel", walk(0, -65.3));
  if (castle) stage("crypt", walk(0, -72.2, 0.75));
  stage(
    "crypt",
    walk(0, -80.4),
    walk(-0.8, -84.55),
    use("зеркало", castle ? 1.57 : undefined),
  );
  if (castle)
    stage(
      "crypt",
      next("mirror"),
      walk(-2.45, -84.55),
      walk(-2.45, -88.98),
      use("плиту", 1.58),
      next("tablet"),
      walk(2.35, -88.95),
      use("плиту", 1.08),
      next("tablet"),
      walk(1.15, -84.55),
      walk(-0.8, -84.55),
      use("зеркало"),
    );
  stage(
    "crypt",
    pick("mirror", "right"),
    pick("mirror", "right", castle ? 1.53 : undefined),
    next("mirror"),
    walk(1.15, -84.65),
    walk(2.35, -88.94),
    use("плиту", castle ? 2.1 : undefined),
    pick("tablet", "inscribe", castle ? 4.6 : undefined),
  );
  if (!castle) return route;
  stage(
    "archive",
    next("memorial"),
    walk(3.68, -88.95),
    walk(3.68, -92.15),
    walk(0, -98.6),
    walk(0, -104.2, 0.65),
    walk(-1.92, -107.48, 0.67),
    use("шлюз", 2.32),
  );
  for (const disk of [1, 2, 5, 4, 3, 6, 7, 8])
    stage("archive", operate("channels", disk, 0.62));
  stage(
    "archive",
    walk(0, -107.44),
    walk(0, -114.4),
    walk(1.95, -117.38, 0.92),
    use("воду", 2.37),
  );
  for (const pour of [
    "fillLarge",
    "pourLarge",
    "emptySmall",
    "pourLarge",
    "fillLarge",
    "pourLarge",
  ] as const)
    stage("archive", operate("vessels", pour, 1.23));
  stage(
    "archive",
    next("vessels"),
    walk(0, -117.4),
    walk(0, -122.35),
    walk(0, -127.04, 0.97),
    use("письмо", 4.5),
    operate("letter", "release", 5.86),
    next("aftermath", 0.93),
  );
  stage(
    "garden",
    walk(2.7, -127.38),
    walk(2.7, -130.48),
    walk(2.7, -136.48, 0.5),
    walk(2.7, -144.44),
    walk(2.58, -152.07),
    swipe(-142, -39, 0.87),
    swipe(142, 39, 0.48),
    walk(4.12, -152.14),
    use("чаши", 2.63),
    next("spring"),
    walk(-0.3, -152.29, 0.63),
    walk(-4.74, -152.45),
    walk(-4.74, -159.91),
    use("зарубки", 3.97),
    next("relief", 0.75),
    walk(-0.58, -159.93, 0.77),
    walk(-0.67, -162.48),
    use("вызов"),
    duel(HOUND),
  );
  stage(
    "clock",
    walk(-2.75, -162.44),
    walk(-2.7, -170.14, 0.52),
    walk(-2.7, -179.63),
    walk(-2.65, -185.89),
    swipe(88, -45, 0.88),
    swipe(-88, 45, 0.38),
    walk(1.7, -187.19),
    walk(4.5, -188.74),
    use("склянку", 2.15),
    next("lamp"),
    walk(0.15, -189.82),
    walk(-0.58, -193.91, 0.75),
    use("мотылька"),
    duel(MOTH),
    walk(-1.6, -194.12),
    walk(-1.6, -198.3),
    walk(0, -201.05, 0.8),
    walk(0, -202.94),
    use("часы", 2.5),
  );
  stage(
    "clock",
    pick("dial", "solar", 0.93),
    pick("dial", "solar", 0.93),
    pick("dial", "lunar", 0.93),
    pick("dial", "solar", 0.93),
    pick("dial", "lunar", 2.86),
    next("dial", 1.52),
  );
  stage(
    "belfry",
    walk(0, -207, 0.62),
    walk(0, -212.6),
    walk(0, -218, 0.83),
    walk(0, -224.97),
    use("колокол", 3.35),
    pick("offering", "gift"),
    { kind: "sunrise" },
  );
  return route;
}

export interface ChapterControls {
  interact(): void;
  advance(): void;
  select(option: CourtOption): void;
  command(command: Command): void;
  orbit(dx: number, dy?: number): void;
  stitch(n: number): void;
  rotateCloth(n: number): void;
  operate(action: ArchiveAction): void;
}

function readTime(screen: Screen) {
  return screen === "weapon" || screen === "coffer" ? 2.6 : 1.25;
}
const still = { x: 0, z: 0 };
export const PORTRAIT_BENCHMARK_SEED = 90;

export class ChapterAutoplay {
  private index = 0;
  private hold = 0.4;
  private elapsed = 0;
  private previousScreen?: Screen;
  private readonly route: ReturnType<typeof itinerary>;
  readonly mode: "chapter" | "castle";
  constructor(mode: "chapter" | "castle" = "chapter") {
    this.mode = mode;
    this.route = itinerary(mode === "castle");
  }
  swaps = 0;
  failed = false;
  // The lamp grants another flask after the mimic. Inspecting the final
  // inventory alone would miss the earlier drink.
  usedRegen = false;
  get active() {
    return !this.failed && this.index < this.route.length;
  }
  get progress() {
    return this.index / this.route.length;
  }
  get phase() {
    return this.route[Math.min(this.index, this.route.length - 1)].phase;
  }
  private proceed(readSeconds: number) {
    this.index++;
    this.elapsed = 0;
    this.hold = readSeconds;
  }
  update(dt: number, game: ForestChapter, controls: ChapterControls) {
    if (!this.active) return still;
    const castle = this.mode === "castle";
    if (game.screen !== this.previousScreen) {
      if (this.previousScreen === "flood" && game.screen === "trail")
        this.hold = Math.max(this.hold, 0.62);
      this.previousScreen = game.screen;
      if (game.screen === "choice") this.hold = Math.max(this.hold, 0.85);
      if (game.screen === "victory" || game.screen === "ending")
        this.hold = Math.max(
          this.hold,
          castle && game.screen === "ending" ? 3.48 : 1.6,
        );
      if (castle && game.screen === "dialogue" && game.spec !== SCOUT)
        this.hold = Math.max(this.hold, 2.33);
    }
    if (this.hold > 0) {
      this.hold -= dt;
      return still;
    }
    const step = this.route[this.index];
    this.elapsed += dt;
    if (this.elapsed > (step.kind === "duel" ? 60 : 22)) {
      this.failed = true;
      return still;
    }
    if (game.archive.busy || game.tower.progress || game.atelier.busy)
      return still;
    switch (step.kind) {
      case "walk": {
        if (game.screen !== "trail") break;
        const dx = step.x - game.player.x,
          dz = step.z - game.player.z;
        const d = Math.hypot(dx, dz);
        if (d <= 0.11) this.proceed(step.pause ?? 0);
        else {
          const gain = Math.min(1, d * 2.4) / d;
          return { x: dx * gain, z: dz * gain };
        }
        break;
      }
      case "use":
        if (game.screen !== "trail" || !game.nearby.includes(step.label)) break;
        controls.interact();
        this.proceed(step.pause ?? readTime(game.screen));
        break;
      case "select": {
        if (game.screen !== step.screen) break;
        const held = game.equipped;
        controls.select(step.option);
        if (step.option === "swap" && game.equipped !== held) this.swaps++;
        this.proceed(step.pause ?? (game.screen === "cache" ? 2.6 : 1.05));
        break;
      }
      case "next":
        if (game.screen !== step.screen) break;
        controls.advance();
        this.proceed(step.pause ?? 0);
        break;
      case "duel": {
        const b = game.battle;
        if (!b || game.spec !== step.foe) break;
        if (game.screen === "dialogue") {
          controls.advance();
          this.hold = castle ? 1.47 : 1;
        } else if (game.screen === "choice") {
          const drink =
            step.foe === MIMIC && b.regenFlasks > 0 && b.hp < b.maxHp;
          controls.command(
            drink ? "item" : b.charge === CHARGE_LIMIT ? "skill" : "attack",
          );
          this.hold = drink ? 1.5 : 0.4;
        } else if (game.screen === "potions") {
          controls.select("drinkRegen");
          if (game.battle && game.battle.regenFlasks < b.regenFlasks)
            this.usedRegen = true;
        } else if (game.screen === "victory") {
          controls.advance();
          this.proceed(0.8);
        } else if (game.screen === "defeat") this.failed = true;
        break;
      }
      case "swipe": {
        if (game.screen !== "trail") break;
        const fraction =
          Math.min(dt, step.duration - (this.elapsed - dt)) / step.duration;
        controls.orbit(step.dx * fraction, step.dy * fraction);
        if (this.elapsed >= step.duration) this.proceed(step.pause ?? 0);
        break;
      }
      case "stitch":
      case "rotateCloth": {
        if (game.screen !== (step.kind === "stitch" ? "seam" : "tailoring"))
          break;
        controls[step.kind](step.index);
        this.proceed(
          step.kind === "rotateCloth" && game.atelier.cloak
            ? 2.77
            : (step.pause ?? 0),
        );
        break;
      }
      case "operate":
        if (game.screen !== step.screen) break;
        controls.operate(step.action);
        this.proceed(
          step.screen === "vessels" && game.archive.balanced
            ? 2.73
            : (step.pause ?? 0),
        );
        break;
      case "sunrise":
        if (game.screen === "sunrise") this.proceed(0);
        break;
    }
    return still;
  }
}
