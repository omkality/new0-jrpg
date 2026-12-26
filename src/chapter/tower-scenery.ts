import * as T from "three";
import { environmentTexture } from "../environment-materials.ts";
import { box, beam, mesh, turn, v, batch, type Mat } from "./scenery-mesh.ts";
import {
  STAIRS,
  slabs,
  PORTALS,
  GARDEN,
  HALL,
  ROOF,
  LAMP,
  PEAL,
} from "./tower.ts";
import { TowerGarden } from "./tower-garden.ts";
import { TowerSky } from "./tower-sky.ts";
import type { ForestChapter } from "./forest";
const { sin, cos, PI } = Math,
  tau = 2 * PI;
const { smoothstep: ease } = T.MathUtils;
const sides = [-1, 1];
function art(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const tile = document.createElement("canvas");
  tile.width = w;
  tile.height = h;
  draw(tile.getContext("2d")!);
  const texture = new T.CanvasTexture(tile);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  return texture;
}
function surface(color: number, emissive = 0x000000, metalness = 0) {
  return new T.MeshStandardMaterial({
    color,
    emissive,
    roughness: 0.72,
    metalness,
    flatShading: true,
  });
}
function enamel(texture: T.Texture, intensity: number) {
  return new T.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: 0xffffff,
    emissiveIntensity: intensity,
    roughness: 0.86,
  });
}
// Give adjacent blocks the same courses. On steps the long face and the tread
// have different UV axes, including when a player descends the flights.
function stone(
  g: T.Group,
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const b = box(g, m, x, y, z, w, h, d);
  const { uv, normal, position } = b.geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = normal.getX(i) ? position.getZ(i) + z : position.getX(i) + x;
    const t = normal.getY(i) ? position.getZ(i) + z : position.getY(i) + y;
    uv.setXY(i, u / 3.3, t / 3.3);
  }
  return b;
}
function arch(
  g: T.Group,
  m: Mat,
  x: number,
  y: number,
  z: number,
  r: number,
  rise: number,
  size: number,
) {
  for (const s of sides) {
    let last = v(x + s * r, y, z);
    for (let i = 1; i <= 9; i++) {
      const a = i / 9;
      const next = v(x + s * r * (1 - a * a), y + rise * a, z);
      const ext = next
        .clone()
        .sub(last)
        .normalize()
        .multiplyScalar(size * 0.1);
      beam(g, m, last.sub(ext), next.clone().add(ext), size, size * 1.35);
      last = next;
    }
  }
}
function paving() {
  const m = enamel(
    art(256, 256, (c) => {
      c.fillStyle = "#333336";
      c.fillRect(0, 0, 256, 256);
      const rand = (n: number) =>
        Math.abs(Math.sin(n * 132.69 + 5.33) * 1879) % 1;
      for (let i = 0; i < 8; i++)
        for (let j = -1; j < 4; j++) {
          const x = j * 64 + (i % 2) * 32,
            y = i * 32;
          const v = 75 + Math.floor(rand(i + j * 8) * 31);
          c.fillStyle = "rgb(" + v + "," + (v + 3) + "," + (v + 5) + ")";
          c.fillRect(x + 1, y + 1, 63, 31);
          c.fillStyle = "#e9ddbd52";
          c.fillRect(x + 1, y + 1, 62, 1);
          c.fillRect(x + 1, y + 1, 1, 29);
          c.fillStyle = "#14151965";
          c.fillRect(x + 2, y + 31, 62, 1);
        }
      for (let i = 0; i < 14500; i++) {
        c.fillStyle = i % 2 ? "#eee3c516" : "#0e111621";
        c.fillRect(
          256 * rand(i),
          256 * rand(i + 1029),
          0.7 + rand(2 * i + 6) * 3.3,
          1 + rand(3 * i),
        );
      }
    }),
    0.59,
  );
  m.map!.wrapS = m.map!.wrapT = T.RepeatWrapping;
  return m;
}
function windowGlass() {
  return art(128, 384, (c) => {
    c.fillStyle = "#151623";
    c.fillRect(0, 0, 128, 384);
    c.strokeStyle = "#392d35";
    c.lineWidth = 4;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 20; j++) {
        const x = 12 + 24 * i + (j % 2) * 12,
          y = j * 21;
        c.fillStyle = ["#e39852", "#9b4450", "#6f9ca5", "#ede1af", "#a9c5d6"][
          (i * i + 3 * j) % 5
        ];
        c.beginPath();
        c.moveTo(x, y - 21);
        c.lineTo(x + 12, y);
        c.lineTo(x, y + 21);
        c.lineTo(x - 12, y);
        c.closePath();
        c.fill();
        c.stroke();
      }
    c.fillStyle = "#35242c";
    c.fillRect(61, 1, 6, 382);
    for (const y of [65, 194, 322]) {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? "#f6d395" : "#693d42";
        c.beginPath();
        c.arc(
          64 + 30 * cos((i * PI) / 4),
          y + 30 * sin((i * PI) / 4),
          20,
          0,
          tau,
        );
        c.fill();
        c.stroke();
      }
      c.fillStyle = "#ffd392";
      c.beginPath();
      c.arc(64, y, 21, 0, tau);
      c.fill();
      c.stroke();
    }
  });
}
function zodiac() {
  return art(512, 512, (c) => {
    c.translate(256, 256);
    for (const [r, tint] of [
      [255, "#b7894f"],
      [250, "#171818"],
      [231, "#c79c64"],
      [228, "#101a23"],
      [163, "#e7c583"],
      [158, "#29313a"],
      [134, "#151c25"],
    ] as const) {
      c.fillStyle = tint;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.fill();
    }
    for (let n = 0; n < 60; n++) {
      c.rotate(tau / 60);
      c.fillStyle = "#f1dca2";
      c.fillRect(-2, -248, 4, n % 5 ? 8 : 15);
      c.fillStyle = n % 5 ? "#50616b" : "#e6bb7c";
      c.fillRect(-1, -158, 2, 23);
      if (!(n % 5)) {
        c.beginPath();
        c.moveTo(0, -134);
        c.lineTo(12, -36);
        c.lineTo(0, -21);
        c.lineTo(-12, -36);
        c.closePath();
        c.fillStyle = "#5f5345";
        c.fill();
        c.beginPath();
        c.arc(0, -121, 4, 0, tau);
        c.fillStyle = "#ffe5ab";
        c.fill();
      }
    }
    const marks = [
      "XII",
      "I",
      "II",
      "III",
      "IV",
      "V",
      "VI",
      "VII",
      "VIII",
      "IX",
      "X",
      "XI",
    ];
    c.font = '36px "Ebbe Black", serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const [i, n] of marks.entries()) {
      c.fillStyle = i === 6 ? "#ffc55d" : !i ? "#bce3ff" : "#ebd4a3";
      c.fillText(n, 195 * sin((i * PI) / 6), -195 * cos((i * PI) / 6));
    }
  });
}
function pennant() {
  const m = enamel(
    art(96, 288, (c) => {
      c.fillStyle = "#793439";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(96, 0);
      c.lineTo(96, 263);
      c.lineTo(48, 288);
      c.lineTo(0, 263);
      c.fill();
      c.strokeStyle = "#d3a565";
      c.lineWidth = 2;
      c.strokeRect(6, 7, 84, 245);
      for (const r of [25, 31]) {
        c.beginPath();
        c.arc(48, 103, r, 0, tau);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(48, 25);
      c.lineTo(60, 106);
      c.lineTo(48, 225);
      c.lineTo(36, 106);
      c.closePath();
      c.fillStyle = "#c49051";
      c.fill();
      for (let i = 0; i < 12; i++) {
        c.fillStyle = "rgba(20,10,5," + (0.08 + 0.07 * cos(i * 2)) + ")";
        c.fillRect(i * 8, 0, 8, 252);
      }
    }),
    0.58,
  );
  m.side = T.DoubleSide;
  m.alphaTest = 0.5;
  return m;
}
function halo() {
  const map = art(64, 64, (c) => {
    const radial = c.createRadialGradient(32, 32, 1, 32, 32, 32);
    radial.addColorStop(0, "#fff4d2");
    radial.addColorStop(0.21, "#ffb55b9e");
    radial.addColorStop(0.56, "#f1753033");
    radial.addColorStop(1, "#e6832100");
    c.fillStyle = radial;
    c.fillRect(0, 0, 64, 64);
  });
  const result = enamel(map, 1.08);
  result.depthWrite = false;
  result.transparent = true;
  result.blending = T.AdditiveBlending;
  result.side = T.DoubleSide;
  return result;
}
export class TowerScenery {
  readonly root = new T.Group();
  private sky = new TowerSky();
  private garden = new TowerGarden();
  private brick = enamel(environmentTexture("brick"), 0.52);
  private limestone = enamel(environmentTexture("burial-stone"), 0.82);
  private timber = enamel(environmentTexture("oak"), 0.52);
  private paving = paving();
  private pickup = 0;
  private iron = surface(0x282527, 0x151619, 0.52);
  private bronze = surface(0x986039, 0x704126, 0.47);
  private gilt = surface(0xf2bc73, 0xa46d31, 0.47);
  private charcoal = surface(0x141820, 0x141519);
  private snow = surface(0xced3d1, 0x848887);
  private ruby = surface(0x702c31, 0x42161d);
  private blaze = surface(0xffe6ab, 0xffd789);
  private ice = surface(0x8acde8, 0x70b0ea, 0.2);
  private flag = pennant();
  private halo = halo();
  private stained = enamel(windowGlass(), 1.1);
  private gates: T.Group[] = [];
  private sun = new T.Group();
  private moon = new T.Group();
  private phial = new T.Group();
  private bell = new T.Group();
  private clapper = new T.Group();
  private gears: T.Group[] = [];
  private groups: { root: T.Group; min: number; max: number }[] = [];
  private clock = { value: 0 };
  constructor() {
    this.root.name = "WinterAscent";
    this.root.visible = false;
    this.root.add(this.sky.root, this.garden.root);
    this.blaze.emissiveIntensity = 2;
    this.limestone.emissiveIntensity = 0.57;
    this.flag.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = this.clock;
      shader.vertexShader =
        "uniform float windTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
      transformed.z+=.16*(1.-uv.y)*sin(windTime*2.+position.y*1.4+position.x*.8)+.035*sin(uv.x*13.);`,
        );
    };
    for (const [index, s] of slabs.entries()) {
      const g = this.group(s.end, s.start);
      const len = s.start - s.end,
        z = (s.start + s.end) / 2;
      stone(g, this.brick, s.x, s.y - 4.12, z, s.width, 7.76, len);
      stone(g, this.paving, s.x, s.y - 0.12, z, s.width, 0.24, len);
      if (index % 2 === 0) {
        for (const side of sides)
          this.rail(g, s.x + side * (s.width / 2 + 0.12), s.y, s.start, s.end);
      } else {
        const flight = STAIRS[(index - 1) / 2];
        for (const side of sides) {
          const outer = (side * s.width) / 2,
            inner = flight.x + (side * flight.width) / 2;
          stone(
            g,
            this.brick,
            (inner + outer) / 2,
            s.y + 0.45,
            s.start - 0.164,
            Math.abs(outer - inner),
            0.9,
            0.28,
          );
          stone(
            g,
            this.limestone,
            (inner + outer) / 2,
            s.y + 0.96,
            s.start - 0.14,
            Math.abs(outer - inner) + 0.04,
            0.12,
            0.34,
          );
        }
      }
      batch(g);
    }
    for (const [i, s] of STAIRS.entries()) {
      const g = this.group(s.end, s.start);
      const dz = (s.start - s.end) / s.steps,
        h = (s.top - s.foot) / s.steps;
      for (let n = 0; n < s.steps; n++) {
        const level = s.foot + (n + 0.5) * h,
          z = s.start - (n + 0.5) * dz;
        if (i !== 2)
          stone(
            g,
            this.brick,
            s.x,
            (level - 3) / 2 - 0.16,
            z,
            s.width,
            level + 3,
            dz,
          );
        stone(
          g,
          i === 2 ? this.timber : this.paving,
          s.x,
          level - 0.1,
          z,
          s.width + 0.06,
          0.2,
          dz + 0.014,
        );
        stone(
          g,
          i === 2 ? this.iron : this.limestone,
          s.x,
          level - 0.012,
          z + dz * 0.47,
          s.width + 0.1,
          0.05,
          0.052,
        );
      }
      for (const side of sides) {
        const x = s.x + side * (s.width / 2 + 0.15);
        for (let n = 0; n <= 4; n++) {
          const y = s.foot + ((s.top - s.foot) * n) / 4,
            z = s.start + ((s.end - s.start) * n) / 4;
          this.post(g, x, y, z, i === 2 || n % 2 === 0);
          if (n === 4) continue;
          const yy = y + (s.top - s.foot) / 4,
            zz = z + (s.end - s.start) / 4;
          for (const d of [0.35, 1])
            beam(
              g,
              i === 2 ? this.timber : this.limestone,
              v(x, y + d, z),
              v(x, yy + d, zz),
              0.23,
              0.23,
            );
          if (i !== 2) {
            beam(
              g,
              this.brick,
              v(x, y + 0.13, z),
              v(x, yy + 0.13, zz),
              0.28,
              1,
            );
          }
        }
        if (i === 2)
          beam(
            g,
            this.timber,
            v(x - side * 0.43, s.foot - 0.33, s.start + 0.4),
            v(x - side * 0.43, s.top - 0.33, s.end - 0.32),
            0.34,
            0.59,
          );
      }
      batch(g);
    }
    for (const [i, p] of PORTALS.entries()) this.gateway(i, p);
    this.court();
    this.gallery();
    this.belfry();
  }
  private group(min: number, max: number) {
    const root = new T.Group();
    this.root.add(root);
    this.groups.push({ root, min, max });
    return root;
  }
  private post(g: T.Group, x: number, y: number, z: number, lit: boolean) {
    stone(g, this.brick, x, y + 0.51, z, 0.44, 1.22, 0.44);
    stone(g, this.limestone, x, y + 1.15, z, 0.55, 0.13, 0.55);
    if (lit) this.lantern(g, x, y + 1.22, z);
    else box(g, this.snow, x, y + 1.23, z, 0.51, 0.035, 0.51);
  }
  private rail(g: T.Group, x: number, y: number, near: number, far: number) {
    const z = (near + far) / 2,
      len = near - far;
    stone(g, this.brick, x, y + 0.36, z, 0.44, 0.84, len - 0.026);
    stone(g, this.limestone, x, y + 0.83, z, 0.48, 0.13, len - 0.022);
    box(g, this.snow, x, y + 0.92, z, 0.42, 0.045, len - 0.032);
  }
  private lantern(g: T.Group, x: number, y: number, z: number) {
    const lamp = (r: number, h: number, dy: number, m: Mat) =>
      mesh(g, new T.CylinderGeometry(r, r, h, 6), m, x, y + dy, z);
    lamp(0.18, 0.1, 0.05, this.iron);
    lamp(0.137, 0.39, 0.295, this.blaze);
    for (let i = 0; i < 4; i++)
      box(
        g,
        this.iron,
        x + 0.14 * cos((i * PI) / 2),
        y + 0.295,
        z + 0.14 * sin((i * PI) / 2),
        0.034,
        0.41,
        0.034,
      );
    lamp(0.19, 0.075, 0.51, this.bronze);
    mesh(g, new T.ConeGeometry(0.21, 0.25, 6), this.iron, x, y + 0.67, z);
    mesh(g, new T.OctahedronGeometry(0.065), this.gilt, x, y + 0.81, z);
    for (const a of [0, PI / 2])
      mesh(
        g,
        new T.PlaneGeometry(2.6, 2.6),
        this.halo,
        x,
        y + 0.32,
        z,
      ).rotation.y = a;
  }
  private column(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    h: number,
    r: number,
  ) {
    const shaft = mesh(
      g,
      new T.CylinderGeometry(r * 0.78, r, h, 10),
      this.limestone,
      x,
      y + h / 2,
      z,
    );
    const uv = shaft.geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * h) / 2.5);
    for (const t of [0.22, h - 0.21]) {
      stone(g, this.brick, x, y + t, z, 2.45 * r, 0.48, 2.45 * r);
      for (const d of [-0.26, 0.26])
        stone(g, this.limestone, x, y + t + d, z, 2.74 * r, 0.12, 2.74 * r);
    }
    for (const t of [0.66, 1.18, h - 0.78])
      mesh(
        g,
        new T.CylinderGeometry(r * 1.09, r * 1.09, 0.12, 10),
        this.bronze,
        x,
        y + t,
        z,
      );
  }
  private gateway(i: number, p: (typeof PORTALS)[number]) {
    const { x, y, z, half, h } = p;
    const g = this.group(z - 3, z + 3);
    const door = new T.Group();
    door.position.set(x, y, z);
    g.add(door);
    this.gates.push(door);
    if (i > 0) {
      const high = i === 1 ? 10 : 14;
      for (const side of sides) {
        const left = x + side * half,
          right = side * 7.6,
          mid = (left + right) / 2;
        stone(
          g,
          this.brick,
          mid,
          y + high / 2 - 1,
          z,
          Math.abs(right - left),
          high + 2,
          0.48,
        );
        this.column(g, left + side * 0.36, y, z + 0.23, h + 0.3, 0.36);
        // The entire clock bay is swept by the wheel teeth. Both the
        // torches and the hanging banners belong on the garden gate only.
        if (p.id === "clock") continue;
        this.lantern(g, left + side * 0.48, y + 1.74, z + 0.73);
        mesh(
          g,
          new T.PlaneGeometry(1.16, 3.8, 5, 12),
          this.flag,
          left + side * 1.72,
          y + 4.74,
          z + 0.51,
        );
        box(
          g,
          this.bronze,
          left + side * 1.72,
          y + 6.65,
          z + 0.51,
          1.5,
          0.07,
          0.07,
        );
        for (let k = 0; k < 3; k++) {
          const along = left + side * (0.35 + k * 0.35);
          mesh(
            g,
            new T.ConeGeometry(0.24, 2.55 - k * 0.42, 6),
            this.charcoal,
            along,
            y + high + 1 - k * 0.22,
            z,
          );
        }
      }
      stone(g, this.brick, x, y + (high + h) / 2, z, half * 2, high - h, 0.48);
      arch(
        g,
        this.limestone,
        x,
        y + h,
        z + 0.22,
        half + 0.32,
        half * 1.44,
        0.32,
      );
      for (const side of sides)
        arch(
          g,
          this.bronze,
          x,
          y + h,
          z + side * 0.39,
          half + 0.04,
          half * 1.27,
          0.09,
        );
      mesh(
        g,
        new T.TorusGeometry(0.68, 0.09, 6, 24),
        this.gilt,
        x,
        y + h + 0.95,
        z + 0.32,
      );
      mesh(
        g,
        new T.OctahedronGeometry(0.36),
        this.gilt,
        x,
        y + h + 0.95,
        z + 0.32,
      ).scale.y = 1.6;
    }
    // The descent exposes the outside of all three buildings. Recess the
    // windows behind the stone ribs, out of reach from the narrow landing.
    const top = y + [11.34, 10, 14][i];
    const back = z - 0.32;
    for (const level of [top - 0.4, y + h + 0.25]) {
      stone(g, this.limestone, 0, level, back, 15.32, 0.22, 0.33);
    }
    for (const side of sides) {
      const edge = x + side * (half + 0.3);
      if (i) this.column(g, edge, y, back, h + 0.21, 0.26);
      const rib = side * 6.79;
      stone(g, this.brick, rib, (y + top) / 2, back, 0.94, top - y, 0.89);
      for (const level of [y + 2, top - 0.9, top - 0.24]) {
        stone(g, this.limestone, rib, level, back, 1.08, 0.24, 1.03);
      }
      const bay = side * 4.97;
      if (Math.abs(x - bay) > half + 1.23) {
        const flag = mesh(
          g,
          new T.PlaneGeometry(1.37, 4.14, 6, 9),
          this.flag,
          bay,
          y + 2.32,
          z - 0.48,
        );
        flag.rotation.y = PI;
        box(g, this.bronze, bay, y + 4.41, z - 0.44, 1.61, 0.086, 0.36);
      }
    }
    for (const cx of [-5, -2.5, 0, 2.5, 5]) {
      const foot = y + h + 1.04,
        span = top - foot - 2.16;
      const glass = mesh(
        g,
        new T.PlaneGeometry(1.24, span),
        this.stained,
        cx,
        foot + span / 2,
        z - 0.26,
      );
      glass.rotation.y = PI;
      stone(g, this.limestone, cx, foot, back, 1.62, 0.24, 0.46);
      for (const side of sides) {
        stone(
          g,
          this.limestone,
          cx + side * 0.76,
          foot + span / 2,
          back,
          0.226,
          span,
          0.34,
        );
      }
      arch(g, this.limestone, cx, foot + span, back, 0.76, 1.1, 0.2);
      box(g, this.iron, cx, foot + span / 2, z - 0.31, 0.06, span, 0.12);
      box(g, this.bronze, cx, foot + span * 0.43, z - 0.335, 1.33, 0.082, 0.12);
    }
    for (let k = -5; k <= 5; k++) {
      const at = (k * half) / 5.25;
      box(door, this.iron, at, h * 0.5, 0, 0.074, h, 0.1);
      mesh(
        door,
        new T.ConeGeometry(0.11, 0.29, 4),
        this.bronze,
        at,
        0.14,
        0,
      ).rotation.x = PI;
      for (const a of [0.16, 0.84])
        box(door, this.gilt, at, h * a, 0.053, 0.106, 0.106, 0.06);
    }
    for (const a of [0.13, 0.84, 0.97])
      box(door, this.iron, 0, h * a, 0, 2 * half, 0.135, 0.13);
    if (i === 2) this.astrolabe(door);
    else {
      mesh(
        door,
        new T.TorusGeometry(0.4, 0.046, 5, 24),
        this.bronze,
        0,
        h * 0.54,
        0.12,
      );
      mesh(
        door,
        new T.OctahedronGeometry(0.21),
        this.gilt,
        0,
        h * 0.54,
        0.13,
      ).scale.y = 1.65;
    }
    batch(door);
    batch(g);
  }
  private court() {
    const g = this.group(-168, -148),
      y = GARDEN;
    for (const s of sides) {
      const x = s * 6.28;
      this.rail(g, s * 7.26, y, -148, -168);
      for (const z of [-150, -155, -160, -165]) {
        this.column(g, x, y, z, 5.3, 0.36);
        stone(g, this.brick, x, y + 7.86, z, 1.3, 1.08, 5);
        stone(g, this.limestone, x, y + 8.5, z, 1.45, 0.2, 5);
        if (z === -165) continue;
        const arc = new T.Group();
        arch(arc, this.limestone, 0, 5.3, 0, 2.52, 2.7, 0.32);
        batch(arc);
        arc.position.set(x, y, z - 2.5);
        arc.rotation.y = PI / 2;
        g.add(arc);
        mesh(g, new T.ConeGeometry(0.85, 4, 8), this.charcoal, x, y + 10.3, z);
        mesh(g, new T.OctahedronGeometry(0.15), this.gilt, x, y + 12.39, z);
      }
    }
    // A row of recessed lancet windows and a broken parapet above the kennels.
    for (const x of [1.32, 3.54, 5.73]) {
      stone(g, this.limestone, x, y + 0.55, -167.6, 1.64, 0.27, 0.68);
      for (const side of sides)
        this.column(g, x + side * 0.79, y + 0.61, -167.58, 3.44, 0.14);
      arch(g, this.limestone, x, y + 4.02, -167.56, 0.79, 1.43, 0.17);
      mesh(
        g,
        new T.PlaneGeometry(1.34, 3.35),
        this.stained,
        x,
        y + 2.36,
        -167.725,
      );
      for (const a of [-0.38, 0, 0.38])
        box(g, this.iron, x + a, y + 2.37, -167.685, 0.044, 3.39, 0.06);
      box(g, this.iron, x, y + 2.37, -167.64, 1.45, 0.065, 0.09);
      mesh(
        g,
        new T.TorusGeometry(0.36, 0.055, 6, 16),
        this.bronze,
        x,
        y + 4.44,
        -167.65,
      );
    }
    stone(g, this.limestone, 0, y + 9.92, -168, 15.38, 0.36, 0.83);
    for (let i = -5; i <= 5; i++) {
      stone(g, this.brick, i * 1.38, y + 10.56, -168, 0.84, 0.99, 0.67);
      stone(g, this.limestone, i * 1.38, y + 11.06, -168, 0.89, 0.1, 0.76);
    }
    batch(g);
  }
  private gear(g: T.Group, x: number, y: number, z: number, r: number) {
    const wheel = new T.Group();
    wheel.position.set(x, y, z);
    g.add(wheel);
    for (const size of [1, 0.82, 0.22])
      mesh(
        wheel,
        new T.TorusGeometry(r * size, r * 0.062, 6, 40),
        this.bronze,
        0,
        0,
        0,
      );
    for (let i = 0; i < 32; i++) {
      const a = (i * PI) / 16;
      box(
        wheel,
        this.gilt,
        r * 1.03 * cos(a),
        r * 1.03 * sin(a),
        0,
        r * 0.164,
        r * 0.078,
        0.145,
      ).rotation.z = a;
      if (i % 4 === 0)
        beam(
          wheel,
          this.bronze,
          v(0, 0, 0),
          v(r * cos(a), r * sin(a), 0),
          0.108,
          0.088,
        );
    }
    mesh(
      wheel,
      new T.CylinderGeometry(0.13, 0.14, 0.27, 12),
      this.iron,
      0,
      0,
      0,
    ).rotation.x = PI / 2;
    batch(wheel);
    this.gears.push(wheel);
  }
  private astrolabe(door: T.Group) {
    const h = 2.34;
    mesh(
      door,
      new T.CylinderGeometry(2.07, 2.07, 0.15, 64),
      this.iron,
      0,
      h,
      0.04,
    ).rotation.x = PI / 2;
    mesh(
      door,
      new T.CircleGeometry(2, 64),
      enamel(zodiac(), 1.08),
      0,
      h,
      0.125,
    );
    for (const r of [2.05, 1.01, 1.31])
      mesh(
        door,
        new T.TorusGeometry(r, r > 2 ? 0.049 : 0.018, 6, 64),
        this.bronze,
        0,
        h,
        0.13,
      );
    for (const pivot of [this.sun, this.moon]) {
      const solar = pivot === this.sun;
      const m = solar ? this.gilt : this.ice;
      pivot.position.set(0, h, solar ? 0.19 : 0.25);
      door.add(pivot);
      const n = solar ? 0.72 : 1.04;
      beam(pivot, m, v(0, -0.23, 0), v(0, n, 0), 0.058, 0.044);
      mesh(pivot, new T.OctahedronGeometry(0.105), m, 0, -0.23, 0);
      if (solar) {
        mesh(pivot, new T.SphereGeometry(0.144, 16, 8), this.blaze, 0, n, 0);
        for (let i = 0; i < 12; i++) {
          const a = (i * PI) / 6;
          mesh(
            pivot,
            new T.ConeGeometry(0.048, 0.172, 4),
            m,
            0.222 * sin(a),
            n + 0.222 * cos(a),
            0,
          ).rotation.z = -a;
        }
      } else {
        mesh(
          pivot,
          new T.TorusGeometry(0.144, 0.057, 7, 18, 4.81),
          m,
          0,
          n,
          0,
        ).rotation.z = 0.15;
      }
      batch(pivot);
    }
    mesh(door, new T.SphereGeometry(0.105, 12, 8), this.gilt, 0, h, 0.291);
  }
  private gallery() {
    const g = this.group(-205, -184),
      y = HALL;
    stone(g, this.brick, 0, y + 13.68, -194.5, 15, 0.55, 21);
    for (const side of sides) {
      const x = side * 5.96;
      stone(g, this.brick, side * 7.32, y + 6.6, -194.5, 0.52, 14, 21.11);
      for (const z of [-186, -191, -196, -201]) {
        this.column(g, x, y, z, 7.77, 0.524);
        box(
          g,
          this.bronze,
          x - side * 0.1,
          y + 6.83,
          z + 0.76,
          2.1,
          0.08,
          0.11,
        );
        mesh(
          g,
          new T.PlaneGeometry(1.54, 4.25, 8, 14),
          this.flag,
          x - side * 0.1,
          y + 4.68,
          z + 0.76,
        );
        // Keep the sight line to the clock clear from the centre aisle.
        if (z !== -201) {
          this.lantern(g, x - side * 0.7, y + 1.85, z);
          beam(
            g,
            this.iron,
            v(x, y + 1.39, z),
            v(x - side * 0.8, y + 1.85, z),
            0.1,
            0.12,
          );
        }
        if (side > 0) arch(g, this.limestone, 0, y + 7.78, z, 5.96, 5.67, 0.44);
        if (z === -201) continue;
        const glass = mesh(
          g,
          new T.PlaneGeometry(3.35, 8.5),
          this.stained,
          side * 7.01,
          y + 6.55,
          z - 2.5,
        );
        glass.rotation.y = (-side * PI) / 2;
        for (let k = 0; k < 11; k++) {
          const height = 1.6 + Math.abs(k - 5) * 0.51;
          const pipe = mesh(
            g,
            new T.CylinderGeometry(0.135, 0.142, height, 8),
            this.bronze,
            side * 6.62,
            y + height / 2,
            z - 0.75 - k * 0.35,
          );
          box(
            g,
            this.charcoal,
            side * 6.49,
            y + height - 0.2,
            pipe.position.z,
            0.03,
            0.13,
            0.166,
          );
          for (const d of [0.35, height - 0.08])
            mesh(
              g,
              new T.CylinderGeometry(0.161, 0.161, 0.087, 8),
              this.gilt,
              side * 6.62,
              y + d,
              pipe.position.z,
            );
        }
        stone(
          g,
          this.limestone,
          side * 6.58,
          y + 0.23,
          z - 2.5,
          0.72,
          0.44,
          4.06,
        );
      }
      // Each pair turns on staggered shafts, with a clear rim around
      // the stone jambs. The panes sit behind all moving parts.
      this.gear(g, side * 4.06, y + 2.12, -204.12, 1.05);
      this.gear(g, side * 5.47, y + 3.71, -204.42, 0.91);
      this.gear(g, side * 3.62, y + 7.15, -204.03, 1.56);
      this.gear(g, side * 5.51, y + 9.02, -204.34, 0.95);
      for (let j = 0; j < 3; j++) {
        const w = 0.95 - 0.17 * j;
        mesh(
          g,
          new T.PlaneGeometry(w, 5),
          this.stained,
          side * (3.92 + j * 1.02),
          y + 9.13,
          -204.7,
        );
      }
    }
    // A worn runner carries the same two radial symbols as the gilded clock.
    box(g, this.ruby, 0, y + 0.014, -194.53, 3.54, 0.032, 20.82);
    for (const s of sides) {
      for (const r of [1.47, 1.58, 1.7])
        box(g, this.gilt, s * r, y + 0.035, -194.53, 0.031, 0.009, 20.8);
      for (let j = 0; j < 46; j++)
        box(
          g,
          this.bronze,
          s * 1.28,
          y + 0.037,
          -184.38 - 0.447 * j,
          0.12,
          0.012,
          0.12,
        ).rotation.y = PI / 4;
    }
    for (const z of [-187, -194, -201]) {
      for (const r of [0.78, 0.86])
        mesh(
          g,
          new T.TorusGeometry(r, 0.024, 4, 32),
          this.bronze,
          0,
          y + 0.046,
          z,
        ).rotation.x = PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8;
        beam(
          g,
          this.bronze,
          v(0.23 * cos(a), y + 0.052, z + 0.23 * sin(a)),
          v(0.73 * cos(a), y + 0.052, z + 0.73 * sin(a)),
          0.03,
          0.024,
        );
      }
    }
    stone(g, this.brick, LAMP.x, LAMP.y + 0.55, LAMP.z, 1.02, 1.1, 0.8);
    for (const h of [0.07, 0.24, 1, 1.18])
      stone(g, this.limestone, LAMP.x, LAMP.y + h, LAMP.z, 1.29, 0.17, 1.04);
    box(
      g,
      this.bronze,
      LAMP.x,
      LAMP.y + 0.61,
      LAMP.z + 0.403,
      0.083,
      0.62,
      0.045,
    );
    mesh(
      g,
      new T.TorusGeometry(0.195, 0.034, 5, 16),
      this.gilt,
      LAMP.x,
      LAMP.y + 0.61,
      LAMP.z + 0.43,
    );
    this.phial.position.set(LAMP.x, LAMP.y + 1.35, LAMP.z);
    g.add(this.phial);
    turn(
      this.phial,
      surface(0x508765, 0x40995c),
      [
        [0, 0],
        [0.13, 0],
        [0.17, 0.15],
        [0.155, 0.24],
        [0.06, 0.31],
        [0.068, 0.43],
        [0, 0.43],
      ],
      0,
      0,
      0,
    );
    for (const [r, h] of [
      [0.146, 0.035],
      [0.17, 0.18],
      [0.081, 0.37],
    ])
      mesh(
        this.phial,
        new T.CylinderGeometry(r, r, 0.044, 12),
        this.gilt,
        0,
        h,
        0,
      );
    mesh(
      this.phial,
      new T.CylinderGeometry(0.06, 0.046, 0.16, 9),
      this.timber,
      0,
      0.445,
      0,
    );
    this.lantern(g, LAMP.x + 0.4, LAMP.y + 1.26, LAMP.z - 0.25);
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const w = s * (0.76 * j + 2.35);
        mesh(
          g,
          new T.PlaneGeometry(0.53, 2.88 + j * 0.74),
          this.stained,
          w,
          y + 4.94 + j * 0.36,
          -204.731,
        );
        arch(
          g,
          this.bronze,
          w,
          y + 6.38 + j * 0.73,
          -204.74,
          0.33,
          0.68,
          0.072,
        );
      }
    }
    batch(this.phial);
    batch(g);
  }
  private belfry() {
    const g = this.group(-231, -215),
      y = ROOF;
    for (const s of sides) {
      const x = s * 5.71;
      this.rail(g, s * 6.38, y, -215, -231);
      for (const z of [-217, -222, -227]) {
        this.column(g, x, y, z, 3.95, 0.36);
        mesh(
          g,
          new T.ConeGeometry(0.71, 3.82, 7),
          this.charcoal,
          x,
          y + 5.88,
          z,
        );
        mesh(g, new T.OctahedronGeometry(0.17), this.gilt, x, y + 7.83, z);
        beam(
          g,
          this.iron,
          v(x, y + 1.12, z),
          v(x - s * 0.39, y + 1.55, z + 0.44),
          0.082,
          0.082,
        );
        this.lantern(g, x - s * 0.39, y + 1.55, z + 0.44);
        if (z === -227) continue;
        const arc = new T.Group();
        arch(arc, this.limestone, 0, 3.94, 0, 2.52, 2.7, 0.24);
        batch(arc);
        arc.position.set(x, y, z - 2.5);
        arc.rotation.y = PI / 2;
        g.add(arc);
      }
      for (const z of [-218, -226]) {
        const mast = x - s * 0.055;
        box(g, this.bronze, mast, y + 4.78, z, 2.4, 0.066, 0.075);
        mesh(
          g,
          new T.PlaneGeometry(1.65, 4.35, 8, 14),
          this.flag,
          mast - s * 0.21,
          y + 2.57,
          z,
        );
      }
    }
    stone(g, this.brick, 0, y + 0.45, -230.87, 12.75, 0.9, 0.32);
    stone(g, this.limestone, 0, y + 0.96, -230.87, 12.9, 0.13, 0.47);
    const z = PEAL.z;
    for (const side of sides) {
      const x = side * 1.74;
      this.column(g, x, y, z, 5.7, 0.33);
      for (const d of [-0.24, 0.24])
        beam(
          g,
          this.bronze,
          v(x, y + 4.4, z + d),
          v(x * 0.45, y + 5.67, z + d),
          0.125,
          0.125,
        );
      beam(
        g,
        this.iron,
        v(x, y + 0.86, z + 0.16),
        v(x, y + 1.14, z + 0.585),
        0.078,
        0.078,
      );
      this.lantern(g, x, y + 1.14, z + 0.585);
      mesh(g, new T.ConeGeometry(0.47, 2.4, 8), this.charcoal, x, y + 6.93, z);
      for (const t of [0.5, 0.84, 2.5, 3.76, 4.04])
        box(g, this.bronze, x, y + t, z, 0.72, 0.09, 0.69);
    }
    arch(g, this.limestone, 0, y + 5.71, z, 1.74, 2.72, 0.38);
    arch(g, this.bronze, 0, y + 5.68, z + 0.21, 1.64, 2.39, 0.09);
    mesh(
      g,
      new T.OctahedronGeometry(0.29),
      this.gilt,
      0,
      y + 7.79,
      z + 0.19,
    ).scale.y = 1.6;
    box(g, this.timber, 0, y + 5.44, z, 3.74, 0.44, 0.44);
    const base = 5.04;
    box(g, this.bronze, 0, y + base, z, 3.6, 0.176, 0.176);
    this.bell.position.set(0, y + base, z);
    g.add(this.bell);
    box(this.bell, this.timber, 0, 0, 0, 2.58, 0.44, 0.51);
    for (const s of sides) {
      box(this.bell, this.bronze, s * 0.6, -0.33, 0, 0.16, 0.95, 0.39);
      box(this.bell, this.gilt, s * 1.16, 0, 0, 0.13, 0.51, 0.55);
    }
    const bronze = enamel(environmentTexture("iron"), 0.24);
    bronze.color.setHex(0xb17946);
    bronze.emissive.setHex(0xff9f50);
    turn(
      this.bell,
      bronze,
      [
        [1.27, -3.04],
        [1.14, -2.86],
        [0.92, -2.51],
        [0.81, -2.12],
        [0.735, -1.23],
        [0.68, -0.91],
        [0.53, -0.76],
        [0.24, -0.65],
        [0.24, -0.42],
        [0, -0.42],
      ],
      0,
      0,
      0,
      48,
    );
    turn(
      this.bell,
      this.iron,
      [
        [0, -0.76],
        [0.46, -0.84],
        [0.65, -1.34],
        [0.74, -2.42],
        [1.15, -3.04],
        [1.27, -3.04],
      ],
      0,
      0,
      0,
      36,
    );
    for (const [r, h, w] of [
      [1.245, -3.02, 0.08],
      [1.11, -2.78, 0.036],
      [1.068, -2.67, 0.035],
      [0.748, -1.24, 0.05],
      [0.725, -1.04, 0.024],
      [0.644, -0.876, 0.05],
      [0.86, -2.24, 0.036],
    ]) {
      mesh(
        this.bell,
        new T.TorusGeometry(r, w, 5, 40),
        this.gilt,
        0,
        h,
        0,
      ).rotation.x = PI / 2;
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16;
      mesh(
        this.bell,
        new T.OctahedronGeometry(0.086),
        this.gilt,
        0.787 * sin(a),
        -1.71,
        0.787 * cos(a),
      ).scale.y = i % 2 ? 1.26 : 3.76;
    }
    this.bell.add(this.clapper);
    turn(
      this.clapper,
      this.bronze,
      [
        [0, -3.71],
        [0.09, -3.67],
        [0.1, -3.38],
        [0.22, -3.26],
        [0.22, -3.1],
        [0.08, -2.96],
        [0.07, -0.63],
        [0, -0.63],
      ],
      0,
      0,
      0,
    );
    batch(this.clapper);
    batch(this.bell);
    batch(g);
  }
  update(dt: number, game: ForestChapter) {
    const z = game.player.z;
    this.root.visible = z < -107 && !game.forestVision;
    if (!this.root.visible) return;
    for (const chunk of this.groups)
      chunk.root.visible = z < chunk.max + 43 && z > chunk.min - 34;
    this.sky.update(dt, game);
    this.garden.root.visible = z < -123 && z > -195;
    if (this.garden.root.visible) this.garden.update(dt, game);
    this.clock.value += dt;
    const t = this.clock.value;
    this.halo.opacity = 0.55 + 0.062 * sin(t * 7.7) + 0.035 * sin(t * 14.1);
    const a = game.tower;
    if (a.oil) this.pickup += dt;
    const take = ease(this.pickup, 0.9, 1.66);
    this.phial.position.y = LAMP.y + 1.35 + 0.44 * take;
    this.phial.position.z = LAMP.z + 0.25 + take * 0.89;
    this.phial.scale.setScalar(1 - ease(take, 0.65, 1));
    this.phial.visible = take < 1;
    for (const [i, p] of PORTALS.entries()) {
      const elapsed = game.elapsed - (game.doorOpenedAt.get(p.id) ?? -50);
      this.gates[i].position.y =
        p.y +
        (game.openDoors.has(p.id) ? ease(elapsed, 0, 1.68) * (p.h + 0.28) : 0);
    }
    for (const [i, gear] of this.gears.entries())
      gear.rotation.z = (i % 2 ? 1 : -1) * t * 0.128 * (i % 2 ? 1.5 : 1);
    const speed = 1 - Math.exp(-dt * 13);
    this.sun.rotation.z += ((-a.sun * PI) / 6 - this.sun.rotation.z) * speed;
    this.moon.rotation.z += ((-a.moon * PI) / 6 - this.moon.rotation.z) * speed;
    const d = a.dawn;
    this.bell.rotation.x =
      ease(d, 0, 0.97) *
      (1 - ease(d, 5.96, 7.5)) *
      0.79 *
      sin((d * PI) / 1.22 - 1.21);
    this.clapper.rotation.x =
      -this.bell.rotation.x * 0.39 +
      0.102 * sin((d * PI) / 1.22) * (1 - ease(d, 5.9, 7.5));
  }
}
