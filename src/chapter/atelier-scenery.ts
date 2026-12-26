import * as T from "three";
import { STITCHES } from "./atelier.ts";
import { environmentTexture } from "../environment-materials.ts";
import { box, mesh, batch, turn, beam, v, type Mat } from "./scenery-mesh.ts";

const { sin, cos, PI } = Math,
  tau = 2 * PI;
const sides = [-1, 1];

function material(color: number, emissive: number, metalness = 0) {
  return new T.MeshStandardMaterial({
    color,
    emissive,
    metalness,
    roughness: 0.72,
  });
}
function panel(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
  strength: number,
) {
  const tile = document.createElement("canvas");
  tile.width = w;
  tile.height = h;
  paint(tile.getContext("2d")!);
  const map = new T.CanvasTexture(tile);
  map.magFilter = T.NearestFilter;
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: strength,
    side: T.DoubleSide,
  });
}
// A heraldic moth embroidered over a single unbroken scarlet strand.
function hanging() {
  return panel(
    320,
    384,
    (c) => {
      c.fillStyle = "#262639";
      c.fillRect(0, 0, 320, 384);
      c.strokeStyle = "#59424a";
      c.lineWidth = 1;
      for (let i = -16; i < 22; i++)
        for (const s of sides) {
          c.beginPath();
          c.moveTo(i * 24, 0);
          c.lineTo(i * 24 + 384 * s, 384);
          c.stroke();
        }
      for (const a of [5, 13, 23]) {
        c.strokeStyle = "#bf9455";
        c.lineWidth = a === 13 ? 7 : 2;
        c.strokeRect(a, a, 320 - 2 * a, 384 - 2 * a);
      }
      c.fillStyle = "#eac98c";
      for (let i = 0; i < 18; i++)
        for (const x of [13, 307]) {
          c.beginPath();
          c.arc(x, i * 20 + 20, 2, 0, tau);
          c.fill();
        }
      c.translate(160, 172);
      for (let j = 0; j < 21; j++) {
        c.rotate(tau / 21);
        c.fillStyle = "#a4804e";
        c.fillRect(-1, 103, 2, 12 + (j % 2) * 13);
      }
      for (const r of [99, 104, 121]) {
        c.beginPath();
        c.arc(0, 0, r, 0, tau);
        c.stroke();
      }
      for (const s of sides) {
        c.save();
        c.scale(s, 1);
        const wing = new Path2D(
          "M4 -16 Q66 -83 121 -69 Q91 -37 115 -14 L72 13 Q112 58 76 129 Q68 72 26 58 L7 25 Z",
        );
        c.fillStyle = "#8b4340";
        c.fill(wing);
        c.stroke(wing);
        c.save();
        c.clip(wing);
        for (let j = -5; j < 10; j++) {
          c.beginPath();
          c.moveTo(6, 0);
          c.quadraticCurveTo(55, 28 * j * 0.37, 132, 34 * j);
          c.stroke();
        }
        c.restore();
        for (const [x, y, r] of [
          [73, -29, 19],
          [58, 39, 13],
        ]) {
          c.beginPath();
          c.arc(x, y, r, 0, tau);
          c.fillStyle = "#2e2226";
          c.fill();
          c.stroke();
          c.beginPath();
          c.arc(x, y, r * 0.54, 0, tau);
          c.fillStyle = "#ffe295";
          c.fill();
        }
        c.stroke(new Path2D("M2 -17 Q16 -58 23 -56 L26 -63"));
        c.restore();
      }
      c.fillStyle = "#eec58a";
      c.fill(new Path2D("M0 -27 L12 0 L0 72 L-12 0 Z"));
      c.lineWidth = 6;
      c.strokeStyle = "#fb2731";
      c.stroke(
        new Path2D(
          "M-161 133 Q-74 201 -3 46 C103 -111 -103 -111 3 46 Q74 201 161 133",
        ),
      );
      c.lineWidth = 2;
      c.strokeStyle = "#fbedb1";
      c.stroke(new Path2D("M0 -42 L0 171 M-7 121 L0 150 L7 121"));
      c.globalAlpha = 0.13;
      for (let i = 0; i < 320; i += 2) {
        c.fillStyle = i % 4 ? "#f7d99d" : "#060713";
        c.fillRect(i - 160, -172, 1, 384);
      }
    },
    0.48,
  );
}

function glass() {
  return panel(
    256,
    256,
    (c) => {
      c.fillStyle = "#261c27";
      c.fillRect(0, 0, 256, 256);
      c.translate(128, 128);
      c.strokeStyle = "#221f32";
      c.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12);
        for (let j = 0; j < 4; j++) {
          const d = 33 + j * 25;
          const segment = new Path2D();
          segment.moveTo(0, d - 15);
          segment.lineTo(0.213 * d, d);
          segment.lineTo(0, d + 15);
          segment.lineTo(-0.213 * d, d);
          segment.closePath();
          c.fillStyle = ["#eab16e", "#986372", "#7cb7cf", "#d97852", "#a9cbc6"][
            (i + 2 * j) % 5
          ];
          c.fill(segment);
          c.stroke(segment);
        }
      }
      for (const r of [23, 15, 9]) {
        c.fillStyle = r === 15 ? "#8b4e43" : "#f1bc72";
        c.beginPath();
        c.arc(0, 0, r, 0, tau);
        c.fill();
        c.stroke();
      }
    },
    1.35,
  );
}

function rug() {
  return panel(
    256,
    256,
    (c) => {
      c.fillStyle = "#682432";
      c.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 32)
        for (let y = 0; y < 256; y += 32) {
          c.save();
          c.translate(x + 16, y + 16);
          c.rotate(PI / 4);
          c.strokeStyle = "#a66544";
          c.lineWidth = 1.5;
          c.strokeRect(-11, -11, 22, 22);
          c.strokeRect(-3, -3, 6, 6);
          c.restore();
        }
      c.strokeStyle = "#d6b47b";
      c.lineWidth = 2;
      for (const k of [3, 9]) c.strokeRect(k, k, 256 - 2 * k, 256 - 2 * k);
    },
    0.42,
  );
}
function template() {
  return panel(
    192,
    192,
    (c) => {
      c.fillStyle = "#ceb58a";
      c.fillRect(0, 0, 192, 192);
      c.strokeStyle = "#71534a";
      c.strokeRect(4, 4, 184, 184);
      c.strokeRect(8, 8, 176, 176);
      c.translate(96, 96);
      c.beginPath();
      c.arc(0, 0, 62, 0, tau);
      c.stroke();
      c.beginPath();
      for (const i of STITCHES)
        c.lineTo(62 * sin((i * tau) / 5), -62 * cos((i * tau) / 5));
      c.strokeStyle = "#8e1623";
      c.lineWidth = 5;
      c.stroke();
      c.font = '18px "Ebbe Black",serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (let i = 0; i < 5; i++) {
        const x = sin((i * tau) / 5),
          y = -cos((i * tau) / 5);
        c.fillStyle = i ? "#41261a" : "#a61c19";
        c.beginPath();
        c.arc(x * 62, y * 62, 6, 0, tau);
        c.fill();
        c.fillText(["I", "II", "III", "IV", "V"][i], x * 75, y * 76);
      }
    },
    0.69,
  );
}
function glow() {
  const m = panel(
    64,
    64,
    (c) => {
      const f = c.createRadialGradient(32, 32, 1, 32, 32, 32);
      f.addColorStop(0, "#ffdf96c8");
      f.addColorStop(0.24, "#ffb6666b");
      f.addColorStop(1, "#e1854000");
      c.fillStyle = f;
      c.fillRect(0, 0, 64, 64);
    },
    1.4,
  );
  m.transparent = true;
  m.opacity = 0.54;
  m.depthWrite = false;
  m.blending = T.AdditiveBlending;
  m.side = T.FrontSide;
  return m;
}

function group(p: T.Group, x: number, y: number, z: number, yaw = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  p.add(g);
  return g;
}
function masonry(
  p: T.Group,
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const g = box(p, m, x, y, z, w, h, d).geometry;
  const { uv, position, normal } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = normal.getX(i) ? position.getZ(i) + z : position.getX(i) + x;
    const t = normal.getY(i) ? position.getZ(i) + z : position.getY(i) + y;
    uv.setXY(i, u / 3.15, t / 3.15);
  }
}
function thread(p: T.Group, m: Mat, points: T.Vector3[], r: number) {
  mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      points.length * 2,
      r,
      5,
      false,
    ),
    m,
    0,
    0,
    0,
  );
}

export class AtelierScenery {
  readonly root = new T.Group();
  private wall = material(0x958689, 0x231e21);
  private stone = material(0xa6a6a2, 0x38363c);
  private oak = material(0x995733, 0x2a1812);
  private dark = material(0x342629, 0x140e12);
  private ink = material(0x242436, 0x111320);
  private bronze = material(0xa06e48, 0x552c19, 0.37);
  private gold = material(0xe4c583, 0xa57337, 0.44);
  private silk = material(0x971c30, 0x440916);
  private crimson = material(0xff3635, 0xd71613);
  private wax = material(0xffdfb8, 0x836346);
  private flame = material(0xffedb5, 0xffd989);
  private jewel = material(0xff7822, 0xff8e29);
  private woven = rug();
  private glass = glass();
  private halo = glow();
  private leaves: T.Group[] = [];
  private drapes: T.Group[] = [];
  private grille = group(this.root, 19, 0, -34.19);
  private relic = group(this.root, 29.7, 1.85, -28);
  private sparks = group(this.root, 29.7, 1.85, -28);
  constructor() {
    const { root, wall, stone, dark, bronze, gold } = this;
    root.position.y = 2.4;
    wall.map = environmentTexture("brick");
    stone.map = environmentTexture("burial-stone");
    this.oak.map = environmentTexture("oak");
    for (const m of [wall, stone, this.oak]) m.emissiveMap = m.map;
    wall.emissive.setHex(0x736b70);
    stone.emissive.setHex(0x615e64);
    this.oak.emissive.setHex(0xa06649);
    this.flame.emissiveIntensity = 3;
    // The true inner faces remain at 14 and 24. Each aperture spans 3 m.
    for (const [x, z, w, d, partition] of [
      [19, -28, 10, 12, 0],
      [28, -28, 8, 8, 0.3],
    ]) {
      // The corridor and each room own exactly one stretch of the floor.
      // Overhanging slabs would occupy the same plane under both doors.
      masonry(root, stone, x, -0.16, z, w, 0.32, d);
      masonry(root, wall, x, 6.75, z, w, 0.3, d);
      for (const side of sides) {
        const edge = x + side * (w / 2 - 0.15);
        for (const y of [4.76, 6.31]) {
          box(root, dark, edge, y, z, 0.27, 0.25, d);
          box(root, bronze, edge, y + 0.12, z, 0.31, 0.033, d);
        }
      }
      for (let i = -1; i <= 1; i++) {
        const az = z + i * (d * 0.395);
        // Terminate at the inner face of the room's partition. The other
        // end of the masonry is exposed above the tapestry in the workshop.
        box(root, dark, x + partition / 2, 6.28, az, w - partition, 0.5, 0.34);
        for (const s of sides)
          beam(
            root,
            this.oak,
            v(x + s * (w / 2 - 0.1), 4.4, az),
            v(x + s * (w / 2 - 2.6), 6.26, az),
            0.285,
            0.28,
          );
      }
    }
    masonry(root, wall, 19, 3.3, -21.85, 10.6, 6.6, 0.3);
    for (const s of sides) {
      masonry(root, wall, 19 + s * 3.325, 3.3, -34.15, 3.65, 6.6, 0.3);
      masonry(root, wall, 24.15, 3.3, -28 + s * 3.825, 0.3, 6.6, 4.65);
      masonry(root, wall, 28.15, 3.3, -28 + s * 4.15, 8.3, 6.6, 0.3);
    }
    masonry(root, wall, 13.85, 3.3, -23.25, 0.3, 6.6, 2.5);
    masonry(root, wall, 13.85, 3.3, -30.75, 0.3, 6.6, 6.5);
    masonry(root, wall, 32.15, 3.3, -28, 0.3, 6.6, 8.6);
    masonry(root, wall, 13.85, 4.85, -26, 0.3, 3.5, 3);
    masonry(root, wall, 19, 4.85, -34.15, 3, 3.5, 0.3);
    masonry(root, wall, 24.15, 5.45, -28, 0.3, 2.3, 3);
    // Keep the cornice clear of the arch. The two leaves disappear into pockets.
    const door = group(root, 13.85, 0, -26, -PI / 2);
    for (const s of sides) {
      const leaf = group(door, s * 0.75, 0, 0);
      this.leaves.push(leaf);
      box(leaf, this.oak, 0, 1.56, 0, 1.5, 3.08, 0.195);
      for (const u of [-0.67, 0.67])
        box(leaf, bronze, u, 1.56, 0, 0.088, 3.08, 0.225);
      for (const y of [0.18, 1.5, 2.92])
        box(leaf, dark, 0, y, 0, 1.49, 0.128, 0.239);
      for (const y of [0.84, 2.21]) {
        box(leaf, dark, 0, y, 0.098, 1.1, 1.09, 0.035);
        box(leaf, this.oak, 0, y, 0.12, 0.996, 0.996, 0.022);
        box(leaf, bronze, 0, y, 0.132, 0.63, 0.63, 0.018).rotation.z = PI / 4;
        box(leaf, this.ink, 0, y, 0.142, 0.562, 0.562, 0.013).rotation.z =
          PI / 4;
      }
      for (const h of [0.185, 1.515, 2.918])
        for (const x of [-0.564, -0.336, 0.336, 0.564])
          mesh(leaf, new T.OctahedronGeometry(0.034), gold, x, h, 0.128);
      this.halfShears(leaf, s, -s * 0.75, 1.55, 0.18, 1.03);
      batch(leaf);
      const x = 1.755 * s;
      turn(
        door,
        stone,
        [
          [0.27, 0],
          [0.27, 0.33],
          [0.185, 0.49],
          [0.168, 2.78],
          [0.26, 2.86],
          [0.26, 3.08],
        ],
        x,
        0,
        0.156,
        10,
      );
      let last = v(x, 3.08, 0.16);
      for (let i = 1; i <= 11; i++) {
        const u = i / 11,
          next = v(x * (1 - u * u), 3.08 + u * 1.98, 0.16);
        beam(door, stone, last, next, 0.28, 0.29);
        beam(
          door,
          gold,
          last.clone().add(v(0, 0, 0.16)),
          next.clone().add(v(0, 0, 0.16)),
          0.05,
          0.05,
        );
        last = next;
      }
      this.sconce(door, x, 1.7, 0.45);
    }
    mesh(door, new T.CircleGeometry(0.659, 32), this.glass, 0, 3.857, 0.162);
    mesh(
      door,
      new T.TorusGeometry(0.669, 0.069, 5, 32),
      bronze,
      0,
      3.857,
      0.168,
    );
    batch(door);
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.28;
      box(this.grille, this.ink, x, 1.65, 0, 0.085, 3.05, 0.091);
      mesh(
        this.grille,
        new T.ConeGeometry(0.097, 0.272, 5),
        bronze,
        x,
        0.154,
        0,
      ).rotation.x = PI;
      mesh(this.grille, new T.OctahedronGeometry(0.088), gold, x, 1.64, 0.06);
    }
    for (const h of [0.3, 1.64, 2.95])
      box(this.grille, bronze, 0, h, 0, 3, 0.125, 0.139);
    // Keep the entire lock inside the 30 cm lintel pocket when raised.
    box(this.grille, this.ink, 0, 1.31, 0.073, 0.53, 0.328, 0.077);
    box(this.grille, this.gold, 0, 1.31, 0.126, 0.97, 0.072, 0.046);
    mesh(
      this.grille,
      new T.TorusGeometry(0.144, 0.032, 5, 16),
      this.bronze,
      0,
      1.189,
      0.135,
    );
    batch(this.grille);
    this.curtain();
    this.table();
    this.reliquary();
    this.studio();
    // Only the leaves, grille, drapes and suspended relic move. Bake the other
    // local coordinate frames into a single draw per material.
    const moving = new Set<T.Object3D>([
      ...this.leaves,
      ...this.drapes,
      this.grille,
      this.relic,
      this.sparks,
    ]);
    const fixed: T.Mesh[] = [];
    const gather = (node: T.Object3D) => {
      if (moving.has(node)) return;
      if (node instanceof T.Mesh) fixed.push(node);
      for (const child of node.children) gather(child);
    };
    gather(root);
    for (const part of fixed) if (part.parent !== root) root.attach(part);
    batch(root);
  }
  private sconce(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    tabletop = false,
  ) {
    if (tabletop)
      mesh(
        g,
        new T.CylinderGeometry(0.117, 0.13, 0.038, 12),
        this.bronze,
        x,
        y,
        z,
      );
    else box(g, this.bronze, x, y, z - 0.14, 0.1, 0.1, 0.43);
    turn(
      g,
      this.gold,
      [
        [0.04, 0],
        [0.095, 0.055],
        [0.141, 0.089],
        [0.14, 0.11],
      ],
      x,
      y,
      z,
      10,
    );
    box(g, this.wax, x, y + 0.237, z, 0.116, 0.287, 0.11);
    mesh(
      g,
      new T.OctahedronGeometry(0.072),
      this.flame,
      x,
      y + 0.454,
      z,
    ).scale.y = 1.74;
    mesh(g, new T.PlaneGeometry(1.86, 1.86), this.halo, x, y + 0.454, z + 0.08);
    mesh(
      g,
      new T.PlaneGeometry(1.94, 1.94),
      this.halo,
      x,
      y + 0.454,
      z - 0.075,
    ).rotation.y = PI;
  }
  private halfShears(
    p: T.Group,
    s: number,
    x: number,
    y: number,
    z: number,
    k: number,
  ) {
    const at = (u: number, h: number) => v(x + s * u * k, y + h * k, z);
    mesh(
      p,
      new T.TorusGeometry(0.237 * k, 0.052 * k, 6, 18),
      this.gold,
      x + s * 0.306 * k,
      y - 0.757 * k,
      z,
    ).scale.y = 1.23;
    beam(
      p,
      this.bronze,
      at(0.26, -0.484),
      at(0.017, 0.027),
      0.097 * k,
      0.056 * k,
    );
    const dir = at(0.398, 1.18).sub(at(0.055, 0.016));
    const blade = mesh(
      p,
      new T.CylinderGeometry(0.008 * k, 0.089 * k, dir.length(), 5),
      this.gold,
      x + s * 0.2265 * k,
      y + 0.598 * k,
      z,
    );
    blade.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
    mesh(
      p,
      new T.OctahedronGeometry(0.093 * k),
      this.crimson,
      x + s * 0.068 * k,
      y,
      z + 0.04 * k,
    );
    thread(
      p,
      this.crimson,
      [
        at(0.86, -0.18),
        at(0.56, -0.44),
        at(0.216, -0.325),
        at(0.012, 0.006),
      ].map((a) => a.add(v(0, 0, 0.046 * k))),
      0.024 * k,
    );
  }
  private curtain() {
    const p = group(this.root, 23.89, 0, -28, -PI / 2);
    box(p, this.bronze, 0, 4.27, 0, 4.94, 0.104, 0.116);
    const art = hanging();
    for (const s of sides) {
      box(p, this.bronze, s * 2.33, 4.27, -0.068, 0.084, 0.073, 0.166);
      const fold = group(p, s * 2.15, 4.24, 0);
      this.drapes.push(fold);
      const g = new T.PlaneGeometry(2.15, 4.24, 56, 10);
      const { uv, position } = g.attributes;
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i),
          y = uv.getY(i);
        const wave = sin(u * PI * 12);
        uv.setX(i, (s === 1 ? 0.5 : 0) + u / 2);
        position.setXYZ(
          i,
          position.getX(i) - s * 1.075,
          y * 4.19 + 0.058 + 0.03 * wave,
          0.069 + 0.055 * wave + 0.061 * (1 - y),
        );
      }
      g.computeVertexNormals();
      mesh(fold, g, art, 0, -4.24, 0);
      for (let index = 0; index < 5; index++) {
        const angle = (tau * index) / 5;
        if ((index === 0 || sin(angle) > 0) !== (s === 1)) continue;
        const x = 1.391 * sin(angle) - s * 2.15,
          y = -2.185 + 1.391 * cos(angle);
        mesh(
          fold,
          new T.TorusGeometry(0.108, 0.029, 5, 20),
          this.gold,
          x,
          y,
          0.172,
        );
        mesh(
          fold,
          new T.TorusGeometry(0.117, 0.047, 5, 20),
          this.bronze,
          x,
          y,
          0.136,
        );
      }
      for (let i = 0; i < 9; i++) {
        const ring = mesh(
          fold,
          new T.TorusGeometry(0.103, 0.016, 5, 10),
          this.gold,
          -s * (0.083 + i * 0.25),
          -0.002,
          0.057,
        );
        ring.rotation.y = PI / 2;
      }
      batch(fold);
      this.sconce(p, s * 2.55, 1.43, 0.2);
      mesh(p, new T.OctahedronGeometry(0.16), this.gold, s * 2.47, 4.27, 0);
    }
    batch(p);
  }
  private spool(
    p: T.Group,
    x: number,
    y: number,
    z: number,
    r: number,
    m: Mat,
  ) {
    const h = r * 2.7;
    for (const dy of [0, h])
      mesh(
        p,
        new T.CylinderGeometry(r, r, 0.033, 12),
        this.bronze,
        x,
        y + dy + 0.016,
        z,
      );
    mesh(
      p,
      new T.CylinderGeometry(0.79 * r, 0.79 * r, h, 14),
      m,
      x,
      y + h * 0.5 + 0.017,
      z,
    );
    mesh(
      p,
      new T.CylinderGeometry(r * 0.35, r * 0.35, h + 0.037, 10),
      this.oak,
      x,
      y + 0.035 + h * 0.5,
      z,
    );
  }
  private table() {
    const p = group(this.root, 18, 0, -27.5, -PI / 2);
    for (const s of sides) {
      for (const q of sides) {
        turn(
          p,
          this.oak,
          [
            [0.16, 0],
            [0.17, 0.145],
            [0.095, 0.27],
            [0.117, 0.68],
            [0.155, 0.73],
            [0.15, 0.85],
          ],
          s * 1.27,
          0,
          q * 0.895,
          8,
        );
        box(p, this.gold, s * 1.27, 0.138, q * 0.895, 0.256, 0.052, 0.25);
      }
      box(p, this.oak, 0, 0.754, s * 0.892, 2.77, 0.172, 0.12);
    }
    box(p, this.oak, 0, 0.862, 0, 3, 0.156, 2.2);
    box(p, this.bronze, 0, 0.842, 0, 3.019, 0.032, 2.218);
    mesh(
      p,
      new T.PlaneGeometry(1.46, 2.24),
      this.woven,
      -0.36,
      0.95,
      0,
    ).rotation.x = -PI / 2;
    mesh(p, new T.PlaneGeometry(1.46, 0.72), this.woven, -0.36, 0.59, 1.12);
    for (let i = 0; i < 4; i++) {
      const x = -1.195 + i * 0.392;
      this.spool(
        p,
        x,
        0.95,
        -0.817,
        0.154,
        [this.silk, this.wax, this.crimson, this.ink][i],
      );
    }
    const sheet = mesh(
      p,
      new T.PlaneGeometry(1.14, 1.14),
      template(),
      0.101,
      0.959,
      0.112,
    );
    sheet.rotation.set(-PI / 2, -0.18, 0, "YXZ");
    thread(
      p,
      this.crimson,
      [
        v(-0.414, 1.17, -0.69),
        v(-0.576, 0.983, -0.554),
        v(-0.654, 0.971, -0.173),
        v(-0.453, 0.974, 0.299),
        v(-0.556, 0.968, 0.684),
        v(-0.92, 0.976, 0.841),
      ],
      0.013,
    );
    for (const s of sides) {
      const arm = group(p, -0.881, 0.982, 0.038);
      arm.rotation.order = "YXZ";
      arm.rotation.x = -PI / 2;
      arm.rotation.y = -0.224;
      this.halfShears(arm, s, 0, 0, 0, 0.457);
      batch(arm);
    }
    const radius = 0.166;
    for (let i = 0; i < 3; i++) {
      const m = [this.silk, this.ink, this.wax][i];
      const bolt = mesh(
        p,
        new T.CylinderGeometry(radius, radius, 1.623, 14),
        m,
        1.246 - radius * [0, 2, 1][i],
        1.107 + (i === 2 ? Math.sqrt(3) * radius : 0),
        0.114,
      );
      bolt.rotation.x = PI / 2;
      const core = mesh(
        p,
        new T.CylinderGeometry(0.07, 0.07, 1.702, 9),
        this.oak,
        bolt.position.x,
        bolt.position.y,
        0.114,
      );
      core.rotation.x = PI / 2;
    }
    this.sconce(p, 0.591, 0.959, -0.826, true);
    batch(p);
  }
  private reliquary() {
    const p = group(this.root, 29.7, 0, -28, -PI / 2);
    mesh(p, new T.CircleGeometry(1.7, 48), this.glass, 0, 2.67, -2.253);
    for (const r of [1.71, 1.83]) {
      mesh(p, new T.TorusGeometry(r, 0.052, 6, 36), this.gold, 0, 2.67, -2.19);
    }
    for (const s of sides) {
      mesh(
        p,
        new T.PlaneGeometry(1.125, 3.82),
        this.glass,
        s * 2.83,
        2.468,
        -2.222,
      );
      for (const a of [-0.59, 0.59]) {
        const x = s * 2.83 + a;
        box(p, this.bronze, x, 2.459, -2.18, 0.08, 4.01, 0.12);
        beam(
          p,
          this.bronze,
          v(x, 4.29, -2.18),
          v(s * 2.83, 5.46, -2.18),
          0.08,
          0.12,
        );
      }
      this.sconce(p, s * 2.83, 0.784, -2.1);
      for (const z of [-1.46, 1.4]) {
        const g = group(p, s * 3.89, 0, z, (-s * PI) / 2);
        mesh(g, new T.PlaneGeometry(1.47, 3.94), this.glass, 0, 2.78, 0);
        for (const x of [-0.762, 0.762])
          box(g, this.bronze, x, 2.79, 0, 0.082, 4.1, 0.14);
        this.sconce(g, 0, 1.31, 0.154);
        batch(g);
      }
    }
    const dapple = this.glass.clone();
    dapple.transparent = true;
    dapple.opacity = 0.37;
    dapple.depthWrite = false;
    dapple.blending = T.AdditiveBlending;
    dapple.side = T.FrontSide;
    mesh(p, new T.CircleGeometry(1.72, 32), dapple, 0, 0.014, 1.19).rotation.x =
      -PI / 2;
    mesh(p, new T.PlaneGeometry(5.5, 5.5), this.halo, 0, 2.64, -2.091);
    mesh(p, new T.PlaneGeometry(4, 4), this.halo, 0, 0.017, 0.024).rotation.x =
      -PI / 2;
    turn(
      p,
      this.dark,
      [
        [0, 0],
        [0.81, 0],
        [0.81, 0.13],
        [0.692, 0.241],
        [0.55, 0.272],
        [0.392, 0.65],
        [0.59, 0.897],
        [0.746, 0.938],
        [0.75, 1.02],
        [0, 1.02],
      ],
      0,
      0,
      0,
      10,
    );
    for (const [r, y] of [
      [0.767, 0.156],
      [0.62, 0.266],
      [0.47, 0.53],
      [0.691, 0.919],
      [0.745, 1.012],
    ]) {
      mesh(
        p,
        new T.TorusGeometry(r, 0.032, 5, 10),
        this.gold,
        0,
        y,
        0,
      ).rotation.x = PI / 2;
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * tau;
      mesh(
        p,
        new T.OctahedronGeometry(0.076),
        this.crimson,
        0.492 * cos(a),
        0.613,
        0.492 * sin(a),
      ).scale.y = 1.69;
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau;
      const socket = group(p, 0.54 * sin(a), 1.02, 0.54 * cos(a), a);
      box(socket, this.wax, 0, 0.09, 0, 0.087, 0.18, 0.087);
      mesh(
        socket,
        new T.OctahedronGeometry(0.063),
        this.flame,
        0,
        0.235,
        0,
      ).scale.y = 1.61;
      mesh(
        socket,
        new T.PlaneGeometry(0.767, 0.767),
        this.halo,
        0,
        0.235,
        0.026,
      );
      batch(socket);
    }
    batch(p);
    const { relic, sparks } = this;
    turn(
      relic,
      this.dark,
      [
        [0, -0.644],
        [0.065, -0.49],
        [0.079, -0.364],
        [0.235, -0.287],
        [0.257, -0.227],
        [0.148, -0.167],
        [0.088, 0.26],
        [0.227, 0.34],
        [0.11, 0.4],
        [0, 0.647],
      ],
      0,
      0,
      0,
      16,
    );
    for (const [r, y] of [
      [0.257, -0.245],
      [0.113, 0.202],
      [0.211, 0.33],
    ]) {
      mesh(
        relic,
        new T.TorusGeometry(r, 0.026, 6, 16),
        this.gold,
        0,
        y,
        0,
      ).rotation.x = PI / 2;
    }
    for (const s of sides) {
      const winding = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i * PI) / 6;
        winding.push(
          v(
            s * (0.19 - 0.001 * i) * sin(a),
            -0.2 + i * 0.00626,
            s * (0.19 - 0.001 * i) * cos(a),
          ),
        );
      }
      thread(relic, this.crimson, winding, 0.021);
      mesh(
        relic,
        new T.OctahedronGeometry(0.078),
        this.jewel,
        0,
        0.449 * s,
        0,
      ).scale.y = 1.88;
    }
    for (let i = 0; i < 27; i++) {
      const r = 0.281 + 0.013 * (i % 15);
      mesh(
        sparks,
        new T.OctahedronGeometry(0.009 + 0.006 * (i % 3)),
        this.flame,
        r * sin(i * 3.87),
        0.651 * sin(i * 14.19),
        r * cos(i * 3.87),
      ).scale.y = 1.56;
    }
    thread(
      relic,
      this.crimson,
      [
        v(0, -0.153, 0.163),
        v(0.27, -0.11, 0.206),
        v(0.34, -0.065, 0.024),
        v(0.18, 0.15, -0.246),
        v(-0.21, 0.087, -0.185),
        v(-0.336, 0.343, 0.066),
        v(-0.184, 0.394, 0.033),
        v(0, 0.334, 0),
      ],
      0.008,
    );
    batch(relic);
    batch(sparks);
  }
  private studio() {
    const p = group(this.root, 18.99, 0, -22.025, PI);
    // Fitted bodices, skirts, open sleeves and gold chains on wooden forms.
    for (const [x, z, r] of [
      [22.29, -22.34, PI],
      [14.32, -31.06, PI / 2],
      [23.69, -31.784, -PI / 2],
    ]) {
      const dress = group(this.root, x, 0, z, r);
      turn(
        dress,
        this.bronze,
        [
          [0.285, 0],
          [0.281, 0.073],
          [0.057, 0.115],
          [0.039, 1.883],
          [0.083, 1.946],
          [0, 2.025],
        ],
        0,
        0,
        0,
        12,
      );
      const skirt = turn(
        dress,
        this.ink,
        [
          [0.426, 0.189],
          [0.334, 0.499],
          [0.243, 0.937],
          [0.198, 1.05],
          [0.17, 1.27],
          [0.263, 1.51],
          [0.311, 1.56],
          [0.103, 1.68],
          [0.111, 1.773],
        ],
        0,
        0,
        0,
        32,
      );
      const p = skirt.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          y = p.getY(i);
        const f = 1 + 0.088 * sin(Math.atan2(z, x) * 12) * Math.max(0, 1 - y);
        p.setXYZ(i, x * f, y, z * (y < 1 ? 0.61 : 0.79) * f);
      }
      skirt.geometry.computeVertexNormals();
      for (const y of [0.24, 1.188, 1.71]) {
        const ring = mesh(
          dress,
          new T.TorusGeometry(
            y < 1 ? 0.405 : y < 1.6 ? 0.19 : 0.113,
            0.016,
            5,
            24,
          ),
          this.gold,
          0,
          y,
          0,
        );
        ring.rotation.x = PI / 2;
        ring.scale.y = y < 1 ? 0.637 : 0.82;
      }
      for (const s of sides) {
        const sleeve = turn(
          dress,
          this.silk,
          [
            [0.145, -0.521],
            [0.095, -0.37],
            [0.077, -0.13],
            [0.113, -0.066],
            [0.143, 0.031],
            [0.112, 0.089],
            [0, 0.141],
          ],
          s * 0.267,
          1.471,
          0,
          14,
        );
        sleeve.rotation.z = s * 0.251;
        thread(
          dress,
          this.gold,
          [
            v(0.221 * s, 1.565, 0.113),
            v(0.106 * s, 1.472, 0.173),
            v(0, 1.4, 0.202),
          ],
          0.014,
        );
        thread(
          dress,
          this.bronze,
          [
            v(0.127 * s, 1.18, 0.118),
            v(0.135 * s, 0.81, 0.157),
            v(0.199 * s, 0.239, 0.226),
          ],
          0.019,
        );
      }
      mesh(
        dress,
        new T.OctahedronGeometry(0.045),
        this.crimson,
        0,
        1.39,
        0.212,
      ).scale.y = 1.62;
      batch(dress);
    }
    for (let i = 0; i < 3; i++) {
      const y = 1 + i * 0.537;
      box(p, this.oak, 0, y, 0.149, 3.52, 0.109, 0.266);
      for (let j = 0; j < 10; j++)
        this.spool(
          p,
          -1.47 + j * 0.33,
          y + 0.057,
          0.151,
          0.117,
          [this.wax, this.ink, this.silk, this.gold][
            (i * 7 + j * j + (j % 3)) % 4
          ],
        );
    }
    for (const s of sides) {
      box(p, this.bronze, s * 1.754, 1.64, 0.148, 0.136, 1.872, 0.224);
      this.sconce(p, s * 1.757, 1.637, 0.296);
      const q = group(this.root, 19 + s * 3.092, 0, -33.95);
      mesh(
        q,
        new T.PlaneGeometry(1.88, 4.11, 4, 9),
        this.woven,
        0,
        2.68,
        0.041,
      );
      box(q, this.bronze, 0, 4.76, 0.047, 2.035, 0.088, 0.083);
      for (const x of [-0.82, 0.82])
        box(q, this.bronze, x, 4.76, -0.01, 0.072, 0.072, 0.148);
      this.sconce(q, -s * 1.246, 1.383, 0.215);
      box(q, this.oak, -s * 1.397, 1.566, 0.057, 0.225, 3.132, 0.172);
      box(q, this.gold, -s * 1.397, 3.121, 0.057, 0.255, 0.143, 0.212);
      batch(q);
    }
    batch(p);
  }
  update(
    timeSeconds: number,
    door: number,
    grille: number,
    curtain: number,
    taken: boolean,
  ) {
    for (let i = 0; i < 2; i++) {
      this.leaves[i].position.x = sides[i] * (0.75 + 1.549 * door);
      this.leaves[i].scale.z = 1 - 0.63 * Math.min(1, door * 4);
      this.drapes[i].rotation.x = -0.013 - 0.012 * sin(timeSeconds * 1.72 + i);
      this.drapes[i].scale.x = 1 - 0.783 * curtain;
    }
    this.grille.position.y = 3.24 * grille;
    this.relic.visible = this.sparks.visible = !taken;
    this.relic.position.y = 1.86 + 0.069 * sin(timeSeconds * 2.9);
    this.relic.rotation.set(
      0.195 * sin(timeSeconds * 1.5),
      timeSeconds * 1.81,
      0.237,
    );
    this.sparks.rotation.y = -timeSeconds * 1.068;
    this.sparks.position.y = 1.86 + 0.127 * sin(timeSeconds * 2.253);
    this.flame.emissiveIntensity = 2.57 + 0.284 * sin(timeSeconds * 7.9);
    this.jewel.emissiveIntensity = 1.27 + 0.32 * sin(timeSeconds * 4.1);
  }
}
