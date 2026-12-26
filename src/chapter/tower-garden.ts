import * as T from "three";
import { environmentTexture } from "../environment-materials.ts";
import { box, mesh, batch, turn, beam, v, type Mat } from "./scenery-mesh.ts";
import { GARDEN, YEW, RELIEF, SPRING } from "./tower.ts";
import type { ForestChapter } from "./forest.ts";

const tau = Math.PI * 2;
const { sin, cos } = Math;
const sides = [-1, 1];
type Knot = [number, number, number, number];

function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const image = document.createElement("canvas");
  image.width = w;
  image.height = h;
  draw(image.getContext("2d")!);
  const texture = new T.CanvasTexture(image);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  return texture;
}
function etched(c: CanvasRenderingContext2D) {
  c.fillStyle = "#333937";
  c.fillRect(0, 0, 320, 318);
  for (let i = 0; i < 5800; i++) {
    c.fillStyle = i % 3 ? "#928b7356" : "#181c1a8c";
    c.fillRect(
      (i * i * 73 + 107 * i) % 319,
      (13 * i + Math.floor(i / 111) * 71) % 317,
      (i % 9) + 1,
      2,
    );
  }
  c.strokeStyle = "#c1a575";
  c.lineWidth = 3;
  c.strokeRect(5, 5, 310, 308);
  c.strokeRect(14, 14, 292, 290);
  c.lineWidth = 2;
  for (let i = 0; i <= 16; i++) {
    c.fillStyle = i % 2 ? "#b5ab8e" : "#997b53";
    c.fillRect(30 + 16 * i, 27, 5, 5);
    c.fillRect(30 + 16 * i, 286, 5, 5);
  }
  c.textAlign = "center";
  c.font = '61px "Ebbe Black", serif';
  for (const [x, roman] of [
    [90, "VI"],
    [230, "XII"],
  ] as const) {
    c.fillStyle = "#1a2526";
    c.beginPath();
    c.arc(x, 124, 62, 0, tau);
    c.fill();
    c.stroke();
    c.fillText(roman, x, 265);
    c.fillStyle = "#ffe5aa";
    c.fillText(roman, x, 261);
    if (roman === "VI") {
      c.beginPath();
      c.arc(x, 124, 25, 0, tau);
      c.fill();
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 12;
        c.beginPath();
        c.moveTo(x + 31 * sin(a - 0.12), 124 + 31 * cos(a - 0.12));
        c.lineTo(
          x + (j % 2 ? 42 : 52) * sin(a),
          124 + (j % 2 ? 42 : 52) * cos(a),
        );
        c.lineTo(x + 31 * sin(a + 0.12), 124 + 31 * cos(a + 0.12));
        c.fill();
      }
    } else {
      c.fillStyle = "#cfedff";
      c.beginPath();
      c.arc(x, 124, 43, 0, tau);
      c.fill();
      c.fillStyle = "#1a2526";
      c.beginPath();
      c.arc(x + 19, 115, 37, 0, tau);
      c.fill();
      c.fillStyle = "#cfedff";
      c.fill(
        new Path2D(
          "M249 99L253 116L266 120L253 124L249 140L245 124L232 120L245 116Z",
        ),
      );
    }
  }
}

// Sweep a tapered, furrowed trunk through the authored forks. Each new limb
// begins on the previous centreline so even the finest twigs stay attached.
function bough(parent: T.Group, bark: Mat, knots: Knot[], slices: number) {
  const curve = new T.CatmullRomCurve3(knots.map(([x, y, z]) => v(x, y, z)));
  const count = (knots.length - 1) * (slices > 5 ? 3 : 1);
  const g = new T.TubeGeometry(curve, count, 1, slices);
  const { position, uv } = g.attributes;
  const p = new T.Vector3();
  for (let i = 0; i <= count; i++) {
    const u = i / count,
      center = curve.getPointAt(u);
    const f = curve.getUtoTmapping(u, 0) * (knots.length - 1);
    const k = Math.min(knots.length - 2, Math.floor(f));
    const radius = T.MathUtils.lerp(knots[k][3], knots[k + 1][3], f - k);
    for (let j = 0; j <= slices; j++) {
      const n = i * (slices + 1) + j,
        a = (tau * j) / slices;
      const scale =
        radius * (1 + 0.11 * sin(5 * a + 2 * u) + 0.07 * sin(3 * a + 5 * u));
      p.fromBufferAttribute(position, n).lerp(center, 1 - scale);
      position.setXYZ(n, p.x, p.y, p.z);
      uv.setXY(n, j / slices, u * 2);
    }
  }
  g.computeVertexNormals();
  mesh(parent, g, bark, 0, 0, 0);
}

export class TowerGarden {
  readonly root = new T.Group();
  private seed = 413;
  private clock = { value: 0 };
  private draught = 0;
  private water = new T.Group();
  private sparks = new T.Group();
  private stone = new T.MeshStandardMaterial({
    map: environmentTexture("burial-stone"),
    color: 0xbdb6a2,
    emissive: 0x474846,
    roughness: 0.92,
  });
  private metal = new T.MeshStandardMaterial({
    color: 0x9c6f38,
    emissive: 0x784c23,
    metalness: 0.4,
    roughness: 0.55,
  });
  private dark = new T.MeshStandardMaterial({
    color: 0x49443a,
    emissive: 0x181b1a,
  });
  private wax = new T.MeshStandardMaterial({
    color: 0xf9cb90,
    emissive: 0xa0340b,
  });
  private fire = new T.MeshStandardMaterial({
    emissive: 0xff9a34,
    emissiveIntensity: 3.1,
  });
  private halo = new T.MeshStandardMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    emissive: 0xff720d,
    opacity: 0.61,
    map: paint(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.28, "#ffffff55");
      g.addColorStop(1, "#ffffff00");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    }),
  });
  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  constructor() {
    this.root.position.y = GARDEN;
    this.root.name = "GardenOfAsh";
    this.root.visible = false;
    const at = (p: typeof YEW) => {
      const group = new T.Group();
      group.position.set(p.x, 0, p.z);
      this.root.add(group);
      return group;
    };
    this.animate(
      this.fire,
      `
      transformed.x+=.012*uv.y*sin(position.z*14.+gardenTime*11.);
      transformed.y+=.009*uv.y*cos(position.x*21.+gardenTime*9.);
    `,
    );
    this.ground();
    this.tree(at(YEW));
    this.basin(at(SPRING));
    this.tablet(at(RELIEF));
  }
  private animate(mat: Mat, code: string) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.gardenTime = this.clock;
      shader.vertexShader =
        "uniform float gardenTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n" + code,
        );
    };
    mat.customProgramCacheKey = () => code;
  }
  private ground() {
    const snow = paint(290, 475, (c) => {
      // Ash covers the edge of each course first. Keep broken joints visible
      // along the central path and fade them where the powder drifts.
      for (let y = 0; y < 475; y += 25) {
        const x = y % 50 ? 0 : -20;
        c.fillStyle = "#26292868";
        c.fillRect(0, y, 290, 1);
        c.fillStyle = "#edf7ff85";
        c.fillRect(0, y + 1, 290, 1);
        for (let i = x; i < 290; i += 40) {
          c.fillStyle = "#32383e77";
          c.fillRect(i, y, 1, 25);
          c.fillStyle = "#edf7ff8b";
          c.fillRect(i + 1, y + 1, 1, 24);
        }
      }
      for (let i = 0; i < 1860; i++) {
        const x = this.rand() * 290,
          y = this.rand() * 475;
        const thick =
          (0.12 + 0.75 * Math.pow(Math.abs(x - 145) / 145, 2)) *
          (0.4 + this.rand());
        for (let j = 0; j < 16; j++) {
          c.fillStyle =
            "rgba(200,204,194," + thick * (0.18 + this.rand() * 0.5) + ")";
          c.fillRect(
            x + this.rand() * 19 - 10,
            y + this.rand() * 8 - 4,
            2 + this.rand() * 6,
            1 + this.rand() * 3,
          );
        }
      }
      for (const p of [YEW, SPRING, RELIEF]) {
        const x = 145 + 25 * p.x,
          y = (167.5 + p.z) * 25;
        const shade = c.createRadialGradient(
          x,
          y,
          0,
          x,
          y,
          p === YEW ? 59 : 39,
        );
        shade.addColorStop(0, "#000000fb");
        shade.addColorStop(0.55, "#00000096");
        shade.addColorStop(1, "#00000000");
        c.fillStyle = shade;
        c.fillRect(x - 60, y - 60, 120, 120);
      }
    });
    const dust = new T.MeshStandardMaterial({
      map: snow,
      emissiveMap: snow,
      emissive: 0xd9edf8,
      emissiveIntensity: 0.7,
      transparent: true,
      depthWrite: false,
    });
    mesh(
      this.root,
      new T.PlaneGeometry(11.6, 19),
      dust,
      0,
      0.005,
      -158,
    ).rotation.x = -Math.PI / 2;
    const leaves = new T.Group();
    this.root.add(leaves);
    const velvet = new T.MeshStandardMaterial({
      color: 0x9f4333,
      emissive: 0x872513,
      side: T.DoubleSide,
    });
    for (let i = 0; i < 222; i++) {
      const x = YEW.x + (this.rand() + this.rand() - 1) * 6.5 + 0.7;
      const z = YEW.z + (this.rand() + this.rand() - 1.25) * 8.5;
      if (Math.abs(x) > 5.72 || z < -167.4) continue;
      const petal = mesh(
        leaves,
        new T.PlaneGeometry(
          0.032 + this.rand() * 0.041,
          0.091 + this.rand() * 0.05,
        ),
        velvet,
        x,
        0.012,
        z,
      );
      petal.rotation.set(
        -Math.PI * 0.5 + this.rand() * 0.09,
        0,
        this.rand() * tau,
      );
    }
    const ash = new T.MeshStandardMaterial({
      emissive: 0xecf3e5,
      transparent: true,
      opacity: 0.46,
      side: T.DoubleSide,
      depthWrite: false,
    });
    this.animate(
      ash,
      `
      transformed.y+=6.-mod(gardenTime*.31+uv.x,6.);
      transformed.x+=.45*sin(gardenTime*.86+position.z)+.17*transformed.y;
      transformed.z+=.24*sin(gardenTime*1.1+position.x);
    `,
    );
    const ashProgram = ash.onBeforeCompile;
    ash.onBeforeCompile = (shader, renderer) => {
      ashProgram(shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.a*=smoothstep(1.3,3.8,length(vViewPosition));",
      );
    };
    for (let i = 0; i < 116; i++) {
      const w = 0.011 + this.rand() * 0.024;
      const flake = new T.PlaneGeometry(w, w * 0.61);
      const phase = this.rand() * 6;
      for (let j = 0; j < 4; j++) flake.attributes.uv.setX(j, phase);
      mesh(
        leaves,
        flake,
        ash,
        this.rand() * 9.3 - 5.3,
        0,
        -149 - this.rand() * 18,
      ).rotation.z = tau * this.rand();
    }
    batch(leaves);
  }
  private candle(p: T.Group, x: number, y: number, z: number) {
    const h = 0.085 + this.rand() * 0.21;
    mesh(
      p,
      new T.CylinderGeometry(0.036, 0.043, h, 7),
      this.wax,
      x,
      y + h / 2,
      z,
    );
    mesh(
      p,
      new T.ConeGeometry(0.031, 0.108, 6),
      this.fire,
      x,
      y + h + 0.051,
      z,
    );
    for (const angle of [0, Math.PI / 2])
      mesh(
        p,
        new T.PlaneGeometry(0.7, 0.7),
        this.halo,
        x,
        y + h + 0.059,
        z,
      ).rotation.y = angle;
  }
  private tree(p: T.Group) {
    const { stone, metal, dark } = this;
    const bark = new T.MeshStandardMaterial({
      map: environmentTexture("bark"),
      emissive: 0x1e1713,
      roughness: 1,
      flatShading: true,
    });
    // Candlelight on the bark fades above the gnarled roots.
    bark.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying float vigil;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvigil=1.-smoothstep(.88,2.25,position.y);",
        );
      shader.fragmentShader =
        "varying float vigil;\n" +
        shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(2.94,.76,.14)*vigil;",
        );
    };
    const silk = new T.MeshStandardMaterial({
      color: 0xaa2621,
      emissive: 0x861617,
      side: T.DoubleSide,
    });
    this.animate(
      silk,
      `
       float end=1.-uv.y;
       transformed.x+=end*(.21+.14*sin(3.*gardenTime+position.z*2.+6.*end));
       transformed.z+=end*.088*sin(position.x*3.+4.*gardenTime);
    `,
    );
    const bow = ([x, y, z]: Knot) => {
      mesh(p, new T.SphereGeometry(0.09, 7, 5), silk, x, y, z);
      for (const side of sides) {
        const len = 0.36 + this.rand() * 0.67;
        const strip = mesh(
          p,
          new T.PlaneGeometry(0.064 + this.rand() * 0.058, len, 1, 7),
          silk,
          x + side * 0.053,
          y - len / 2,
          z,
        );
        strip.rotation.y = side * 0.51;
      }
    };
    box(p, dark, 0, 0.11, 0, 2.52, 0.22, 2.52);
    box(p, stone, 0, 0.22, 0, 2.38, 0.11, 2.38);
    box(p, dark, 0, 0.31, 0, 1.98, 0.12, 1.98);
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4;
      for (const d of [-1, -0.5, 0, 0.5]) {
        const x = 1.09 * cos(a) - d * sin(a),
          z = 1.09 * sin(a) + d * cos(a);
        box(p, stone, x, 0.435, z, 0.17, 0.35, 0.17);
        box(p, metal, x, 0.538, z, 0.2, 0.05, 0.2);
      }
      box(
        p,
        stone,
        1.09 * cos(a),
        0.61,
        1.09 * sin(a),
        2.42,
        0.09,
        0.26,
      ).rotation.y = Math.PI / 2 - a;
      for (let j = -5; j <= 5; j++) {
        const d = j * 0.19;
        this.candle(
          p,
          1.09 * cos(a) - d * sin(a),
          0.655,
          1.09 * sin(a) + d * cos(a),
        );
      }
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10;
      bough(
        p,
        bark,
        [
          [0, 1.36, 0, 0.29],
          [0.46 * sin(a), 0.62, 0.46 * cos(a), 0.21],
          [0.72 * sin(a + 0.32), 0.43, 0.72 * cos(a + 0.32), 0.115],
          [0.96 * sin(a), 0.33, 0.96 * cos(a), 0.038],
        ],
        6,
      );
    }
    const limbs: Knot[][] = [
      [
        [0, 0.33, 0, 0.67],
        [-0.16, 1.02, 0.08, 0.51],
        [0.09, 1.78, -0.13, 0.415],
        [-0.29, 2.69, 0.06, 0.33],
        [0.14, 3.54, 0.12, 0.233],
        [-0.08, 4.37, 0.12, 0.16],
        [0.27, 5.08, 0.04, 0.096],
        [0.08, 5.71, -0.25, 0.04],
        [0.39, 6.06, -0.21, 0.002],
      ],
      [
        [0.09, 1.78, -0.13, 0.31],
        [0.73, 2.34, -0.03, 0.22],
        [1.08, 3.17, 0.23, 0.17],
        [2.12, 3.4, 0.15, 0.13],
        [2.86, 3.77, 0.44, 0.088],
        [3.64, 3.68, 0.22, 0.036],
        [4.29, 3.96, 0.21, 0.003],
      ],
      [
        [1.08, 3.17, 0.23, 0.13],
        [1.31, 4.04, 0.04, 0.105],
        [1.76, 4.68, 0.16, 0.054],
        [1.64, 5.36, 0.52, 0.021],
        [1.96, 5.7, 0.6, 0.003],
      ],
      [
        [-0.29, 2.69, 0.06, 0.27],
        [-1.11, 3.18, 0.43, 0.207],
        [-1.75, 3.44, 0.32, 0.13],
        [-2.08, 4.09, 0.61, 0.09],
        [-2.6, 4.39, 0.47, 0.02],
        [-2.74, 4.83, 0.77, 0.002],
      ],
      [
        [-0.08, 4.37, 0.12, 0.117],
        [-0.62, 4.74, 0.26, 0.092],
        [-1.16, 4.68, -0.08, 0.07],
        [-1.33, 5.35, 0.03, 0.046],
        [-1.76, 5.8, -0.25, 0.002],
      ],
      [
        [0.14, 3.54, 0.12, 0.17],
        [0.17, 4.13, 1.11, 0.112],
        [0.58, 4.52, 1.66, 0.074],
        [0.47, 4.71, 2.19, 0.051],
        [1.38, 4.94, 2.86, 0.003],
      ],
      [
        [-0.16, 1.02, 0.08, 0.24],
        [-0.07, 1.94, -0.57, 0.164],
        [-0.25, 2.92, -1.04, 0.121],
        [-0.78, 3.44, -1.91, 0.083],
        [-0.8, 4.07, -2.61, 0.004],
      ],
      [
        [-0.25, 2.92, -1.04, 0.107],
        [0.53, 3.22, -1.49, 0.082],
        [1.06, 3.63, -1.56, 0.058],
        [1.37, 3.86, -2.01, 0.021],
        [1.94, 4.16, -2.16, 0.003],
      ],
      [
        [-0.29, 2.69, 0.06, 0.167],
        [-0.81, 3.19, 0.86, 0.101],
        [-1.41, 3.68, 1.42, 0.083],
        [-1.35, 3.76, 2.27, 0.036],
        [-1.58, 4.17, 2.91, 0.002],
      ],
    ];
    const twig = (origin: Knot, angle: number, length: number, r: number) => {
      let [x, y, z] = origin;
      const knots: Knot[] = [[x, y, z, r]];
      for (let i = 1; i <= 3; i++) {
        x = T.MathUtils.clamp(
          x + length * (0.26 * sin(angle) + 0.25 * this.rand() - 0.125),
          -2.94,
          5,
        );
        y += Math.min(0.33 * length * (this.rand() + 0.1), (6.09 - y) * 0.51);
        z += length * (0.28 * cos(angle) + 0.24 * this.rand() - 0.12);
        knots.push([x, y, z, r * (1 - i * 0.32)]);
      }
      bough(p, bark, knots, 4);
      return knots;
    };
    for (const limb of limbs) {
      bough(p, bark, limb, limb === limbs[0] ? 14 : 8);
      for (const knot of limb.slice(1, -1)) {
        if (knot[1] < 3.15) continue;
        for (const side of sides) {
          const angle = side * (0.4 + this.rand() * 2.38);
          const sprig = twig(knot, angle, 0.65 + this.rand() * 0.8, 0.056);
          twig(sprig[2], angle + side * 1.44, 0.51, 0.025);
          if (this.rand() < 0.23 && sprig[1][1] > 3.89) bow(sprig[1]);
        }
      }
    }
    for (const knot of [
      limbs[1][3],
      limbs[2][2],
      limbs[3][2],
      limbs[5][3],
      limbs[8][3],
    ])
      bow(knot);
    batch(p);
  }
  private basin(p: T.Group) {
    const { stone, metal, dark } = this;
    box(p, dark, 0, 0.037, 0, 1.81, 0.118, 1.81);
    box(p, stone, 0, 0.118, 0, 1.58, 0.075, 1.58);
    turn(
      p,
      stone,
      [
        [0, 0.155],
        [0.62, 0.155],
        [0.62, 0.213],
        [0.43, 0.245],
        [0.32, 0.32],
        [0.225, 0.4],
        [0.256, 0.59],
        [0.341, 0.64],
        [0.422, 0.655],
        [0.46, 0.722],
        [0.543, 0.757],
        [0.66, 0.958],
        [0.696, 1.021],
        [0.69, 1.076],
        [0.58, 1.061],
        [0.51, 0.91],
        [0.32, 0.795],
        [0, 0.79],
      ],
      0,
      0,
      0,
      16,
    );
    for (const [y, r] of [
      [0.252, 0.41],
      [0.616, 0.352],
      [0.752, 0.55],
      [1.062, 0.689],
    ]) {
      mesh(p, new T.TorusGeometry(r, 0.024, 6, 24), metal, 0, y, 0).rotation.x =
        Math.PI / 2;
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * tau;
      // The bowl's flutes meet a band of inset stones under the lip.
      const facet = mesh(
        p,
        new T.OctahedronGeometry(0.046),
        dark,
        0.641 * sin(a + tau / 32),
        0.972,
        0.641 * cos(a + tau / 32),
      );
      facet.scale.y = 1.48;
      facet.rotation.y = a + tau / 32;
      beam(
        p,
        metal,
        v(0.51 * sin(a), 0.737, 0.51 * cos(a)),
        v(0.669 * sin(a), 0.977, 0.669 * cos(a)),
        0.026,
        0.03,
      );
      mesh(
        p,
        new T.OctahedronGeometry(0.042),
        metal,
        0.676 * sin(a),
        0.993,
        0.676 * cos(a),
      );
    }
    for (const x of sides)
      for (const z of sides) this.candle(p, 0.701 * x, 0.156, 0.701 * z);
    for (const i of [0, 1, 2, 3]) {
      const angle = (i * tau) / 4;
      mesh(
        p,
        new T.TorusGeometry(0.098, 0.014, 5, 16),
        metal,
        0.676 * sin(angle),
        0.918,
        0.676 * cos(angle),
      ).rotation.y = angle;
      const stone = mesh(
        p,
        new T.OctahedronGeometry(0.067),
        dark,
        0.689 * sin(angle),
        0.918,
        0.689 * cos(angle),
      );
      stone.scale.y = 1.19;
      stone.rotation.y = angle;
    }
    const surface = new T.MeshStandardMaterial({
      emissive: 0x28b7bf,
      roughness: 0.27,
    });
    surface.onBeforeCompile = (shader) => {
      shader.uniforms.gardenTime = this.clock;
      shader.vertexShader =
        "varying vec2 springXY;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nspringXY=position.xy;",
        );
      shader.fragmentShader =
        "varying vec2 springXY;uniform float gardenTime;\n" +
        shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `
        float rings=sin(77.*length(springXY)-gardenTime*5.);
        float glint=cos(springXY.x*23.+gardenTime+sin(springXY.y*56.-gardenTime*3.));
        totalEmissiveRadiance*=.55+.24*rings+.21*glint;
        totalEmissiveRadiance+=vec3(.39,.73,.68)*smoothstep(1.33,1.97,rings+glint);
      `,
        );
    };
    mesh(
      this.water,
      new T.CircleGeometry(0.581, 32),
      surface,
      0,
      0,
      0,
    ).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const angle = (i * tau) / 4;
      const jewel = mesh(
        p,
        new T.OctahedronGeometry(0.059),
        surface,
        0.709 * sin(angle),
        0.918,
        0.709 * cos(angle),
      );
      jewel.scale.y = 1.11;
      jewel.rotation.y = angle;
    }
    batch(p);
    const sheen = this.halo.clone();
    sheen.emissive.set(0x43f2ea);
    mesh(this.water, new T.PlaneGeometry(1.82, 0.9), sheen, 0, 0.045, 0);
    const sparkle = new T.MeshStandardMaterial({
      emissive: 0xbffff6,
      emissiveIntensity: 2,
    });
    for (let i = 0; i < 25; i++) {
      const a = tau * this.rand(),
        r = 0.46 * this.rand();
      const star = new T.OctahedronGeometry(0.011 + this.rand() * 0.013);
      const x = r * sin(a),
        z = r * cos(a);
      for (let j = 0; j < star.attributes.uv.count; j++)
        star.attributes.uv.setXY(j, x, z);
      mesh(this.sparks, star, sparkle, x, 0, z);
    }
    // UV records the centre of each glint, keeping the whole group in one draw.
    this.animate(
      sparkle,
      `
      vec3 center=vec3(uv.x,0.,uv.y);
      float height=fract(gardenTime*.67+dot(uv,vec2(4.67,1.31)));
      transformed=(position-center)*sin(3.141593*height)+center;
      transformed.y+=.49*height;
    `,
    );
    batch(this.sparks);
    this.water.add(this.sparks);
    this.water.position.y = 1.047;
    p.add(this.water);
  }
  private tablet(p: T.Group) {
    const { stone, metal, dark } = this;
    box(p, dark, 0, 0.085, 0, 1.79, 0.17, 0.825);
    box(p, stone, 0, 0.236, 0, 1.67, 0.132, 0.732);
    box(p, stone, 0, 0.984, -0.054, 1.396, 1.37, 0.437);
    mesh(
      p,
      new T.CylinderGeometry(0.701, 0.701, 0.37, 24),
      stone,
      0,
      1.641,
      -0.054,
    ).rotation.x = Math.PI / 2;
    mesh(
      p,
      new T.TorusGeometry(0.663, 0.048, 6, 18, Math.PI),
      metal,
      0,
      1.641,
      0.121,
    );
    for (const side of sides) {
      const x = side * 0.704;
      mesh(
        p,
        new T.CylinderGeometry(0.086, 0.098, 1.37, 10),
        dark,
        x,
        0.985,
        0.124,
      );
      for (const y of [0.376, 1.62])
        box(p, metal, x, y, 0.124, 0.235, 0.104, 0.253);
      this.candle(p, x, 0.302, 0.285);
      this.candle(p, side * 0.56, 0.302, 0.285);
      beam(
        p,
        metal,
        v(0, 2.127, 0.163),
        v(side * 0.318, 1.839, 0.163),
        0.045,
        0.04,
      );
    }
    for (const x of [-0.218, 0, 0.218]) {
      const h = x ? 0.131 : 0.213;
      box(p, metal, x, 1.749 + h * 0.5, 0.147, 0.031, h, 0.041);
    }
    box(p, dark, 0, 1.096, 0.166, 1.247, 1.22, 0.061);
    const plaque = paint(320, 318, etched);
    mesh(
      p,
      new T.PlaneGeometry(1.189, 1.17),
      new T.MeshStandardMaterial({
        map: plaque,
        emissiveMap: plaque,
        emissive: 0xe6d7bb,
      }),
      0,
      1.104,
      0.198,
    );
    batch(p);
  }
  update(dt: number, game: ForestChapter) {
    this.root.visible = game.player.z < -128 && game.player.z > -191;
    if (!this.root.visible) return;
    const time = (this.clock.value += dt);
    this.halo.opacity = 0.215 + 0.018 * sin(7 * time) + 0.012 * sin(17 * time);
    this.draught = game.tower.drank ? Math.min(1.64, this.draught + dt) : 0;
    this.water.visible = this.draught < 1.64;
    if (!this.water.visible) return;
    const level = 1 - T.MathUtils.smoothstep(this.draught, 0.58, 1.64);
    this.water.position.y = 0.79 + 0.257 * level;
    this.water.scale.set(Math.sqrt(level), level, Math.sqrt(level));
    this.sparks.rotation.y = time * 0.47;
  }
}
