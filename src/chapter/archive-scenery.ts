import * as T from "three";
import { ArchiveHall } from "./archive-hall";
import { ArchiveVessels } from "./archive-vessels";
import { LOCK, FONT, straight } from "./archive";
import { box, mesh, batch, turn, type Mat } from "./scenery-mesh";
import type { ForestChapter } from "./forest";

const tau = Math.PI * 2;
const metal = (color: number, emissive: number) =>
  new T.MeshStandardMaterial({
    color,
    emissive,
    roughness: 0.65,
    metalness: 0.26,
  });
const bright = (emissive: number) =>
  new T.MeshStandardMaterial({ emissive, emissiveIntensity: 1.55 });
const ease = T.MathUtils.smoothstep;

function makeBoat() {
  const boat = new T.Group();
  // Folded paper hull, with the printed side tucked inside the centre fold.
  const sheet = new T.MeshStandardMaterial({
    color: 0xffe6bc,
    emissive: 0x967447,
    side: T.DoubleSide,
    roughness: 1,
  });
  const gold = new T.MeshStandardMaterial({
    color: 0xe6a652,
    emissive: 0x984710,
    side: T.DoubleSide,
  });
  const folds = new T.MeshStandardMaterial({
    color: 0xfff1cc,
    emissive: 0xbe996b,
    side: T.DoubleSide,
  });
  function facet(mat: Mat, ...vertices: number[]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    mesh(boat, g, mat, 0, 0, 0);
  }
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      facet(sheet, 0, 0, s * 0.115, d * 0.59, 0.26, 0, 0, 0.155, s * 0.19);
      facet(gold, 0, 0, s * 0.115, d * 0.59, 0.26, 0, d * 0.28, 0.01, s * 0.06);
      facet(folds, 0, 0.025, s * 0.13, d * 0.35, 0.105, 0, 0, 0.47, 0);
      facet(gold, 0, 0.155, s * 0.192, d * 0.59, 0.26, 0, 0, 0.134, s * 0.182);
    }
    facet(folds, -0.28, 0.01, s * 0.06, 0.28, 0.01, s * 0.06, 0, 0, s * 0.115);
  }
  const seal = mesh(
    boat,
    new T.CylinderGeometry(0.055, 0.055, 0.014, 9),
    metal(0x9b2717, 0x56100a),
    0,
    0.085,
    0.164,
  );
  seal.rotation.x = 1.1;
  batch(boat);
  return boat;
}

export class ArchiveScenery {
  readonly root = new T.Group();
  private hall = new ArchiveHall();
  private vessels = new ArchiveVessels();
  private bronze = metal(0xae8441, 0x533617);
  private trim = metal(0xe4c18b, 0x865928);
  private patina = metal(0x486461, 0x192f35);
  private iron = metal(0x363a41, 0x10151a);
  private stream = bright(0x62dedc);
  private light = bright(0xffcd6c);
  private dials: T.Group[] = [];
  private channels: T.Mesh[] = [];
  private boat = makeBoat();
  private returning = this.boat.clone();
  private surface = new T.Group();
  private ripples: T.Mesh[] = [];
  private sparks: T.Mesh[] = [];
  private clock = 0;
  constructor() {
    this.root.add(this.hall.root, this.vessels.root, this.returning);
    this.buildLock();
    this.buildFont();
    this.root.visible = false;
  }
  private buildLock() {
    const stand = new T.Group();
    stand.position.copy(LOCK);
    this.root.add(stand);
    box(stand, this.iron, 0, 0.11, 0, 1.8, 0.22, 0.83);
    box(stand, this.patina, 0, 1.13, 0, 1.48, 1.95, 0.36);
    for (const s of [-1, 1]) {
      box(stand, this.bronze, s * 0.77, 1.14, 0, 0.13, 1.95, 0.49);
      for (const h of [0.3, 1.9, 2.1])
        box(stand, this.trim, s * 0.77, h, 0, 0.21, 0.07, 0.55);
    }
    for (const y of [0.37, 2.06])
      box(stand, this.bronze, 0, y, 0, 1.76, 0.12, 0.51);
    for (let i = 0; i < 9; i++) {
      const dial = new T.Group();
      dial.position.set(
        ((i % 3) - 1) * 0.47,
        1.21 + (1 - Math.floor(i / 3)) * 0.47,
        0.207,
      );
      stand.add(dial);
      this.dials.push(dial);
      mesh(
        dial,
        new T.CylinderGeometry(0.22, 0.22, 0.063, 18),
        this.iron,
        0,
        0,
        0,
      ).rotation.x = Math.PI / 2;
      mesh(
        dial,
        new T.TorusGeometry(0.193, 0.016, 5, 20),
        this.trim,
        0,
        0,
        0.039,
      );
      batch(dial);
      const path = straight(i)
        ? new T.LineCurve3(
            new T.Vector3(0, 0.235, 0),
            new T.Vector3(0, -0.235, 0),
          )
        : new T.QuadraticBezierCurve3(
            new T.Vector3(0, 0.235, 0),
            new T.Vector3(0, 0, 0),
            new T.Vector3(0.235, 0, 0),
          );
      this.channels.push(
        mesh(
          dial,
          new T.TubeGeometry(path, 8, 0.031, 6),
          this.bronze,
          0,
          0,
          0.063,
        ),
      );
    }
    batch(stand);
  }
  private buildFont() {
    const basin = new T.Group();
    basin.position.copy(FONT);
    this.root.add(basin);
    turn(
      basin,
      this.iron,
      [
        [0, 0],
        [0.9, 0],
        [0.9, 0.13],
        [0.82, 0.18],
        [0.79, 0.28],
        [0.48, 0.45],
        [0.5, 0.57],
        [0.9, 0.79],
        [0.94, 0.97],
        [0.8, 0.97],
        [0.75, 0.71],
        [0, 0.66],
      ],
      0,
      0,
      0,
      32,
    );
    for (const [r, h] of [
      [0.84, 0.17],
      [0.53, 0.47],
      [0.85, 0.78],
      [0.91, 0.96],
      [0.8, 0.95],
    ])
      mesh(
        basin,
        new T.TorusGeometry(r, 0.037, 6, 36),
        this.bronze,
        0,
        h,
        0,
      ).rotation.x = Math.PI / 2;
    for (let n = 0; n < 28; n++) {
      const a = (n * tau) / 28;
      mesh(
        basin,
        new T.OctahedronGeometry(0.059),
        n % 7 === 0 ? this.stream : this.trim,
        0.924 * Math.sin(a),
        0.875,
        0.924 * Math.cos(a),
      ).scale.y = 1.4;
    }
    const wax = new T.MeshStandardMaterial({
      color: 0xe6ceb4,
      emissive: 0xa26429,
    });
    const halo = document.createElement("canvas");
    halo.width = halo.height = 64;
    const c = halo.getContext("2d")!;
    const flame = c.createRadialGradient(32, 32, 1, 32, 32, 32);
    flame.addColorStop(0, "#ffebaa");
    flame.addColorStop(0.21, "#ffbe638a");
    flame.addColorStop(1, "#f0782200");
    c.fillStyle = flame;
    c.fillRect(0, 0, 64, 64);
    const glow = new T.MeshStandardMaterial({
      map: new T.CanvasTexture(halo),
      emissive: 0xff9f35,
      transparent: true,
      opacity: 0.63,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * (0.81 + i * 0.18),
          z = -0.61 + i * 0.25,
          h = 1.21 + Math.cos(i * 2.7) * 0.18;
        turn(
          basin,
          this.bronze,
          [
            [0.14, 0],
            [0.15, 0.06],
            [0.055, 0.23],
            [0.046, h - 0.21],
            [0.13, h - 0.16],
            [0.09, h - 0.14],
          ],
          x,
          0,
          z,
          9,
        );
        mesh(
          basin,
          new T.CylinderGeometry(0.066, 0.075, 0.28, 9),
          wax,
          x,
          h,
          z,
        );
        mesh(
          basin,
          new T.OctahedronGeometry(0.042),
          this.light,
          x,
          h + 0.205,
          z,
        ).scale.y = 2;
        mesh(
          basin,
          new T.PlaneGeometry(0.76, 0.86),
          glow,
          x,
          h + 0.205,
          z + 0.035,
        );
      }
    }
    batch(basin);
    this.surface.visible = false;
    this.surface.position.y = 0.904;
    basin.add(this.surface);
    const pool = mesh(
      this.surface,
      new T.CircleGeometry(0.79, 48),
      metal(0x357579, 0x17566b),
      0,
      0,
      0,
    );
    pool.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const ripple = mesh(
        this.surface,
        new T.TorusGeometry(1, 0.01, 4, 36),
        bright(0x82e2da),
        0,
        0.008,
        0,
      );
      ripple.rotation.x = Math.PI / 2;
      this.ripples.push(ripple);
    }
    this.surface.add(this.boat);
    for (let i = 0; i < 21; i++)
      this.sparks.push(
        mesh(
          this.surface,
          new T.OctahedronGeometry(0.016),
          i % 3 ? this.light : this.stream,
          0,
          0,
          0,
        ),
      );
  }
  update(dt: number, game: ForestChapter) {
    this.root.visible = game.player.z < -79 && game.player.z > -176;
    if (!this.root.visible) return;
    const a = game.archive;
    this.hall.update(dt, game);
    this.vessels.update(dt, game);
    this.clock += dt;
    for (const [i, dial] of this.dials.entries()) {
      dial.rotation.z = (-a.angle(i) * Math.PI) / 2;
      this.channels[i].material = a.path.wet.includes(i)
        ? this.stream
        : this.trim;
    }
    this.returning.visible = game.forestVision;
    if (this.returning.visible) {
      const s = game.scout;
      const t = 1 - a.busy / 1.54;
      const sail = ease(t, 0, 0.98);
      this.returning.position.set(
        s.x - 0.54 + 0.15 * sail,
        s.y + 0.93 + 0.26 * sail,
        s.z + 0.99 - 0.38 * sail,
      );
      this.returning.rotation.set(
        0.16,
        0.16 - sail * 0.52,
        0.04 * Math.sin(t * 7),
      );
      this.returning.scale.setScalar(0.46);
    }
    this.surface.visible = a.balanced;
    if (!a.balanced) return;
    const t = this.clock;
    const f = a.fate ? 1 - a.busy / 4.2 : 0;
    const send = a.fate === "release";
    this.light.emissiveIntensity =
      1.84 + 0.3 * Math.sin(t * 11) + 2.4 * Math.sin(f * Math.PI);
    this.surface.position.y = 0.904 + 0.007 * Math.sin(t * 3);
    const departure = ease(f, 0.08, 0.91);
    this.boat.position.set(
      -0.04 * Math.sin(t * 1.65),
      0.02 + 0.016 * Math.cos(t * 2.3) + departure * (send ? 0.68 : 0.39),
      send ? -departure * 0.57 : departure * 1.86,
    );
    this.boat.rotation.set(
      0.025 * Math.cos(t * 3),
      -0.3 + 0.093 * Math.sin(1.13 * t) + departure * (send ? 1.64 : -0.53),
      0.046 * Math.sin(t * 2),
    );
    this.boat.scale.setScalar(
      1 - ease(f, send ? 0.51 : 0.32, send ? 0.93 : 0.79),
    );
    for (const [i, r] of this.ripples.entries()) {
      const u = (t * 0.32 + i * 0.25) % 1;
      r.scale.setScalar(0.78 * u);
      (r.material as Mat).emissiveIntensity = 0.33 * Math.sin(u * Math.PI);
    }
    for (const [i, s] of this.sparks.entries()) {
      const u = (i * 0.618 + t * 0.29) % 1;
      const angle = i * 2.4 + t * 1.1;
      const radius = 0.56 + Math.cos(i) * 0.15;
      s.position.set(
        Math.sin(angle) * radius,
        u * (send ? 1.3 : 0.66),
        Math.cos(angle) * radius,
      );
      s.scale.setScalar(Math.sin(Math.PI * u) * (send ? 1.35 : 0.77));
    }
  }
}
