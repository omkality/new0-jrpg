import { ATTACKS, type Fighter } from "../game.ts";
import { semanticAttackTime } from "../motion-policy.ts";

// The two marks are on the same patch of ground where the conversation starts.
// Only the rendered footwork uses them. Exploration resumes at the player's own feet.
export class Duel {
  readonly hero: Fighter;
  readonly foe: Fighter;
  readonly target;
  readonly eye;
  private readonly distance;
  private readonly beast: boolean;
  static readonly dx = -0.72;
  static readonly dz = Math.sqrt(1 - Duel.dx ** 2);
  constructor(player: Fighter, enemy: Fighter, beast = false) {
    this.beast = beast;
    this.hero = { ...player };
    this.foe = { ...enemy };
    this.distance =
      player.weapon === "spear" ? (beast ? 1.84 : 1.9) : beast ? 1.65 : 1.44;
    if (beast) {
      this.target = { x: enemy.x - 0.42, y: enemy.y + 1.04, z: enemy.z + 0.57 };
      this.eye = { x: enemy.x - 0.32, y: enemy.y + 2.1, z: enemy.z + 4.9 };
      return;
    }
    const x = enemy.x + (Duel.dx * this.distance) / 2;
    const z = enemy.z + (Duel.dz * this.distance) / 2;
    this.target = { x, y: enemy.y + 0.95, z };
    // Look past the pilgrim's right shoulder. Both marks sit inside the clear
    // central bay of the bridge, even with the longer spear in the foreground.
    this.eye = { x: x + 0.1, y: enemy.y + 1.98, z: z + 3.22 };
  }
  sample(player: Fighter, enemy: Fighter) {
    Object.assign(this.hero, player);
    Object.assign(this.foe, enemy);
    // Brief resistance at contact. Recover the lost time smoothly in the
    // follow-through. The simulation and the sound stay on the original tick.
    const receiver = this.hero.mode === "attack" ? this.foe : this.hero;
    const source = receiver === this.foe ? this.hero : this.foe;
    if (
      source.mode === "attack" &&
      (receiver.mode === "hit" || receiver.mode === "dead")
    ) {
      const t = receiver.time;
      const hold =
        source.combo === 3 || receiver.mode === "dead" ? 0.053 : 0.033;
      const u = Math.max(0, Math.min(1, (t - hold) / 0.19));
      const lag = Math.min(t, hold) * (1 - u * u * (3 - 2 * u));
      source.time -= lag;
      receiver.time -= lag;
    }
    const dx = Duel.dx,
      dz = Duel.dz;
    const step = (f: Fighter, enemy: boolean) => {
      if (f.mode !== "attack" && f.mode !== "windup") return 0;
      if (enemy && this.beast) {
        if (f.mode === "windup") return 0;
        // The last planted hind paw releases as the charge accelerates.
        // Carry the weight through contact, brake, then bound back to guard.
        const u = Math.max(0, Math.min(1, (f.time - 0.09) / 0.229));
        const v = Math.max(0, Math.min(1, (f.time - 0.375) / 0.304));
        return (
          (this.distance - 1.084) * (u * u * (3 - 2 * u) - v * v * (3 - 2 * v))
        );
      }
      const time = semanticAttackTime(f, enemy);
      const a = ATTACKS[f.combo - 1];
      const u = Math.min(1, Math.max(0, time / a.contact));
      const v = Math.min(
        1,
        Math.max(0, (time - a.contact) / (a.duration - a.contact)),
      );
      let reach = f.weapon === "unarmed" ? 0.53 : 0.43;
      if (f.weapon === "spear") {
        reach = f.combo === 3 ? 0.48 : 0.24;
        if (this.beast) reach -= 2 - this.distance;
      }
      return (u * u * (3 - 2 * u) - v * v * (3 - 2 * v)) * reach;
    };
    const heroDistance = this.distance - step(this.hero, false);
    const foeDistance = step(this.foe, true);
    this.hero.x = enemy.x + dx * heroDistance;
    this.hero.z = enemy.z + dz * heroDistance;
    this.hero.y = enemy.y;
    this.hero.yaw = Math.atan2(-dx, -dz);
    this.foe.x = enemy.x + dx * foeDistance;
    this.foe.z = enemy.z + dz * foeDistance;
    this.foe.yaw = Math.atan2(dx, dz);
    return this;
  }
}
