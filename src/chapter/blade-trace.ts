import * as T from "three";
import type { Actor } from "../actor";
import { ATTACKS, type Fighter } from "../game";

const capacity = 18;
const life = 0.092;
const smooth = T.MathUtils.smoothstep;

// One native pixel. Sample the live pose after the gear solver, with a cap
// on both the age and arc length so even a fast sweep never draws a ribbon.
export class BladeTrace {
  private positions = new T.BufferAttribute(new Float32Array(3 * capacity), 3);
  private colors = new T.BufferAttribute(new Float32Array(4 * capacity), 4);
  private samples = Array.from({ length: capacity }, () => ({
    point: new T.Vector3(),
    age: 0,
    alpha: 0,
  }));
  private count = 0;
  private time = -1;
  private tip = new T.Vector3();
  readonly root = new T.Line(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      color: 0xffe6bc,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  constructor() {
    this.root.visible = false;
    this.root.frustumCulled = false;
    this.root.geometry
      .setAttribute("position", this.positions.setUsage(T.DynamicDrawUsage))
      .setAttribute("color", this.colors.setUsage(T.DynamicDrawUsage));
  }
  update(dt: number, actor: Actor, hero?: Fighter) {
    this.root.visible = false;
    if (
      !hero ||
      hero.mode !== "attack" ||
      hero.weapon === "unarmed" ||
      dt > life
    ) {
      this.count = 0;
      return;
    }
    const contact = ATTACKS[hero.combo - 1].contact;
    const phase = hero.time - contact;
    if (phase < -0.18 || phase > 0.19 || !actor.bladeTip(this.tip)) {
      this.count = 0;
      return;
    }
    if (hero.time < this.time) this.count = 0;
    this.time = hero.time;

    const thrust = hero.weapon === "spear";
    const length = thrust ? 0.39 : 0.6;
    const points = this.samples;
    const travel = this.count ? this.tip.distanceTo(points[0].point) : 0;
    if (travel > 1.15) this.count = 0;
    // At high refresh rates keep a short history without per-frame allocation.
    this.count = Math.min(this.count + 1, capacity);
    for (let i = this.count - 1; i > 0; i--) {
      points[i].point.copy(points[i - 1].point);
      points[i].age = points[i - 1].age + dt;
      points[i].alpha = points[i - 1].alpha;
    }
    points[0].point.copy(this.tip);
    points[0].age = 0;
    points[0].alpha =
      0.78 *
      smooth(travel / Math.max(dt, 0.001), 1.2, 5) *
      smooth(phase, -0.18, -0.084) *
      (1 - smooth(phase, 0.045, 0.1));

    let distance = 0,
      visible = false;
    for (let i = 0; i < this.count; i++) {
      const { point, age, alpha } = points[i];
      if (i) {
        const previous = points[i - 1].point;
        const segment = point.distanceTo(previous);
        distance += segment;
        if (distance > length)
          point.lerp(previous, (distance - length) / segment);
      }
      const fade =
        alpha * (1 - smooth(Math.max(age / life, distance / length), 0, 1));
      this.positions.setXYZ(i, point.x, point.y, point.z);
      this.colors.setXYZW(i, 1, 1, 1, fade);
      if (fade > 0.04) visible = true;
      if (age >= life || distance >= length) {
        this.count = i + 1;
        break;
      }
    }
    this.root.visible = visible && this.count > 1;
    this.root.geometry.setDrawRange(0, this.count);
    this.positions.needsUpdate = this.colors.needsUpdate = true;
  }
  dispose() {
    this.root.removeFromParent();
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}
