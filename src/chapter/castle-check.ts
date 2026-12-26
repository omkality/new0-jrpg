import { FrameSamples } from "../device-check.ts";
import type { ChapterAutoplay } from "./autoplay.ts";

type Phase = ChapterAutoplay["phase"];
export const PHASE_NAMES = {
  forest: "Лес",
  court: "Двор",
  chapel: "Часовня",
  atelier: "Мастерская",
  crypt: "Костница",
  archive: "Архив",
  garden: "Сад пепла",
  clock: "Часовой зал",
  belfry: "Звонница",
} satisfies Record<Phase, string>;

const phases = Object.keys(PHASE_NAMES) as Phase[];
type Activity = "scene" | "puzzle" | "hound" | "moth" | "idle";

// Count a RAF interval exactly once, in the phase that rendered the frame.
// The controller still ticks while holding a static menu. Those callbacks
// contribute to running time but must not inflate rendering throughput.
export class CastleCheck {
  private all = new FrameSamples();
  private puzzles = new FrameSamples();
  private hound = new FrameSamples();
  private moth = new FrameSamples();
  private rooms = new Map(phases.map((id) => [id, new FrameSamples()]));
  private windowMs = 0;
  private windowFrames = 0;
  elapsed = 0;
  contextLosses = 0;
  liveFps = 0;
  add(ms: number, phase: Phase, activity: Activity) {
    if (!Number.isFinite(ms) || ms <= 0) return;
    this.elapsed += ms;
    if (activity === "idle") {
      this.windowMs = this.windowFrames = 0;
      return;
    }
    this.all.add(ms);
    this.rooms.get(phase)!.add(ms);
    if (activity === "puzzle") this.puzzles.add(ms);
    if (activity === "hound") this.hound.add(ms);
    if (activity === "moth") this.moth.add(ms);
    this.windowMs += ms;
    this.windowFrames++;
    if (this.windowMs >= 800) {
      this.liveFps = Math.round((1000 * this.windowFrames) / this.windowMs);
      this.windowMs = this.windowFrames = 0;
    }
  }
  result() {
    const sorted = [...this.all.intervals].sort((a, b) => a - b);
    return {
      overall: this.all.result(),
      puzzles: this.puzzles.result(),
      hound: this.hound.result(),
      moth: this.moth.result(),
      phases: Object.fromEntries(
        phases.map((id) => [id, this.rooms.get(id)!.result()]),
      ),
      elapsed_seconds: this.elapsed / 1000,
      context_losses: this.contextLosses,
      p99_ms: sorted[Math.ceil(sorted.length * 0.99) - 1] ?? 0,
      slowest_ms: sorted.at(-1) ?? 0,
    };
  }
}
