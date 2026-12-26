import * as T from "three";
import { batch, box, mesh, turn, v, type Mat } from "./scenery-mesh";
import type { ForestChapter } from "./forest";
import { VESSELS } from "./archive";

const foot = 0.53,
  step = 0.2,
  offset = 0.45,
  radius = 0.305;
const neck = (units: number) => foot + step * units + 0.065;

// The gauge and the water share a datum on the front of the glass.
function cylinder(
  group: T.Group,
  material: Mat,
  x: number,
  y: number,
  r: number,
  h: number,
  z = 0,
) {
  return mesh(group, new T.CylinderGeometry(r, r, h, 24), material, x, y, z);
}

function patina(color: number, emissive: number) {
  return new T.MeshStandardMaterial({
    color,
    emissive,
    metalness: 0.34,
    roughness: 0.54,
  });
}

// The reflected strip of window breaks up near the shoulders of the flasks.
// The central part remains clear so the waterline can be read on a small screen.
function glassMaterial() {
  const panel = document.createElement("canvas");
  panel.width = 256;
  panel.height = 128;
  const c = panel.getContext("2d")!;
  const gradient = c.createLinearGradient(0, 0, panel.width, 0);
  for (const center of [0, 0.5]) {
    gradient.addColorStop(center, "#20475731");
    gradient.addColorStop(center + 0.09, "#75b5c452");
    gradient.addColorStop(center + 0.2, "#84c3c814");
    gradient.addColorStop(center + 0.25, "#81d8e69a");
    gradient.addColorStop(center + 0.31, "#26445959");
    gradient.addColorStop(center + 0.45, "#38646d11");
  }
  c.fillStyle = gradient;
  c.fillRect(0, 0, 256, 128);
  c.fillStyle = "#dbffffac";
  for (const start of [0, 128]) {
    c.fillRect(start + 28, 5, 6, 38);
    c.fillRect(start + 28, 48, 5, 10);
    c.fillRect(start + 24, 55, 1, 40);
    c.fillRect(start + 91, 13, 3, 95);
  }
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xacced0,
    transparent: true,
    depthWrite: false,
    roughness: 0.22,
  });
}

function waterMaterial() {
  const panel = document.createElement("canvas");
  panel.width = 128;
  panel.height = 64;
  const c = panel.getContext("2d")!;
  const gradient = c.createLinearGradient(0, 0, 0, 64);
  gradient.addColorStop(0, "#a9fff8");
  gradient.addColorStop(0.06, "#00afcf");
  gradient.addColorStop(0.73, "#00789d");
  gradient.addColorStop(1, "#035268");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 128, 64);
  c.fillStyle = "#a3f4db70";
  for (let i = 0; i < 48; i++)
    c.fillRect((i * 73) % 128, (i * i * 11) % 61, 1 + (i % 2), 1);
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xa7beb8,
    roughness: 0.38,
  });
}

export class ArchiveVessels {
  readonly root = new T.Group();
  private bronze = patina(0xdc9247, 0x512e12);
  private trim = patina(0xffde80, 0xa97737);
  private base = patina(0x485453, 0x141718);
  private goal = patina(0xffd96a, 0xf7921d);
  private glass = glassMaterial();
  private lit = patina(0xfdef90, 0x624923);
  private water = waterMaterial();
  private foam = new T.MeshStandardMaterial({ emissive: 0x9bfff9 });
  private wheel = new T.Group();
  private large;
  private small;
  private pump = new T.Group();
  private time = 0;
  private solvedTime = 0;
  private action = -1;
  private elapsed = 1;

  constructor() {
    this.root.position.copy(VESSELS);
    const { root, base, trim, bronze } = this;
    box(root, base, 0, 0.07, 0, 1.94, 0.14, 0.94);
    box(root, bronze, 0, 0.16, 0, 1.85, 0.05, 0.88);
    box(root, base, 0, 0.23, 0, 1.78, 0.1, 0.82);
    for (const side of [-1, 1]) {
      // Feed risers and the two outlets under the glass.
      const x = side * 0.874;
      turn(
        root,
        bronze,
        [
          [0.085, 0.28],
          [0.085, 0.4],
          [0.043, 0.46],
          [0.043, 1.52],
          [0.08, 1.55],
          [0.062, 1.61],
          [0.062, 1.72],
          [0, 1.84],
        ],
        x,
        0,
        -0.1,
        12,
      );
      for (const y of [0.42, 0.65, 1.34, 1.66])
        cylinder(root, trim, x, y, 0.075, 0.043, -0.1);
      const pipe = new T.CatmullRomCurve3([
        v(x, 1.62, -0.1),
        v(x * 0.84, 1.69, -0.14),
        v(side * offset, 1.76, -0.12),
        v(0, 1.76, -0.12),
      ]);
      mesh(
        root,
        new T.TubeGeometry(pipe, 16, 0.038, 8, false),
        bronze,
        0,
        0,
        0,
      );
      for (let i = 0; i < 6; i++)
        mesh(
          root,
          new T.SphereGeometry(0.023, 6, 4),
          trim,
          side * (0.15 + i * 0.13),
          0.23,
          0.41,
        );
    }
    // A brass escapement joins the common header and the drain.
    cylinder(root, bronze, 0, 1.02, 0.055, 1.48, -0.12);
    for (const y of [0.53, 0.84, 1.16, 1.46, 1.72])
      cylinder(root, trim, 0, y, 0.074, 0.05, -0.12);
    this.wheel.position.set(0, 1.76, 0);
    mesh(root, new T.TorusGeometry(0.155, 0.036, 6, 20), bronze, 0, 1.76, 0);
    mesh(root, new T.TorusGeometry(0.149, 0.01, 6, 20), trim, 0, 1.76, 0.047);
    // Four small bezels catch the same light as the pointer when the latch opens.
    for (const y of [0.685, 1, 1.32, 1.76]) {
      box(root, bronze, 0, y, -0.06, 0.131, 0.131, 0.055).rotation.z =
        Math.PI / 4;
      mesh(root, new T.OctahedronGeometry(0.065), this.lit, 0, y, -0.02);
    }
    mesh(
      root,
      new T.CylinderGeometry(0.143, 0.143, 0.1, 20),
      base,
      0,
      1.76,
      -0.05,
    ).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      box(
        this.wheel,
        trim,
        0,
        0,
        0.013,
        0.028,
        i % 2 ? 0.185 : 0.29,
        0.02,
      ).rotation.z = (i * Math.PI) / 4;
    }
    mesh(this.wheel, new T.OctahedronGeometry(0.07), this.goal, 0, 0, 0.045);
    batch(this.wheel);
    this.large = this.vessel(-offset, 5);
    this.small = this.vessel(offset, 3);
    batch(root);
    for (let i = 0; i < 3; i++)
      mesh(
        this.pump,
        new T.SphereGeometry(0.037, 8, 6),
        this.foam,
        0,
        1.76,
        -0.073,
      );
    root.add(this.pump, this.wheel);
  }

  private vessel(x: number, units: number) {
    const { root, base, bronze, trim, foam } = this;
    const h = units * step,
      top = neck(units);
    turn(
      root,
      base,
      [
        [0.33, 0.28],
        [0.32, 0.32],
        [0.19, 0.35],
        [0.19, 0.46],
        [0.33, 0.48],
        [0.33, foot],
        [0, foot],
      ],
      x,
      0,
      0,
    );
    for (const y of [0.305, foot - 0.021, top])
      cylinder(root, trim, x, y, 0.343, 0.032);
    for (const y of [foot - 0.06, top + 0.04])
      cylinder(root, bronze, x, y, 0.35, 0.054);
    turn(
      root,
      bronze,
      [
        [0.32, 0],
        [0.255, 0.05],
        [0.13, 0.075],
        [0.107, 0.105],
        [0.07, 0.105],
        [0.07, 1.765 - top],
      ],
      x,
      top + 0.05,
      0,
    );
    cylinder(root, trim, x, top + 0.14, 0.127, 0.028);
    cylinder(root, bronze, x, 1.758, 0.09, 0.1);
    mesh(root, new T.OctahedronGeometry(0.08), trim, x, 1.825, 0);
    mesh(
      root,
      new T.CylinderGeometry(radius, radius, top - foot, 32, 1, true),
      this.glass,
      x,
      (top + foot) / 2,
      0,
    );
    for (const side of [-1, 1]) {
      const px = x + side * 0.314;
      cylinder(root, bronze, px, (top + foot) / 2, 0.022, top - foot);
      for (const y of [top + 0.04, foot - 0.06])
        mesh(root, new T.SphereGeometry(0.04, 6, 4), trim, px, y, 0.139);
    }
    // A dark spine keeps the graduation marks readable against both water and air.
    const facing = Math.sign(x);
    const gauge = x + facing * 0.167;
    box(root, base, gauge, foot + h / 2, 0.281, 0.058, h + 0.11, 0.05);
    for (let i = 1; i <= units; i++) {
      const y = foot + i * step;
      const goal = i === 4;
      box(root, base, gauge - facing * 0.042, y, 0.299, 0.144, 0.059, 0.037);
      box(
        root,
        goal ? this.goal : trim,
        gauge - facing * 0.047,
        y,
        0.325,
        0.125,
        0.03,
        0.017,
      );
      if (goal) {
        box(
          root,
          this.goal,
          gauge + facing * 0.054,
          y,
          0.323,
          0.082,
          0.082,
          0.024,
        ).rotation.z = Math.PI / 4;
        box(root, this.goal, x + 0.254, y, 0.226, 0.096, 0.024, 0.048);
      }
    }
    for (const a of [-0.62, 0, 0.62]) {
      mesh(
        root,
        new T.OctahedronGeometry(0.044),
        trim,
        x + 0.349 * Math.sin(a),
        top + 0.045,
        0.349 * Math.cos(a),
      );
    }
    cylinder(root, bronze, x, foot + 0.003, 0.09, 0.006);
    const liquid = cylinder(root, this.water, x, 0, radius - 0.007, 1);
    const surface = cylinder(root, foam, x, 0, radius - 0.005, 0.022);
    const stream = cylinder(root, foam, x, 0, 0.029, 1);
    const drain = cylinder(root, foam, x, 0.386, 0.041, 0.139, 0.193);
    const drops = new T.Group();
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39;
      mesh(
        drops,
        new T.SphereGeometry(0.022 + i * 0.002, 6, 4),
        foam,
        Math.sin(a) * 0.154,
        i * 0.012,
        Math.cos(a) * 0.154,
      );
    }
    batch(drops);
    root.add(drops);
    // Keep moving components outside the static geometry batch.
    const moving = new T.Group();
    moving.add(liquid, surface, stream, drain);
    root.add(moving);
    return { top, liquid, surface, stream, drain, drops, amount: 0, start: 0 };
  }

  update(dt: number, game: ForestChapter) {
    this.root.visible = game.player.z < -92;
    if (!this.root.visible) return;
    this.time += dt;
    const { archive } = game;
    if (this.action !== archive.pourIndex) {
      this.action = archive.pourIndex;
      this.elapsed = archive.lastPour ? 0 : 1;
      this.large.start = this.large.amount;
      this.small.start = this.small.amount;
    }
    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / 0.6);
    this.flow(this.large, archive.large, t);
    this.flow(this.small, archive.small, t);
    const transfer =
      archive.lastPour === "pourLarge" || archive.lastPour === "pourSmall";
    this.pump.visible = transfer && t < 0.82;
    if (this.pump.visible) {
      const direction = archive.lastPour === "pourLarge" ? 1 : -1;
      for (let i = 0; i < this.pump.children.length; i++) {
        const drop = this.pump.children[i];
        drop.position.x =
          direction * offset * (2 * ((t * 2.4 + i / 3) % 1) - 1);
        drop.scale.setScalar(Math.sin((Math.PI * t) / 0.82));
      }
    }
    this.solvedTime = archive.balanced && t > 0.85 ? this.solvedTime + dt : 0;
    const latch = T.MathUtils.smoothstep(this.solvedTime, 0, 0.48);
    this.goal.emissiveIntensity =
      1 + 2.2 * latch + Math.sin(this.time * 4) * 0.13;
    this.lit.emissiveIntensity = 1 + latch * 8;
    this.wheel.rotation.z = -Math.PI * (t + 0.25 * latch);
  }

  private flow(vessel: typeof this.large, end: number, t: number) {
    const { liquid, surface, stream, drain, drops, top, start } = vessel;
    const filling = end > start;
    const progress = T.MathUtils.smoothstep(t, filling ? 0.13 : 0, 0.91);
    vessel.amount = T.MathUtils.lerp(start, end, progress);
    const height = step * vessel.amount;
    const y = foot + height;
    liquid.visible = surface.visible = height > 0.005;
    liquid.scale.y = height;
    liquid.position.y = foot + height / 2;
    surface.position.y = y;
    const swell = Math.sin(Math.PI * t);
    surface.rotation.z = 0.052 * swell * Math.sin(t * 21);
    drain.visible = end < start && t < 0.91;
    stream.visible = filling && t < 0.93;
    drops.visible = filling && t > 0.13 && t < 0.93;
    if (!stream.visible) return;
    const high = T.MathUtils.lerp(
      top,
      y,
      T.MathUtils.smoothstep(t, 0.79, 0.93),
    );
    const low = T.MathUtils.lerp(top, y, T.MathUtils.smoothstep(t, 0, 0.13));
    stream.scale.y = high - low;
    stream.position.y = (high + low) / 2;
    drops.position.set(liquid.position.x, y + swell * 0.105, 0);
    drops.rotation.y = t * 4;
    drops.scale.setScalar(Math.sin(Math.PI * ((t - 0.13) / 0.8)));
  }
}
