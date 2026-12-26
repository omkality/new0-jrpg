import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Archive,
  FLOOD_SECONDS,
  OUTFALL,
  sluiceState,
  floodShot,
  POURS,
  trace,
  transfer,
  nextPour,
} from "../src/chapter/archive.ts";
import { ForestChapter } from "../src/chapter/forest.ts";

test("the spring needs a continuous channel, with no row wrapping or detached loops", () => {
  assert.deepEqual(trace([0, 1, 2, 1, 1, 3, 0, 1, 2]), {
    wet: [0, 1, 2, 5, 4, 3, 6, 7, 8],
    solved: true,
  });
  assert.deepEqual(trace([2, 1, 2, 1, 1, 3, 0, 1, 2]).wet, []);
  assert.deepEqual(trace([0, 1, 3, 1, 1, 3, 0, 1, 2]).wet, [0, 1, 2]);
  assert.equal(trace([0, 1, 2, 1, 1, 3, 0, 1, 3]).solved, false);
  const a = new Archive();
  for (const action of [-1, 9, 0.3, "fillLarge", "release"])
    assert.ok(!a.act("channels", action));
  assert.equal(a.act("channels", 0), true);
  assert.equal(a.act("channels", 0), false);
  for (let i = 0; i < 30 && !a.path.solved; i++) {
    a.busy = 0;
    assert.ok(a.act("channels", a.nextDisk));
  }
  assert.ok(a.path.solved);
  a.busy = 0;
  assert.ok(!a.act("channels", 1));
});

test("pour hints work from every reachable level, without creating or losing water during a transfer", () => {
  for (let l = 0; l <= 5; l++)
    for (let s = 0; s <= 3; s++) {
      for (const action of POURS) {
        const [a, b] = transfer(l, s, action);
        assert.ok(a >= 0 && a <= 5 && b >= 0 && b <= 3);
        if (action.startsWith("pour")) assert.equal(a + b, l + s);
      }
      let a = l,
        b = s;
      for (let i = 0; a !== 4 && i < 12; i++) {
        const move = nextPour(a, b);
        assert.ok(move);
        [a, b] = transfer(a, b, move);
      }
      assert.equal(a, 4);
      assert.equal(nextPour(a, b), undefined);
    }
});
test("neither archive gate allows a flank approach, including a return from behind the vessels", () => {
  for (const z of [-103, -113]) {
    for (const x of [-3.6, -2, -1, 0, 1, 2, 3.6]) {
      const g = new ForestChapter();
      Object.assign(g.player, { x, y: 2.4, z: z + 1 });
      for (let i = 0; i < 90; i++)
        g.update(1 / 60, { x: 0, z: -1, guard: false });
      assert.ok(g.player.z > z);
    }
  }
  const g = new ForestChapter();
  g.quest = "archive";
  g.openDoors.add("sluice");
  Object.assign(g.player, { x: 2, y: 2.4, z: -120 });
  assert.doesNotMatch(g.nearby, /Отмерить/);
});

test("the sluice clears the tracking shot and the shoreline converges on the floor grate", () => {
  let last = sluiceState(0);
  assert.ok(last.edge > Math.hypot(4 + OUTFALL.x, 133 + OUTFALL.z));
  assert.equal(last.lift, 0);
  assert.equal(last.flow, 0);
  assert.equal(last.throat, 0);
  let crossed = false;
  for (let frame = 1; frame <= 60 * FLOOD_SECONDS; frame++) {
    const t = frame / 60,
      state = sluiceState(t),
      { eye } = floodShot(t);
    assert.ok(state.lift >= last.lift && state.fall >= last.fall);
    assert.ok(state.edge <= last.edge && last.edge - state.edge < 0.11);
    if (Math.abs(eye.z + 113) < 0.5) {
      crossed = true;
      assert.equal(state.lift, 1);
      assert.ok(eye.y + 0.3 < 2.4 + 3.85 * state.lift);
      assert.ok(Math.abs(eye.x) < 2.2);
    }
    if (state.edge > 0 && state.edge < OUTFALL.radius)
      assert.ok(state.flow > 0);
    last = state;
  }
  assert.ok(crossed);
  assert.ok(last.edge < 0);
  assert.equal(last.flow, 0);
  assert.equal(last.fall, 1);
  assert.deepEqual(sluiceState(30), last);
  const { target } = floodShot(FLOOD_SECONDS);
  assert.ok(
    Math.hypot(target.x - OUTFALL.x, target.z - OUTFALL.z) < OUTFALL.radius,
  );
});
