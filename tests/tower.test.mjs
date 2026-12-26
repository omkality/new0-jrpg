import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyRadius } from "../src/body-collision.ts";
import { ForestChapter } from "../src/chapter/forest.ts";
import { FONT, trace } from "../src/chapter/archive.ts";
import {
  DAWN_TIME,
  DIAL,
  DOG,
  HOUND,
  LAMP,
  MOTH,
  PEAL,
  PORTALS,
  RELIEF,
  SILK,
  SPRING,
  STAIRS,
  YEW,
  castleHeight,
  floorName,
} from "../src/chapter/tower.ts";

function hold(g, seconds, x = 0, z = 0) {
  for (let i = 0; i < Math.ceil(60 * seconds); i++)
    g.update(1 / 60, { x, z, guard: false });
}

function walk(g, x, z) {
  assert.equal(g.screen, "trail");
  for (let i = 0; i < 900; i++) {
    const dx = x - g.player.x,
      dz = z - g.player.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.12) return;
    const y = g.player.y;
    g.update(1 / 60, { x: dx / distance, z: dz / distance, guard: false });
    assert.ok(Math.abs(g.player.y - y) < 0.03, "Stair height jumped");
  }
  assert.fail(`Blocked at ${g.player.x}, ${g.player.z} walking to ${x}, ${z}`);
}

function interact(g, site, screen) {
  assert.match(g.nearby, site);
  g.interact();
  assert.equal(g.screen, screen);
}

function turn(g, command) {
  assert.equal(g.screen, "choice");
  g.choose(command, g.battle.attempt, g.battle.turn);
  assert.equal(g.screen, "action");
  hold(g, 4);
}

function win(g, spec) {
  assert.equal(g.spec, spec);
  const coins = g.coins;
  for (const command of ["attack", "attack", "skill", "attack", "attack"]) {
    if (g.screen === "victory") break;
    turn(g, command);
  }
  assert.equal(g.screen, "victory");
  assert.equal(g.coins, coins);
  g.advance();
  g.advance();
  assert.equal(g.screen, "trail");
  assert.equal(g.coins, coins + spec.reward);
  assert.equal(g.enemy.hp, 0);
  assert.equal(
    g.walkable(g.enemy.x, g.enemy.z),
    false,
    "Walked through a corpse",
  );
}

function stairs(g, index, ascending) {
  const { x, start, end, foot, top } = STAIRS[index];
  walk(g, x, (ascending ? start : end) + (ascending ? 1 : -1));
  assert.equal(g.player.y, ascending ? foot : top);
  walk(g, x, (ascending ? end : start) + (ascending ? -1 : 1));
  assert.equal(g.player.y, ascending ? top : foot);
}

// Resume at the solved font. The letter, all doors and every step beyond
// this point use the same commands as the player.
for (const fate of ["release", "keep"]) {
  test(`the ${fate} letter leads to the bell and back through all three flights`, () => {
    const g = new ForestChapter(59);
    g.quest = "archive";
    g.openDoors.add("archive").add("sluice");
    Object.assign(g.player, FONT, { z: FONT.z + 2, hp: 32 });
    Object.assign(g.archive.turns, [0, 1, 2, 1, 1, 3, 0, 1, 2]);
    g.archive.path = trace(g.archive.turns);
    g.archive.large = 4;
    g.archive.small = 3;
    interact(g, /письмо/, "letter");
    assert.ok(g.operate(fate));
    g.advance();
    assert.equal(g.screen, "aftermath");
    assert.ok(!g.openDoors.has("tower"));
    hold(g, 4.3);
    g.advance();
    assert.equal(g.quest, "tower");
    assert.ok(g.openDoors.has("tower"));
    walk(g, 2.7, -127);
    stairs(g, 0, true);
    assert.equal(floorName(g.player.z), "Сад пепла");

    walk(g, SPRING.x, SPRING.z + 2);
    interact(g, /чаши/, "spring");
    assert.equal(g.player.hp, g.player.maxHp);
    g.advance();
    g.interact();
    assert.equal(g.screen, "trail");
    assert.equal(g.flasks, 1);

    // Reach the shut gate from the hound's left without starting combat.
    walk(g, 0, -153);
    walk(g, 0, -159);
    walk(g, RELIEF.x, RELIEF.z + 1.65);
    interact(g, /зарубки/, "relief");
    g.advance();
    assert.ok(g.tower.read);
    walk(g, -2.7, -160);
    walk(g, -2.7, -167);
    hold(g, 1, 0, -1);
    assert.ok(g.player.z > -168);
    assert.ok(!g.openDoors.has("kennel"));
    walk(g, -2.7, -162);
    walk(g, DOG.x, DOG.z + 2);
    interact(g, /вызов/, "dialogue");
    g.advance();
    win(g, HOUND);
    assert.ok(g.openDoors.has("kennel"));
    walk(g, -2.7, -162);
    stairs(g, 1, true);
    assert.equal(floorName(g.player.z), "Часовой зал");

    walk(g, LAMP.x, LAMP.z + 1.6);
    interact(g, /склянку/, "lamp");
    g.advance();
    g.interact();
    assert.equal(g.screen, "trail");
    assert.equal(g.regenFlasks, 1);
    walk(g, 2.5, -192);
    walk(g, 2.5, -202);
    walk(g, DIAL.x, DIAL.z + 1.7);
    interact(g, /часы/, "trail");
    assert.match(g.events.at(-1).label, /шёлком/);
    g.select("solar");
    assert.equal(g.tower.sun, 0);
    hold(g, 1, 0, -1);
    assert.ok(g.player.z > DIAL.z);
    assert.ok(!g.openDoors.has("clock"));

    walk(g, 2.5, -202);
    walk(g, 2.5, -194);
    walk(g, SILK.x, SILK.z + 2);
    interact(g, /мотылька/, "dialogue");
    g.advance();
    win(g, MOTH);
    assert.ok(!g.openDoors.has("clock"));
    walk(g, 2.5, -194);
    walk(g, 2.5, -202);
    walk(g, DIAL.x, DIAL.z + 1.7);
    interact(g, /часы/, "dial");
    g.select("solar");
    g.select("lunar");
    g.advance();
    assert.equal(g.screen, "dial");
    hold(g, 0.4);
    g.advance();
    assert.ok(!g.openDoors.has("clock"));
    interact(g, /часы/, "dial");
    assert.deepEqual([g.tower.sun, g.tower.moon], [2, 4]);
    // Taking an extra lap around the dial must not lock the player out.
    const detour = fate === "keep" ? Array(4).fill("lunar") : [];
    for (const option of [...detour, "solar", "solar", "lunar", "lunar"]) {
      g.select(option);
      hold(g, 0.4);
    }
    assert.ok(g.tower.solved);
    g.select("lunar");
    assert.deepEqual([g.tower.sun, g.tower.moon], [6, 12 + 3 * detour.length]);
    g.advance();
    assert.ok(g.openDoors.has("clock"));
    hold(g, 0.7);
    stairs(g, 2, true);
    assert.equal(floorName(g.player.z), "Высокая звонница");
    walk(g, PEAL.x, PEAL.z + 2);
    interact(g, /колокол/, "chiming");
    hold(g, DAWN_TIME - 0.1);
    g.advance();
    assert.equal(g.screen, "chiming");
    hold(g, 0.2);
    assert.equal(g.screen, "sunrise");
    g.advance();
    const finished = [...g.atelier.events];
    g.interact();
    assert.equal(g.screen, "sunrise");
    assert.deepEqual(g.atelier.events, finished);
    g.advance();
    assert.equal(g.screen, "trail");

    stairs(g, 2, false);
    walk(g, 2.5, -202);
    walk(g, 2.5, -189);
    walk(g, -2.7, -186);
    stairs(g, 1, false);
    walk(g, -2.7, -162);
    walk(g, 0, -159);
    walk(g, 0, -151);
    walk(g, 2.7, -150);
    stairs(g, 0, false);
    walk(g, 2.7, -127);
    walk(g, 0, -127);
    assert.equal(g.nearby, "");
    assert.equal(g.archive.fate, fate);
    assert.equal(g.coins, HOUND.reward + MOTH.reward);
    assert.equal(g.tower.dawn, DAWN_TIME);
  });
}

for (const [spec, site, door] of [
  [HOUND, DOG, "kennel"],
  [MOTH, SILK, "clock"],
]) {
  test(`${spec.actor} restores the checkpoint after defeat, with no free loot or passage`, () => {
    const g = new ForestChapter(59);
    g.quest = "tower";
    Object.assign(g.player, site, { z: site.z + 1.6, hp: 30 });
    g.regenFlasks = 1;
    g.interact();
    g.advance();
    const attempt = g.battle.attempt;
    turn(g, "attack");
    turn(g, "regen");
    assert.equal(g.battle.regenFlasks, 0);
    for (let i = 0; i < 5 && g.screen === "choice"; i++) turn(g, "attack");
    assert.equal(g.screen, "defeat");
    assert.ok(!g.openDoors.has(door));
    assert.equal(g.coins, 0);
    g.advance();
    g.advance();
    const b = g.battle;
    assert.deepEqual(
      [b.hp, b.enemyHp, b.turn, b.regenFlasks, b.regenTurns],
      [30, spec.hp, 1, 1, 0],
    );
    g.choose("attack", attempt, 1);
    assert.equal(g.screen, "choice");
    win(g, spec);
    assert.equal(g.regenFlasks, 1);
    assert.equal(g.openDoors.has(door), spec === HOUND);
  });
}

test("a stranded pilgrim can retreat, recover at the spring and challenge the hound again", () => {
  const g = new ForestChapter(59);
  g.quest = "tower";
  Object.assign(g.player, DOG, { z: DOG.z + 2, hp: 1 });
  interact(g, /вызов/, "dialogue");
  g.advance();
  turn(g, "attack");
  assert.equal(g.screen, "defeat");
  g.select("retreat");
  assert.equal(g.battle, undefined);
  assert.equal(g.player.hp, 1);
  assert.equal(g.hound.hp, HOUND.hp);
  assert.ok(!g.openDoors.has("kennel"));
  walk(g, 1.8, -156);
  walk(g, 1.8, -152);
  walk(g, SPRING.x, SPRING.z + 2);
  interact(g, /чаши/, "spring");
  g.advance();
  walk(g, 1.8, -152);
  walk(g, DOG.x, DOG.z + 2);
  interact(g, /вызов/, "dialogue");
  g.advance();
  assert.equal(g.battle.hp, g.player.maxHp);
  win(g, HOUND);
  assert.equal(g.coins, HOUND.reward);
});

test("closed tower portals, stair rails and solid landmarks stop movement", () => {
  for (const p of PORTALS) {
    const offsets = [-p.half - 0.6, -p.half + 0.5, 0, p.half - 0.5];
    if (p.id !== "tower") offsets.push(p.half + 0.6); // archive pier on the right
    for (const off of offsets) {
      const g = new ForestChapter(59);
      Object.assign(g.player, { x: p.x + off, y: p.y, z: p.z + 1 });
      hold(g, 1, 0, -1);
      assert.ok(g.player.z > p.z, `Slipped through ${p.id}`);
    }
  }
  for (const [x, z] of [
    [6.28, -160],
    [5.96, -196],
    [5.71, -222],
  ]) {
    for (const side of [-1, 1]) {
      const g = new ForestChapter(59);
      Object.assign(g.player, { x: side * (x - 2), y: castleHeight(x, z), z });
      hold(g, 1, side);
      assert.ok(
        Math.abs(g.player.x) < x - bodyRadius(g.player),
        "Entered a pillar",
      );
    }
  }
  for (const s of STAIRS) {
    for (const side of [-1, 1]) {
      const g = new ForestChapter(59);
      const z = (s.start + s.end) / 2;
      Object.assign(g.player, { x: s.x, y: castleHeight(s.x, z), z });
      hold(g, 1, side);
      const offset = (g.player.x - s.x) * side;
      assert.ok(offset > 1 && offset <= s.width / 2 - bodyRadius(g.player));
    }
  }
  for (const p of [SPRING, YEW, RELIEF, LAMP, PEAL, DOG, SILK]) {
    const g = new ForestChapter(59);
    Object.assign(g.player, p, { z: p.z + 2 });
    hold(g, 1, 0, -1);
    assert.ok(
      g.player.z >= p.z + bodyRadius(g.player),
      `Walked into ${JSON.stringify(p)}`,
    );
  }
});
