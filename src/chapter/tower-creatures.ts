import * as T from "three";
import { batch, mesh, v, type Mat } from "./scenery-mesh.ts";
import type { Fighter } from "../game";
import type { ForestChapter } from "./forest";

const { sin, cos, PI } = Math;
const { smoothstep: ease, lerp } = T.MathUtils;
const sides = [-1, 1];
const up = v(0, 1, 0);

function joint(parent: T.Group, x = 0, y = 0, z = 0) {
  const part = new T.Group();
  parent.add(part);
  part.position.set(x, y, z);
  return part;
}
function surface(color: number, emissive: number, metalness = 0) {
  return new T.MeshStandardMaterial({
    color,
    emissive,
    metalness,
    roughness: 0.72,
    flatShading: true,
  });
}

function flesh(
  p: T.Group,
  m: Mat,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
) {
  const piece = mesh(p, new T.SphereGeometry(1, 10, 7), m, x, y, z);
  piece.scale.set(rx, ry, rz);
  return piece;
}
type Point = [number, number, number];
function spur(p: T.Group, m: Mat, a: Point, b: Point, r: number, tip = 0) {
  const from = v(...a),
    dir = v(...b).sub(from);
  from.addScaledVector(dir, 0.5);
  const piece = mesh(
    p,
    new T.CylinderGeometry(tip, r, dir.length(), 7),
    m,
    from.x,
    from.y,
    from.z,
  );
  piece.quaternion.setFromUnitVectors(up, dir.normalize());
  return piece;
}
function ring(
  p: T.Group,
  m: Mat,
  x: number,
  y: number,
  z: number,
  r: number,
  wire: number,
) {
  return mesh(p, new T.TorusGeometry(r, wire, 5, 14), m, x, y, z);
}
function shadow(p: T.Group, width: number, depth: number) {
  const panel = document.createElement("canvas");
  panel.width = panel.height = 64;
  const c = panel.getContext("2d")!,
    gradient = c.createRadialGradient(32, 32, 1, 32, 32, 32);
  gradient.addColorStop(0, "#000d");
  gradient.addColorStop(0.52, "#0008");
  gradient.addColorStop(1, "#0000");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 64, 64);
  const pad = new T.Mesh(
    new T.PlaneGeometry(width, depth),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(panel),
      transparent: true,
      depthWrite: false,
    }),
  );
  pad.position.y = 0.018;
  pad.rotation.x = -PI / 2;
  p.add(pad);
  return pad;
}

// These pulses use local clip time. The short flat top at impact allows the
// jaws to close or a talon to rake before the body changes direction.
function pulse(
  t: number,
  start: number,
  high: number,
  release: number,
  end: number,
) {
  return ease(t, start, high) * (1 - ease(t, release, end));
}
function pressure(f: Fighter) {
  if (f.mode === "windup") return ease(f.time, 0, 0.6);
  return f.mode === "attack" ? 1 - ease(f.time, 0.045, 0.205) : 0;
}
function flinch(f: Fighter, lag = 0) {
  if (f.mode !== "hit" && f.mode !== "dead") return 0;
  const t = f.time - lag;
  return (
    pulse(t, 0, 0.079, 0.102, 0.31) - 0.2 * pulse(t, 0.25, 0.355, 0.355, 0.49)
  );
}

// A few incandescent filings off steel or pale scales off the leading edge.
// All fragments share a single draw and follow the fighter's local frame.
class Shards {
  private readonly silk: boolean;
  private part = new T.Object3D();
  private pieces = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ toneMapped: false }),
    14,
  );
  constructor(parent: T.Group, silk: boolean) {
    this.silk = silk;
    const { pieces } = this;
    const colors = silk
      ? [0xffffd6, 0xe6b374, 0xfffcde]
      : [0xffd865, 0xff752c, 0xffffda];
    for (let i = 0; i < pieces.count; i++)
      pieces.setColorAt(i, new T.Color(colors[i % 3]));
    pieces.frustumCulled = false;
    pieces.visible = false;
    parent.add(pieces);
  }
  pose(f: Fighter) {
    const { part, pieces, silk } = this;
    const hit = f.mode === "hit" || f.mode === "dead";
    const t = f.time;
    const ground = f.mode === "dead" && t >= 0.56;
    const age = t - (ground ? 0.56 : 0);
    pieces.visible = hit && age < (ground ? 0.31 : 0.44);
    if (!pieces.visible) return;
    for (let i = 0; i < pieces.count; i++) {
      const angle = i * 2.4 + f.reaction;
      const speed = (0.8 + ((i * 7) % 11) * 0.19) * (ground ? 0.65 : 1);
      const u = age + 0.022;
      const size =
        (1 - ease(age, 0.04, 0.3 + (i % 4) * 0.045)) * (ground ? 0.72 : 1);
      const vx = cos(angle) * speed,
        vy = ground ? 0.95 + 0.12 * (i % 4) : 0.8 + sin(angle) * speed;
      const y = ground ? 0.035 : silk ? 1.27 : 1.04;
      part.position.set(
        (ground ? 0 : 0.19) + vx * u,
        Math.max(0.028, y + vy * u - 4.9 * u * u),
        (ground ? (silk ? -0.44 : -0.18) : 0.53) +
          (ground ? sin(angle) * speed : -0.85 + cos(3 * angle)) * u,
      );
      part.scale.set(
        0.018 * size,
        (silk ? 0.045 : 0.066) * size,
        (silk ? 0.027 : 0.012) * size,
      );
      part.rotation.set(
        (silk ? u * 12 : 0) + 0.38,
        angle + u * 5,
        Math.atan2(-vx, vy - 9.8 * u),
      );
      part.updateMatrix();
      pieces.setMatrixAt(i, part.matrix);
    }
    pieces.instanceMatrix.needsUpdate = true;
  }
}

// A digitigrade stance. The front elbow folds behind the paw; the stifle
// of each back leg bends forward and its hock stays well behind the toes.
class Leg {
  private upper;
  private lower;
  private foot;
  private hip;
  private ankle = v(0, 0, 0);
  private knee = v(0, 0, 0);
  private line = v(0, 0, 0);
  private bone = v(0, 0, 0);
  private side: number;
  private front: boolean;
  constructor(
    root: T.Group,
    side: number,
    front: boolean,
    fur: Mat,
    iron: Mat,
    horn: Mat,
    trim: Mat,
  ) {
    this.front = front;
    this.side = side;
    this.hip = v(0.164 * side, front ? 0.035 : -0.015, front ? 0.255 : -0.38);
    this.upper = joint(root);
    this.lower = joint(root);
    this.foot = joint(root);
    // Each segment's local Y runs from its parent to the next joint.
    flesh(this.upper, fur, 0, 0.12, 0, 0.112, 0.27, front ? 0.137 : 0.162);
    spur(this.upper, fur, [0, 0.07, 0], [0, 0.39, 0], 0.112, 0.055);
    flesh(this.upper, fur, 0, 0.39, 0, 0.059, 0.069, 0.069);
    spur(this.lower, fur, [0, 0, 0], [0, 0.36, 0], 0.067, 0.04);
    spur(this.lower, iron, [0, 0.075, 0], [0, 0.255, 0], 0.078, 0.059);
    for (const y of [0.07, 0.25])
      spur(
        this.lower,
        trim,
        [0, y, 0],
        [0, y + 0.02, 0],
        y < 0.2 ? 0.08 : 0.062,
        y < 0.2 ? 0.08 : 0.062,
      );
    spur(
      this.foot,
      fur,
      [0, 0.13, front ? -0.02 : -0.105],
      [0, 0, 0],
      0.048,
      0.064,
    );
    flesh(this.foot, fur, 0, 0, 0, 0.089, 0.06, 0.123);
    for (let i = -1; i <= 1; i++) {
      flesh(this.foot, fur, i * 0.053, -0.01, 0.084, 0.036, 0.05, 0.074);
      spur(
        this.foot,
        horn,
        [i * 0.053, -0.005, 0.116],
        [i * 0.057, -0.048, 0.184],
        0.021,
      );
    }
    batch(this.upper);
    batch(this.lower);
    batch(this.foot);
  }
  pose(body: T.Group, f: Fighter, travel: number, fall: number) {
    const { front, side, upper, lower, foot, ankle, knee, line, bone } = this;
    // The front paws part on takeoff. First one, then the other carries the
    // chest through landing. Their toe marks stay fixed while bearing weight.
    const time = f.mode === "attack" ? f.time : -1;
    const lead = side === (f.combo === 2 ? -1 : 1);
    const t = time + (lead ? 0.013 : -0.013);
    const airborne = front
      ? pulse(t, 0.072, 0.227, 0.303, 0.419)
      : pulse(t, 0.158, 0.29, 0.357, 0.46);
    const rebound = front
      ? pulse(t, 0.477, 0.548, 0.59, 0.675)
      : pulse(t, 0.438, 0.52, 0.564, 0.649);
    const extend = front
      ? pulse(t, 0.127, 0.292, 0.315, 0.423)
      : pulse(t, 0.15, 0.235, 0.25, 0.398);
    const reach = front ? (lead ? 0.31 : 0.202) : -0.17;
    const lift =
      (front ? (lead ? 0.48 : 0.31) : 0.18) * airborne + 0.117 * rebound;
    const offset = front ? 0.326 : -0.45;
    const plant = ease(t, front ? 0.071 : 0.14, front ? 0.193 : 0.225);
    const landing = pulse(
      t,
      front ? 0.374 : 0.419,
      front ? 0.422 : 0.458,
      front ? 0.467 : 0.489,
      front ? 0.565 : 0.547,
    );
    foot.position.set(
      side * (0.2 + airborne * 0.055) - fall * (0.57 + 0.08 * side),
      0.065 + lift + fall * (side > 0 ? 0.04 : 0.13),
      offset +
        side * 0.054 +
        reach * extend -
        (1 - plant) * travel +
        landing * (front ? 0.12 : 0.04) +
        fall * (front ? 0.045 : -0.215),
    );
    foot.rotation.x =
      (front ? 0.73 : -0.18) * airborne -
      (front ? 0.94 : 0.28) * extend +
      rebound * 0.46;
    foot.rotation.z = -fall + side * 0.18 * airborne;
    ankle
      .set(0, 0.13, front ? -0.02 : -0.105)
      .applyEuler(foot.rotation)
      .add(foot.position);
    upper.position.copy(this.hip).applyEuler(body.rotation).add(body.position);
    const d = line.subVectors(ankle, upper.position).length();
    // At full reach the paw follows its shoulder instead of detaching.
    if (d > 0.75) {
      line.multiplyScalar((d - 0.75) / d);
      foot.position.sub(line);
      ankle.sub(line);
    }
    line.normalize();
    // Two-bone solve. The bend pole follows the body over as it falls.
    const along =
      (Math.min(0.75, d) ** 2 + 0.39 ** 2 - 0.36 ** 2) /
      (2 * Math.min(0.75, d));
    const bend = Math.sqrt(Math.max(0, 0.39 ** 2 - along ** 2));
    bone.set(side * 0.09, 0, front ? -1 : 1);
    bone.addScaledVector(line, -line.dot(bone)).normalize();
    knee
      .copy(upper.position)
      .addScaledVector(line, along)
      .addScaledVector(bone, bend);
    lower.position.copy(knee);
    upper.quaternion.setFromUnitVectors(
      up,
      bone.subVectors(knee, upper.position).normalize(),
    );
    lower.quaternion.setFromUnitVectors(
      up,
      bone.subVectors(ankle, knee).normalize(),
    );
  }
}

class Hound {
  readonly root = new T.Group();
  private torso = joint(this.root);
  private skull = joint(this.torso, 0, 0.285, 0.435);
  private jaw = joint(this.skull, 0, -0.07, 0.025);
  private tail = joint(this.torso, 0, 0.066, -0.53);
  private bell = joint(this.torso, 0, 0.018, 0.596);
  private sparks = new Shards(this.root, false);
  private ember = surface(0xff9f40, 0xff4c07);
  private legs: Leg[] = [];
  private shade = shadow(this.root, 1.34, 2.38);
  constructor() {
    const { torso, skull, jaw, tail, bell, ember } = this;
    const fur = surface(0x28272a, 0x0c090a),
      mane = surface(0x464344, 0x191518);
    const bone = surface(0xe2d2ab, 0x61543b),
      iron = surface(0x767d82, 0x242b2c, 0.42),
      trim = surface(0xbd8e4a, 0x52320e, 0.44);
    // Barrel chest, tucked waist, loin and sloping nape.
    flesh(torso, fur, 0, 0, 0.17, 0.25, 0.322, 0.377).rotation.x = -0.2;
    flesh(torso, fur, 0, 0.055, -0.13, 0.203, 0.193, 0.414);
    flesh(torso, fur, 0, -0.005, -0.354, 0.225, 0.239, 0.258);
    flesh(torso, mane, 0, 0.16, 0.31, 0.245, 0.218, 0.38).rotation.x = -0.56;
    for (let i = 0; i < 5; i++) {
      const y = 0.276 - i * 0.042,
        z = 0.17 - i * 0.148;
      spur(torso, mane, [0, y, z], [0, y + 0.163, z - 0.173], 0.096);
    }
    // Overlapping blackened-steel lames, with exposed rivets and ridged edging.
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const z = 0.235 - i * 0.147,
          y = 0.156 - i * 0.031;
        const x = s * (i < 2 ? 0.219 : 0.168);
        const plate = flesh(
          torso,
          iron,
          x,
          y,
          z,
          0.091,
          0.169 - i * 0.012,
          0.131,
        );
        plate.rotation.z = s * 0.45;
        plate.rotation.x = 0.35;
        spur(
          torso,
          trim,
          [x + s * 0.085, y - 0.07, z + 0.067],
          [x + s * 0.064, y + 0.081, z + 0.088],
          0.014,
          0.01,
        );
        flesh(
          torso,
          trim,
          x + s * 0.09,
          y - 0.056,
          z + 0.04,
          0.021,
          0.021,
          0.021,
        );
      }
      for (let i = 0; i < 3; i++)
        spur(
          torso,
          fur,
          [s * 0.161, 0.28 - i * 0.052, 0.36],
          [s * 0.303, 0.125 - i * 0.08, 0.209],
          0.096,
        );
      flesh(
        torso,
        iron,
        s * 0.242,
        0.065,
        0.297,
        0.092,
        0.179,
        0.162,
      ).rotation.x = -0.4;
      ring(torso, trim, s * 0.329, 0.067, 0.28, 0.065, 0.015).rotation.y =
        PI / 2;
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        ring(
          torso,
          trim,
          s * (0.334 - 0.102 * t),
          0.069 - 0.126 * sin(PI * t),
          0.284 - 0.67 * t,
          0.045,
          0.012,
        ).rotation.y = PI / 2 + i * 0.077;
      }
      this.legs.push(
        new Leg(this.root, s, true, fur, iron, bone, trim),
        new Leg(this.root, s, false, fur, iron, bone, trim),
      );
    }
    const collar = ring(torso, iron, 0, 0.18, 0.36, 0.242, 0.045);
    collar.rotation.x = -0.66;
    ring(bell, trim, 0, -0.017, 0, 0.041, 0.01);
    spur(bell, trim, [0, -0.052, 0], [0, -0.166, 0], 0.043, 0.09);
    flesh(bell, ember, 0, -0.17, 0, 0.031, 0.031, 0.031);
    flesh(skull, fur, 0, 0.012, 0, 0.216, 0.199, 0.239);
    flesh(skull, bone, 0, 0.082, 0.065, 0.202, 0.157, 0.212).rotation.x = 0.2;
    flesh(skull, bone, 0, 0.005, 0.238, 0.119, 0.095, 0.192).rotation.x = 0.22;
    flesh(skull, fur, 0, -0.014, 0.405, 0.089, 0.057, 0.052);
    flesh(jaw, fur, 0, -0.006, 0.191, 0.099, 0.05, 0.203);
    flesh(jaw, bone, 0, -0.038, 0.209, 0.09, 0.03, 0.189);
    flesh(jaw, ember, 0, 0.023, 0.164, 0.07, 0.033, 0.164);
    for (const s of sides) {
      spur(
        skull,
        fur,
        [s * 0.115, 0.141, -0.062],
        [s * 0.215, 0.372, -0.129],
        0.093,
      );
      spur(
        skull,
        mane,
        [s * 0.114, 0.145, 0.003],
        [s * 0.211, 0.352, -0.12],
        0.05,
      );
      flesh(
        skull,
        fur,
        s * 0.132,
        0.053,
        0.173,
        0.078,
        0.069,
        0.085,
      ).rotation.z = s * 0.38;
      flesh(
        skull,
        ember,
        s * 0.161,
        0.058,
        0.235,
        0.051,
        0.021,
        0.024,
      ).rotation.z = s * 0.34;
      spur(
        skull,
        bone,
        [s * 0.048, 0.09, 0.235],
        [s * 0.244, 0.175, 0.11],
        0.048,
        0.021,
      );
      spur(
        skull,
        bone,
        [s * 0.178, 0.037, 0.117],
        [s * 0.11, -0.068, 0.178],
        0.052,
        0.021,
      );
      for (let i = 0; i < 4; i++) {
        const z = 0.16 + i * 0.062;
        spur(
          skull,
          bone,
          [s * 0.09, -0.039, z],
          [s * 0.102, -(i === 2 ? 0.202 : 0.128), z + 0.027],
          i === 2 ? 0.032 : 0.022,
        );
        spur(
          jaw,
          bone,
          [s * 0.084, -0.005, z],
          [s * 0.077, 0.082, z - 0.01],
          0.019,
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const z = -i * 0.14;
      spur(
        tail,
        i === 3 ? mane : fur,
        [0, -0.018 * i * i, z],
        [0, -0.018 * (i + 1) ** 2, z - 0.164],
        0.098 - 0.012 * i,
        i === 3 ? 0 : 0.077,
      );
    }
    for (const item of [torso, skull, jaw, bell, tail]) batch(item);
  }
  pose(f: Fighter, t: number, travel: number) {
    const attack = f.mode === "attack" ? f.time : -1;
    const death = f.mode === "dead" ? f.time : -1;
    const ready = pressure(f),
      hit = flinch(f),
      head = flinch(f, 0.031);
    const side = f.reaction === 1 ? -1 : 1;
    const lunge = pulse(attack, 0.103, 0.293, 0.342, 0.445);
    const spring = pulse(attack, 0.083, 0.194, 0.218, 0.348);
    const land = pulse(attack, 0.319, 0.446, 0.457, 0.562);
    const bound = pulse(attack, 0.452, 0.557, 0.557, 0.699);
    const snap = pulse(attack, 0.23, 0.327, 0.352, 0.459);
    const growl = pulse(attack, 0.162, 0.245, 0.253, 0.34);
    const twist = f.combo === 2 ? -0.31 : f.combo === 3 ? 0.18 : 0.05;
    const throat = f.combo === 3 ? 1 : 0;
    const fall = ease(death, 0.134, 0.582),
      still = 1 - fall;
    const roll =
      ease(death, 0.175, 0.561) +
      0.063 * pulse(death, 0.492, 0.588, 0.588, 0.758);
    const bounce = 0.044 * pulse(death, 0.57, 0.647, 0.647, 0.755);
    const breath = still * sin(t * 3.5) * 0.018;
    const { torso, skull } = this;
    torso.position.set(
      0.105 * fall + side * 0.052 * hit,
      0.783 +
        breath -
        0.153 * ready +
        (0.11 + throat * 0.061) * lunge -
        0.162 * land +
        0.062 * bound +
        0.057 * hit -
        0.434 * fall +
        bounce,
      -0.13 * ready +
        0.087 * lunge -
        0.102 * hit -
        0.19 * ease(death, 0.03, 0.48),
    );
    torso.rotation.set(
      0.178 * ready -
        0.25 * spring +
        (0.066 - 0.25 * throat) * lunge +
        0.28 * land -
        0.15 * bound -
        0.16 * hit,
      -0.095 * ready + twist * lunge + side * 0.124 * hit,
      side * 0.212 * hit - 1.49 * roll + 0.085 * lunge,
    );
    skull.position.set(
      0,
      0.285 + 0.036 * spring - 0.043 * land,
      0.435 + 0.068 * lunge,
    );
    skull.rotation.set(
      0.184 +
        0.127 * ready -
        0.365 * growl -
        0.155 * lunge +
        0.159 * snap -
        0.31 * head +
        0.265 * fall +
        0.12 * pulse(death, 0.538, 0.618, 0.618, 0.796),
      still * 0.084 * sin(t * 2.7) +
        twist * (0.86 * ready - 1.6 * snap) +
        side * 0.38 * head -
        0.12 * fall,
      -0.15 * ready - twist * lunge + side * 0.29 * head - 0.08 * fall,
    );
    this.jaw.rotation.x =
      0.14 +
      breath +
      0.34 * ready +
      0.645 * growl -
      0.124 * snap +
      0.22 * land +
      0.36 * head +
      0.07 * fall;
    this.bell.rotation.x =
      still *
      (0.17 * sin(t * 5) +
        0.37 * ready +
        0.8 * spring -
        0.97 * land +
        0.69 * bound +
        0.48 * hit);
    this.bell.rotation.z = -0.73 * fall;
    this.tail.rotation.y =
      still *
        (0.24 * sin(t * 4.1) +
          0.35 * ready -
          twist * lunge -
          0.53 * side * head) +
      0.97 * fall;
    this.tail.rotation.x =
      still *
        (0.125 * sin(t * 3) -
          0.19 * ready +
          0.37 * spring -
          0.13 * lunge +
          0.47 * land) -
      0.27 * fall;
    this.ember.emissiveIntensity =
      still * (1.85 + 1.6 * ready + 1.12 * growl + 0.2 * sin(6 * t));
    this.shade.material.opacity = 0.87 - 0.29 * lunge + 0.09 * land;
    this.shade.position.z = torso.position.z;
    this.shade.scale.x = 1 + 0.38 * fall;
    for (const leg of this.legs) leg.pose(torso, f, travel, fall);
    this.sparks.pose(f);
  }
}

// Ink both pairs of wings in a common coordinate system. Both sides of the
// membrane carry the veins, ragged fringe, rust bands and gold ocelli.
function silk() {
  const panel = document.createElement("canvas");
  panel.width = 256;
  panel.height = 512;
  const c = panel.getContext("2d")!;
  const wash = c.createLinearGradient(0, 0, 238, 0);
  wash.addColorStop(0, "#433639");
  wash.addColorStop(0.35, "#d4c6a4");
  wash.addColorStop(0.75, "#ece4cf");
  wash.addColorStop(1, "#bca77d");
  c.fillStyle = wash;
  c.fillRect(0, 0, 256, 512);
  c.lineWidth = 7;
  for (const [color, d] of [
    [
      "#342a30",
      "M12 200 Q127 119 232 41 Q190 127 202 154 Q161 175 174 207 Q119 226 143 242 L66 281",
    ],
    [
      "#352f2f",
      "M30 281 Q82 245 170 263 Q132 295 165 316 Q115 348 149 409 L133 423 Q96 338 44 345",
    ],
  ]) {
    c.strokeStyle = color;
    c.stroke(new Path2D(d));
  }
  c.save();
  c.translate(0, 241);
  for (let i = 0; i < 17; i++) {
    const a = -0.751 + i * 0.115;
    c.lineWidth = i % 3 === 0 ? 4 : 1.75;
    c.strokeStyle = i % 2 ? "#46383a" : "#67523b";
    c.beginPath();
    c.moveTo(6, 0);
    c.quadraticCurveTo(70 * cos(a), 75 * sin(a), 300 * cos(a), 290 * sin(a));
    c.stroke();
    c.strokeStyle = "#50252a";
    c.lineWidth = 9;
    c.beginPath();
    c.arc(0, 0, 155 + 14 * cos(i * 3), a, a + 0.12);
    c.stroke();
    c.fillStyle = "#ead995";
    c.beginPath();
    c.arc(186 * cos(a), 183 * sin(a), 4, 0, PI * 2);
    c.fill();
  }
  c.restore();
  for (const [x, y, r] of [
    [138, 159, 46],
    [102, 297, 33],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.49);
    c.scale(r * 1.12, r);
    for (const [i, tone] of [
      "#483338",
      "#b28753",
      "#763325",
      "#170f1c",
      "#ffe678",
      "#e78137",
      "#1f1826",
    ].entries()) {
      c.fillStyle = tone;
      c.beginPath();
      c.arc(0, 0, [1, 0.93, 0.82, 0.74, 0.53, 0.41, 0.305][i], 0, PI * 2);
      c.fill();
    }
    c.fillStyle = "#fff6c1";
    c.beginPath();
    c.arc(-0.2, -0.23, 0.115, 0, PI * 2);
    c.fill();
    c.restore();
  }
  for (let i = 0; i < 6800; i++) {
    c.fillStyle = i % 2 ? "#ffeac332" : "#230a122f";
    c.fillRect(
      (i * 97 + 53 * Math.sin(i)) % 256,
      (i * 113 + i * i * 41) % 509,
      1 + (i % 4),
      2,
    );
  }
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xa8a497,
    side: T.DoubleSide,
    roughness: 0.91,
  });
}
function membrane(parent: T.Group, material: Mat, low: boolean) {
  const shape = new T.Shape();
  shape.moveTo(7, 242);
  if (low) {
    shape.bezierCurveTo(91, 220, 143, 224, 190, 256);
    shape.quadraticCurveTo(174, 268, 187, 276);
    shape.quadraticCurveTo(161, 293, 177, 303);
    shape.bezierCurveTo(146, 348, 152, 385, 177, 469);
    shape.bezierCurveTo(133, 451, 130, 384, 100, 361);
    shape.quadraticCurveTo(87, 344, 74, 368);
    shape.quadraticCurveTo(69, 343, 39, 354);
    shape.lineTo(13, 295);
  } else {
    shape.bezierCurveTo(51, 140, 165, 47, 251, 18);
    shape.quadraticCurveTo(202, 123, 238, 133);
    shape.quadraticCurveTo(196, 166, 224, 172);
    shape.quadraticCurveTo(176, 197, 196, 215);
    shape.quadraticCurveTo(146, 221, 162, 242);
    shape.quadraticCurveTo(91, 230, 38, 271);
  }
  shape.closePath();
  const g = new T.ShapeGeometry(shape, 7),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 256,
      y = p.getY(i) / 512;
    g.attributes.uv.setXY(i, x, 1 - y);
    p.setXYZ(
      i,
      0.914 * x,
      1.98 * (0.47 - y),
      -0.166 * x * x + (low ? -0.071 : 0),
    );
  }
  g.computeVertexNormals();
  mesh(parent, g, material, 0, 0, 0);
}

class Moth {
  readonly root = new T.Group();
  private body = joint(this.root);
  private mask = joint(this.body, 0, 0.11, 0.114);
  private wings: T.Group[] = [];
  private hindwings: T.Group[] = [];
  private scales = new Shards(this.root, true);
  private abdomen = joint(this.body, 0, -0.17, -0.06);
  private talons: T.Group[] = [];
  private eyes = surface(0xff9a34, 0xff6a00);
  private cloth = silk();
  private shade = shadow(this.root, 1.79, 1.27);
  constructor() {
    const { body, mask, cloth, eyes } = this;
    const dark = surface(0x28232b, 0x0d0b12),
      bone = surface(0xefe5c7, 0x645c48),
      gold = surface(0xcc9d5a, 0x6a451d, 0.43);
    flesh(body, dark, 0, 0, 0, 0.162, 0.278, 0.175);
    for (let i = 0; i < 6; i++) {
      const r = 0.136 - i * 0.012;
      flesh(
        this.abdomen,
        dark,
        0,
        -0.037 - i * 0.079,
        -0.022 - i * 0.015,
        r,
        0.115,
        r,
      );
      if (i % 2 === 0)
        ring(
          this.abdomen,
          gold,
          0,
          -0.038 - i * 0.079,
          -0.022 - i * 0.015,
          r,
          0.013,
        ).rotation.x = PI / 2;
    }
    flesh(mask, bone, 0, 0, 0, 0.156, 0.186, 0.137);
    spur(mask, bone, [0, 0.038, 0.11], [0, -0.231, 0.178], 0.071);
    for (const s of sides) {
      const wing = joint(body, s * 0.076, 0.036, -0.051);
      wing.scale.set(s * 0.8, 0.93, 0.8);
      this.wings.push(wing);
      membrane(wing, cloth, false);
      const lower = joint(body, s * 0.076, 0.036, -0.051);
      lower.scale.copy(wing.scale);
      this.hindwings.push(lower);
      membrane(lower, cloth, true);
      // Raised wing veins and bronze seams meet the joint at the thorax.
      spur(wing, gold, [0, 0, 0.017], [0.346, 0.472, -0.013], 0.023, 0.014);
      spur(wing, gold, [0.346, 0.472, -0.013], [0.871, 0.838, -0.158], 0.014);
      spur(lower, dark, [0, 0, -0.041], [0.436, -0.222, -0.09], 0.022, 0.01);
      for (const [x, y, z, r] of [
        [0.493, 0.316, -0.05, 0.073],
        [0.364, -0.219, -0.104, 0.052],
      ]) {
        ring(y > 0 ? wing : lower, eyes, x, y, z + 0.012, r, 0.011);
      }
      batch(wing);
      batch(lower);
      // Feathered feelers and an ivory death mask with a deeply recessed eye.
      spur(
        mask,
        dark,
        [s * 0.056, 0.12, 0],
        [s * 0.189, 0.453, 0.119],
        0.019,
        0.007,
      );
      for (let i = 0; i < 9; i++) {
        const f = i / 8;
        const x = s * (0.088 + 0.1 * f),
          y = 0.198 + 0.248 * f,
          z = 0.028 + 0.089 * f;
        spur(
          mask,
          gold,
          [x, y, z],
          [x + s * (0.12 - 0.065 * f), y + 0.056, z],
          0.011,
        );
      }
      flesh(mask, dark, s * 0.089, 0, 0.097, 0.064, 0.079, 0.055).rotation.z =
        s * 0.37;
      flesh(mask, eyes, s * 0.093, 0, 0.145, 0.024, 0.042, 0.021).rotation.z =
        s * 0.37;
      spur(mask, gold, [0, 0.046, 0.135], [s * 0.19, 0.139, 0.076], 0.019);
      for (let i = 0; i < 8; i++) {
        const a = (i / 7) * PI;
        spur(
          body,
          dark,
          [s * 0.072, 0.163 * cos(a), 0],
          [
            s * (0.183 + 0.052 * sin(a)),
            0.272 * cos(a) - 0.055,
            0.065 + 0.066 * sin(a),
          ],
          0.07,
        );
      }
      for (let i = 1; i <= 2; i++) {
        const elbow: Point = [
          s * (0.14 + 0.068 * i),
          -0.267 - i * 0.042,
          0.104,
        ];
        spur(body, dark, [s * 0.076, -i * 0.083, 0], elbow, 0.037, 0.021);
        spur(
          body,
          bone,
          elbow,
          [s * (0.165 + 0.063 * i), -0.515 - i * 0.067, 0.22 - i * 0.142],
          0.027,
          0.006,
        );
      }
      const claw = joint(body, 0.103 * s, 0, 0.057);
      claw.scale.x = s;
      this.talons.push(claw);
      spur(claw, dark, [0, 0, 0], [0.166, -0.186, 0.024], 0.051, 0.026);
      spur(
        claw,
        gold,
        [0.166, -0.186, 0.024],
        [0.178, -0.132, 0.312],
        0.041,
        0.026,
      );
      spur(
        claw,
        bone,
        [0.178, -0.132, 0.31],
        [0.082, -0.193, 0.506],
        0.053,
        0.029,
      );
      spur(claw, bone, [0.082, -0.193, 0.506], [-0.038, -0.281, 0.569], 0.031);
      batch(claw);
    }
    batch(this.abdomen);
    batch(mask);
    batch(body);
  }
  pose(f: Fighter, t: number) {
    const attack = f.mode === "attack" ? f.time : -1;
    const death = f.mode === "dead" ? f.time : -1;
    const ready = pressure(f),
      hit = flinch(f),
      side = f.reaction === 1 ? -1 : 1;
    const dive = pulse(attack, 0.092, 0.313, 0.349, 0.53);
    const sweep = pulse(attack, 0.146, 0.299, 0.332, 0.47);
    const brake = pulse(attack, 0.32, 0.446, 0.483, 0.666);
    const climb = pulse(attack, 0.383, 0.534, 0.534, 0.699);
    const bank = f.combo === 2 ? -1 : 1;
    const phase = t * 6.6;
    const flap = sin(phase) + 0.17 * sin(phase * 2);
    const hover = 1.2 + 0.063 * flap;
    const still = 1 - ease(death, 0, 0.402);
    const fall = ease(death, 0.065, 0.559);
    const strike = flinch(f, 0.027);
    const { body, mask } = this;
    // The mask snaps back first. Drag brakes the horizontal impulse while
    // gravity wins over the final wingbeat. Two short bounces lose energy.
    const u = T.MathUtils.clamp(death / 0.56, 0, 1);
    const throwBack = 1 - (1 - T.MathUtils.clamp(death / 0.756, 0, 1)) ** 3;
    const bounce =
      pulse(death, 0.56, 0.63, 0.63, 0.71) +
      0.24 * pulse(death, 0.71, 0.752, 0.752, 0.802);
    const height =
      lerp(hover, 0.237, u * u) + 0.68 * u * (1 - u) + 0.064 * bounce;
    body.position.set(
      -0.282 * throwBack + bank * 0.058 * dive + side * 0.046 * hit,
      height +
        0.161 * ready -
        0.103 * dive -
        0.114 * brake +
        0.128 * climb +
        0.063 * hit,
      0.2 -
        0.133 * ready +
        0.23 * dive -
        0.148 * hit * still -
        0.795 * throwBack,
    );
    body.rotation.set(
      lerp(0.13 + 0.044 * flap, -1.565, fall) +
        0.252 * dive -
        0.269 * brake -
        0.39 * hit -
        0.136 * bounce,
      0.32 +
        1.092 * fall +
        0.061 * dive +
        bank * (0.24 * ready - 0.13 * sweep + 0.15 * brake) +
        side * 0.29 * hit,
      0.054 * sin(t * 3) * still +
        side * 0.273 * hit +
        bank * (0.27 * ready - 0.197 * sweep + 0.285 * brake) +
        0.36 * pulse(death, 0.123, 0.373, 0.373, 0.593),
      "YXZ",
    );
    mask.rotation.set(
      0.092 + 0.162 * ready - 0.277 * dive - 0.305 * strike + 0.22 * fall,
      -0.28 + 0.252 * dive + side * 0.22 * strike,
      0.14 * strike + 0.23 * fall,
    );
    this.abdomen.rotation.x =
      0.114 * cos(phase - 0.73) * still -
      0.422 * dive +
      0.245 * brake -
      0.17 * fall;
    this.abdomen.rotation.z = 0.127 * sin(t * 3) * still + bank * 0.26 * brake;
    for (let i = 0; i < 2; i++) {
      const s = sides[i];
      const lead = bank === s;
      // The trailing lobes keep moving after the leading edge changes course.
      // One side catches air and buckles, the opposite side skids to rest.
      for (let j = 0; j < 2; j++) {
        const wing = j === 0 ? this.wings[i] : this.hindwings[i];
        const delay = j * 0.055 + (lead ? 0 : 0.048);
        const drive = pulse(attack - delay, 0.108, 0.274, 0.312, 0.452);
        const flare = pulse(attack - delay, 0.296, 0.422, 0.422, 0.575);
        const recoil = flinch(f, 0.03 + j * 0.038);
        const beat = phase - j * 0.52;
        const span = 0.081 + 0.372 * sin(beat) + 0.058 * sin(2 * beat);
        const fold = ease(death, 0.107 + j * 0.04, 0.483);
        const buckle = pulse(death, 0.292, 0.502, 0.502, 0.719);
        const settle =
          pulse(death, 0.56, 0.698, 0.698, 0.941) -
          0.22 * pulse(death, 0.923, 1.036, 1.036, 1.196);
        const close = s < 0 ? 0.069 : -0.393 - j * 0.062;
        const stroke =
          span * (1 - ready * 0.7 - 0.85 * drive) +
          0.845 * ready +
          (s < 0 ? 0.644 : lead ? -0.34 : 0.1) * drive +
          0.58 * flare -
          (s === side ? 0.632 : 0.29) * recoil;
        wing.rotation.y =
          s *
          (lerp(stroke, close, fold) -
            (s < 0 ? 0.21 : 0.73) * buckle -
            (s < 0 ? 0.085 : 0.32) * settle);
        wing.rotation.z =
          s *
          (lerp(
            0.239 +
              0.088 * cos(beat) +
              0.118 * ready -
              (lead ? 0.104 : 0.026) * drive +
              0.14 * flare,
            j === 0 ? 0.084 : -0.057,
            fold,
          ) +
            (s < 0 ? 0.163 : -0.126) * fold +
            0.12 * buckle);
      }
      const slash = pulse(
        attack - (lead ? 0 : 0.068),
        0.147,
        0.314,
        0.345,
        0.528,
      );
      const curl = ease(death, 0.196 + i * 0.078, 0.712 + i * 0.135);
      const claw = this.talons[i];
      claw.rotation.set(
        0.357 +
          0.067 * sin(phase - i) * still -
          0.813 * ready -
          0.728 * slash +
          0.23 * brake +
          0.344 * curl,
        s *
          (0.166 +
            0.461 * ready -
            (lead ? 0.52 : 0.312) * slash +
            0.308 * hit -
            0.242 * curl),
        s * (0.14 * ready - 0.29 * slash + 0.32 * curl),
      );
    }
    const glow = 1 - ease(death, 0.128, 0.73);
    this.eyes.emissiveIntensity =
      glow * (1.9 + 1.5 * ready + 0.26 * flap + 1.2 * hit);
    this.cloth.emissiveIntensity =
      0.24 + glow * (0.397 + 0.12 * flap + 0.35 * ready + 0.41 * hit);
    this.shade.material.opacity = 0.39 + 0.56 * fall - 0.045 * ready;
    this.shade.position.set(body.position.x, 0.018, body.position.z);
    this.shade.scale.y = 1 + 0.64 * fall;
    this.scales.pose(f);
  }
}

export class TowerCreatures {
  readonly root = new T.Group();
  private moth = new Moth();
  private hound = new Hound();
  private time = 0;
  constructor() {
    this.root.add(this.moth.root, this.hound.root);
  }
  update(dt: number, game: ForestChapter) {
    this.time += dt;
    this.place(this.hound, game.hound, game);
    this.place(this.moth, game.moth, game);
  }
  private place(model: Hound | Moth, actual: Fighter, game: ForestChapter) {
    const f = game.enemy === actual ? (game.duel?.foe ?? actual) : actual;
    model.root.visible = Math.abs(f.z - game.player.z) < 26;
    if (!model.root.visible) return;
    model.root.position.copy(f);
    model.root.rotation.y = f.yaw;
    model.pose(f, this.time, Math.hypot(f.x - actual.x, f.z - actual.z));
  }
}
