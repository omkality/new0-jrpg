// Capture a real playthrough through the normal controls, including all DOM and sound.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, rename, rm, open } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { playBellRoute } from "./bell-route.mjs";

const [, , url, destination, pass = "fight", vow = "all"] = process.argv;
if (
  !url ||
  !destination ||
  !["fight", "pay"].includes(pass) ||
  !["all", "one"].includes(vow)
)
  throw new Error(
    "Usage: node capture-forest.mjs <loopback chapter URL> <output.mp4> [fight|pay] [all|one]",
  );
const local = new URL(url);
if (!["localhost", "127.0.0.1", "[::1]"].includes(local.hostname))
  throw new Error("Use a local preview for recording");
local.searchParams.set("routeProbe", "1");
const weave = process.env.NEW0_ATELIER === "1",
  gift = process.env.NEW0_GIFT === "1",
  recall = process.env.NEW0_RECALL === "1";
const tower = process.env.NEW0_CASTLE === "1";
const endingOnly = tower && process.env.NEW0_FINAL_ONLY === "1";
const promise = gift || process.env.NEW0_PROMISE === "1";
if (
  gift &&
  (!tower ||
    !weave ||
    pass !== "fight" ||
    process.env.NEW0_SKIP_CLOAK === "1" ||
    vow !== "one" ||
    process.env.NEW0_ARCHIVE !== "release")
)
  throw Error(
    "The special ending needs the atelier, one toll and a released letter",
  );
const archive = process.env.NEW0_ARCHIVE || (tower ? "keep" : undefined);
if (archive && !["release", "keep"].includes(archive))
  throw new Error("Expected release or keep");
const fps = 60,
  sampleRate = 24000,
  audioSeconds = weave ? 585 : tower ? 440 : archive ? 305 : 240,
  output = resolve(destination),
  folder = dirname(output);
const stills = process.env.NEW0_ROUTE_STILLS,
  verify = process.env.NEW0_VERIFY_ROUTE === "1";
await mkdir(folder, { recursive: true });
if (stills) await mkdir(stills, { recursive: true });
const stem = join(folder, ".forest-" + randomUUID());
const video = stem + ".mp4",
  audio = stem + ".wav",
  movie = stem + "-mux.mp4";
const browser = await chromium.launch({
  channel: process.env.NEW0_CHROMIUM === "1" ? "chromium" : "chrome",
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    ...(tower ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : []),
  ],
});
function encode(args, pipe = false) {
  const proc = spawn(
    process.env.FFMPEG || "ffmpeg",
    ["-hide_banner", "-loglevel", "error", "-y", ...args],
    { stdio: [pipe ? "pipe" : "ignore", "ignore", "inherit"] },
  );
  const done = new Promise((resolve) => {
    proc.on("error", (e) => resolve(e));
    proc.on("close", (code) =>
      resolve(code === 0 ? null : new Error("FFmpeg exit " + code)),
    );
  });
  if (pipe) proc.stdin.on("error", () => {});
  return { proc, done };
}
async function exportSound(page, frames, firstFrame) {
  await page.evaluate(async () => {
    window.recordedBellSamples = (
      await window.recordedBellContext.startRendering()
    ).getChannelData(0);
  });
  const n = (frames * sampleRate) / fps,
    h = Buffer.alloc(44);
  h.write("RIFF");
  h.writeUInt32LE(n * 2 + 36, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sampleRate, 24);
  h.writeUInt32LE(sampleRate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(n * 2, 40);
  const f = await open(audio, "w");
  try {
    await f.write(h);
    for (let off = 0; off < n; off += 16_384) {
      const data = await page.evaluate(
        ([off, len]) => {
          const v = window.recordedBellSamples.subarray(off, off + len);
          const pcm = Int16Array.from(v, (a) =>
            Math.round(Math.min(1, Math.max(-1, a)) * 32767),
          );
          return btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)));
        },
        [off + (firstFrame * sampleRate) / fps, Math.min(16_384, n - off)],
      );
      await f.write(Buffer.from(data, "base64"));
    }
  } finally {
    await f.close();
  }
}
let encoder;
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 720 },
    deviceScaleFactor: archive && !verify ? 2 : 1,
    hasTouch: true,
    isMobile: true,
  });
  await page.route("https://telegram.org/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await page.goto(local.href, { waitUntil: "domcontentloaded" });
  await page
    .getByRole("button", { name: "Играть", exact: true })
    .waitFor({ timeout: 90000 });
  const session = await page.context().newCDPSession(page);
  await page.evaluate(
    ({ fps, sampleRate, audioSeconds }) => {
      let clock = performance.now(),
        frames = 0,
        id = 10000;
      const pending = new Map();
      window.requestAnimationFrame = (cb) => {
        pending.set(++id, cb);
        return id;
      };
      window.cancelAnimationFrame = (id) => pending.delete(id);
      const animClock = new WeakMap();
      window.captureForestFrame = (step = 1) => {
        frames += step;
        clock += (1000 * step) / fps;
        const batch = [...pending.values()];
        pending.clear();
        for (const cb of batch) cb(clock);
        // Keep embroidery transitions and the delayed label reveal in sync
        // with game time even during faster-than-real-time verification.
        const panel = document.querySelector("#chapter")?.dataset.screen;
        if (panel === "sunrise" || panel === "tailoring") {
          for (const anim of document.getAnimations()) {
            if (!animClock.has(anim)) {
              animClock.set(anim, clock);
              anim.pause();
            }
            anim.currentTime = clock - animClock.get(anim);
          }
        }
      };
      const ctx = new OfflineAudioContext(
        1,
        audioSeconds * sampleRate,
        sampleRate,
      );
      Object.defineProperty(ctx, "currentTime", { get: () => frames / fps });
      ctx.resume = ctx.suspend = async () => {};
      window.recordedBellContext = ctx;
      window.AudioContext = class {
        constructor() {
          return ctx;
        }
      };
    },
    { fps, sampleRate, audioSeconds },
  );
  if (!verify)
    encoder = encode(
      [
        "-f",
        "image2pipe",
        "-framerate",
        String(fps),
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        tower ? "veryfast" : "medium",
        "-crf",
        tower ? "20" : "18",
        "-pix_fmt",
        "yuv420p",
        video,
      ],
      true,
    );
  let frame = 0,
    firstFrame = 0,
    recording = !endingOnly && (tower || !archive);
  async function advance(count) {
    if (verify || !recording) {
      // Only group ticks on the approach before the selected cut. A normal
      // verification still checks all 60 simulation frames each second.
      await page.evaluate(
        ([n, step]) => {
          for (let i = 0; i < n; i += step)
            window.captureForestFrame(Math.min(step, n - i));
        },
        [count, recording ? 1 : 5],
      );
      frame += count;
      return;
    }
    for (let i = 0; i < count; i++) {
      await page.evaluate(() => window.captureForestFrame());
      const { data } = await session.send("Page.captureScreenshot", {
        format: "jpeg",
        ...(archive
          ? { clip: { x: 0, y: 0, width: 390, height: 720, scale: 2 } }
          : {}),
        quality: 96,
        fromSurface: true,
        optimizeForSpeed: true,
      });
      await new Promise((ok, fail) =>
        encoder.proc.stdin.write(Buffer.from(data, "base64"), (e) =>
          e ? fail(e) : ok(),
        ),
      );
      frame++;
    }
  }
  const marks = {};
  async function mark(id) {
    if ((!tower && id === "archive-start") || (endingOnly && id === "belfry")) {
      recording = true;
      firstFrame = frame;
    }
    if (!recording) return;
    if (id === "label" || id === "recap") {
      const check = await page.evaluate(() => ({
        shown: !document.querySelector("#woven-tag").hidden,
        reward: document.querySelector("#woven-tag").dataset.reward,
        label: document.querySelector("#thread-percent").textContent,
        code: document.querySelector("#thread-code").textContent,
        shop: document.querySelector("#collection").href,
        failed: !document.querySelector("#thread-retry").hidden,
      }));
      console.log("receipt", check);
      const [reward, label, code] = gift
        ? ["discount", "−10%", "DEMO-NEW0-10"]
        : weave || pass === "fight" || !recall
          ? ["shipping", "Бесплатная доставка", "DEMO-NEW0-SHIP"]
          : [undefined, "", ""];
      if (
        check.failed ||
        !check.shop ||
        check.shown !== Boolean(code) ||
        check.reward !== reward ||
        check.label !== label ||
        check.code !== code
      )
        throw Error("Unexpected collection label at dawn");
    }
    marks[id] = Number(((frame - firstFrame) / fps).toFixed(2));
    if (stills) await page.screenshot({ path: join(stills, id + ".png") });
    console.log(id, marks[id]);
  }
  const report = await playBellRoute(page, session, advance, mark, {
    pass,
    vow,
    archive,
    tower,
    weave,
    gift,
    recall,
    explore: process.env.NEW0_EXPLORE === "1",
    ...(promise ? { promise: true } : {}),
    ...(process.env.NEW0_SKIP_CLOAK === "1" ? { sew: false } : {}),
    inspectStairs: verify && process.env.NEW0_VERIFY_COURT === "1",
  });
  if (errors.length) throw new Error(errors.join("\n"));
  if (!verify) {
    encoder.proc.stdin.end();
    const err = await encoder.done;
    if (err) throw err;
    if (frame / fps > audioSeconds)
      throw new Error("Offline audio length exceeded");
    await exportSound(page, frame - firstFrame, firstFrame);
    const mux = encode([
      "-i",
      video,
      "-i",
      audio,
      "-c:v",
      "copy",
      ...(archive
        ? ["-af", "volume=9dB,alimiter=limit=0.82:level=0:latency=1"]
        : []),
      "-c:a",
      "aac",
      "-b:a",
      "64k",
      "-movflags",
      "+faststart",
      "-shortest",
      movie,
    ]);
    const error = await mux.done;
    if (error) throw error;
    await rename(movie, output);
  }
  console.log(
    JSON.stringify({
      output: verify ? null : output,
      frames: frame - firstFrame,
      fps,
      marks,
      report,
    }),
  );
} finally {
  if (encoder && encoder.proc.exitCode === null) encoder.proc.kill();
  await browser.close();
  for (const file of [video, audio, movie]) await rm(file, { force: true });
}
