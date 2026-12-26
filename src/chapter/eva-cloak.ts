import * as T from "three";
import { batch, beam, mesh, turn, v } from "./scenery-mesh.ts";
import { ROOF } from "./tower.ts";

const { sin, cos, PI } = Math;
const { smoothstep: ease } = T.MathUtils;
const sides = [-1, 1];
const neck = 2.946;

function metal(color: number, emissive: number) {
  return new T.MeshStandardMaterial({
    color,
    emissive,
    roughness: 0.43,
    metalness: 0.48,
    flatShading: true,
    side: T.DoubleSide,
  });
}

// Cut the nap, borders and embroidery from the same pattern so every stitch
// follows the folds, including the gold lettering across the lower back.
function brocade(yoke: boolean) {
  const tile = document.createElement("canvas");
  tile.width = 384;
  tile.height = 640;
  const c = tile.getContext("2d")!;
  const pile = c.createLinearGradient(0, 0, 384, 0);
  for (let k = 0; k <= 24; k++) {
    const dark = yoke || k < 3 || k > 21;
    pile.addColorStop(
      k / 24,
      (dark
        ? ["#111020", "#1d1621", "#423142", "#302339"]
        : ["#511224", "#87172d", "#c32b3c", "#801629"])[k % 4],
    );
  }
  c.fillStyle = pile;
  c.fillRect(0, 0, 384, 640);
  c.save();
  c.translate(192, 0);
  for (const s of sides) {
    c.save();
    c.scale(s, 1);
    c.strokeStyle = "#f2bc62";
    for (const x of [140, 149, 181]) {
      c.lineWidth = x === 149 ? 5 : 3;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 640);
      c.stroke();
    }
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#cf7044" : "#f5cc7a";
      c.save();
      c.translate(166, i * 40 + 15);
      c.rotate(PI / 4);
      c.fillRect(-6, -6, 12, 12);
      c.restore();
    }
    if (!yoke) {
      // Thorn boughs and the negative space between two outstretched wings.
      c.lineWidth = 4;
      c.strokeStyle = "#cc8a52";
      c.stroke(
        new Path2D(
          "M0 395 Q38 305 116 262 Q107 308 76 331 Q89 329 100 324 Q79 365 0 395 M0 494 Q56 520 126 486 Q93 554 0 590",
        ),
      );
      c.fillStyle = "#dea758";
      for (let j = 0; j < 6; j++) {
        c.save();
        c.translate(15 + j * 15, 382 - j * 14);
        c.rotate(-0.53);
        c.fill(new Path2D("M0 0 Q20 -4 33 -17 Q23 3 0 0"));
        c.restore();
      }
    } else {
      c.strokeStyle = "#bc8446";
      for (let i = 0; i < 5; i++) {
        c.lineWidth = i % 2 ? 7 : 3;
        c.beginPath();
        c.moveTo(0, 560 - i * 41);
        c.quadraticCurveTo(84, 446 - i * 38, 140, 111 - i * 14);
        c.stroke();
      }
    }
    c.restore();
  }
  c.restore();
  c.lineWidth = 6;
  c.strokeStyle = "#e0b364";
  c.strokeRect(4, 8, 376, 621);
  if (!yoke) {
    c.fillStyle = "#411225";
    c.fillRect(66, 400, 252, 95);
    c.lineWidth = 3;
    c.strokeRect(66, 400, 252, 95);
    c.font = '78px "Ebbe Black",serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffe395";
    c.fillText("new0", 192, 446, 229);
    c.fill(new Path2D("M192 515 L209 539 L192 570 L175 539Z"));
  }
  c.globalAlpha = 0.095;
  c.fillStyle = "#ffcc91";
  for (let y = 0; y < 640; y += 3) c.fillRect(0, y, 384, 1);
  const texture = new T.CanvasTexture(tile);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  return texture;
}

// The mantle is held at the throat. The unsupported train moves later than
// the shoulders. The shorter black capelet has its own moving scalloped hem.
function cloth(
  yoke: boolean,
  clock: T.Uniform<number>,
  length: T.Uniform<number>,
) {
  const g = new T.PlaneGeometry(1, 1, 44, 32);
  const { uv, position } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = uv.getX(i) * 2 - 1,
      a = Math.abs(x),
      d = 1 - uv.getY(i);
    const shoulder = ease(d, 0, yoke ? 0.46 : 0.193);
    const width = yoke
      ? 0.171 + 0.276 * shoulder + 0.016 * d
      : 0.175 + 0.216 * shoulder + 0.256 * d * d;
    const wave = sin(x * PI * 5 + 0.68 * d) * (0.011 + 0.053 * d);
    const hem = yoke
      ? 0.633 - 0.204 * a + 0.052 * sin(11 * a)
      : 1.816 + (0.117 * cos(5.3 * x) + 0.105 * x) * ease(d, 0.79, 1);
    position.setXYZ(
      i,
      x * width,
      neck - hem * d - 0.095 * a * a + (yoke ? 0.084 : 0),
      (0.234 + wave) * Math.sqrt(1 - 0.98 * x * x) +
        0.089 * sin(d * PI) -
        0.044 * d * d +
        (yoke ? 0.108 : 0),
    );
  }
  g.computeVertexNormals();
  const map = brocade(yoke);
  const m = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xd9b9ae,
    emissiveIntensity: 0.71,
    roughness: 0.93,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { cloakClock: clock, stitched: length });
    shader.vertexShader =
      "uniform float cloakClock;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float freeHem=clamp((2.83-position.y)*.54,0.,1.);
      // The stiffer embroidered band dampens small creases across the train.
      float softness=1.-.55*exp(-48.*pow(abs(freeHem-.615),2.));
      float gust=cloakClock*3.4 - freeHem*5.7 + position.x*(2.78+softness*.65);
      transformed.x+=freeHem*freeHem*(.415+.19*sin(gust*.7));
      transformed.z+=freeHem*(.164*sin(gust)+.042*softness*cos(gust*2.7));
      transformed.z=max(transformed.z,.102-.51*abs(transformed.x));
      transformed.y+=freeHem*freeHem*(.131+.084*sin(gust+1.) + .135*position.x);
    `,
      );
    shader.fragmentShader =
      "uniform float stitched;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float seam=stitched+vMapUv.y-1.+.024*sin(vMapUv.x*51.);
      if(seam<0.) discard;
      diffuseColor.rgb+=vec3(3.2,1.35,.34)*(1.-smoothstep(0.,.033,seam));
    `,
      );
  };
  return new T.Mesh(g, m);
}

// Continuous strips connect the winged stitches to the clasp. No transparent
// billboards, and no new buffers are allocated as the birds rise.
const birds = 7,
  knots = 30;
class FlyingThread {
  private stride = knots * 2 + 10;
  private points = new T.BufferAttribute(
    new Float32Array(this.stride * birds * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  private geometry = new T.BufferGeometry();
  readonly mesh = new T.Mesh(
    this.geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  constructor() {
    const indices: number[] = [],
      colors: number[] = [];
    for (let i = 0; i < birds; i++) {
      const n = i * this.stride;
      for (let j = 0; j < knots; j++) {
        const a = n + 2 * j;
        if (j > 0) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
        colors.push(1, 0.012, 0.004, 0.73, 0.01, 0.004);
      }
      const m = n + 2 * knots;
      for (let j = 0; j < 10; j++)
        colors.push(1, j === 1 || j === 5 || j === 9 ? 0.65 : 0.053, 0.015);
      for (const j of [m + 2, m + 6])
        indices.push(
          m,
          j,
          j + 1,
          m,
          j + 1,
          j + 2,
          m,
          j + 2,
          m + 1,
          j + 1,
          j + 3,
          j + 2,
        );
    }
    this.geometry.setAttribute("position", this.points);
    this.geometry.setAttribute(
      "color",
      new T.Float32BufferAttribute(colors, 3),
    );
    this.geometry.setIndex(indices);
    this.mesh.frustumCulled = false;
  }
  update(time: number, t: number) {
    this.mesh.visible = t > 0.441 && t < 1.46;
    if (!this.mesh.visible) return;
    for (let i = 0; i < birds; i++) {
      const start = 0.44 + i * 0.067;
      const travel = T.MathUtils.clamp((t - start) / 0.57, 0, 1);
      const n = i * this.stride,
        phase = i * 3.883;
      const lift = ease(travel, 0, 0.19) * (1 - ease(travel, 0.76, 1));
      let x = 0,
        y = 0,
        z = 0;
      for (let j = 0; j < knots; j++) {
        const u = j / (knots - 1);
        const q = travel * u + ease(travel, 0.53, 0.92) * (1 - u) * travel;
        const arc = q * 6.28 + phase;
        x = q * (2.61 + 1.26 * sin(phase)) + 0.57 * sin(arc) * sin(q * PI);
        y =
          2.72 +
          q * (2.91 + 1.54 * cos(phase)) +
          0.41 * sin(arc * 1.6 + time * 2.4) * sin(q * PI);
        z = 0.46 - 6.83 * q * q + sin(arc) * q;
        const r = 0.012 * (1 - 0.46 * u) * lift;
        this.points.setXYZ(n + j * 2, x - r, y + r, z);
        this.points.setXYZ(n + j * 2 + 1, x + r, y - r, z);
      }
      const m = n + 2 * knots,
        w = 0.204 * lift,
        beat = sin(11.9 * time + phase);
      this.points.setXYZ(m, x, y - 0.41 * w, z);
      this.points.setXYZ(m + 1, x + 0.24 * w, y + 0.49 * w, z - 0.09);
      for (const s of sides) {
        const a = s === 1 ? m + 2 : m + 6;
        this.points.setXYZ(a, x + s * 0.47 * w, y - 0.019 * w, z);
        this.points.setXYZ(
          a + 1,
          x + s * w,
          y + (0.38 + beat * 0.64) * w,
          z + 0.05,
        );
        this.points.setXYZ(
          a + 2,
          x + s * 0.41 * w,
          y + (0.58 + beat * 0.38) * w,
          z - 0.04,
        );
        this.points.setXYZ(
          a + 3,
          x + s * 1.11 * w,
          y + (0.94 + beat * 0.65) * w,
          z - 0.13,
        );
      }
    }
    this.points.needsUpdate = true;
  }
}

export class EvaCloak {
  readonly root = new T.Group();
  private clock = new T.Uniform(0);
  private woven = new T.Uniform(0);
  private flock = new FlyingThread();
  private clasp = new T.Group();
  private ruby = metal(0xff3522, 0xff3c16);
  private flight = 0;
  private lastTime = 0;
  constructor() {
    const { root, clasp } = this;
    root.position.set(-4.044, ROOF, -215.669);
    const stand = new T.Group();
    root.add(stand);
    const gold = metal(0xffda8c, 0xcc8638),
      brass = metal(0x875a3a, 0x62381e),
      ebony = metal(0x392631, 0x1b141d);
    turn(
      stand,
      brass,
      [
        [0.292, 0],
        [0.292, 0.124],
        [0.14, 0.18],
        [0.072, 0.39],
        [0.043, 2.52],
        [0.112, 2.62],
        [0.065, 2.9],
        [0.071, 3.027],
        [0.045, 3.113],
        [0, 3.155],
      ],
      0,
      0,
      -0.055,
      12,
    );
    for (const y of [1.046, 1.231, 2.447, 3.029])
      mesh(
        stand,
        new T.CylinderGeometry(0.076, 0.076, 0.047, 12),
        gold,
        0,
        y,
        -0.055,
      );
    mesh(
      stand,
      new T.OctahedronGeometry(0.088),
      gold,
      0,
      3.156,
      -0.055,
    ).scale.y = 1.5;
    for (const s of sides) {
      beam(
        stand,
        brass,
        v(0, 2.95, -0.055),
        v(s * 0.386, 2.741, -0.055),
        0.104,
        0.104,
      );
      beam(
        stand,
        brass,
        v(s * 0.386, 2.741, -0.055),
        v(0, 2.56, -0.055),
        0.064,
        0.074,
      );
    }
    // A fan of upright collar points leaves the centre visibly empty.
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.346;
      const base = v(0.167 * sin(a), 2.88, -0.123 * cos(a));
      const tip = v(
        0.257 * sin(a),
        3.181 - 0.098 * Math.abs(a),
        -0.197 * cos(a),
      );
      beam(stand, ebony, base, tip, 0.084, 0.085);
      mesh(
        stand,
        new T.OctahedronGeometry(0.021),
        gold,
        tip.x,
        tip.y + 0.012,
        tip.z,
      );
    }
    batch(stand);
    clasp.position.set(0, 2.752, 0.46);
    for (const side of sides) {
      for (const h of [-1, 1]) {
        const outline = new T.Shape();
        outline.moveTo(0, 0);
        outline.quadraticCurveTo(0.054, 0.092, 0.174, 0.133);
        outline.quadraticCurveTo(0.114, 0.077, 0.151, 0.039);
        outline.quadraticCurveTo(0.106, 0.005, 0, 0);
        const wing = mesh(
          clasp,
          new T.ExtrudeGeometry(outline, {
            depth: 0.014,
            bevelSegments: 1,
            bevelSize: 0.004,
            bevelThickness: 0.004,
          }),
          gold,
          0,
          0,
          0,
        );
        wing.scale.set(side * (h === 1 ? 1 : 0.73), h, 1);
        mesh(
          clasp,
          new T.OctahedronGeometry(0.026),
          ebony,
          side * (h === 1 ? 0.107 : 0.072),
          0.058 * h,
          0.015,
        );
      }
      beam(
        clasp,
        gold,
        v(0, 0.015, 0.02),
        v(side * 0.039, 0.109, 0.03),
        0.009,
        0.009,
      );
    }
    mesh(
      clasp,
      new T.OctahedronGeometry(0.049),
      this.ruby,
      0,
      0,
      0.027,
    ).scale.y = 1.52;
    batch(clasp);
    root.add(
      clasp,
      this.flock.mesh,
      cloth(false, this.clock, this.woven),
      cloth(true, this.clock, this.woven),
    );
  }
  update(time: number, progress: number) {
    this.clock.value = time;
    this.woven.value = 1.084 * ease(progress, 0.568, 0.974);
    this.clasp.scale.setScalar(ease(progress, 0.62, 0.792));
    this.ruby.emissiveIntensity = 1.4 + 0.43 * sin(time * 4.3);
    this.flight =
      progress < 1
        ? progress
        : Math.max(1, this.flight + Math.max(0, time - this.lastTime) / 7.5);
    this.lastTime = time;
    this.flock.update(time, this.flight);
  }
}
