import * as T from "three";
import type { ForestChapter } from "./forest";
import { DAWN_TIME } from "./tower.ts";

const { sin, cos, PI } = Math;
function sequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// A tile of value noise supplies the ridgelines, cloud banks and high wisps.
// Sample the horizontal unit direction rather than an angle to hide the seam.
function noise() {
  const rand = sequence(3095);
  const bytes = Uint8Array.from({ length: 256 * 256 }, () =>
    Math.floor(rand() * 256),
  );
  const map = new T.DataTexture(bytes, 256, 256, T.RedFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

const horizon = `
uniform float dawn;
uniform float time;
uniform sampler2D field;

float cloud(vec2 p) {
  return texture2D(field,p/256.).r;
}
float haze(vec2 p) {
  return cloud(p)*.49 + cloud(p*2.15+.75)*.26 +
         cloud(p*4.3)*.14 + cloud(p*9.1)*.075 + cloud(p*19.)*.035;
}
vec3 sun() {
  return normalize(vec3(-.049,mix(-.084,.095,dawn),-1.));
}
vec3 air(float y,float dist) {
  vec3 cold=mix(vec3(.755,.797,.835),vec3(.265,.356,.446),smoothstep(-.075,.57,y));
  vec3 morning=mix(vec3(.965,.725,.552), vec3(.383,.467,.58), smoothstep(.025,.43,y));
  return mix(cold, morning, dawn) + vec3(.22,.151,.078)*exp(-4.3*dist)*dawn;
}
`;

function vault(
  time: T.Uniform<number>,
  dawn: T.Uniform<number>,
  field: T.DataTexture,
) {
  const m = new T.ShaderMaterial({
    uniforms: { time, dawn, field: { value: field } },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        gl_Position=clip.xyww;
      }
    `,
    fragmentShader:
      horizon +
      `
    varying vec3 ray;
    void main() {
      vec3 n=normalize(ray);
      vec3 light=sun();
      float y=n.y, dist=length(n-light);
      vec2 bearing=normalize(n.xz+1e-5);
      vec3 color=air(y,dist);
      // A cold bank races below the still, warm backlit cloud.
      vec2 p = n.xz*vec2(4.,8.)/(max(.0,y)+.28);
      p+=vec2(.036*time,.012*time);
      float vapour=haze(p+cloud(p*1.7)*.63);
      float cloudCover=smoothstep(.35,.68,vapour);
      float rim=smoothstep(.33,.51,vapour)-smoothstep(.51,.68,vapour);
      vec3 shadow=mix(vec3(.24,.32,.425),vec3(.378,.293,.36),dawn);
      color=mix(color,shadow,cloudCover*.73*smoothstep(-.05,.35,y));
      color+=rim*mix(vec3(.084,.083,.086),vec3(.244,.133,.064),dawn);
      color+=vec3(.68,.24,.051)*exp(-11.*dist)*dawn;
      color=mix(color,vec3(1.,.997,.895),1.-smoothstep(.051,.055,dist));
      // A band of high cirrus in front of the sun.
      float wisps=smoothstep(.54,.72,haze(vec2(n.x*8.+time*.045,y*104.+n.z*6.)));
      color=mix(color,mix(vec3(.51,.58,.67),vec3(.89,.552,.398),dawn),wisps*.32);
      float jagged=haze(bearing*13.)*.28+haze(bearing*59.)*.065;
      float farRidge=jagged-.113+.04*cos(9.*n.x)-.098*exp(-16.*abs(n.x+.049));
      float nearRidge=.225*haze(bearing*19.+33.)-.118;
      vec3 smoke=mix(vec3(.46,.555,.65),vec3(.73,.49,.42),dawn);
      if(y<farRidge) {
        float snow=1.-smoothstep(.02,.068,farRidge-y+.052*cloud(bearing*108.));
        color=smoke+snow*.114+dawn*vec3(.32,.288,.124)*exp(-4.*dist);
      }
      if(y<nearRidge) color=smoke*.73+vec3(.232,.111,.056)*dawn*exp(-5.*dist);
      float fog=1.-smoothstep(-.17,.085,y+.05*cloud(p*1.7));
      color=mix(color,air(-.14,dist),fog*.91);
      color+=(cloud(gl_FragCoord.xy)-.5)*.026;
      gl_FragColor=vec4(color,1.);
    }`,
  });
  const obj = new T.Mesh(new T.SphereGeometry(1, 32, 20), m);
  obj.frustumCulled = false;
  obj.renderOrder = 8;
  return obj;
}

// The skyline is a real ring of stepped towers. Their parallax is strongest
// along the open stairways. A single mesh carries stone, slate and lit windows.
type Point = [number, number, number];
function spires(
  time: T.Uniform<number>,
  dawn: T.Uniform<number>,
  field: T.DataTexture,
) {
  const pos: number[] = [],
    light: number[] = [];
  const rand = sequence(94702);
  function face(a: Point, b: Point, c: Point, value: number, d?: Point) {
    pos.push(...a, ...b, ...c);
    light.push(value, value, value);
    if (d) {
      pos.push(...a, ...c, ...d);
      light.push(value, value, value);
    }
  }
  const detail = sequence(9302);
  function tier(
    x: number,
    z: number,
    y: number,
    top: number,
    r: number,
    end: number,
    sides: number,
    value: number,
    slits = false,
  ) {
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * PI) / sides,
        b = ((i + 1) * 2 * PI) / sides,
        center = (a + b) / 2;
      const shade = value * (0.74 + 0.28 * sin(center) + 0.12 * detail());
      const point = (angle: number, height: number, size: number): Point => [
        x + size * cos(angle),
        height,
        z + size * sin(angle),
      ];
      face(
        point(a, y, r),
        point(b, y, r),
        point(b, top, end),
        shade,
        end > 0 ? point(a, top, end) : undefined,
      );
      if (slits && r > 1.3) {
        const radius = r * cos(PI / sides) + 0.035;
        for (let j = 0; j < 3; j++) {
          const sill = top - 1.76 - j * 3.25;
          if (sill < y) break;
          const l = point(center - 0.102, sill, radius),
            u = point(center + 0.102, sill, radius);
          const glow = rand() > 0.79 ? 1.8 : 0.03;
          face(l, u, point(center, sill + 1.23, radius + 0.03), glow);
          face(
            l,
            u,
            point(center + 0.104, sill + 0.78, radius),
            glow,
            point(center - 0.104, sill + 0.78, radius),
          );
        }
      }
    }
  }
  function needle(
    x: number,
    z: number,
    wall: number,
    height: number,
    width: number,
    ornate = false,
  ) {
    const sides = ornate ? 8 : 6;
    tier(x, z, -17, wall, width, width, sides, 0.44, true);
    tier(x, z, wall - 0.48, wall, width, width * 1.16, sides, 0.18);
    tier(
      x,
      z,
      wall - 3.85,
      wall - 3.64,
      width * 1.04,
      width * 1.04,
      sides,
      0.15,
    );
    const eave = wall + height * 0.24;
    tier(x, z, wall, eave, width * 1.19, width * 0.68, sides, 0.16);
    tier(x, z, eave, eave + 0.29, width * 0.74, width * 0.7, sides, 0.52);
    tier(x, z, eave + 0.29, wall + height, width * 0.7, 0, sides, 0.13);
    if (!ornate) {
      // The lead roofs carry a finial and two side dormers.
      tier(
        x,
        z,
        wall + height - 0.7,
        wall + height + 0.83,
        0.094,
        0.035,
        4,
        0.09,
      );
      if (width > 2.55)
        for (const side of [-1, 1]) {
          const px = x + side * 0.805 * width;
          tier(
            px,
            z,
            wall - 0.81,
            wall + 1.24,
            width * 0.235,
            width * 0.235,
            5,
            0.36,
          );
          tier(px, z, wall + 1.24, wall + 2.67, width * 0.268, 0, 5, 0.14);
        }
      return;
    }
    for (let i = 0; i < 6; i++) {
      const px = x + cos((i * PI) / 3) * width,
        pz = z + sin((i * PI) / 3) * width;
      tier(
        px,
        pz,
        wall - 4.1,
        wall + 1.13,
        width * 0.14,
        width * 0.14,
        5,
        0.235,
      );
      tier(px, pz, wall + 1.13, wall + height * 0.48, width * 0.21, 0, 5, 0.12);
    }
    const crown = wall + height;
    tier(x, z, crown - 0.53, crown + 1.6, 0.076, 0.057, 4, 0.09);
    tier(x, z, crown + 0.11, crown + 0.48, 0.294, 0, 5, 0.74);
    const flag = rand() * 1.8 + 1.05;
    face(
      [x, crown + 0.45, z],
      [x, crown + 1.45, z],
      [x - flag, crown + 0.68, z],
      -0.2,
      [x - flag * 1.32, crown + 0.23, z],
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const x = s * (16 + rand() * 36),
        z = -124 - i * 5.7;
      needle(
        x,
        z,
        2 + rand() * 18,
        3 + rand() * 9,
        1.4 + rand() * 2.2,
        i % 5 === 3,
      );
    }
    // Valleys between the pinnacles frame the belfry and the rising sun.
    for (let i = 0; i < 23; i++) {
      const x = (i - 11) * 4.6;
      const z = -252 + rand() * 6 + s * 8;
      const wing = Math.min(1, Math.abs(x) * 0.058);
      needle(
        x,
        z,
        6 + rand() * 6 + wing * 6,
        2 + rand() * 5,
        1.9 + rand() * 1.6,
      );
    }
  }
  needle(-11.8, -250, 19.3, 9.3, 2.4, true);
  needle(-7.3, -253, 15.2, 8.35, 1.46, true);
  needle(11.9, -249, 17.1, 8.15, 1.96, true);
  needle(15.5, -261, 22.9, 8.6, 2.4, true);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("stone", new T.Float32BufferAttribute(light, 1));
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time, dawn, field: { value: field } },
    vertexShader: `
      attribute float stone;
      varying float shade;
      varying vec3 relative;
      void main(){
        shade=stone;
        relative=position-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:
      horizon +
      `
      varying vec3 relative;
      varying float shade;
      void main(){
        vec3 n=normalize(relative);
        float dist=length(relative);
        vec3 rock=mix(vec3(.104,.14,.187),vec3(.202,.142,.144),dawn)+shade*.27;
        if(shade<0.)rock=vec3(.286,.1,.078);
        if(shade>1.)rock=vec3(1.,.751,.361);
        float glint=exp(-6.*length(n-sun()))*dawn;
        vec3 mist=air(-.18,length(n-sun()))+vec3(.301,.214,.06)*glint;
        float bank=1.-smoothstep(-.31,-.009,n.y+.062*cloud(n.xz*29.3+time*.06));
        float coverage=mix(smoothstep(4.,81.,dist),1.,bank*.95);
        vec3 color=mix(rock,mist,coverage);
        color+=(cloud(gl_FragCoord.xy)-.5)*.026;
        gl_FragColor=vec4(color,1.);
      }`,
  });
  return new T.Mesh(g, material);
}

// Two flocks take off in answer to the first and second strokes. Each wing
// bends twice, from the shoulder to the wrist and on to its trailing tip.
class Rooks {
  private positions = new T.BufferAttribute(
    new Float32Array(23 * 8 * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  private geometry = new T.BufferGeometry();
  readonly mesh = new T.Mesh(
    this.geometry,
    new T.MeshBasicMaterial({
      color: 0x171920,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  private flight = 0;
  constructor() {
    const indices: number[] = [];
    for (let i = 0; i < 23; i++) {
      const n = i * 8;
      indices.push(
        n,
        n + 1,
        n + 2,
        n + 1,
        n + 3,
        n + 2,
        n + 1,
        n + 4,
        n + 2,
        n + 1,
        n + 4,
        n + 5,
        n + 1,
        n + 6,
        n + 2,
        n + 1,
        n + 6,
        n + 7,
      );
    }
    this.geometry.setAttribute("position", this.positions);
    this.geometry.setIndex(indices);
    this.mesh.frustumCulled = false;
  }
  update(dt: number, dawn: number) {
    this.flight = dawn === DAWN_TIME ? Math.max(this.flight + dt, dawn) : dawn;
    this.mesh.visible = this.flight > 1.08 && this.flight < 13;
    if (!this.mesh.visible) return;
    for (let i = 0; i < 23; i++) {
      const forward = i < 14 ? 1 : -1;
      const t = this.flight - (forward === 1 ? 1.08 : 3.55) - (i % 5) * 0.156;
      const spread = sin(i * 3.86);
      const x =
        forward * (t * (5.2 + 0.67 * spread) - 14.1) + cos(i * 4.92) * 2.1;
      const z = -244 + sin(i * 42.128) * 5.5;
      const y = 15.8 + 1.23 * t + 3.16 * spread + sin(t * 3.44 + i) * 0.15;
      const w = T.MathUtils.smoothstep(t, 0, 0.24) * (0.647 + 0.114 * spread);
      const beat = sin(t * (12.1 + spread * 1.1) + i);
      const tip = sin(t * (12.1 + spread * 1.1) + i - 0.99);
      const n = i * 8;
      this.positions.setXYZ(n, x + forward * w * 0.44, y, z);
      this.positions.setXYZ(n + 1, x - forward * w * 0.29, y - w * 0.15, z);
      this.positions.setXYZ(n + 2, x + forward * w * 0.11, y + w * 0.145, z);
      this.positions.setXYZ(n + 3, x - forward * w * 0.71, y - w * 0.145, z);
      for (const side of [-1, 1]) {
        const index = n + (side === 1 ? 4 : 6);
        this.positions.setXYZ(
          index,
          x + side * w * 0.58,
          y + (0.31 + 0.55 * beat) * w,
          z + side * w * 0.3,
        );
        this.positions.setXYZ(
          index + 1,
          x + side * w * (0.99 - 0.13 * tip),
          y + (0.13 + 0.48 * beat + 0.41 * tip) * w,
          z + side * w * 0.68,
        );
      }
    }
    this.positions.needsUpdate = true;
  }
}

export class TowerSky {
  readonly root = new T.Group();
  private time = new T.Uniform(0);
  private dawn = new T.Uniform(0);
  private birds = new Rooks();
  constructor() {
    const field = noise();
    const dome = vault(this.time, this.dawn, field);
    // World.release collects texture properties of each material on teardown.
    Object.assign(dome.material, { map: field });
    this.root.add(dome, spires(this.time, this.dawn, field), this.birds.mesh);
  }
  update(dt: number, game: ForestChapter) {
    this.root.visible = game.player.z < -127;
    if (!this.root.visible) return;
    this.time.value += dt;
    this.dawn.value = T.MathUtils.smoothstep(game.tower.dawn, 1, DAWN_TIME);
    this.birds.update(dt, game.tower.dawn);
  }
}
