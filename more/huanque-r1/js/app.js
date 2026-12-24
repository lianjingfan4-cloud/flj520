/* ============================================================================
   环雀 R-1 · 渲染与交互（v2）
   - 三光源 + 菲涅尔的材料表现
   - 支持视角目标点（细节特写）
   - ?still=1&view=xxx 静态高清出图模式（供说明书与 A3 设计图使用）
   ========================================================================== */
"use strict";

/* ---------------- 气动解算（与 Python 版一致） ---------------- */
const CFG_A = { R: 0.60, c: 0.90, e: 0.55, cdPod: 0.0183 };
const S_REF = Math.PI * 1.2 * 0.9;
const AR = (Math.PI * 1.2) ** 2 / S_REF;
const LD_RATIO = 0.9 / 1.2;

function camberLineJS(m, p, n, flapDeg, flapX) {
  const xs = [], zs = [];
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    let z = 0;
    if (m > 0) {
      if (x < p) z = m / (p * p) * (2 * p * x - x * x);
      else { const q = 1 - p; z = m / (q * q) * ((1 - 2 * p) + 2 * p * x - x * x); }
    }
    xs.push(x); zs.push(z);
  }
  if (Math.abs(flapDeg) > 1e-6) {
    let pi = 0, best = 1e9;
    for (let i = 0; i < n; i++) { const d = Math.abs(xs[i] - flapX); if (d < best) { best = d; pi = i; } }
    const px = xs[pi], pz = zs[pi], d = -flapDeg * DEG;
    const c = Math.cos(d), s = Math.sin(d);
    for (let i = 0; i < n; i++) {
      if (xs[i] <= flapX) continue;
      const dx = xs[i] - px, dz = zs[i] - pz;
      const rx = dx * c - dz * s, rz = dx * s + dz * c;
      const w = (xs[i] - flapX) / (1 - flapX);
      xs[i] = px + dx + (rx - dx) * w;
      zs[i] = pz + dz + (rz - dz) * w;
    }
  }
  return { xs, zs };
}

function thinAirfoilJS(m, p, alphaDeg, flapDeg, flapX) {
  const n = 121;
  const { xs, zs } = camberLineJS(m, p, n, flapDeg, flapX);
  const th = new Float64Array(n), dz = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    dz[i] = clamp((zs[b] - zs[a]) / Math.max(1e-6, xs[b] - xs[a]), -2, 2);
    th[i] = Math.acos(clamp(1 - 2 * xs[i], -1, 1));
  }
  let I0 = 0, I1 = 0;
  for (let i = 0; i < n - 1; i++) {
    const d = th[i + 1] - th[i];
    I0 += 0.5 * (dz[i] + dz[i + 1]) * d;
    I1 += 0.5 * (dz[i] * Math.cos(th[i]) + dz[i + 1] * Math.cos(th[i + 1])) * d;
  }
  I0 /= Math.PI; I1 *= 2 / Math.PI;
  return { Cl: TAU * (alphaDeg * DEG - I0 + I1 / 2), aL0: -(I0 + I1 / 2) / DEG };
}

function ringSolveJS(alphaDeg, m, t, flapDeg) {
  const th = thinAirfoilJS(m, 0.4, alphaDeg, flapDeg, 0.70);
  let ldPen = LD_RATIO < 0.75
    ? 1 - 0.9 * (0.75 - LD_RATIO) / 0.75
    : 1 - 2.5 * Math.pow(LD_RATIO - 0.75, 1.6);
  ldPen = Math.max(ldPen, 0.3);
  const arLoss = AR / (AR + 2);
  const lip = 1 + 0.1 * Math.min(1, Math.max(0, alphaDeg / 10));
  const eta = 0.52 * arLoss * ldPen * lip * 2;
  let Cl = th.Cl * eta;
  const Re = 4e5;
  const cf = 0.455 / Math.pow(Math.log10(Re), 2.58);
  const ff = 1 + 2 * t + 60 * t ** 4;
  let Cd = cf * 2.02 * 0.93 * ff + 0.0042 * Math.max(0, Math.abs(th.Cl) - 0.8) ** 2
    + Cl * Cl / (Math.PI * CFG_A.e * AR) + CFG_A.cdPod;
  if (alphaDeg > 11.5) { const k = alphaDeg - 11.5; Cl *= Math.max(0.3, 1 - 0.055 * k); Cd += 0.0125 * k; }
  return { Cl, Cd, LD: Cl / Cd, aL0: th.aL0, Cm4: -0.053 };
}

/* ---------------- 状态 ---------------- */
const ui = {
  explode: 0, m: 0.02, t: 0.12, flap: 0, alpha: 4,
  mode: "electric", cut: true, flow: true, spin: true,
  highlight: null, showStruct: true
};
const cam = { yaw: 0.42, pitch: 0.24, dist: 2.95, fov: 36 * DEG, tgt: [0, 0, 0] };
const COL = PAL;

const cv = document.getElementById("scene");
const ctx = cv.getContext("2d", { alpha: false });
let W = 1, H = 1, DPR = 1, meshes = [], items = [];

/* ---------------- 变换 ---------------- */
const cap = 400000;
const cxA = new Float32Array(cap), cyA = new Float32Array(cap), czA = new Float32Array(cap);
const sxA = new Float32Array(cap), syA = new Float32Array(cap);

function explodeOffset(group, t) {
  switch (group) {
    case "skin": return [0.20 * t, 0, 0];        // 沿径向外移（壳体脱开）
    case "skinIn": return [0.20 * t, 0, 0];
    case "propF": return [0, 0, 0.55 * t];
    case "propB": return [0, 0, -0.42 * t];
    case "spinner": return [0, 0, 0.80 * t];
    case "hub": return [0, 0, 0.16 * t];
    case "batt": return [0, -0.52 * t, 0];
    case "payload": return [0, -0.86 * t, 0];
    case "gen": return [0.72 * t, 0.42 * t, 0];
    case "tank": return [-0.78 * t, 0.30 * t, 0];
    case "stator": return [0, 0, -0.10 * t];
    default: return [0, 0, 0];
  }
}
function viewDist() { return cam.dist + 0.75 * (ui.explode / 100); }

function render() {
  const t = ui.explode / 100;
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const D = viewDist();
  const scale = Math.min(W, H) * 0.5 / Math.tan(cam.fov / 2);
  let n = 0;

  for (const mesh of meshes) {
    if (!mesh.visible) continue;
    const nv = mesh.verts.length;
    if (n + nv > cap) break;
    mesh.base = n;
    const off = explodeOffset(mesh.group, t);
    // 壳体爆炸时轻微淡出
    mesh.alpha = (mesh.group === "skin" || mesh.group === "skinIn") ? lerp(0.98, 0.55, t) : 1;
    const grow = (mesh.group === "skin" || mesh.group === "skinIn") ? 1 + 0.16 * t : 1;
    for (let i = 0; i < nv; i++) {
      const v = mesh.verts[i];
      let x = v[0] * grow + off[0], y = v[1] * grow + off[1], z = v[2] + off[2];
      x -= cam.tgt[0]; y -= cam.tgt[1]; z -= cam.tgt[2];
      const X = x * cy - z * sy, Z0 = x * sy + z * cy, Y = y;
      const Y2 = Y * cp - Z0 * sp, Z2 = Y * sp + Z0 * cp;
      cxA[n] = X; cyA[n] = Y2; czA[n] = Z2 + D;
      const s = scale / Math.max(czA[n], 0.05);
      sxA[n] = W * 0.5 + cxA[n] * s;
      syA[n] = H * 0.5 - cyA[n] * s;
      n++;
    }
  }

  for (const it of items) {
    const m = meshes[it.mi];
    if (!m.visible) { it.z = -1e9; continue; }
    const f = m.faces[it.fi];
    let z = 0;
    for (const vi of f) z += czA[m.base + vi];
    it.z = z / f.length;
  }
  items.sort((a, b) => b.z - a.z);

  // 背景
  const g = ctx.createRadialGradient(W * 0.46, H * 0.38, 0, W * 0.46, H * 0.38, Math.max(W, H) * 0.8);
  g.addColorStop(0, "#111820"); g.addColorStop(0.5, "#0a0f16"); g.addColorStop(1, "#05070a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const L1 = norm3(rotDir([-0.42, 0.72, 0.55], cy, sy, cp, sp));
  const L2 = norm3(rotDir([0.55, -0.30, 0.78], cy, sy, cp, sp));
  const L3 = norm3(rotDir([0.20, 0.45, -0.87], cy, sy, cp, sp));

  for (const it of items) {
    if (it.z < -1e8) continue;
    const m = meshes[it.mi], f = m.faces[it.fi];
    const i0 = m.base + f[0], i1 = m.base + f[1], i2 = m.base + f[2];
    const ax = cxA[i1] - cxA[i0], ay = cyA[i1] - cyA[i0], az = czA[i1] - czA[i0];
    const bx = cxA[i2] - cxA[i0], by = cyA[i2] - cyA[i0], bz = czA[i2] - czA[i0];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-12) continue;
    nx /= nl; ny /= nl; nz /= nl;
    if (nz > 0 && m.alpha > 0.9 && m.group !== "skin") { nx = -nx; ny = -ny; nz = -nz; }
    const d1 = Math.max(0, nx * L1[0] + ny * L1[1] + nz * L1[2]);
    const d2 = Math.max(0, nx * L2[0] + ny * L2[1] + nz * L2[2]);
    const d3 = Math.max(0, nx * L3[0] + ny * L3[1] + nz * L3[2]);
    const fres = Math.pow(1 - Math.abs(nz), 3.2);
    const spec = Math.pow(d1, 26) * 0.55 + Math.pow(d3, 8) * 0.12;
    const sh = 0.20 + 0.80 * d1 + 0.26 * d2 + 0.30 * d3;
    const col = m.fcol[it.fi] || m.color;
    let r = col[0] * sh + 26 * fres + 255 * spec;
    let gg = col[1] * sh + 74 * fres + 255 * spec;
    let b = col[2] * sh + 84 * fres + 255 * spec;
    if (ui.highlight === m.group) { r = lerp(r, 63, .5); gg = lerp(gg, 214, .5); b = lerp(b, 224, .5); }
    if (m.alpha < 0.99) ctx.globalAlpha = m.alpha;
    ctx.beginPath();
    ctx.moveTo(sxA[i0], syA[i0]);
    for (let k = 1; k < f.length; k++) ctx.lineTo(sxA[m.base + f[k]], syA[m.base + f[k]]);
    ctx.closePath();
    ctx.fillStyle = "rgb(" + Math.min(255, r | 0) + "," + Math.min(255, gg | 0) + "," + Math.min(255, b | 0) + ")";
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawFlow(scale, D);
}

function rotDir(v, cy, sy, cp, sp) {
  const X = v[0] * cy - v[2] * sy, Z0 = v[0] * sy + v[2] * cy, Y = v[1];
  return [X, Y * cp - Z0 * sp, Y * sp + Z0 * cp];
}
function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

/* ---------------- 气流 ---------------- */
const flow = [];
for (let i = 0; i < 220; i++) {
  flow.push({ r: Math.sqrt(Math.random()) * 0.95, a: Math.random() * TAU, z: lerp(-1.9, 1.7, Math.random()), len: 0.05 + Math.random() * 0.09 });
}
function drawFlow(scale, D) {
  if (!ui.flow) return;
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  ctx.lineCap = "round";
  for (const p of flow) {
    const rin = 0.53;
    let v = p.r < rin ? 3.1 * (1.28 - 0.42 * (p.r / rin) ** 2) : 3.1 * (0.42 + 0.3 * Math.min(1, 0.5 / Math.max(p.r, 0.2)));
    p.z += v * 0.016;
    if (p.z > 1.9) { p.z = -1.9; p.r = Math.sqrt(Math.random()) * 0.95; p.a = Math.random() * TAU; }
    const P = (rr, zz) => {
      let x = p.r * Math.cos(p.a), y = p.r * Math.sin(p.a), z = zz;
      x -= cam.tgt[0]; y -= cam.tgt[1]; z -= cam.tgt[2];
      const X = x * cy - z * sy, Z0 = x * sy + z * cy, Y = y;
      const Y2 = Y * cp - Z0 * sp, Z2 = Y * sp + Z0 * cp + D;
      if (Z2 < 0.08) return null;
      const s = scale / Z2;
      return [W * 0.5 + X * s, H * 0.5 - Y2 * s];
    };
    const a = P(0, p.z), b = P(0, p.z - p.len);
    if (!a || !b) continue;
    const fade = Math.min(1, Math.min(p.z + 1.9, 1.9 - p.z) * 1.4);
    ctx.strokeStyle = "rgba(120,238,248," + (0.05 + 0.28 * fade * (p.r < rin ? 1 : 0.5)) + ")";
    ctx.lineWidth = p.r < rin ? 1.1 : 0.8;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
}

/* ---------------- 装配与可见性 ---------------- */
function rebuild() {
  meshes = buildAircraft(ui, ui.still ? 3 : 1);
  applyVis();
  items = [];
  meshes.forEach((m, mi) => m.faces.forEach((f, fi) => items.push({ mi, fi, z: 0 })));
}

function applyVis() {
  for (const m of meshes) {
    if (m.group === "gen" || m.group === "tank") m.visible = ui.mode === "hybrid";
    if (m.group === "propF" || m.group === "propB" || m.group === "spinner" || m.group === "stator")
      m.visible = ui.mode !== "glide";
    if (!ui.showStruct && (m.group === "rib" || m.group === "act" || m.group === "spar" || m.group === "skinIn"))
      m.visible = false;
  }
}

/* ---------------- 静态出图模式 ---------------- */
const Q = new URLSearchParams(location.search);
ui.still = Q.get("still") === "1";

const VIEWS = {
  assembled: { yaw: 0.42, pitch: 0.24, dist: 2.95, tgt: [0, 0, 0], cut: false, explode: 0 },
  cut: { yaw: 1.02, pitch: 0.17, dist: 3.05, tgt: [0, 0, 0], cut: true, explode: 0 },
  explode: { yaw: 0.62, pitch: 0.30, dist: 3.9, tgt: [0, 0.02, 0], cut: false, explode: 100 },
  mech: { yaw: 0.95, pitch: 0.42, dist: 1.55, tgt: [0.05, 0.55, -0.10], cut: true, explode: 0 },
  front: { yaw: 0.0, pitch: 0.02, dist: 3.0, tgt: [0, 0, 0], cut: false, explode: 0 },
};

/* ---------------- 启动 ---------------- */
function resize() {
  DPR = ui.still ? 2 : Math.min(window.devicePixelRatio || 1, 2);
  const r = cv.getBoundingClientRect();
  W = Math.max(320, r.width); H = Math.max(280, r.height);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

function boot() {
  resize();
  if (ui.still) {
    const v = VIEWS[Q.get("view") || "assembled"] || VIEWS.assembled;
    cam.yaw = v.yaw; cam.pitch = v.pitch; cam.dist = v.dist; cam.tgt = v.tgt.slice();
    ui.cut = v.cut; ui.explode = v.explode;
    if (Q.get("flow") === "0") ui.flow = false;
    if (Q.has("yaw")) cam.yaw = +Q.get("yaw");
    if (Q.has("pitch")) cam.pitch = +Q.get("pitch");
    if (Q.has("dist")) cam.dist = +Q.get("dist");
    if (Q.has("flap")) ui.flap = +Q.get("flap");
    if (Q.has("m")) ui.m = +Q.get("m");
    if (Q.has("mode")) ui.mode = Q.get("mode");
    if (Q.has("flow") === "0") ui.flow = false;
    document.body.classList.add("still");
    rebuild(); render();
    return;
  }
  rebuild(); render(); bindUI(); loop();
}

let lastT = performance.now(), propPhase = 0;
function loop() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (ui.spin) cam.yaw += dt * 0.10;
  render();
  requestAnimationFrame(loop);
}

window.addEventListener("resize", () => { resize(); if (!ui.still) render(); });
window.__R1 = { boot: boot, ui: ui, cam: cam, render: render, rebuild: rebuild, resize: resize, VIEWS: VIEWS };
