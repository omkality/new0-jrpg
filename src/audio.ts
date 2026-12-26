// Original temporary sound design. No third-party samples or music.
// Pressure envelopes for contact, friction and a slowly receding current.
const contact = Float32Array.of(0, 1, 0.72, 0.42, 0.22, 0.1, 0.04, 0.02, 0);
const brush = Float32Array.of(0, 0.4, 1, 0.56, 0.68, 0.33, 0.12, 0);
const swell = Float32Array.of(
  0,
  0.18,
  0.61,
  1,
  0.89,
  0.73,
  0.39,
  0.13,
  0.04,
  0,
);

// Impulses from individual grains of sand, dry leaves or ripples break
// up the smooth pressure curve as the material gives way.
function grains(count: number) {
  const shape = new Float32Array(count);
  for (let i = 1; i < count - 1; i++) {
    const t = i / count;
    const pressure = Math.min(t * 5, (1 - t) * 1.5);
    shape[i] = pressure * (0.18 + Math.random() ** 4);
  }
  return shape;
}

export class Sound {
  enabled = false;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambience: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private room: ConvolverNode | null = null;
  constructor(private ambient = true) {}

  async toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      if (!this.context) this.setup();
      await this.context?.resume();
    }
    if (this.master && this.context)
      this.master.gain.setTargetAtTime(
        this.enabled ? 0.16 : 0,
        this.context.currentTime,
        0.15,
      );
    return this.enabled;
  }
  private setup() {
    const context = new AudioContext();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    if (!this.ambient) return;
    this.ambience = context.createGain();
    this.ambience.gain.value = 0.13;
    this.ambience.connect(this.master);
    for (const frequency of [55, 82.41, 110.2, 164.81]) {
      const oscillator = context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      oscillator.connect(this.ambience);
      oscillator.start();
    }
  }
  play(type: "step" | "hit" | "guard" | "pulse" | "secret" | "click" | "win") {
    if (!this.enabled || !this.context || !this.master) return;
    if (type === "step") return this.step("stone");
    if (type === "click") {
      const touch = this.foley(false);
      touch?.(0, 0.085, 420, 0.83, contact);
      touch?.(0.008, 0.062, 1280, 0.34, contact);
      return;
    }
    const c = this.context;
    const now = c.currentTime;
    const frequencies =
      type === "pulse"
        ? [110, 165, 220]
        : type === "secret" || type === "win"
          ? [220, 330, 440, 660]
          : [type === "hit" ? 70 : 440];
    frequencies.forEach((frequency, i) => {
      const oscillator = c.createOscillator();
      const gain = c.createGain();
      const start = now + i * 0.07;
      const duration = type === "pulse" || type === "win" ? 0.65 : 0.2;
      oscillator.type = type === "hit" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(30, frequency * 0.65),
        start + duration,
      );
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(
        0.45 / frequencies.length,
        start + 0.008,
      );
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.master!);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    });
  }
  suspend() {
    void this.context?.suspend();
  }
  // Share one noise buffer. Each gesture takes different, uncorrelated slices
  // and excites the resonances of the material, with no looping voices.
  private foley(enclosed = true) {
    if (!this.enabled || !this.context || !this.master) return;
    const c = this.context,
      master = this.master;
    if (!this.noise) {
      this.noise = c.createBuffer(1, c.sampleRate * 6, c.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
    }
    if (enclosed && !this.room) {
      // Short diffuse reflections from the same stone interior. One shared
      // impulse response, starting 24 ms after the dry signal.
      this.room = c.createConvolver();
      const impulse = c.createBuffer(
        1,
        Math.ceil(c.sampleRate * 0.52),
        c.sampleRate,
      );
      const tail = impulse.getChannelData(0);
      for (let i = Math.floor(c.sampleRate * 0.024); i < tail.length; i++) {
        const t = i / c.sampleRate;
        tail[i] =
          (2 * Math.random() - 1) *
          Math.exp(-t * 10) *
          Math.sqrt(13 / c.sampleRate);
      }
      this.room.normalize = false;
      this.room.buffer = impulse;
      this.room.connect(master);
    }
    const noise = this.noise,
      now = c.currentTime;
    return (
      delay: number,
      duration: number,
      hz: number,
      strength: number,
      shape = brush,
      q = 1,
    ) => {
      const start = now + delay;
      const source = c.createBufferSource();
      source.buffer = noise;
      const body = c.createBiquadFilter(),
        damp = c.createBiquadFilter();
      body.type = "bandpass";
      body.frequency.value = hz;
      body.Q.value = q;
      damp.type = "lowpass";
      damp.frequency.value = Math.min(2300, hz * 2);
      damp.Q.value = -2;
      // Compensate for the noise bandwidth, including in the 24 kHz recorder.
      const level = 0.32 * strength * Math.sqrt((q * c.sampleRate) / (48 * hz));
      const envelope = c.createGain();
      envelope.gain.setValueCurveAtTime(
        shape.map((v) => v * level),
        start,
        duration,
      );
      source.connect(body).connect(damp).connect(envelope).connect(master);
      if (enclosed && this.room) envelope.connect(this.room);
      source.onended = () => {
        source.disconnect();
        body.disconnect();
        damp.disconnect();
        envelope.disconnect();
      };
      source.start(start, Math.random() * (noise.duration - duration));
      source.stop(start + duration);
    };
  }
  private blow = 0;
  swing(delay: number, heavy: boolean) {
    const air = this.foley();
    if (!air) return;
    const start = Math.max(0, delay - (heavy ? 0.23 : 0.145));
    air(
      start,
      heavy ? 0.29 : 0.19,
      heavy ? 295 : 475,
      heavy ? 1.94 : 1.4,
      swell,
      1.6,
    );
    air(
      start + 0.05,
      heavy ? 0.21 : 0.125,
      1140 + Math.random() * 280,
      0.72,
      swell,
      1.1,
    );
  }
  strike(incoming: boolean, weighty: boolean, silk: boolean) {
    const impact = this.foley();
    if (!impact) return;
    const variation = [1, 0.89, 1.09, 0.94, 1.04][this.blow++ % 5];
    const force = weighty ? 1.26 : 1;
    impact(
      0,
      0.143,
      (weighty ? 105 : 147) * variation,
      3.9 * force,
      contact,
      2.8,
    );
    impact(
      0.004,
      0.088,
      (incoming ? 420 : 740) * variation,
      2.45 * force,
      contact,
      1.3,
    );
    if (silk) {
      impact(0.014, 0.24, 1080 * variation, 1.86, grains(73), 1.7);
      impact(0.068, 0.23, 560, 1.1, grains(48));
    } else {
      impact(0.013, 0.135, 1570 * variation, 0.85, contact, 3.6);
      impact(0.021, 0.18, 336 * variation, 1.05, grains(42), 1.7);
    }
  }
  step(surface: "earth" | "stone" | "wood"): void {
    const foot = this.foley(surface !== "earth");
    if (!foot) return;
    const weight = 0.76 + Math.random() * 0.38;
    const toe = 0.028 + Math.random() * 0.035;
    const pitch = 0.93 + Math.random() * 0.14;
    foot(0, 0.135, 125 * pitch, 1.75 * weight, contact, 1.8);
    if (surface === "earth") {
      foot(0.005, 0.093, 395, 0.99 * weight, contact);
      foot(0.01, 0.22, 1300 * pitch, 0.93 * weight, grains(74));
      foot(toe, 0.19, 680, 0.95 * weight, grains(40));
    } else if (surface === "wood") {
      foot(0, 0.128, 263 * pitch, 1.07 * weight, contact, 4);
      foot(toe, 0.115, 480 * pitch, 0.5, contact, 3.4);
      foot(toe, 0.184, 725, 0.63, grains(48), 3);
    } else {
      foot(0.003, 0.095, 356 * pitch, 0.78 * weight, contact, 2);
      foot(toe, 0.13, 1180 * pitch, 0.66 * weight, grains(52));
      foot(toe + 0.018, 0.315, 201, 0.5, contact);
    }
  }
  fabric(draw: boolean, snag = false) {
    const cloth = this.foley();
    if (!cloth) return;
    if (draw) {
      cloth(0.14, 1.8, 302, 0.92, swell, 1.7);
      cloth(0.31, 1.4, 810, 0.6, grains(118));
      for (const t of [0.28, 0.5, 0.89, 1.31, 1.66])
        cloth(t, 0.1, 540, 0.43, contact, 4);
    } else {
      cloth(0, 0.15, snag ? 214 : 665, 0.75, contact, 3);
      cloth(0.03, 0.24, snag ? 405 : 1180, 0.39, grains(49));
    }
  }
  beast(cue: "moth" | "hound"): void {
    const voice = this.foley();
    if (!voice) return;
    if (cue === "moth") {
      for (const t of [
        0, 0.074, 0.138, 0.209, 0.266, 0.345, 0.518, 0.6, 0.72,
      ]) {
        const force = 1.1 - t * 0.6;
        voice(t, 0.095, 294, force * 0.83);
        voice(
          t + 0.012,
          0.117,
          1290 + Math.random() * 410,
          force * 1.15,
          grains(30),
        );
      }
    } else {
      // Rough, uneven pulses of the same breath across the throat resonances.
      const growl = Float32Array.from({ length: 240 }, (_, i) => {
        const breath = Math.min(1, i / 33, (239 - i) / 85);
        const phase =
          i * 1.5 -
          i * i * 0.0017 +
          0.6 * Math.sin(i / 4) +
          Math.random() * 0.34;
        return (
          breath *
          (0.82 + 0.18 * Math.sin(i / 18)) *
          (0.58 + 0.41 * Math.sin(phase))
        );
      });
      voice(0, 1.47, 98, 1.95, growl, 2.4);
      voice(0, 1.47, 245, 1.31, growl, 2.1);
      voice(0, 1.47, 570, 0.74, growl, 2.3);
      voice(0.89, 0.81, 740, 0.32, swell);
    }
  }
  archive(
    cue:
      | "turn"
      | "gate"
      | "open"
      | "fill"
      | "drain"
      | "pour"
      | "balanced"
      | "release"
      | "keep"
      | "splash",
  ): void {
    const sound = this.foley();
    if (!sound) return;
    const ripples = (start: number, duration: number, strength: number) => {
      const count = Math.ceil(155 * duration);
      sound(start, duration, 882, strength, grains(count), 4.7);
      sound(start, duration, 1460, strength * 0.84, grains(count), 3.4);
      sound(start, duration, 2050, strength * 0.61, grains(count * 2), 3);
    };
    switch (cue) {
      case "turn": {
        const pitch = 0.93 + Math.random() * 0.14;
        sound(0, 0.2, 515 * pitch, 1.42, grains(80), 2);
        sound(0.18, 0.092, 290 * pitch, 1.16, contact, 2);
        sound(0.18, 0.127, 1024 * pitch, 0.6, contact, 14);
        break;
      }
      case "gate":
        sound(0, 1.77, 134, 1.18, swell);
        for (const t of [0.12, 0.45, 0.75, 1.03]) {
          sound(t, 0.19, 330, 0.72, contact, 4);
          sound(t + 0.03, 0.28, 803, 0.41, contact, 11);
        }
        sound(1.31, 0.68, 173, 1.09, contact);
        break;
      case "open":
        // The channel fills in stages. The low rumble outlasts the surface wash.
        sound(0.21, 0.43, 172, 1.26, contact);
        sound(0.23, 1.21, 290, 0.93);
        sound(0.24, 4.96, 123, 1.4, swell);
        sound(0.42, 3.9, 423, 1.05, swell);
        sound(0.84, 1.77, 860, 0.56, swell);
        ripples(0.36, 4.24, 0.86);
        sound(1.98, 1.95, 715, 0.6, swell);
        sound(2.84, 2.29, 296, 0.78, swell);
        break;
      case "fill":
      case "drain":
      case "pour": {
        const hz = cue === "fill" ? 624 : cue === "drain" ? 317 : 472;
        sound(0, 0.68, hz, 0.78, swell);
        ripples(0, 0.65, 0.86);
        sound(0.05, 0.49, hz * 1.92, 0.92, grains(120));
        sound(0.18, 0.37, hz * 1.49, 0.82, grains(74));
        sound(0.21, 0.65, hz * 0.6, 0.41, swell);
        break;
      }
      case "balanced":
        sound(0.52, 0.26, 420, 1.12, contact);
        sound(0.52, 0.42, 1150, 0.63, contact, 9);
        sound(0.53, 1.08, 436, 0.7, contact, 7);
        break;
      case "release":
        sound(0, 0.39, 1630, 1.23, grains(71));
        ripples(0.18, 1.94, 0.59);
        sound(0.24, 0.48, 930, 0.68);
        sound(0.35, 1.61, 545, 0.77, swell);
        sound(0.45, 2.66, 210, 0.67, swell);
        break;
      case "keep":
        sound(0, 0.32, 1320, 1.21, grains(51));
        sound(0.19, 0.47, 1730, 0.73);
        sound(0.56, 0.17, 510, 0.83, contact);
        sound(0.56, 0.39, 117, 1.7, contact);
        break;
      case "splash":
        sound(0, 0.33, 680, 0.53);
        break;
    }
  }
  bell() {
    if (!this.enabled || !this.context || !this.master) return;
    const c = this.context,
      now = c.currentTime;
    for (const [hz, amplitude, decay] of [
      [168, 0.47, 2.9],
      [344, 0.31, 2.1],
      [421, 0.21, 1.6],
      [690, 0.13, 1.15],
      [933, 0.06, 0.48],
    ]) {
      const voice = c.createOscillator(),
        envelope = c.createGain();
      voice.frequency.value = hz;
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(amplitude, now + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0002, now + decay);
      voice.connect(envelope);
      envelope.connect(this.master);
      voice.onended = () => {
        voice.disconnect();
        envelope.disconnect();
      };
      voice.start(now);
      voice.stop(now + decay + 0.03);
    }
  }
  resume() {
    if (this.enabled) void this.context?.resume();
  }
}
