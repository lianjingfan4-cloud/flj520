#!/usr/bin/env node
/* =============================================================================
 * 生成占位素材，让页面第一次打开就能看到完整效果（纯 Node，不装依赖）。
 *   node tools/make-placeholders.mjs
 * 换成真实素材后：把文件覆盖到 assets/ 下，并改 config.js 里的 src 路径即可。
 * ============================================================================= */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/* 必须用 fileURLToPath，否则中文路径会被 percent-encode 写成乱码目录 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..") + "/";
mkdirSync(ROOT + "assets/photos", { recursive: true });
mkdirSync(ROOT + "assets/audio", { recursive: true });

/* ---------- PNG（真灰阶渐变 + 圆点，无文字，因为不需要字体） ---------- */
const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
const crc32 = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, px) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    px.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]);
}
function gradient(w, h, c1, c2, dots) {
  const px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = (x / w * 0.45 + y / h * 0.55);
    let r = c1[0] + (c2[0] - c1[0]) * t, g = c1[1] + (c2[1] - c1[1]) * t, b = c1[2] + (c2[2] - c1[2]) * t;
    for (const d of dots) {
      const dx = x - d.x, dy = y - d.y;
      if (dx * dx + dy * dy < d.r * d.r) { r = d.c[0]; g = d.c[1]; b = d.c[2]; }
      else if (dx * dx + dy * dy < (d.r + 14) * (d.r + 14)) { r = 255; g = 255; b = 255; }
    }
    const i = (y * w + x) * 3;
    px[i] = r | 0; px[i + 1] = g | 0; px[i + 2] = b | 0;
  }
  return px;
}
const W = 900, H = 1200;
const sets = [
  { f: "01.png", c: [[255, 214, 224], [240, 165, 190]], d: [{ x: W * .5, y: H * .42, r: 210, c: [255, 246, 249] }] },
  { f: "02.png", c: [[214, 231, 255], [176, 199, 240]], d: [{ x: W * .38, y: H * .5, r: 170, c: [255, 250, 235] }, { x: W * .7, y: H * .3, r: 70, c: [255, 255, 255] }] },
  { f: "03.png", c: [[255, 236, 205], [245, 198, 142]], d: [{ x: W * .5, y: H * .45, r: 250, c: [255, 252, 244] }] },
];
for (const s of sets) {
  const buf = png(W, H, gradient(W, H, s.c[0], s.c[1], s.d));
  writeFileSync(ROOT + "assets/photos/" + s.f, buf);
  console.log("照片占位 → assets/photos/" + s.f, (buf.length / 1024).toFixed(0) + "KB");
}

/* ---------- WAV 占位音频（浏览器一定放得响，方便先测流程） ---------- */
function wav(samples, rate = 44100) {
  const n = samples.length, buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-1, Math.min(1, samples[i])) * 32767 | 0, 44 + i * 2);
  return buf;
}
function chime(notes, dur) {
  const rate = 44100, out = [];
  for (const [f, t0] of notes) {
    const s0 = Math.floor(t0 * rate), len = Math.floor(dur * rate);
    for (let i = 0; i < len; i++) {
      const t = i / rate, env = Math.exp(-3.2 * t) * Math.min(1, t * 60);
      const v = Math.sin(2 * Math.PI * f * t) * 0.55 + Math.sin(4 * Math.PI * f * t) * 0.14;
      const idx = s0 + i;
      while (out.length <= idx) out.push(0);
      out[idx] += v * env * 0.5;
    }
  }
  return out.map((v) => Math.tanh(v));
}
writeFileSync(ROOT + "assets/audio/01.wav", wav(chime([[523.25, 0], [659.25, .28], [783.99, .56], [1046.5, .84]], 1.2)));
writeFileSync(ROOT + "assets/audio/02.wav", wav(chime([[392, 0], [523.25, .3], [659.25, .6], [880, .9]], 1.4)));
console.log("音频占位 → assets/audio/01.wav, 02.wav");
console.log("\n完成。真实素材请转成：照片 jpg/webp · 语音 mp3/m4a · 视频 mp4(H.264)");
