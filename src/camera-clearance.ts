import type { Obstacle } from "./world-layout.ts";

type Position = { x: number; y: number; z: number };
type CameraBounds = { minX: number; maxX: number; maxY: number };
const turns = [1, -1, 2, -2, 3, -3, 4].map((n) => ({
  cos: Math.cos((n * Math.PI) / 4),
  sin: Math.sin((n * Math.PI) / 4),
  cost: Math.abs(n) * 0.25,
}));

// Segment versus the same solid wall volumes used by movement. Height matters:
// the camera may see over a sill, but cannot sit beyond the room's wall.
export function cameraClearance(
  focus: Position,
  desired: Position,
  obstacles: readonly Obstacle[],
  openDoors: ReadonlySet<string>,
) {
  let fraction = 1;
  for (const o of obstacles) {
    if (o.door && openDoors.has(o.door)) continue;
    // Height separates low furniture from columns, walls and door leaves.
    if (o.minY === undefined || o.maxY === undefined) continue;
    let near = 0,
      far = 1;
    for (let axis = 0; axis < 3; axis++) {
      const start = axis === 0 ? focus.x : axis === 1 ? focus.y : focus.z;
      const end = axis === 0 ? desired.x : axis === 1 ? desired.y : desired.z;
      const minimum =
        (axis === 0 ? o.x - o.hx : axis === 1 ? o.minY : o.z - o.hz) - 0.14;
      const maximum =
        (axis === 0 ? o.x + o.hx : axis === 1 ? o.maxY : o.z + o.hz) + 0.14;
      const delta = end - start;
      if (Math.abs(delta) < 1e-8) {
        if (start < minimum || start > maximum) {
          far = -1;
          break;
        }
      } else {
        const a = (minimum - start) / delta,
          b = (maximum - start) / delta;
        near = Math.max(near, Math.min(a, b));
        far = Math.min(far, Math.max(a, b));
      }
    }
    // A focus inside a low prop should not pin the camera to the hero's head.
    if (near > 0.015 && near <= far && near < fraction)
      fraction = Math.max(0.01, near - 0.025);
  }
  return fraction;
}

export class FollowCameraClearance {
  private candidate: Position = { x: 0, y: 0, z: 0 };
  resolve(
    focus: Position,
    desired: Position,
    output: Position,
    obstacles: readonly Obstacle[],
    openDoors: ReadonlySet<string>,
    bounds: CameraBounds,
    previous: Position,
    preserveHeading = false,
  ) {
    const dx = desired.x - focus.x,
      dy = desired.y - focus.y,
      dz = desired.z - focus.z;
    const native = this.candidate;
    native.x = Math.max(bounds.minX, Math.min(bounds.maxX, desired.x));
    native.y = Math.min(bounds.maxY, desired.y);
    native.z = desired.z;
    const fraction = cameraClearance(focus, native, obstacles, openDoors);
    output.x = focus.x + (native.x - focus.x) * fraction;
    output.y = focus.y + (native.y - focus.y) * fraction;
    output.z = focus.z + (native.z - focus.z) * fraction;
    const distance = Math.hypot(
      output.x - focus.x,
      output.y - focus.y,
      output.z - focus.z,
    );
    if (distance >= 1.9 || preserveHeading) return;
    let best =
      Math.min(1, distance / 2.2) * 10 -
      Math.hypot(
        output.x - previous.x,
        output.y - previous.y,
        output.z - previous.z,
      ) *
        0.04;
    for (const turn of turns) {
      const p = this.candidate;
      p.x = Math.max(
        bounds.minX,
        Math.min(bounds.maxX, focus.x + dx * turn.cos - dz * turn.sin),
      );
      p.y = Math.min(bounds.maxY, focus.y + dy);
      p.z = focus.z + dx * turn.sin + dz * turn.cos;
      const f = cameraClearance(focus, p, obstacles, openDoors);
      p.x = focus.x + (p.x - focus.x) * f;
      p.y = focus.y + (p.y - focus.y) * f;
      p.z = focus.z + (p.z - focus.z) * f;
      const d = Math.hypot(p.x - focus.x, p.y - focus.y, p.z - focus.z);
      const score =
        Math.min(1, d / 2.2) * 10 -
        turn.cost -
        Math.hypot(p.x - previous.x, p.y - previous.y, p.z - previous.z) * 0.04;
      if (score > best) {
        best = score;
        output.x = p.x;
        output.y = p.y;
        output.z = p.z;
      }
    }
  }
}

// The key sits between two brick returns. As the pilgrim reaches left
// into the niche, keep the eye in the aisle on the open (right) shoulder.
// Release the offset on a manual turn or while leaving the alcove.
export function fitLecternCamera(player: Position, eye: Position, yaw: number) {
  const x = Math.abs(player.x + 3.4);
  const z = Math.abs(player.z + 45.7);
  if (x >= 2.2 || z >= 1.85) return;
  const u = Math.max(
    0,
    Math.min(
      1,
      (2.2 - x) / 1.68,
      (1.85 - z) / 0.96,
      (Math.cos(yaw) - 0.55) / 0.36,
    ),
  );
  const weight = u * u * (3 - 2 * u);
  eye.x += Math.max(0, player.x + 1.84 - eye.x) * weight;
  eye.z -= Math.max(0, eye.z - player.z - 2.28) * weight;
}

// A low lintel has to clear the whole boom, including the lagging eye on
// the way out. Start lowering on the stairs, before either end crosses it.
export function fitVestryCamera(
  player: Position,
  eye: Position,
  aim: Position,
  yaw: number,
  door: Position & { clearHeight: number },
) {
  if (player.y < door.y - 1.65 || Math.abs(player.x - door.x) > 1.85)
    return false;
  const distance = Math.abs(player.z - door.z);
  const u = Math.max(0, Math.min(1, (6.6 - distance) / 2.45));
  if (!u) return false;
  const mix = u * u * (3 - 2 * u);
  // Keep the eye on the requested side of the hero even while turning
  // sideways in the narrow room. Shorten the boom instead of switching sides.
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  // During the return turn keep the eye in front of the nearest candle
  // on the chandelier over the coffer, even before the hero takes a step.
  const inside = Math.max(0, Math.min(1, door.z - player.z - 0.74));
  const turnBack = inside * inside * (3 - 2 * inside);
  const length =
    3.14 - 1.74 * dx * dx - 1.17 * turnBack * Math.max(0, -dz) ** 4;
  const shoulder = 0.19;
  const x = player.x + dx * length + dz * shoulder;
  eye.x += (x - eye.x) * mix;
  eye.z += (player.z + dz * length - dx * shoulder - eye.z) * mix;
  eye.y += (Math.min(eye.y, door.y + door.clearHeight - 0.34) - eye.y) * mix;
  // Once clear of the arch, rise gently on a player-directed side
  // orbit. This keeps both shoulders in frame against the small side walls.
  const side = turnBack * (dx ** 4 + 0.63 * Math.max(0, -dz) ** 2);
  eye.y += (door.y + 3.03 - eye.y) * side;
  aim.y -= 0.14 * mix;
  return true;
}
