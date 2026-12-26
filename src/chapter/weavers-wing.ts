import * as T from "three";
import { environmentTexture } from "../environment-materials.ts";
import { box, mesh, batch, beam, v, type Mat } from "./scenery-mesh.ts";

const half = Math.PI / 2;
const sides = [-1, 1];
const base = 2.4;
function enamel(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
  power: number,
) {
  const image = document.createElement("canvas");
  image.width = w;
  image.height = h;
  paint(image.getContext("2d")!);
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.NearestFilter;
  return lit(map, power);
}
function lit(map: T.Texture, power: number) {
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: power,
    roughness: 0.89,
  });
}
function hanging(c: CanvasRenderingContext2D) {
  c.fillStyle = "#7d2026";
  c.fill(new Path2D("M0 0H120V192L60 254L0 192Z"));
  c.strokeStyle = "#d8a25e";
  c.lineWidth = 3;
  c.stroke(new Path2D("M6 4V190L60 244L114 190V4Z M13 16H107M13 180H107"));
  c.fillStyle = "#350f1e";
  c.beginPath();
  c.ellipse(60, 100, 47, 70, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  for (const s of sides) {
    c.fillStyle = "#ffe1a0";
    c.fill(
      new Path2D(
        `M${60 + s * 22} 124 L${60 - s * 24} 49 Q${60 - s * 35} 66 ${60 + s * 14} 126 Z`,
      ),
    );
    c.beginPath();
    c.arc(60 + s * 19, 133, 12, 0, Math.PI * 2);
    c.lineWidth = 6;
    c.stroke();
  }
  c.strokeStyle = "#f04a35";
  c.lineWidth = 4;
  c.stroke(
    new Path2D("M35 86 C120 41 90 107 52 106 S27 159 58 154 Q104 149 59 213"),
  );
  c.fillStyle = "#ffba6f";
  c.fillRect(56, 94, 8, 8);
  for (let i = 0; i < 120; i++) {
    c.fillStyle = "rgba(13,0,0," + (0.09 + 0.082 * Math.cos(i * 0.25)) + ")";
    c.fillRect(i, 0, 1, 190);
  }
}
function glass(c: CanvasRenderingContext2D) {
  const lancet = new Path2D("M0 338V110Q0 56 70 0Q140 56 140 110V338Z");
  c.clip(lancet);
  c.fillStyle = "#182933";
  c.fillRect(0, 0, 140, 338);
  for (let i = -1; i <= 5; i++)
    for (let j = 0; j < 20; j++) {
      const x = 28 * i + (j % 2) * 14,
        y = j * 18;
      c.fillStyle = ["#80a2b9", "#e7dec1", "#5a858f", "#c6e2e4", "#8b493f"][
        (i + 2 + 3 * j) % 5
      ];
      c.beginPath();
      c.moveTo(x, y - 16);
      c.lineTo(x + 12, y);
      c.lineTo(x, y + 16);
      c.lineTo(x - 12, y);
      c.fill();
    }
  c.fillStyle = "#283237";
  c.fillRect(66, 0, 8, 338);
  c.fillRect(0, 238, 140, 7);
  for (const [r, color] of [
    [48, "#243339"],
    [43, "#dec190"],
    [38, "#78292c"],
  ] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(70, 105, r, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#ffe8be";
  c.fill(new Path2D("M70 74L77 98L101 105L77 112L70 136L63 112L39 105L63 98Z"));
}
function paving(c: CanvasRenderingContext2D) {
  c.fillStyle = "#212725";
  c.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < 5; i++) {
      const x = i * 64 + (j % 2) * 32,
        y = 32 * j;
      const b = 57 + ((11 * i + 17 * j + 47) % 19);
      c.fillStyle = `rgb(${b + 6},${b + 5},${b})`;
      c.fillRect(x + 1, y + 1, 63, 31);
      c.fillStyle = "#b99f763f";
      c.fillRect(x + 1, y + 1, 62, 1);
      for (let k = 0; k < 52; k++) {
        c.fillStyle = k % 2 ? "#27212329" : "#b9b79e20";
        c.fillRect(
          x + ((13 * k * k + 101 * k + j) % 59),
          y + ((29 * k * k + 13 * k + i) % 30),
          4,
          1,
        );
      }
    }
}
function runner(c: CanvasRenderingContext2D) {
  c.fillStyle = "#47232a";
  c.fillRect(0, 0, 96, 256);
  c.fillStyle = "#763331";
  c.fillRect(11, 0, 74, 256);
  c.strokeStyle = "#dea965";
  c.lineWidth = 2;
  for (const x of [6, 12, 84, 90]) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 256);
    c.stroke();
  }
  for (let y = 0; y < 256; y += 64) {
    c.save();
    c.translate(48, y);
    c.strokeStyle = "#b55a42";
    c.stroke(new Path2D("M0 0L29 32L0 64L-29 32Z M0 14L18 32L0 50L-18 32Z"));
    c.fillStyle = "#edb879";
    c.fill(new Path2D("M0 25L4 32L0 39L-4 32Z"));
    c.restore();
  }
  for (let i = 0; i < 256; i += 3) {
    c.fillStyle = "#2e130c47";
    c.fillRect(0, i, 96, 1);
  }
}

// The blue lancets and candle niches are lit by their own textures. The
// entire passage shares the chapter lighting, including on the far landing.
export class WeaversWing {
  readonly root = new T.Group();
  private key = new T.Group();
  private clock = { value: 0 };
  private halo = enamel(
    64,
    64,
    (c) => {
      const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
      g.addColorStop(0, "#ffeab1");
      g.addColorStop(0.28, "#ff9b3577");
      g.addColorStop(1, "#e8610500");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    },
    1.3,
  );
  constructor() {
    const room = this.root;
    room.name = "WeaversWing";
    const brick = lit(environmentTexture("brick"), 0.32);
    const stone = lit(environmentTexture("burial-stone"), 0.16);
    const wood = lit(environmentTexture("oak"), 0.42);
    const tile = enamel(256, 256, paving, 0.55);
    const wool = enamel(96, 256, runner, 0.46);
    const banner = enamel(120, 256, hanging, 0.61);
    const window = enamel(140, 338, glass, 1.43);
    for (const m of [banner, window]) {
      m.alphaTest = 0.45;
      m.side = T.DoubleSide;
    }
    for (const m of [tile, wool])
      m.map!.wrapS = m.map!.wrapT = T.RepeatWrapping;
    const gilt = new T.MeshStandardMaterial({
      color: 0xb79154,
      metalness: 0.39,
      roughness: 0.47,
      emissive: 0x815122,
    });
    const iron = new T.MeshStandardMaterial({
      color: 0x484338,
      emissive: 0x1e2021,
    });
    const silk = new T.MeshStandardMaterial({
      color: 0xb22520,
      emissive: 0x8c1f16,
      side: T.DoubleSide,
    });
    const wax = new T.MeshStandardMaterial({
      color: 0xf2cf94,
      emissive: 0xa05723,
    });
    const flame = new T.MeshStandardMaterial({
      emissive: 0xffb450,
      emissiveIntensity: 3.1,
    });
    const ray = enamel(
      96,
      192,
      (c) => {
        for (let x = 0; x < 96; x++) {
          const a =
            Math.sin((Math.PI * x) / 96) *
            (0.53 + 0.22 * Math.sin(x * 0.31) + 0.14 * Math.sin(x * 1.89));
          const grad = c.createLinearGradient(0, 0, 0, 192);
          grad.addColorStop(0, "rgba(189,228,255," + a + ")");
          grad.addColorStop(1, "#bde4ff00");
          c.fillStyle = grad;
          c.fillRect(x, 0, 1, 192);
        }
      },
      1.16,
    );
    for (const m of [this.halo, ray]) {
      m.transparent = true;
      m.depthWrite = false;
      m.blending = T.AdditiveBlending;
      m.side = T.DoubleSide;
      m.forceSinglePass = true;
    }
    ray.opacity = 0.28;
    const wind = (m: Mat, code: string) => {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.wingClock = this.clock;
        shader.vertexShader =
          "uniform float wingClock;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n" + code,
          );
      };
      m.customProgramCacheKey = () => code;
    };
    wind(
      flame,
      "transformed.z+=.013*uv.y*sin(wingClock*9.+position.x*5.);transformed.y+=.018*uv.y*sin(wingClock*13.+position.z*7.);",
    );
    wind(
      banner,
      "transformed.x+=.052*(1.-uv.y)*sin(wingClock*1.6+uv.y*5.+position.z);",
    );
    const wall = (x: number, z: number, w: number, d: number) => {
      const part = box(room, brick, x, 4.14, z, w, 6.52, d);
      const { uv, position, normal } = part.geometry.attributes;
      for (let i = 0; i < uv.count; i++) {
        const along = normal.getX(i)
          ? position.getZ(i) + z
          : position.getX(i) + x;
        uv.setXY(i, along / 3.82, position.getY(i) / 3.82);
      }
    };
    const pavingPanel = (
      m: Mat,
      x: number,
      z: number,
      w: number,
      d: number,
      lift: number,
      horizontal = false,
    ) => {
      const plane = new T.PlaneGeometry(w, d);
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i);
        if (m === tile)
          uv.setXY(i, (u * w + x - w / 2) / 4, (v * d - z - d / 2) / 4);
        else
          uv.setXY(
            i,
            horizontal ? v : u,
            horizontal ? (u * w) / 2.6 : (v * d) / 2.6,
          );
      }
      mesh(room, plane, m, x, base + lift, z).rotation.x = -half;
    };
    // Paving continues under the doors. The vaults stop at the outside
    // of their lintels, leaving the inside wall clear above each opening.
    for (const [x0, x1, z0, z1, insetX, insetZ] of [
      [7.75, 14, -28, -24, 0.3, 0],
      [7.8, 21, -47.7, -43.7, 0, 0],
      [17, 21, -43.7, -34, 0, 0.3],
    ]) {
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        w = x1 - x0,
        d = z1 - z0;
      box(room, brick, x, 1.565, z, w, 1.65, d);
      pavingPanel(tile, x, z, w, d, 0);
      box(
        room,
        brick,
        x - insetX / 2,
        7.53,
        z - insetZ / 2,
        w - insetX,
        0.3,
        d - insetZ,
      );
    }
    // Butt the passage walls against the existing parapet and chapel piers.
    // A second face at the same depth flickers in the grazing view downstairs.
    const sideWall = (start: number, end: number, z: number) =>
      wall((start + end) / 2, z, end - start, 0.4);
    for (const z of [-23.8, -28.2]) sideWall(7.825, 13.7, z);
    const chapelEdge = 7.7 + 0.48 / 2;
    sideWall(chapelEdge, 21.2, -47.9);
    sideWall(chapelEdge, 17, -43.5);
    wall(21.2, -41, 0.4, 13.4);
    wall(16.8, -39, 0.4, 9.4);
    pavingPanel(wool, 10.16, -26, 7.08, 1.52, 0.018, true);
    pavingPanel(wool, 13.08, -45.7, 13.36, 1.52, 0.018, true);
    pavingPanel(wool, 19, -39.62, 1.52, 10.64, 0.018);
    // Both rugs stop at the masonry. The sliding leaves and grille run on
    // their own bronze thresholds, clear of the pile.
    box(room, iron, 13.85, base + 0.009, -26, 0.3, 0.018, 3);
    box(room, iron, 19, base + 0.009, -34.15, 3, 0.018, 0.3);
    const arch = (x: number, z: number, cross: boolean, entry = false) => {
      const point = (d: number, h: number) =>
        cross ? v(x + d, h, z) : v(x, h, z + d);
      for (const s of sides) {
        const offset = s * 2.08;
        const p = point(offset, 3.98);
        mesh(
          room,
          new T.CylinderGeometry(0.13, 0.15, 3.16, 9),
          stone,
          p.x,
          p.y,
          p.z,
        );
        for (const y of [2.54, 5.46])
          box(
            room,
            stone,
            p.x,
            y,
            p.z,
            cross ? 0.3 : 0.56,
            0.27,
            cross ? 0.56 : 0.3,
          );
        for (const y of [2.72, 5.25])
          mesh(
            room,
            new T.CylinderGeometry(0.15, 0.15, 0.06, 8),
            gilt,
            p.x,
            y,
            p.z,
          );
        let last = point(offset, 5.52);
        for (let i = 1; i <= 10; i++) {
          const a = i / 10;
          const next = point(offset * (1 - a * a), 5.52 + 1.79 * a);
          const overlap = next
            .clone()
            .sub(last)
            .normalize()
            .multiplyScalar(0.026);
          beam(
            room,
            stone,
            last.sub(overlap),
            next.clone().add(overlap),
            0.24,
            0.24,
          );
          last = next;
        }
        if (!entry) continue;
        // Keep the flagstaff and the lower lamp on separate stone brackets.
        // The near court pier wraps around an existing column and iron fence.
        const corner = z === -26 && s === 1;
        const depth = corner ? 1.53 : 1.1;
        const dz = z + s * (3.11 - depth / 2);
        const face = corner ? 6.16 : x - 0.26;
        const rod = face - 0.21;
        const back = z === -26 ? 7.825 : 7.925;
        box(room, stone, (face + back) / 2, 4.9, dz, back - face, 5, depth);
        for (const y of [2.57, 7.18])
          box(room, stone, face, y, dz, 0.21, 0.3, depth + 0.06);
        box(room, gilt, rod, 6.47, dz, 0.14, 0.074, 1.37);
        for (const side of sides) {
          const anchor = dz + side * 0.46;
          beam(
            room,
            iron,
            v(face, 6.71, anchor),
            v(rod, 6.47, anchor),
            0.07,
            0.08,
          );
        }
        box(room, iron, face, 3.66, dz, 0.065, 0.49, 0.265);
        sconce(face, dz, -half, 3.76);
        mesh(
          room,
          new T.PlaneGeometry(1.09, 2.04, 5, 9),
          banner,
          rod - 0.01,
          5.45,
          dz,
        ).rotation.y = -half;
      }
      box(room, stone, x, 7.28, z, 0.38, 0.35, 0.4);
    };
    const candle = (x: number, y: number, z: number, h: number) => {
      mesh(
        room,
        new T.CylinderGeometry(0.041, 0.045, h, 7),
        wax,
        x,
        y + h / 2,
        z,
      );
      mesh(
        room,
        new T.ConeGeometry(0.041, 0.158, 6),
        flame,
        x,
        y + h + 0.072,
        z,
      );
      for (const rot of [0, half])
        mesh(
          room,
          new T.PlaneGeometry(1.54, 1.62),
          this.halo,
          x,
          y + h + 0.075,
          z,
        ).rotation.y = rot;
    };
    const sconce = (x: number, z: number, angle: number, y = 4.55) => {
      const at = (d: number, h: number) =>
        v(x + d * Math.sin(angle), h, z + d * Math.cos(angle));
      const end = at(0.36, y);
      beam(room, iron, at(-0.02, y - 0.22), end, 0.078, 0.078);
      mesh(
        room,
        new T.CylinderGeometry(0.24, 0.103, 0.15, 10),
        gilt,
        end.x,
        y + 0.02,
        end.z,
      );
      for (const i of [-1, 0, 1])
        candle(
          end.x + i * 0.113 * Math.cos(angle),
          y + 0.095,
          end.z - i * 0.113 * Math.sin(angle),
          i ? 0.16 : 0.26,
        );
    };
    arch(7.45, -26, false, true);
    arch(7.65, -45.7, false, true);
    for (const [x, z] of [
      [11.7, -26],
      [11, -45.7],
      [15.9, -45.7],
    ])
      arch(x, z, false);
    for (const z of [-42.75, -38.7, -34.7]) arch(19, z, true);
    for (const x of [9.44, 12.77]) sconce(x, -24, Math.PI);
    for (const x of [9.53, 13.15, 16.33]) sconce(x, -43.7, Math.PI);
    for (const z of [-36.5, -40.84]) sconce(17, z, half);
    const lancet = (x: number, z: number, orientation: number) => {
      const dx = Math.sin(orientation),
        dz = Math.cos(orientation);
      const glassPane = mesh(
        room,
        new T.PlaneGeometry(1.3, 3.6),
        window,
        x + dx * 0.045,
        4.86,
        z + dz * 0.045,
      );
      glassPane.rotation.y = orientation;
      box(room, stone, x, 3, z, 1.59, 0.131, 0.04).rotation.y = orientation;
      const column = mesh(
        room,
        new T.PlaneGeometry(2.83, 5.01),
        ray,
        x + dx * 1.61,
        4.56,
        z + dz * 1.61,
      );
      column.rotation.order = "YXZ";
      column.rotation.y = orientation;
      column.rotation.x = -0.72;
    };
    for (const x of [9.61, 12.81]) lancet(x, -28, 0);
    for (const x of [9.44, 13.45, 17.41, 19.36]) lancet(x, -47.7, 0);
    for (const z of [-36.47, -40.84]) lancet(21, z, -half);
    mesh(
      room,
      new T.PlaneGeometry(1.16, 2.66, 5, 8),
      banner,
      20.915,
      5.67,
      -45.8,
    ).rotation.y = -half;
    box(room, gilt, 20.904, 7, -45.8, 0.12, 0.08, 1.54);
    for (const z of [-46.29, -45.31])
      box(room, iron, 20.965, 7, z, 0.14, 0.062, 0.07);
    const dust = new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0.46,
      side: T.DoubleSide,
      depthWrite: false,
      emissive: 0xffdfad,
    });
    wind(
      dust,
      "transformed.x+=.16*sin(position.z+wingClock*.81);transformed.y+=.24*sin(position.x*1.78+wingClock*.55);",
    );
    for (let i = 0; i < 87; i++) {
      const n = ((i * 17) % 89) / 89;
      mesh(
        room,
        new T.PlaneGeometry(0.019, 0.024),
        dust,
        i % 3 === 0 ? 19 + n * 3 - 1.5 : 8 + n * (i % 3 === 1 ? 5.67 : 12.68),
        2.71 + ((i * 19) % 41) * 0.089,
        i % 3 === 0
          ? -43 + ((i * 23) % 89) * 0.095
          : (i % 3 === 1 ? -27.7 : -47.4) + ((i * 47) % 89) * 0.037,
      ).rotation.y = -0.83;
    }
    // A velvet rest on the eastern table holds a key with scissor bows.
    const x = 20.28,
      z = -45.8;
    box(room, wood, x, 3.286, z, 0.91, 0.114, 1.51);
    box(room, iron, x, 3.21, z, 0.845, 0.074, 1.448);
    for (const side of sides) {
      for (const leg of sides) {
        const a = x + side * 0.35,
          b = z + leg * 0.642;
        box(room, wood, a, 2.79, b, 0.139, 0.78, 0.139);
        for (const y of [2.51, 3.09])
          box(room, gilt, a, y, b, 0.15, 0.046, 0.15);
      }
      candle(x, 3.343, z + side * 0.615, 0.184);
    }
    box(room, silk, x, 3.35, z, 0.674, 0.017, 0.879);
    box(room, iron, x + 0.126, 3.504, z, 0.088, 0.293, 0.62);
    box(room, gilt, x + 0.02, 3.56, z, 0.074, 0.407, 0.81).rotation.z = -0.42;
    box(room, iron, x + 0.009, 3.565, z, 0.066, 0.359, 0.765).rotation.z =
      -0.42;
    this.key.position.set(x - 0.039, 3.587, z);
    this.key.rotation.order = "YZX";
    this.key.rotation.y = -half;
    this.key.rotation.x = -0.42;
    const gold = new T.MeshStandardMaterial({
      color: 0xffdf97,
      emissive: 0xf6a039,
      emissiveIntensity: 0.87,
      roughness: 0.37,
      metalness: 0.6,
    });
    for (const s of sides) {
      mesh(
        this.key,
        new T.TorusGeometry(0.081, 0.018, 6, 20),
        gold,
        -0.184,
        s * 0.092,
        0,
      );
      beam(
        this.key,
        gold,
        v(-0.117, s * 0.054, 0),
        v(0.05, 0, 0),
        0.026,
        0.025,
      );
    }
    box(this.key, gold, 0.171, 0, 0, 0.346, 0.038, 0.036);
    for (const i of [0.211, 0.271, 0.33])
      box(
        this.key,
        gold,
        i,
        -0.038,
        0,
        0.034,
        i === 0.271 ? 0.062 : 0.11,
        0.026,
      );
    mesh(this.key, new T.OctahedronGeometry(0.049), gold, 0.03, 0, 0.012);
    for (const s of sides) {
      const tail = mesh(
        this.key,
        new T.PlaneGeometry(0.054, 0.253, 1, 5),
        silk,
        -0.265 + s * 0.045,
        -0.084,
        0.034,
      );
      tail.rotation.z = s * 0.48;
    }
    mesh(this.key, new T.PlaneGeometry(1.1, 0.51), this.halo, 0, 0, -0.035);
    batch(this.key);
    batch(room);
    room.add(this.key);
  }
  update(timeSeconds: number, hasKey: boolean) {
    this.clock.value = timeSeconds;
    this.halo.opacity =
      0.17 +
      0.031 * Math.sin(timeSeconds * 7) +
      0.021 * Math.sin(timeSeconds * 13);
    this.key.visible = !hasKey;
  }
}
