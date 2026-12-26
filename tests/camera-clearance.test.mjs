import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cameraClearance,
  fitVestryCamera,
  fitLecternCamera,
  FollowCameraClearance,
} from "../src/camera-clearance.ts";
import { floorHeight, OBSTACLES, VESTRY } from "../src/world-layout.ts";
const wall = { x: 2, z: 0, hx: 0.2, hz: 4, minY: 0, maxY: 4 };
test("the follow camera stays on the player side of a wide room wall", () => {
  const f = cameraClearance(
    { x: 0, y: 1.5, z: 0 },
    { x: 4, y: 2, z: 0 },
    [wall],
    new Set(),
  );
  assert.ok(f > 0.3 && f < 0.45);
  assert.ok(4 * f < wall.x - wall.hx);
  assert.equal(
    cameraClearance(
      { x: 0, y: 5, z: 0 },
      { x: 4, y: 5, z: 0 },
      [wall],
      new Set(),
    ),
    1,
  );
});

test("a blocked follow camera chooses a clear side instead of entering the character", () => {
  const solver = new FollowCameraClearance(),
    focus = { x: 0, y: 1.55, z: 0 },
    desired = { x: 0, y: 2.65, z: 4 },
    result = { ...desired };
  const walls = [{ x: 0, z: 2, hx: 6, hz: 0.2, minY: 0, maxY: 4 }];
  solver.resolve(
    focus,
    desired,
    result,
    walls,
    new Set(),
    { minX: -7, maxX: 7, maxY: 6 },
    desired,
  );
  assert.ok(
    Math.hypot(result.x - focus.x, result.y - focus.y, result.z - focus.z) > 2,
  );
  assert.equal(cameraClearance(focus, result, walls, new Set()), 1);
  assert.ok(result.z < 1.8);
});

test("a camera facing the corridor edge retains its orbit distance after the horizontal clamp", () => {
  const solver = new FollowCameraClearance(),
    focus = { x: 6.5, y: 1.55, z: 0 },
    desired = { x: 10.4, y: 2.65, z: 0 },
    result = { ...desired };
  solver.resolve(
    focus,
    desired,
    result,
    [],
    new Set(),
    { minX: -7.1, maxX: 7.1, maxY: 6 },
    desired,
  );
  assert.ok(result.x <= 7.1);
  assert.ok(
    Math.hypot(result.x - focus.x, result.y - focus.y, result.z - focus.z) >
      2.2,
  );
});

test("the camera can see over the courtyard's low crate instead of treating it as a column", () => {
  const crate = OBSTACLES.find((o) => o.x === 4.7 && o.z === -28.2);
  assert.ok(crate);
  assert.equal(
    cameraClearance(
      { x: 4.7, y: 3.7, z: -30.2 },
      { x: 4.7, y: 4.2, z: -26.2 },
      [crate],
      new Set(),
    ),
    1,
  );
});
test("closed doors obstruct the camera, open doors and parallel clear paths do not", () => {
  const door = { ...wall, door: "gallery" };
  assert.ok(
    cameraClearance(
      { x: 0, y: 1.5, z: 0 },
      { x: 4, y: 2, z: 0 },
      [door],
      new Set(),
    ) < 1,
  );
  assert.equal(
    cameraClearance(
      { x: 0, y: 1.5, z: 0 },
      { x: 4, y: 2, z: 0 },
      [door],
      new Set(["gallery"]),
    ),
    1,
  );
  assert.equal(
    cameraClearance(
      { x: 0, y: 1.5, z: 0 },
      { x: 0, y: 2, z: 5 },
      [wall],
      new Set(),
    ),
    1,
  );
});

test("the open vestry lintel never flips or snaps the follow camera in either direction", () => {
  const solver = new FollowCameraClearance();
  const open = new Set(["gallery"]);
  const bounds = { minX: 3.7, maxX: 5.9, maxY: 8.6 };
  const x = VESTRY.x;
  for (const sign of [1, -1]) {
    const yaw = sign === 1 ? 0 : Math.PI;
    let previous;
    for (let frame = 0; frame <= 200; frame++) {
      const z = -60 + sign * (4 - frame * 0.04);
      const y = floorHeight(x, z);
      const focus = { x, y: y + 1.55, z };
      const eye = { x: x + sign * 0.7, y: y + 2.658, z: z + sign * 4.5 };
      const fitted = fitVestryCamera(
        { x, y, z },
        eye,
        { ...focus },
        yaw,
        VESTRY,
      );
      assert.ok(fitted);
      solver.resolve(
        focus,
        eye,
        eye,
        OBSTACLES,
        open,
        bounds,
        previous ?? eye,
        true,
      );
      assert.ok((eye.z - z) * sign > 0, "camera crossed the pilgrim");
      assert.equal(cameraClearance(focus, eye, OBSTACLES, open), 1);
      if (previous) {
        const delta = Math.hypot(
          eye.x - previous.x,
          eye.y - previous.y,
          eye.z - previous.z,
        );
        assert.ok(
          delta < 0.13,
          `camera jumped by ${delta} at z=${z}, yaw=${yaw}`,
        );
      }
      previous = eye;
    }
  }
});

test("turning away from the coffer keeps the lens clear of all six candles", () => {
  const player = { x: VESTRY.x, y: VESTRY.y, z: -63.66 };
  for (let degree = -180; degree <= 180; degree++) {
    const eye = { ...player, y: player.y + 2.65 };
    const yaw = (degree * Math.PI) / 180;
    fitVestryCamera(player, eye, { ...player }, yaw, VESTRY);
    assert.ok(
      eye.z > -66.92 + 0.68 + 0.5,
      `lens reached the chandelier at ${degree}°`,
    );
  }
});

test("the camera stays in the aisle while reaching for the chapel key", () => {
  const open = new Set(["chapel"]);
  const solver = new FollowCameraClearance();
  for (const z of [-45.7, -45.78, -45.89]) {
    const y = floorHeight(-3.33, z);
    let previous;
    for (let frame = 0; frame <= 85; frame++) {
      const x = -frame * 0.04;
      const focus = { x, y: y + 1.55, z };
      const eye = { x: x + 0.7, y: y + 2.658, z: z + 4.5 };
      fitLecternCamera({ x, y, z }, eye, 0);
      solver.resolve(
        focus,
        eye,
        eye,
        OBSTACLES,
        open,
        { minX: -7.1, maxX: 7.1, maxY: Infinity },
        previous ?? eye,
        true,
      );
      assert.ok(eye.z - z > 1.8, `lectern blocked camera at ${x},${z}`);
      assert.equal(cameraClearance(focus, eye, OBSTACLES, open), 1);
      previous = eye;
    }
  }
});
