import * as T from "three";
import { environmentTexture } from "../environment-materials.ts";
import { PORTALS } from "./tower.ts";
import { FLOOD_SECONDS, OUTFALL, sluiceState } from "./archive.ts";
import { ARCHIVE_PIERS } from "./archive-layout.ts";
import { box, mesh, batch, beam, v, type Mat } from "./scenery-mesh.ts";
import type { ForestChapter } from "./forest.ts";

const tau = Math.PI * 2;
const ROSE_Y = 8.92;
// The tower's bridge ends at z=-133. Its rails must run into the wall,
// never end flush with the face of the masonry.
const FACADE = 0.065;
const ROSE_Z = -132.813;

function paint(
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const tile = document.createElement("canvas");
  tile.width = width;
  tile.height = height;
  draw(tile.getContext("2d")!);
  const texture = new T.CanvasTexture(tile);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  return texture;
}

// Leaded glass, with twelve lancets and a teardrop at the heart of the rose.
function rose(c: CanvasRenderingContext2D) {
  c.translate(192, 192);
  c.fillStyle = "#18252e";
  c.beginPath();
  c.arc(0, 0, 192, 0, tau);
  c.fill();
  c.strokeStyle = "#15262d";
  function ring(rad: number, color: string, w = 5) {
    c.fillStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, rad, 0, tau);
    c.fill();
    c.stroke();
  }
  ring(190, "#48818e");
  ring(178, "#ffdea2");
  ring(168, "#20313c");
  for (let i = 0; i < 36; i++) {
    c.rotate(tau / 36);
    c.save();
    c.translate(0, -178);
    ring(7, i % 3 ? "#ae5729" : "#f1ffff", 3);
    c.restore();
  }
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12);
    c.lineWidth = 4;
    c.fillStyle = i % 2 ? "#7fcbd5" : "#aaede8";
    const petal = new Path2D("M0 -162 Q-54 -104 0 -41 Q54 -104 0 -162Z");
    c.fill(petal);
    c.stroke(petal);
    c.save();
    c.translate(0, -126);
    ring(15, "#fece75", 3);
    ring(7, "#fffada", 2);
    c.restore();
    c.stroke(new Path2D("M0 -142V-43 M-22 -100H22 M-14 -73H14"));
    c.rotate(tau / 24);
    c.save();
    c.translate(0, -144);
    ring(15, "#7eb9cb", 4);
    ring(8, "#e1fff0", 2);
    c.restore();
    c.fillStyle = "#eca958";
    c.fill(new Path2D("M0 -121L-8 -90L0 -58L8 -90Z"));
    c.rotate(-tau / 24);
  }
  ring(55, "#8e4229");
  ring(46, "#ffdb85", 3);
  ring(39, "#1f5567", 3);
  c.fillStyle = "#fff9d1";
  c.fill(
    new Path2D("M0 -31C-4 -21 -19 -7 -19 7A19 19 0 0 0 19 7C19 -7 4 -21 0 -31"),
  );
}

function stacks(c: CanvasRenderingContext2D) {
  let seed = 73;
  const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  const hides = [
    "#6c4a31",
    "#77563f",
    "#413d34",
    "#844a39",
    "#725331",
    "#32403e",
    "#937250",
  ];
  c.fillStyle = "#16171a";
  c.fillRect(0, 0, 256, 256);
  for (let y = 42; y <= 256; y += 43) {
    for (let x = 1; x < 247;) {
      const w = 4 + Math.floor(rand() * 7),
        h = 19 + Math.floor(rand() * 18);
      if (rand() > 0.12) {
        c.fillStyle = hides[Math.floor(rand() * hides.length)];
        c.fillRect(x, y - h, w, h);
        c.fillStyle = "#f8c27180";
        for (const dy of [4, 7, h - 3]) c.fillRect(x, y - h + dy, w, 1);
        c.fillStyle = "#15151166";
        c.fillRect(x, y - h, 2, h);
      }
      x += w + 1;
    }
    c.fillStyle = "#463125";
    c.fillRect(0, y - 3, 256, 4);
    c.fillStyle = "#a28966";
    c.fillRect(0, y - 3, 256, 1);
  }
}

// Bake pavers, candle pools, arch shadows and the window's projection into
// a single floor texture. Its coordinates run from the apse to the threshold.
function paving(c: CanvasRenderingContext2D) {
  const w = 384,
    h = 1440;
  let seed = 9;
  const rand = () => (seed = (Math.imul(69069, seed) + 1) >>> 0) / 4294967296;
  c.fillStyle = "#172226";
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 24) {
    for (let x = y % 48 ? -24 : 0; x < w; x += 48) {
      const b = 54 + Math.floor(rand() * 24);
      c.fillStyle = `rgb(${b - 7},${b},${b + 1})`;
      c.fillRect(x + 1, y + 1, 47, 23);
      c.fillStyle = "#bdcebc66";
      c.fillRect(x + 1, y + 1, 47, 1);
      for (let p = 0; p < 46; p++) {
        c.fillStyle = p % 2 ? "#0c131526" : "#d7e4ba1e";
        c.fillRect(x + rand() * 43, y + rand() * 23, 1 + rand() * 4, 1);
      }
    }
  }
  for (const x of [36, 348]) {
    c.fillStyle = "#191f23";
    c.fillRect(x - 9, 0, 18, h);
    c.fillStyle = "#a18b60";
    for (const dx of [-8, 7]) c.fillRect(x + dx, 0, 1, h);
    for (let y = 0; y < h; y += 24) {
      c.beginPath();
      c.moveTo(x, y - 8);
      c.lineTo(x + 4, y);
      c.lineTo(x, y + 8);
      c.lineTo(x - 4, y);
      c.fill();
    }
  }
  for (const z of ARCHIVE_PIERS) {
    if (z === -113) continue;
    const y = (z + 133) * 48;
    for (const x of [0, w]) {
      const light = c.createRadialGradient(x, y, 0, x, y, 124);
      light.addColorStop(0, "#ff982199");
      light.addColorStop(0.4, "#ce5d143c");
      light.addColorStop(1, "#da711100");
      c.fillStyle = light;
      c.fillRect(x - 124, y - 124, 248, 248);
    }
  }
  c.save();
  c.globalAlpha = 0.22;
  c.globalCompositeOperation = "screen";
  c.translate(w / 2, 408);
  c.scale(0.94, 1.66);
  c.beginPath();
  c.arc(0, 0, 192, 0, tau);
  c.clip();
  c.translate(-192, -192);
  rose(c);
  c.restore();
}

function glowing(map: T.Texture, intensity: number) {
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: intensity,
    roughness: 1,
  });
}

function spill() {
  const map = paint(64, 64, (c) => {
    const radial = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    radial.addColorStop(0, "#ffffff");
    radial.addColorStop(0.17, "#ffffff82");
    radial.addColorStop(0.42, "#ffffff26");
    radial.addColorStop(1, "#ffffff00");
    c.fillStyle = radial;
    c.fillRect(0, 0, 64, 64);
  });
  return new T.MeshStandardMaterial({
    map,
    emissive: 0xff7c1d,
    transparent: true,
    opacity: 0.85,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
}

function pennant() {
  const map = paint(80, 224, (c) => {
    c.fillStyle = "#822f23";
    c.fill(new Path2D("M0 0H80V188L40 224L0 188Z"));
    c.strokeStyle = "#daa95a";
    c.lineWidth = 3;
    c.stroke(
      new Path2D("M4 0V185L40 216L76 185V0 M4 174H76 M4 164H76 M4 12H76"),
    );
    c.fillStyle = "#ffce78";
    c.fill(
      new Path2D(
        "M40 43C33 62 22 75 22 86A18 18 0 0 0 58 86C58 75 47 62 40 43",
      ),
    );
    c.lineWidth = 4;
    c.stroke(
      new Path2D("M13 120Q25 108 40 120T67 120 M13 133Q25 121 40 133T67 133"),
    );
    for (let x = 0; x < 80; x++) {
      c.fillStyle = "rgba(20,0,0," + (0.17 + 0.14 * Math.sin(x * 0.31)) + ")";
      c.fillRect(x, 0, 1, 224);
    }
  });
  const mat = glowing(map, 0.32);
  mat.side = T.DoubleSide;
  mat.alphaTest = 0.5;
  return mat;
}

// Grate set flush into the causeway. You can see through the bars to the
// vanes and down the lined shaft, even once the water has run off.
function outfall(hall: T.Group, bronze: Mat, iron: Mat) {
  const { x, z, radius } = OUTFALL;
  const collar = glowing(
    paint(256, 256, (c) => {
      c.translate(128, 128);
      c.fillStyle = "#664429";
      c.fillRect(-128, -128, 256, 256);
      for (const [r, col, w] of [
        [125, "#ebb768", 3],
        [120, "#291912", 3],
        [101, "#291912", 5],
        [97, "#ecc277", 2],
      ] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(0, 0, r, 0, tau);
        c.stroke();
      }
      for (let i = 0; i < 16; i++) {
        c.rotate(tau / 16);
        c.fillStyle = "#f1ca7b";
        c.fill(new Path2D("M-12 -110L0 -116L12 -110L0 -105Z"));
        c.fillStyle = "#48261b";
        c.fill(new Path2D("M-6 -110L0 -113L6 -110L0 -108Z"));
      }
    }),
    0.94,
  );
  mesh(
    hall,
    new T.RingGeometry(0.9, radius, 64),
    collar,
    x,
    2.403,
    z,
  ).rotation.x = -Math.PI / 2;
  const shaft = new T.CylinderGeometry(0.935, 0.935, 1.08, 64, 1, true);
  shaft.scale(-1, 1, 1);
  mesh(hall, shaft, iron, x, 1.883, z);
  mesh(
    hall,
    new T.CircleGeometry(0.946, 64),
    new T.MeshStandardMaterial({ color: 0x030605 }),
    x,
    1.35,
    z,
  ).rotation.x = -Math.PI / 2;
  for (const r of [0.913, 1.237]) {
    mesh(
      hall,
      new T.TorusGeometry(r, 0.037, 6, 64),
      bronze,
      x,
      2.3745,
      z,
    ).rotation.x = Math.PI / 2;
  }
  for (let i = -5; i <= 5; i++) {
    const dx = i * 0.163;
    const length = 2 * Math.sqrt(0.915 ** 2 - dx ** 2);
    box(hall, iron, x + dx, 2.344, z, 0.073, 0.12, length);
    box(hall, bronze, x + dx - 0.02, 2.401, z, 0.021, 0.012, length);
  }
  for (const s of [-1, 1])
    box(hall, bronze, x, 2.314, z + s * 0.427, 1.64, 0.075, 0.08);
  for (let i = 0; i < 16; i++) {
    const a = (tau * (i + 0.5)) / 16;
    mesh(
      hall,
      new T.CylinderGeometry(0.047, 0.063, 0.029, 6),
      bronze,
      x + 1.079 * Math.sin(a),
      2.394,
      z + 1.079 * Math.cos(a),
    );
  }
  const rotor = new T.Group();
  rotor.position.set(x, 2.188, z);
  const blade = new T.MeshStandardMaterial({
    emissive: 0x295a67,
    color: 0x578281,
    roughness: 0.48,
  });
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    const spoke = box(
      rotor,
      blade,
      0.5 * Math.sin(a),
      0,
      0.5 * Math.cos(a),
      0.18,
      0.042,
      0.79,
    );
    spoke.rotation.order = "YXZ";
    spoke.rotation.y = a + 0.23;
    spoke.rotation.z = 0.51;
  }
  mesh(
    rotor,
    new T.CylinderGeometry(0.21, 0.22, 0.07, 12),
    bronze,
    0,
    0.026,
    0,
  );
  batch(rotor);
  return rotor;
}

// Keep the paving's texel density and mortar lines continuous around the pit.
function causeway(hall: T.Group, brick: Mat) {
  const { x, z, radius: r } = OUTFALL;
  const cut = new T.Shape();
  cut.moveTo(-4, 103);
  cut.lineTo(4, 103);
  cut.lineTo(4, 133);
  cut.lineTo(-4, 133);
  cut.closePath();
  const hole = new T.Path();
  hole.absarc(x, -z, r, 0, tau, true);
  cut.holes.push(hole);
  const surface = new T.ShapeGeometry(cut, 32);
  const { position, uv } = surface.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / 8 + 0.5, (position.getY(i) - 103) / 30);
  mesh(
    hall,
    surface,
    glowing(paint(384, 1440, paving), 0.56),
    0,
    2.4,
    0,
  ).rotation.x = -Math.PI / 2;
  const fill = (x0: number, x1: number, z0: number, z1: number) =>
    box(hall, brick, (x0 + x1) / 2, 1.6, (z0 + z1) / 2, x1 - x0, 1.54, z1 - z0);
  fill(-4, 4, -133, z - r);
  fill(-4, 4, z + r, -103);
  fill(-4, x - r, z - r, z + r);
  fill(x + r, 4, z - r, z + r);
}

// A depression forms over the grate. In polar coordinates around its throat,
// decreasing radius is always downstream, including on the far side of the hall.
function flood(clock: { value: number }, drain: T.Vector4, glass: T.Texture) {
  const material = new T.MeshBasicMaterial({
    map: glass,
    transparent: true,
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = clock;
    shader.uniforms.drain = { value: drain };
    const shared = `
      uniform float waterTime;
      uniform vec4 drain; // shoreline radius, opening, fall, flow
      const vec2 sink = vec2(${OUTFALL.x},${OUTFALL.z});
      varying vec3 floodPos;
      varying float wet;
    `;
    shader.vertexShader =
      shared +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      floodPos=(modelMatrix*vec4(transformed,1.)).xyz;
      wet=10.;
      if(modelMatrix[3].z < -113.) {
        vec2 p=floodPos.xz;
        float r=length(p-sink);
        float noise=.19*sin(4.4*p.x+waterTime*1.6)+.14*sin(3.1*p.y-waterTime*1.8);
        wet=drain.x-r+noise*smoothstep(.86,3.,r);
        float side=smoothstep(4.,4.32,abs(p.x));
        // Release pressure at the lip of the gate as the wheel starts.
        float sill=mix(1.,smoothstep(.0,2.4,-113.-p.y),smoothstep(.0,.04,drain.y));
        float taper=mix(1.,smoothstep(-.1,3.8,wet),smoothstep(.0,.33,drain.z));
        float depth=mix(1.125,.135,drain.z);
        float funnel=mix(1.,smoothstep(.46,2.78,r),drain.y);
        float offset=mix(-.204*side,depth*funnel,taper*sill);
        offset+=drain.w*.14*smoothstep(.1,1.23,r)*(1.-smoothstep(1.23,2.8,r));
        transformed.z+=offset;
        floodPos.y+=offset;
      }
      #include <project_vertex>`,
      );
    shader.fragmentShader =
      shared +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      vec2 p=floodPos.xz;
      vec2 d=p-sink;
      float r=length(d);
      vec3 look=normalize(floodPos-cameraPosition);
      float t=waterTime;
      float phase=atan(d.y,d.x)-1.04*log(r+.25);
      float surge=sin(phase*4.+t*4.)+.36*sin(phase*9.+t*5.);
      float inward=r*8.+t*9.+surge;
      float w=sin(p.x*3.+t*1.7+p.y*11.)*.55+cos(p.y*35.-t*1.8+p.x*6.)*.37+sin(p.y*67.+t*1.3+p.x*11.)*.29;
      w=mix(w,.31*w+.55*sin(inward)+.38*surge,drain.w*(1.-smoothstep(1.5,6.,r)));
      float light=smoothstep(.88,1.14,w);
      vec3 water=mix(vec3(.007,.032,.039),vec3(.048,.16,.18),.45+.32*w);
      float line=p.x+look.x*3.+w*.66;
      water+=vec3(.16,.36,.38)*smoothstep(.0,1.,1.-abs(line)*.36)*(.52+.38*w);
      water+=vec3(.74,.26,.034)*smoothstep(.0,1.,1.-abs(abs(line)-4.)*.88)*(.54+.42*w);

      // Reflect the rose itself on the ripples without rendering another scene.
      vec3 ray=vec3(look.x,-look.y,min(-.01,look.z));
      vec2 hit=floodPos.xy+ray.xy*((${ROSE_Z}-p.y)/ray.z);
      vec2 glassUV=.5+(hit-vec2(0.,${ROSE_Y})+vec2(.21,.56)*w)/6.6;
      vec4 rose=texture2D(map,glassUV);
      float pane=rose.a*(1.-smoothstep(.46,.51,length(glassUV-.5)));
      water+=rose.rgb*pane*vec3(.7,.82,.9)*(1.-.56*drain.w);
      water+=light*vec3(.19,.28,.27);

      if(abs(p.x)<4.) {
        float shore=wet+.13*w+.11*sin(p.x*11.+t*3.);
        float coverage=smoothstep(-.26,.32,shore);
        float foam=(1.-smoothstep(.04,.40,abs(shore)))*(.54+.36*w);
        // Match the half-metre rows and staggered mortar lines in paving().
        vec2 tile=vec2(p.x,(p.y+133.)*2.);
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 gap=abs(fract(tile+.5)-.5);
        float seam=1.-smoothstep(.0,.078,min(gap.x*2.,gap.y));
        float pool=smoothstep(.70,1.56,sin(p.x*4.2+p.y)+cos(7.*p.y+1.6*p.x)+.31*w);
        float trail=smoothstep(-3.,-.2,shore);
        float film=(.04+.17*seam+.15*pool)+trail*(.15+.17*pool+.19*seam);
        float ripple=smoothstep(.73,1.,sin(inward+w))*trail;
        // Split the foam into broken spirals and narrow racing filaments.
        float ribbons=smoothstep(.57,1.23,surge+.31*sin(inward*1.8));
        float swirl=drain.w*(1.-smoothstep(1.,4.8,r))*(.48+.52*coverage);
        float crest=ribbons*.54+.24*smoothstep(.72,1.,sin(inward+sin(phase*13.+t*8.)));
        float froth=swirl*(crest+.34*(1.-smoothstep(.06,.68,abs(r-1.+.18*w))));
        float throat=mix(1.,smoothstep(.24,1.13,r),drain.y);
        diffuseColor.a=(mix(film,.93,coverage)+foam*.47+froth*.5)*throat;
        water=mix(water*.62,water,coverage)+vec3(.52,.92,1.)*(foam+.13*ripple+froth);
      }
      diffuseColor.rgb=water;
      `,
      );
  };
  return material;
}

export class ArchiveHall {
  readonly root = new T.Group();
  private gate = new T.Group();
  private clock = { value: 0 };
  private drain = new T.Vector4(sluiceState(0).edge, 0, 0, 0);
  private rotor: T.Group;
  private glass = paint(384, 384, rose);
  private water = new T.Mesh(
    new T.PlaneGeometry(15, 20, 96, 128),
    flood(this.clock, this.drain, this.glass),
  );
  private wheel = new T.Group();
  private glow = spill();
  constructor() {
    const room = this.root;
    room.name = "FloodedArchive";
    const stone = glowing(environmentTexture("burial-stone"), 0.15);
    stone.color.setHex(0x9ca8a1);
    const brick = glowing(environmentTexture("brick"), 0.27);
    brick.map!.repeat.set(3, 3);
    const timber = glowing(environmentTexture("oak"), 0.18);
    const shelves = glowing(paint(256, 256, stacks), 0.47);
    const iron = new T.MeshStandardMaterial({
      color: 0x343d3a,
      metalness: 0.25,
      roughness: 0.7,
      emissive: 0x101715,
    });
    const brass = new T.MeshStandardMaterial({
      color: 0xb49358,
      metalness: 0.33,
      roughness: 0.56,
      emissive: 0x643a10,
    });
    const flame = new T.MeshStandardMaterial({
      emissive: 0xffd479,
      emissiveIntensity: 3,
    });
    const cloth = pennant();
    const halo = this.glow;
    flame.onBeforeCompile = (shader) => {
      shader.uniforms.flameTime = this.clock;
      shader.vertexShader =
        "uniform float flameTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        float height=max(0.,position.y-4.63);
        float rate=flameTime*9. + position.z*.43;
        transformed.x+=.125*height*sin(rate);
        transformed.y+=.21*height*cos(rate*1.35);`,
        );
    };
    const hall = new T.Group();
    room.add(hall);
    causeway(hall, brick);
    this.rotor = outfall(hall, brass, iron);
    room.add(this.rotor);
    // The jambs and lintel share the same clear opening as the bridge gate.
    const { x: doorX, z: doorZ, half, h, y: foot } = PORTALS[0];
    const head = foot + h;
    const wall = (left: number, right: number, bottom: number) => {
      const top = 13.75;
      const piece = box(
        hall,
        brick,
        (left + right) / 2,
        (top + bottom) / 2,
        doorZ + FACADE / 2,
        right - left,
        top - bottom,
        0.48 + FACADE,
      );
      // Adjacent blocks share a continuous course of brick on both faces.
      const { uv, position, normal } = piece.geometry.attributes;
      for (let i = 0; i < uv.count; i++) {
        const along =
          normal.getX(i) === 0
            ? position.getX(i) + piece.position.x
            : position.getZ(i);
        uv.setXY(i, along / 4, (position.getY(i) + piece.position.y) / 4);
      }
    };
    for (const side of [-1, 1]) {
      const jamb = doorX + side * half;
      const end = side * 7.64;
      wall(Math.min(jamb, end), Math.max(jamb, end), 0.25);
    }
    wall(doorX - half, doorX + half, head);

    const cresset = (x: number, z: number, base: T.Vector3) => {
      beam(hall, iron, base, v(x, 4.45, z), 0.084, 0.11);
      mesh(
        hall,
        new T.CylinderGeometry(0.19, 0.095, 0.21, 9),
        brass,
        x,
        4.53,
        z,
      );
      for (const dx of [-0.08, 0, 0.08]) {
        const len = dx ? 0.16 : 0.32;
        mesh(
          hall,
          new T.ConeGeometry(0.056, len, 5),
          flame,
          x + dx,
          4.63 + len / 2,
          z,
        );
      }
      for (const rot of [0, Math.PI / 2])
        mesh(hall, new T.PlaneGeometry(2.9, 2.9), halo, x, 4.8, z).rotation.y =
          rot;
    };
    // Two recessed archivolts around a rising sun and narrow shaft rings.
    for (const face of [-1, 1]) {
      const z = doorZ + face * 0.24 + (face > 0 ? FACADE : 0);
      box(hall, stone, doorX, head + 0.078, z, 2 * half + 0.56, 0.15, 0.27);
      for (const side of [-1, 1]) {
        const x = doorX + side * (half + 0.14);
        mesh(
          hall,
          new T.CylinderGeometry(0.104, 0.115, h, 10),
          stone,
          x,
          foot + h / 2,
          z,
        );
        for (const y of [foot + 0.135, head - 0.117])
          box(hall, stone, x, y, z, 0.238, 0.236, 0.34);
        for (const y of [foot + 0.31, foot + 0.42, head - 0.33, head - 0.42]) {
          mesh(
            hall,
            new T.CylinderGeometry(0.129, 0.129, 0.054, 10),
            brass,
            x,
            y,
            z,
          );
        }
        this.arch(
          hall,
          stone,
          side,
          half + 0.14,
          head + 0.13,
          z,
          0.68,
          0.155,
          doorX,
        );
        this.arch(
          hall,
          brass,
          side,
          half - 0.078,
          head + 0.16,
          z + face * 0.063,
          0.5,
          0.045,
          doorX,
        );
        cresset(x + side * 0.075, z + face * 0.45, v(x, 4.12, z));
      }
      const centerY = head + 0.174;
      mesh(
        hall,
        new T.SphereGeometry(0.138, 12, 8),
        brass,
        doorX,
        centerY,
        z + face * 0.08,
      );
      for (let i = 1; i < 12; i++) {
        const angle = (i * Math.PI) / 12;
        const point = (r: number) =>
          v(
            doorX + Math.cos(angle) * r,
            centerY + Math.sin(angle) * r,
            z + face * 0.079,
          );
        beam(
          hall,
          brass,
          point(0.18),
          point(i % 2 ? 0.28 : 0.37),
          0.038,
          0.052,
        );
      }
    }

    box(hall, brick, 0, 10.1, -103, 15, 6.6, 0.5);
    box(hall, brick, 0, 13.4, -118, 15, 0.4, 30);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(0, 2.414, -123);
    this.water.renderOrder = -1;
    const moat = new T.Mesh(new T.PlaneGeometry(15, 10), this.water.material);
    moat.rotation.x = -Math.PI / 2;
    moat.position.set(0, 2.21, -108);
    room.add(this.water, moat);
    for (const side of [-1, 1]) {
      box(hall, brick, 7.67 * side, 7, -118, 0.44, 13, 30);
      box(hall, stone, side * 4.12, 2.36, -118, 0.24, 0.46, 30);
      for (const z of [-106, -110.5, -115.5, -120.5, -125.5, -130.5]) {
        const span = z === -106 ? 4 : 5;
        box(hall, timber, side * 7.12, 5.75, z, 0.64, 7.55, span - 0.1);
        for (let i = 0; i < 2; i++) {
          mesh(
            hall,
            new T.PlaneGeometry(span - 0.19, 3.4),
            shelves,
            side * 6.79,
            4.4 + i * 3.47,
            z,
          ).rotation.y = (-side * Math.PI) / 2;
        }
        for (const y of [2.67, 6.13, 9.59])
          box(hall, timber, side * 6.76, y, z, 0.27, 0.12, span);
      }
      for (const z of ARCHIVE_PIERS) {
        const x = side * 4.46;
        box(hall, stone, x, 2.43, z, 1, 1.28, 1);
        mesh(
          hall,
          new T.CylinderGeometry(0.34, 0.42, 5.5, 10),
          stone,
          x,
          5.78,
          z,
        );
        for (const y of [3.12, 8.35]) box(hall, stone, x, y, z, 1, 0.25, 1);
        box(hall, stone, x, 8.6, z, 1.24, 0.26, 1.24);
        for (const y of [3.32, 8.1])
          mesh(
            hall,
            new T.CylinderGeometry(0.43, 0.43, 0.09, 10),
            brass,
            x,
            y,
            z,
          );
        this.arch(hall, stone, side, 4.46, 8.68, z, 4.38, 0.36);
        if (z === -113) continue;
        // Pier-mounted cressets. A short brace carries a hammered bowl, the
        // halo is projected onto two crossing planes through the flame.
        if (z !== -132 || side < 0) cresset(side * 3.76, z, v(x, 4.12, z));
        if (z === -108 || z === -118 || (z === -128 && side < 0)) {
          // The flame's transparent halo crosses z. Hang the folded fabric
          // behind that plane, otherwise its depth test speckles the hem.
          const railZ = z - 0.18;
          box(hall, brass, x - side * 0.77, 8.04, railZ, 1.87, 0.07, 0.07);
          const folds = new T.PlaneGeometry(1.13, 3.1, 18, 4);
          const { position, uv } = folds.attributes;
          for (let i = 0; i < position.count; i++)
            position.setZ(
              i,
              0.042 * Math.sin(uv.getX(i) * 25.13) * (1 - 0.7 * uv.getY(i)),
            );
          folds.computeVertexNormals();
          mesh(hall, folds, cloth, side * 3.31, 6.49, railZ);
        }
      }
      const wing = side * 4.85;
      box(hall, brick, wing, 4.42, -113, 5.21, 4.66, 0.84);
      box(hall, stone, wing, 6.77, -113, 5.3, 0.27, 0.98);
      box(hall, stone, side * 2.39, 4.51, -113, 0.38, 4.26, 1);
      box(hall, brass, side * 2.39, 5.43, -113, 0.45, 0.12, 1.12);
      this.arch(hall, stone, side, 2.39, 5.5, -112.5, 2.78, 0.28);
      this.arch(hall, stone, side, 2.39, 5.5, -113.5, 2.78, 0.28);
    }
    // Paired guides carry the moving portcullis up into the vault.
    for (const side of [-1, 1]) {
      const x = 2.23 * side;
      box(hall, iron, x, 8.48, -113, 0.17, 4.52, 0.38);
      for (const depth of [-0.26, 0.26])
        box(hall, brass, x, 6.65, -113 + depth, 0.26, 0.23, 0.09);
    }
    box(hall, timber, 0, 10.75, -113, 4.78, 0.44, 0.61);
    box(hall, iron, 0, 2.388, -113, 4.42, 0.075, 0.39);
    for (const z of [-112.86, -113.14])
      box(hall, brass, 0, 2.416, z, 4.39, 0.032, 0.031);
    this.buildGate(iron, brass);
    const roseGlass = glowing(this.glass, 0.81);
    roseGlass.alphaTest = 0.5;
    // Let the rose fade into the crypt haze until the camera is inside
    // the archive. Keep the panes luminous seen through the raised gate.
    roseGlass.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <fog_vertex>",
        `#include <fog_vertex>
         #ifdef USE_FOG
           vFogDepth *= smoothstep(-105.,-80.,cameraPosition.z);
         #endif`,
      );
    };
    mesh(hall, new T.PlaneGeometry(6.6, 6.6), roseGlass, 0, ROSE_Y, ROSE_Z);
    for (const r of [3.18, 3.45]) {
      mesh(
        hall,
        new T.TorusGeometry(r, 0.14, 6, 48),
        stone,
        0,
        ROSE_Y,
        ROSE_Z + 0.12,
      );
    }
    // A fan of pale rays from the rose falls across the wet stone.
    const shafts = paint(160, 128, (c) => {
      for (let x = 0; x < 160; x++) {
        const a = x / 160;
        const alpha =
          Math.pow(Math.sin(Math.PI * a), 2) *
          (0.54 + 0.24 * Math.cos(21 * a) + 0.14 * Math.sin(96 * a));
        const grad = c.createLinearGradient(0, 0, 0, 128);
        grad.addColorStop(0, "rgba(226,249,255," + alpha + ")");
        grad.addColorStop(1, "#93bedd00");
        c.fillStyle = grad;
        c.fillRect(x, 0, 1, 128);
      }
    });
    const scattering = new T.MeshStandardMaterial({
      map: shafts,
      emissive: 0x9fe5ef,
      opacity: 0.22,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    for (const side of [-1, 1]) {
      const ray = mesh(
        hall,
        new T.PlaneGeometry(3.21, 13.42),
        scattering,
        side * 1.67,
        5.66,
        -127.6,
      );
      ray.rotation.order = "YXZ";
      ray.rotation.x = -0.96;
      ray.rotation.y = side * 0.19;
    }
    const light = halo.clone();
    light.emissive.set(0xa6e6ff);
    light.opacity = 0.3;
    mesh(hall, new T.PlaneGeometry(14, 14), light, 0, ROSE_Y, -132.4);
    batch(hall);
  }
  private arch(
    hall: T.Group,
    stone: Mat,
    side: number,
    width: number,
    y: number,
    z: number,
    rise: number,
    size: number,
    center = 0,
  ) {
    let pt = v(center + side * width, y, z);
    for (let i = 1; i <= 9; i++) {
      const a = i / 9;
      const next = v(center + side * width * (1 - a * a), y + rise * a, z);
      const overlap = next
        .clone()
        .sub(pt)
        .normalize()
        .multiplyScalar(size * 0.12);
      beam(hall, stone, pt.sub(overlap), next.clone().add(overlap), size, size);
      pt = next;
    }
    if (side > 0)
      box(
        hall,
        stone,
        center,
        y + rise,
        z,
        size * 1.25,
        size * 1.28,
        size * 1.26,
      );
  }
  private buildGate(iron: Mat, brass: Mat) {
    this.root.add(this.gate);
    // A shallow sill behind the bars retains water until the gate rises.
    box(this.gate, iron, 0, 0.57, -0.096, 4.41, 1.14, 0.056);
    box(this.gate, brass, 0, 1.115, -0.057, 4.45, 0.054, 0.09);
    this.gate.add(this.wheel);
    this.wheel.position.set(0, 1.66, 0.14);
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.34;
      box(this.gate, iron, x, 2.1, 0, 0.093, 4.2, 0.11);
      mesh(
        this.gate,
        new T.ConeGeometry(0.113, 0.31, 4),
        brass,
        x,
        0.15,
        0,
      ).rotation.x = Math.PI;
      for (const y of [0.48, 2.85])
        box(this.gate, brass, x, y, 0, 0.138, 0.138, 0.25);
    }
    for (const y of [0.48, 2.85, 4.15])
      box(this.gate, iron, 0, y, 0, 4.48, 0.13, 0.19);
    for (const r of [0.49, 0.66])
      mesh(this.wheel, new T.TorusGeometry(r, 0.047, 5, 24), brass, 0, 0, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      beam(
        this.wheel,
        brass,
        v(0, 0, 0),
        v(0.65 * Math.sin(a), 0.65 * Math.cos(a), 0),
        0.04,
        0.04,
      );
    }
    mesh(
      this.wheel,
      new T.CylinderGeometry(0.13, 0.13, 0.21, 8),
      brass,
      0,
      0,
      0,
    ).rotation.x = Math.PI / 2;
    batch(this.wheel);
    batch(this.gate);
    this.gate.position.set(0, 2.4, -113);
  }
  update(dt: number, game: ForestChapter) {
    this.root.visible = game.player.z < -79;
    if (!this.root.visible) return;
    this.clock.value += dt;
    this.glow.opacity =
      0.81 +
      0.055 * Math.sin(this.clock.value * 7) +
      0.035 * Math.sin(this.clock.value * 11);
    // Reading the chapter clock also restores the correct level after leaving
    // and returning to the archive, or recreating a lost WebGL context.
    const opening = !game.openDoors.has("sluice")
      ? 0
      : game.screen === "flood"
        ? FLOOD_SECONDS - game.archive.busy
        : FLOOD_SECONDS;
    const { edge, throat, fall, flow, lift, winch } = sluiceState(opening);
    this.drain.set(edge, throat, fall, flow);
    this.rotor.rotation.y =
      tau * 1.67 * T.MathUtils.smoothstep(opening, 0.18, 4.87);
    this.wheel.rotation.z = -Math.PI * 0.78 * winch;
    this.wheel.position.y =
      1.66 -
      0.045 * Math.sin(Math.PI * T.MathUtils.smoothstep(opening, 0, 0.21));
    this.gate.position.y =
      2.4 + 3.85 * lift + 0.014 * Math.sin(lift * tau * 12);
  }
}
