import { test } from "node:test";
import assert from "node:assert/strict";
import { isDemoReward } from "../src/chapter/atelier.ts";
import { ForestChapter } from "../src/chapter/forest.ts";
import { COFFER, TOLL } from "../src/chapter/bell-quest.ts";
import { DAWN_TIME, PEAL } from "../src/chapter/tower.ts";

const solved = ["wave", "thorn", "sun"];
const finale = ["bell", "archive", "tower", "dawn"];

const spindle = ["choir", "key", "atelier", "curtain", "spindle"];
const sewn = [...spindle, "mimic", ...solved, "cloak"];
const promised = [
  "promise",
  ...sewn,
  "solo",
  "bell",
  "archive",
  "release",
  "tower",
];
const findings = ["spindle", "mimic", "seals", "cloak"];
const rewardRoutes = [
  [["choir", "hint", ...solved, ...finale], [], "none"],
  [["choir", "thorn", ...solved, ...finale], [], "none"],
  [["choir", ...solved, ...finale], ["seals"], "shipping"],
  [["choir", "mimic", "hint", ...solved, ...finale], ["mimic"], "shipping"],

  [[...spindle, "hint", ...solved, ...finale], ["spindle"], "shipping"],
  [[...promised, "dawn"], findings, "shipping"],
  [[...promised, "gift", "dawn"], [...findings, "gift"], "discount"],
];

test("each route accepts one matching demo outcome, with 10% reserved for the gift", () => {
  const valid = {
    none: { reward: "none", percent: 0, code: null },
    shipping: { reward: "shipping", percent: 0, code: "DEMO-NEW0-SHIP" },
    discount: { reward: "discount", percent: 10, code: "DEMO-NEW0-10" },
  };
  for (const [events, threads, outcome] of rewardRoutes) {
    for (const reward of ["none", "shipping", "discount", "", undefined])
      for (const percent of [0, 5, 10, 15, 20, "10", null, undefined])
        for (const code of [
          null,
          "DEMO-NEW0-SHIP",
          "DEMO-NEW0-05",
          "DEMO-NEW0-10",
          "DEMO-NEW0-15",
          "DEMO-NEW0-20",
          undefined,
        ]) {
          const expected = valid[outcome];
          assert.equal(
            isDemoReward({ reward, percent, code, threads }, events),
            reward === expected.reward &&
              percent === expected.percent &&
              code === expected.code,
            JSON.stringify([outcome, reward, percent, code, threads]),
          );
        }
  }
});

test("a stale receipt cannot change what was found or which ending the player chose", () => {
  const kept = [...promised, "dawn"];
  const gift = [...promised, "gift", "dawn"];
  const shipping = {
    reward: "shipping",
    percent: 0,
    code: "DEMO-NEW0-SHIP",
    threads: findings,
  };
  const discount = {
    reward: "discount",
    percent: 10,
    code: "DEMO-NEW0-10",
    threads: [...findings, "gift"],
  };
  assert.ok(!isDemoReward(discount, kept));
  assert.ok(!isDemoReward(shipping, gift));
  assert.ok(!isDemoReward(shipping, promised));
  assert.ok(!isDemoReward(null, kept));
  for (const threads of [
    null,
    undefined,
    [],
    ["spindle"],
    ["seals", "mimic", "cloak", "cloak"],
    [...findings, "unknown"],
  ])
    assert.ok(!isDemoReward({ ...shipping, threads }, kept));
});

function hold(g, seconds, x = 0, z = 0) {
  for (let i = 0; i < Math.ceil(60 * seconds); i++)
    g.update(1 / 60, { x, z, guard: false });
}

function walk(g, x, z) {
  assert.equal(g.screen, "trail");
  for (let i = 0; i < 600; i++) {
    const dx = x - g.player.x,
      dz = z - g.player.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.1) return;
    g.update(1 / 60, { x: dx / d, z: dz / d, guard: false });
    assert.equal(g.player.y, 2.4);
  }
  assert.fail(`Blocked at ${g.player.x}, ${g.player.z} walking to ${x}, ${z}`);
}

function use(g, site, screen) {
  assert.match(g.nearby, site);
  g.interact();
  assert.equal(g.screen, screen);
}

function court() {
  const g = new ForestChapter(59);
  Object.assign(g.player, { x: 0, y: 2.4, z: -26 });
  g.quest = "keeper";
  g.cleared = true;
  g.coins = TOLL;
  return g;
}

function enterChapel(g) {
  walk(g, 0, -26);
  walk(g, 1, -38.3);
  use(g, /сторожа/, "toll");
  g.select("pay");
  assert.deepEqual(g.atelier.events, ["choir"]);
  walk(g, 0, -38.3);
  walk(g, 0, -45.8);
}

function finishOpening(g) {
  const pending = g.screen;
  g.advance();
  assert.equal(g.screen, pending);
  const { x, z } = g.player;
  hold(g, 2.3, 1);
  assert.deepEqual([g.player.x, g.player.z], [x, z]);
  g.advance();
  assert.equal(g.screen, "trail");
}

// Search the actual walkable space from the courtyard. A gap at either end of
// a door, a corner or the extended eastern boundary must not unlock a room.
function explore(g) {
  const cells = new Set(["0,-26"]),
    queue = [[0, -26]];
  for (const [x, z] of queue) {
    for (const [nx, nz] of [
      [x - 0.5, z],
      [x + 0.5, z],
      [x, z - 0.5],
      [x, z + 0.5],
    ]) {
      const key = nx + "," + nz;
      if (
        nx < 0 ||
        nz < -50 ||
        nz > -20 ||
        cells.has(key) ||
        !g.walkable(nx, nz, x, z)
      )
        continue;
      if (nx > 7.25) {
        const inside =
          (nx <= 14 && nz >= -28 && nz <= -24) ||
          (nx <= 21 && nz >= -47.7 && nz <= -43.7) ||
          (nx >= 17 && nx <= 21 && nz >= -43.7 && nz <= -34) ||
          (nx >= 14 && nx <= 24 && nz >= -34 && nz <= -22) ||
          (nx >= 24 && nx <= 32 && nz >= -32 && nz <= -24);
        assert.ok(inside, "Left the masonry at " + key);
      }
      cells.add(key);
      queue.push([nx, nz]);
    }
  }
  return cells;
}

test("the two corridors have no lateral bypass to the key, workshop or spindle", () => {
  const g = court();
  let cells = explore(g);
  assert.ok(cells.has("12,-26"));
  assert.ok(!cells.has("18,-46"));
  assert.ok(!cells.has("16,-26"));
  g.openDoors.add("choir");
  cells = explore(g);
  assert.ok(cells.has("18,-46"));
  assert.ok(cells.has("19,-35"));
  assert.ok(!cells.has("16,-26"));
  g.openDoors.add("atelier");
  cells = explore(g);
  assert.ok(cells.has("16,-26"));
  assert.ok(!cells.has("28,-28"));
  g.openDoors.add("curtain");
  cells = explore(g);
  assert.ok(cells.has("28,-28"));
  for (const stand of ["20,-46", "18,-27", "30,-28"])
    assert.ok(!cells.has(stand), "Walked through a display at " + stand);
});

test("a key cannot be claimed before admission or a grille unbolted from the service corridor", () => {
  const g = court();
  walk(g, 12, -26);
  use(g, /замок/, "locked");
  g.advance();
  hold(g, 1, 1);
  assert.ok(g.player.x < 13.7);
  assert.ok(g.atelier.seenDoor);
  assert.deepEqual(g.atelier.events, []);
  // Even within reach of the key the guardian's decision is still required.
  const early = court();
  Object.assign(early.player, { x: 18.5, z: -45.8 });
  early.interact();
  assert.ok(!early.atelier.key);
  assert.deepEqual(early.atelier.events, []);
  enterChapel(g);
  walk(g, 18.55, -45.8);
  use(g, /ключ портного/, "shears");
  g.advance();
  g.interact();
  assert.equal(g.screen, "trail");
  walk(g, 19, -45.8);
  walk(g, 19, -35.3);
  hold(g, 1, 0, 1);
  g.interact();
  assert.equal(g.screen, "trail");
  assert.ok(g.player.z < -34.3);
  assert.ok(!g.openDoors.has("grille"));
  assert.deepEqual(g.atelier.events, ["choir", "key"]);
});

test("the seam preserves partial stitches, recovers from a snag and opens a round trip through the bolt", () => {
  const g = court();
  enterChapel(g);
  walk(g, 18.55, -45.8);
  use(g, /ключ портного/, "shears");
  g.advance();
  assert.ok(!g.atelier.seenDoor);
  walk(g, 0, -45.8);
  walk(g, 0, -26);
  walk(g, 12, -26);
  use(g, /мастерскую/, "door");
  finishOpening(g);
  walk(g, 15.95, -26.6);
  assert.equal(g.wing, "Мастерская");
  use(g, /выкройку/, "pattern");
  g.advance();
  assert.ok(g.atelier.read);
  g.stitch(2);
  assert.equal(g.atelier.stitches, 0);
  walk(g, 15.8, -24.95);
  walk(g, 21.6, -24.95);
  walk(g, 22.5, -28);
  hold(g, 1, 1);
  assert.ok(g.player.x < 24);
  use(g, /шов/, "seam");
  g.stitch(2);
  g.stitch(4);
  g.stitch(3);
  assert.ok(g.atelier.snag);
  assert.equal(g.atelier.stitches, 0);
  assert.ok(!g.openDoors.has("curtain"));
  g.stitch(2);
  for (const n of [-1, 0.5, 5, NaN]) g.stitch(n);
  g.advance();
  use(g, /шов/, "seam");
  assert.equal(g.atelier.stitches, 1);
  assert.ok(!g.atelier.snag);
  for (const n of [4, 1, 3, 0, 0]) g.stitch(n);
  assert.equal(g.screen, "unstitched");
  finishOpening(g);
  walk(g, 27.6, -28);
  assert.equal(g.wing, "Тайная прядильня");
  use(g, /веретено/, "spindle");
  g.advance();
  g.interact();
  assert.equal(g.screen, "trail");
  assert.ok(g.atelier.taken);
  walk(g, 21.6, -28);
  walk(g, 21.6, -31);
  walk(g, 19, -32.3);
  use(g, /засов/, "bolt");
  finishOpening(g);
  walk(g, 19, -37);
  assert.equal(g.wing, "Чёрный ход");
  walk(g, 19, -45.8);
  assert.equal(g.wing, "Коридор портных");
  assert.equal(g.nearby, "");
  // The shortcut now works in reverse without duplicating either pickup.
  walk(g, 19, -31);
  walk(g, 22, -31);
  walk(g, 22, -28);
  walk(g, 27.6, -28);
  assert.equal(g.nearby, "");
  walk(g, 22, -28);
  walk(g, 22, -31);
  walk(g, 19, -31);
  walk(g, 19, -45.8);
  walk(g, 0, -45.8);
  assert.equal(g.wing, "");
  const wing = ["choir", "key", "atelier", "curtain", "spindle"];
  assert.deepEqual(g.atelier.events, wing);
  assert.equal(g.quest, "vestry");
  defeatMimic(g);
  finishJournal(g);
  assert.deepEqual(g.atelier.events, [...wing, "mimic", ...solved, ...finale]);
});

function defeatMimic(g) {
  walk(g, 0, -56.5);
  walk(g, COFFER.x + 1.6, COFFER.z + 0.55);
  use(g, /сундук/, "coffer");
  g.advance();
  assert.ok(!g.atelier.events.includes("mimic"));
  use(g, /сундук/, "coffer");
  g.select("uncatch");
  hold(g, 1.3);
  g.advance();
  for (const cmd of ["attack", "attack", "skill", "attack", "attack"]) {
    if (g.screen === "victory") break;
    g.choose(cmd, g.battle.attempt, g.battle.turn);
    hold(g, 4);
  }
  assert.equal(g.screen, "victory");
  assert.ok(!g.atelier.events.includes("mimic"));
  g.advance();
  g.advance();
  assert.equal(g.atelier.events.at(-1), "mimic");
}

// Exercise the chapter transitions that emit events. Traversal between these
// checkpoints is covered separately by forest-chapter and tower.
function finishJournal(g) {
  g.screen = "seals";
  for (const sign of solved) g.select(sign);
  assert.equal(g.screen, "relic");
  g.advance();
  for (const checkpoint of ["ending", "memorial", "aftermath"]) {
    g.screen = checkpoint;
    g.advance();
  }
  Object.assign(g.player, PEAL, { z: PEAL.z + 2 });
  use(g, /колокол/, "chiming");
  assert.ok(!g.atelier.events.includes("dawn"));
  hold(g, DAWN_TIME + 0.1);
  assert.equal(g.screen, "sunrise");
  g.advance();
  use(g, /рассвет/, "sunrise");
  g.advance();
  assert.equal(g.screen, "trail");
}

test("the direct route records a single hint, every wrong key and no late finds", () => {
  const g = court();
  enterChapel(g);
  g.screen = "seals";
  g.select("wave");
  g.select("recall");
  g.select("recall");
  g.select("wave");
  assert.equal(g.marks, 0);
  finishJournal(g);
  const expected = ["choir", "wave", "hint", "wave", ...solved, ...finale];
  assert.deepEqual(g.atelier.events, expected);
  Object.assign(g.player, { x: 18.5, y: 2.4, z: -45.8 });
  use(g, /ключ портного/, "shears");
  assert.ok(g.atelier.key);
  assert.deepEqual(g.atelier.events, expected);
});

test("a very long run retains a failed attempt and fits the preview limit", () => {
  const g = court();
  enterChapel(g);
  g.screen = "seals";
  for (let i = 0; i < 105; i++) {
    g.select("wave");
    g.select("wave");
  }
  finishJournal(g);
  assert.deepEqual(g.atelier.events, [
    "choir",
    "wave",
    "wave",
    ...solved,
    ...finale,
  ]);
  assert.ok(g.atelier.events.length <= 256);
});

test("the pattern needs the buckle, spindle and thread; pieces survive a visit to the corridor", () => {
  const g = court();
  enterChapel(g);
  Object.assign(g.player, { x: 20.3, y: 2.4, z: -27.8 });
  g.atelier.taken = true;
  g.quest = "return";
  assert.match(g.nearby, /выкройку/);
  g.mimic.hp = 0;
  g.quest = "vestry";
  assert.match(g.nearby, /выкройку/);
  g.quest = "return";
  g.atelier.taken = false;
  assert.match(g.nearby, /выкройку/);
  g.atelier.taken = true;
  g.rotateCloth(0);
  assert.equal(g.atelier.turns[0], 3);
  use(g, /Сшить плащ/, "tailoring");
  for (const n of [-1, 0.2, NaN, 4]) g.rotateCloth(n);
  assert.deepEqual(g.atelier.turns, [3, 2, 1, 3]);
  g.rotateCloth(0);
  g.advance();
  walk(g, 21.2, -28.1);
  walk(g, 20.33, -27.9);
  use(g, /Сшить плащ/, "tailoring");
  assert.equal(g.atelier.turns[0], 4);
  for (const n of [1, 1, 3, 2, 2, 2, 2]) g.rotateCloth(n);
  assert.ok(g.atelier.cloak);
  assert.equal(g.atelier.events.filter((e) => e === "cloak").length, 1);
  g.advance();
  assert.equal(g.screen, "tailoring");
  hold(g, 1.7);
  g.advance();
  assert.match(g.nearby, /выкройку/);
});
test("giving the cloak requires the promise, single toll and released letter, and a deliberate choice", () => {
  for (const mask of [0, 7, 11, 13, 14, 15]) {
    for (const option of ["gift", "keepCloak"]) {
      const g = new ForestChapter(71);
      g.quest = "tower";
      g.promised = !!(mask & 1);
      g.archive.fate = mask & 2 ? "release" : "keep";
      g.vow = mask & 4 ? "one" : "all";
      if (mask & 8) for (const n of [0, 1, 1, 2, 2, 2, 3]) g.atelier.rotate(n);
      hold(g, 2);
      Object.assign(g.player, PEAL, { z: PEAL.z + 2.03 });
      g.select("gift");
      assert.ok(!g.atelier.gift);
      use(g, /колокол/, mask === 15 ? "offering" : "chiming");
      if (mask === 15) {
        g.advance();
        assert.equal(g.tower.dawn, 0);
        use(g, /колокол/, "offering");
      }
      g.select(option);
      g.select("gift");
      hold(g, DAWN_TIME + 0.5);
      const gift = mask === 15 && option === "gift";
      assert.equal(g.screen, "sunrise");
      assert.equal(g.atelier.gift, gift);
      assert.equal(
        g.atelier.events.filter((e) => e === "gift").length,
        Number(gift),
      );
      assert.equal(g.atelier.events.at(-1), "dawn");
      g.advance();
      g.select("gift");
      use(g, /рассвет/, "sunrise");
      assert.equal(g.atelier.gift, gift);
      assert.equal(g.atelier.events.filter((e) => e === "dawn").length, 1);
    }
  }
});
