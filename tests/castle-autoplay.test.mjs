import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ChapterAutoplay,
  PORTRAIT_BENCHMARK_SEED,
} from "../src/chapter/autoplay.ts";
import { ForestChapter } from "../src/chapter/forest.ts";
import { MIMIC, KEEPER, unavailable } from "../src/chapter/encounter.ts";
import { FLOOD_SECONDS } from "../src/chapter/archive.ts";
import { HOUND, MOTH, DAWN_TIME } from "../src/chapter/tower.ts";

for (const [timing, frames] of [
  ["30 Hz", [1 / 30]],
  ["60 Hz", [1 / 60]],
  ["120 Hz", [1 / 120]],
  [
    "uneven frames up to 100 ms",
    [0.007, 0.036, 0.009, 0.021, 0.1, 0.041, 0.016, 0.083, 0.01, 0.018, 0.052],
  ],
]) {
  test("castle autoplay earns the cloak ending at " + timing, () => {
    assert.equal(PORTRAIT_BENCHMARK_SEED, 90);
    const game = new ForestChapter(PORTRAIT_BENCHMARK_SEED);
    const pilot = new ChapterAutoplay("castle");
    const phases = [],
      swaps = [],
      victories = [],
      disks = [],
      tailoring = [],
      hands = [];
    let yaw = 0,
      pitch = 0,
      turnDistance = 0,
      drinks = 0;
    let elapsed = 0,
      frame = 0,
      crossedGrille = false;
    const duration = new Map();
    const controls = {
      interact() {
        assert.equal(game.screen, "trail");
        assert.ok(game.nearby);
        game.interact();
        if (game.screen === "locked") assert.ok(!game.atelier.key);
        if (game.screen === "shears") assert.ok(game.atelier.seenDoor);
        if (game.screen === "door") assert.ok(game.atelier.key);
      },
      advance() {
        const before = game.screen;
        if (before === "victory") victories.push(game.spec);
        game.advance();
        assert.notEqual(game.screen, before, "advanced too soon at " + before);
      },
      select(id) {
        const before = game.battle;
        game.select(id);
        if (id === "swap") swaps.push(game.equipped);
        if (id === "solar" || id === "lunar") hands.push(id);
        if (id === "drinkRegen") {
          assert.equal(game.spec, MIMIC);
          assert.equal(game.battle.regenFlasks, before.regenFlasks - 1);
          assert.equal(game.result.command, "regen");
          drinks++;
        }
      },
      command(cmd) {
        const battle = game.battle;
        assert.equal(game.screen, "choice");
        if (cmd === "item" && battle.regenFlasks > 0) game.openPotions();
        else {
          assert.equal(unavailable(battle, cmd), "");
          game.choose(cmd, battle.attempt, battle.turn);
        }
      },
      stitch(n) {
        const before = game.atelier.stitches;
        game.stitch(n);
        assert.equal(game.atelier.stitches, before + 1);
      },
      rotateCloth(n) {
        assert.ok(game.canTailor);
        tailoring.push(n);
        game.rotateCloth(n);
      },
      operate(id) {
        if (typeof id === "number") disks.push(id);
        assert.ok(game.operate(id), "unavailable archive action " + id);
      },
      orbit(dx, dy = 0) {
        assert.equal(game.screen, "trail");
        assert.ok(Math.abs(dx) * 0.004 < 0.22 && Math.abs(dy) * 0.002 < 0.06);
        yaw += dx * 0.004;
        pitch += dy * 0.002;
        turnDistance += Math.abs(dx * 0.004);
      },
    };
    assert.equal(pilot.progress, 0);
    assert.equal(pilot.usedRegen, false);
    while (pilot.active && elapsed < 600) {
      const dt = frames[frame++ % frames.length];
      const progress = pilot.progress;
      if (phases.at(-1) !== pilot.phase) phases.push(pilot.phase);
      const movement = pilot.update(dt, game, controls);
      assert.ok(pilot.progress >= progress && pilot.progress <= 1);
      assert.ok(Math.hypot(movement.x, movement.z) <= 1 + 1e-8);
      assert.equal(pilot.usedRegen, drinks === 1);
      if (game.screen !== "trail") assert.deepEqual(movement, { x: 0, z: 0 });
      duration.set(game.screen, (duration.get(game.screen) ?? 0) + dt);
      // Match the loop in page.ts. Each rendered frame issues one command,
      // and the unmodified game runs movement/contact in <= 1/60 s substeps.
      let remaining = dt;
      while (remaining > 0) {
        const step = Math.min(remaining, 1 / 60);
        game.update(step, { ...movement, guard: false });
        remaining -= step;
      }
      if (
        game.quest === "ossuary" &&
        game.player.x > 17 &&
        game.player.z < -34 &&
        game.player.z > -43
      )
        crossedGrille = true;
      game.events.length = 0;
      elapsed += dt;
    }
    assert.equal(
      game.screen,
      "sunrise",
      JSON.stringify({
        elapsed,
        screen: game.screen,
        phase: pilot.phase,
        step: pilot.index,
        x: game.player.x,
        z: game.player.z,
        nearby: game.nearby,
      }),
    );
    assert.equal(pilot.failed, false);
    assert.equal(pilot.active, false);
    assert.equal(pilot.progress, 1);
    assert.deepEqual(phases, [
      "forest",
      "court",
      "chapel",
      "atelier",
      "court",
      "atelier",
      "chapel",
      "crypt",
      "archive",
      "garden",
      "clock",
      "belfry",
    ]);
    assert.ok(
      turnDistance > 10 * Math.PI &&
        Math.abs(Math.sin(yaw / 2)) < 1e-8 &&
        Math.abs(pitch) < 1e-8,
    );
    assert.deepEqual(victories, [KEEPER, MIMIC, HOUND, MOTH]);
    assert.deepEqual(swaps, ["axe", "spear", "axe"]);
    assert.equal(pilot.swaps, 3);
    assert.equal(drinks, 1);
    // The flask found above the garden must not erase the earlier drink.
    assert.equal(game.regenFlasks, 1);
    assert.equal(game.presses, 3);
    assert.deepEqual(tailoring, [0, 3, 1, 1, 2, 2, 2]);
    assert.ok(crossedGrille);
    assert.equal(game.memorial, "inscribe");
    assert.deepEqual(disks, [1, 2, 5, 4, 3, 6, 7, 8]);
    assert.equal(game.archive.pourIndex, 6);
    assert.equal(game.archive.large, 4);
    assert.ok(duration.get("flood") >= FLOOD_SECONDS);
    assert.ok(duration.get("chiming") >= DAWN_TIME);
    assert.ok(duration.get("unstitched") >= 2.2);
    assert.ok(
      game.tower.drank &&
        game.tower.read &&
        game.tower.oil &&
        game.tower.solved,
    );
    assert.deepEqual(hands, ["solar", "solar", "lunar", "solar", "lunar"]);
    assert.deepEqual(game.atelier.events, [
      "promise",
      "choir",
      "key",
      "mimic",
      "wave",
      "thorn",
      "sun",
      "atelier",
      "curtain",
      "spindle",
      "cloak",
      "solo",
      "bell",
      "archive",
      "release",
      "tower",
      "gift",
      "dawn",
    ]);
  });
}
