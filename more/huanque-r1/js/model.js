/* ============================================================================
   环雀 R-1 · 参数化机体模型（供交互演示与静态出图共用）
   ----------------------------------------------------------------------------
   坐标系：机体轴 +Z 指向飞行方向；环翼位于 XY 平面，绕 Z 轴回转。
   径向：r = R + y·c（y 为翼型厚度坐标，单位弦长）
   轴向：z = (x − 0.5)·c
   所有尺寸单位：米
   ========================================================================== */
"use strict";

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;

const CUT_A = 2.34, CUT_B = 3.96;   // 剖切扇区（弧度）

const CFG = {
  R: 0.600,           // 环翼中径半径
  c: 0.900,           // 弦长
  rHub: 0.088,        // 中央毂半径
  rProp: 0.515,       // 桨尖半径
  tSkin: 0.0030,      // 蒙皮厚度
  zSparF: -0.216,     // 前梁位置 z（x=0.26c）
  zSparR: 0.045,      // 后梁位置 z（x=0.55c）
  nRib: 18,           // 肋数
  nAct: 12,           // 作动器组数
};

/* ---------------------------------------------------------------------------
   1. 翼型几何（含柔性后缘）
   ------------------------------------------------------------------------- */
function airfoilProfile(m, p, t, n, flapDeg, flapX) {
  const xu = [], yu = [], xl = [], yl = [];
  for (let i = 0; i < n; i++) {
    const beta = Math.PI * i / (n - 1);
    const x = 0.5 * (1 - Math.cos(beta));
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.1260 * x - 0.3516 * x * x
      + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    let yc = 0, dyc = 0;
    if (m > 0) {
      if (x < p) { yc = m / (p * p) * (2 * p * x - x * x); dyc = 2 * m / (p * p) * (p - x); }
      else {
        const q = 1 - p;
        yc = m / (q * q) * ((1 - 2 * p) + 2 * p * x - x * x);
        dyc = 2 * m / (q * q) * (p - x);
      }
    }
    const th = Math.atan(dyc);
    xu.push(x - yt * Math.sin(th)); yu.push(yc + yt * Math.cos(th));
    xl.push(x + yt * Math.sin(th)); yl.push(yc - yt * Math.cos(th));
  }
  const pts = [];
  for (let i = n - 1; i >= 0; i--) pts.push({ x: xu[i], y: yu[i] });
  for (let i = 1; i < n; i++) pts.push({ x: xl[i], y: yl[i] });
  if (Math.abs(flapDeg) > 1e-6) morphTE(pts, flapX, -flapDeg * DEG);
  return pts;
}

function morphTE(pts, xh, delta) {
  let pi = 0, best = 1e9;
  for (let i = 0; i < pts.length; i++) {
    const d = Math.abs(pts[i].x - xh); if (d < best) { best = d; pi = i; }
  }
  const px = pts[pi].x, py = pts[pi].y;
  const c = Math.cos(delta), s = Math.sin(delta);
  for (const q of pts) {
    if (q.x <= xh) continue;
    const dx = q.x - px, dy = q.y - py;
    const w = (q.x - xh) / Math.max(1e-6, 1 - xh);
    const rx = dx * c - dy * s, ry = dx * s + dy * c;
    q.x = px + dx + (rx - dx) * w;
    q.y = py + dy + (ry - dy) * w;
  }
}

/* 闭合轮廓沿法向内缩 d（用于薄壁内表面） */
function offsetInward(pts, d) {
  const N = pts.length, out = [];
  let area = 0;
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[(i + 1) % N];
    area += a.x * b.y - b.x * a.y;
  }
  const sgn = area > 0 ? 1 : -1;      // 轮廓方向决定内法向符号
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    let tx = b.x - a.x, ty = b.y - a.y;
    const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    const nx = -sgn * ty, ny = sgn * tx;   // 指向内部（CCW 轮廓时取左法向的负向）
    out.push({ x: pts[i].x + nx * d, y: pts[i].y + ny * d });
  }
  return out;
}

/* ---------------------------------------------------------------------------
   2. 网格构造器
   ------------------------------------------------------------------------- */
function mesh(color, group) {
  return { verts: [], faces: [], fcol: [], color, group, alpha: 1, visible: true };
}
function addQuad(M, a, b, c, d, col) {
  M.faces.push([a, b, c, d]);
  M.fcol.push(col || M.color);
}
function addTri(M, a, b, c, col) {
  M.faces.push([a, b, c]);
  M.fcol.push(col || M.color);
}
function V(M, x, y, z) { M.verts.push([x, y, z]); return M.verts.length - 1; }

/* 回转曲面：profile 为 (x∈[0,1], y) 的闭合轮廓 */
function revolve(M, prof, seg, a0, a1, radialScale, colFn) {
  const N = prof.length;
  const base = M.verts.length;
  const nSeg = Math.max(3, Math.round(seg * Math.abs(a1 - a0) / TAU));
  for (let j = 0; j <= nSeg; j++) {
    const a = a0 + (a1 - a0) * j / nSeg;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < N; k++) {
      const r = (CFG.R + prof[k].y * CFG.c) * (radialScale || 1);
      const z = (prof[k].x - 0.5) * CFG.c;
      V(M, r * ca, r * sa, z);
    }
  }
  for (let j = 0; j < nSeg; j++) {
    for (let k = 0; k < N; k++) {
      const k2 = (k + 1) % N;
      const i0 = base + j * N + k, i1 = base + j * N + k2;
      const i2 = base + (j + 1) * N + k2, i3 = base + (j + 1) * N + k;
      const xm = 0.5 * (prof[k].x + prof[k2].x);
      addQuad(M, i0, i1, i2, i3, colFn ? colFn(xm) : null);
    }
  }
  return nSeg;
}

/* 环形梁：绕 Z 轴回转一个 (dr, dz) 矩形截面 */
function sparRing(M, zc, dr, dz, rMid, seg, col) {
  const sec = [
    { x: 0.5 + (zc - dz / 2) / CFG.c, y: (rMid - dr / 2 - CFG.R) / CFG.c },
    { x: 0.5 + (zc + dz / 2) / CFG.c, y: (rMid - dr / 2 - CFG.R) / CFG.c },
    { x: 0.5 + (zc + dz / 2) / CFG.c, y: (rMid + dr / 2 - CFG.R) / CFG.c },
    { x: 0.5 + (zc - dz / 2) / CFG.c, y: (rMid + dr / 2 - CFG.R) / CFG.c },
  ];
  revolve(M, sec, seg, 0, TAU, 1, () => col);
}

/* 肋：径向平面内的薄板，(r,z) 平面轮廓沿周向加厚 */
function rib(M, profIn, theta, thick, col) {
  const N = profIn.length;
  const base = M.verts.length;
  const ct = Math.cos(theta), st = Math.sin(theta);
  const dx = -st * thick / 2, dy = ct * thick / 2;   // 周向偏移向量
  for (let k = 0; k < N; k++) {
    const r = CFG.R + profIn[k].y * CFG.c, z = (profIn[k].x - 0.5) * CFG.c;
    V(M, r * ct + dx, r * st + dy, z);
  }
  for (let k = 0; k < N; k++) {
    const r = CFG.R + profIn[k].y * CFG.c, z = (profIn[k].x - 0.5) * CFG.c;
    V(M, r * ct - dx, r * st - dy, z);
  }
  // 两侧大面（扇形三角化）
  let cr = 0, cz = 0;
  for (let k = 0; k < N; k++) { cr += CFG.R + profIn[k].y * CFG.c; cz += (profIn[k].x - 0.5) * CFG.c; }
  cr /= N; cz /= N;
  const cA = V(M, cr * ct + dx, cr * st + dy, cz);
  const cB = V(M, cr * ct - dx, cr * st - dy, cz);
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N;
    addTri(M, cA, base + k, base + k2, col);
    addTri(M, cB, base + N + k2, base + N + k, col);
    addQuad(M, base + k, base + N + k, base + N + k2, base + k2, col);
  }
}

/* 局部坐标系下的盒子：origin 为径向位置，theta 为周向角 */
function localBox(M, theta, r, z, wRad, wTan, wAx, col) {
  const ct = Math.cos(theta), st = Math.sin(theta);
  const base = M.verts.length;
  const P = (dr, dt, dz) => {
    const rr = r + dr, tt = dt, zz = z + dz;
    return V(M, rr * ct - tt * st, rr * st + tt * ct, zz);
  };
  const h = [wRad / 2, wTan / 2, wAx / 2];
  const idx = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])
    idx.push(P(sx * h[0], sy * h[1], sz * h[2]));
  // 顶点顺序: 000,001,010,011,100,101,110,111 → 位序 (sx,sy,sz)
  const q = [
    [0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1],
    [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3],
  ];
  for (const f of q) addQuad(M, idx[f[0]], idx[f[1]], idx[f[2]], idx[f[3]], col);
}

/* 圆柱（沿 Z 轴），返回顶点起始索引 */
function cylZ(M, x0, y0, r, z0, z1, seg, col) {
  const base = M.verts.length;
  for (let j = 0; j <= seg; j++) {
    const a = TAU * j / seg, ca = Math.cos(a), sa = Math.sin(a);
    V(M, x0 + r * ca, y0 + r * sa, z0);
    V(M, x0 + r * ca, y0 + r * sa, z1);
  }
  for (let j = 0; j < seg; j++) {
    const a = base + j * 2, b = a + 1, c = a + 2, d = a + 3;
    addQuad(M, a, b, d, c, col);
  }
  const c0 = V(M, x0, y0, z0), c1 = V(M, x0, y0, z1);
  for (let j = 0; j < seg; j++) {
    const a = base + j * 2, b = base + (j + 1) * 2;
    addTri(M, c0, b, a, col);
    addTri(M, c1, a + 1, b + 1, col);
  }
  return base;
}

/* 圆锥/整流罩（沿 Z） */
function coneZ(M, x0, y0, r, z0, z1, seg, col) {
  const base = M.verts.length, ring = [];
  for (let j = 0; j < seg; j++) {
    const a = TAU * j / seg;
    ring.push(V(M, x0 + r * Math.cos(a), y0 + r * Math.sin(a), z0));
  }
  const tip = V(M, x0, y0, z1);
  const c0 = V(M, x0, y0, z0);
  for (let j = 0; j < seg; j++) {
    const a = ring[j], b = ring[(j + 1) % seg];
    addTri(M, a, b, tip, col);
    addTri(M, c0, b, a, col);
  }
}

/* 扭转桨叶：span 方向 r，chord 方向 s，β 为桨距角 */
function blade(M, r0, r1, nSpan, nChord, phase, dir, col) {
  const base = M.verts.length;
  for (let i = 0; i <= nSpan; i++) {
    const u = i / nSpan;
    const r = lerp(r0, r1, u);
    const chord = (0.082 - 0.030 * u) * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.25)));
    const beta = Math.atan(0.62 / (TAU * Math.max(r, 0.05))) * 0.85 + 0.14 * (1 - u);
    const sweep = 0.045 * u * u;               // 后掠
    const th0 = phase + dir * sweep / Math.max(r, 0.1);
    const ct = Math.cos(th0), st = Math.sin(th0);
    for (let j = 0; j <= nChord; j++) {
      const sc = (j / nChord - 0.5) * chord;
      const x = r * ct - sc * st * Math.cos(beta);
      const y = r * st + sc * ct * Math.cos(beta);
      const z = sc * Math.sin(beta) * dir;
      V(M, x, y, z);
    }
  }
  const W = nChord + 1;
  for (let i = 0; i < nSpan; i++) {
    for (let j = 0; j < nChord; j++) {
      const a = base + i * W + j, b = a + 1, c = a + W + 1, d = a + W;
      addQuad(M, a, b, c, d, col);
      addQuad(M, d, c, b, a, col);            // 双面
    }
  }
}

/* 翼型截面静子叶片：从毂到内壁径向拉伸 */
function statorVane(M, theta, r0, r1, chord, thick, col) {
  const prof = airfoilProfile(0, 0.4, thick, 9, 0, 0.7);
  const N = prof.length;
  const base = M.verts.length;
  const ct = Math.cos(theta), st = Math.sin(theta);
  for (let i = 0; i < 2; i++) {
    const r = i ? r1 : r0;
    for (let k = 0; k < N; k++) {
      const zc = (prof[k].x - 0.5) * chord;
      const tang = prof[k].y * chord;
      V(M, (r) * ct - tang * st, (r) * st + tang * ct, zc);
    }
  }
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N;
    addQuad(M, base + k, base + k2, base + N + k2, base + N + k, col);
  }
}

/* ---------------------------------------------------------------------------
   3. 全机装配
   ------------------------------------------------------------------------- */
const PAL = {
  skinF: [96, 108, 122],   // 前段硬壳（碳）
  skinM: [58, 82, 92],     // 中段柔性蒙皮（青灰）
  skinT: [122, 132, 144],  // 后缘柔性段
  rib: [116, 126, 138],
  spar: [168, 176, 186],
  act: [198, 148, 84],
  hub: [92, 102, 116],
  motor: [120, 130, 144],
  stator: [124, 136, 150],
  prop: [156, 168, 182],
  batt: [176, 126, 72],
  gen: [112, 120, 134],
  tank: [92, 146, 156],
  payload: [104, 112, 126],
};

/* 剖切端面：外轮廓与内轮廓之间的一圈薄带 */
function rim(M, profOut, profIn, theta, col) {
  const N = profOut.length;
  const base = M.verts.length;
  const ct = Math.cos(theta), st = Math.sin(theta);
  for (let k = 0; k < N; k++) {
    const r = CFG.R + profOut[k].y * CFG.c, z = (profOut[k].x - 0.5) * CFG.c;
    V(M, r * ct, r * st, z);
  }
  for (let k = 0; k < N; k++) {
    const r = CFG.R + profIn[k].y * CFG.c, z = (profIn[k].x - 0.5) * CFG.c;
    V(M, r * ct, r * st, z);
  }
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N;
    addQuad(M, base + k, base + k2, base + N + k2, base + N + k, col);
  }
}

function buildAircraft(ui, detail) {
  const segSkin = detail >= 2 ? 96 : 56;
  const nProf = detail >= 2 ? 32 : 20;
  const prof = airfoilProfile(ui.m, 0.4, ui.t, nProf, ui.flap, 0.70);
  const profIn = offsetInward(prof, CFG.tSkin / CFG.c);
  const out = [];

  // ---- 蒙皮（外壳 + 内壳），按弦向分三段着色 ----
  const skin = mesh(PAL.skinF, "skin");
  const colFn = (xm) => xm < 0.55 ? PAL.skinF : (xm < 0.78 ? PAL.skinM : PAL.skinT);
  const A0 = ui.cut ? CUT_B : 0, A1 = ui.cut ? CUT_A + TAU : TAU;
  revolve(skin, prof, segSkin, A0, A1, 1, colFn);
  const skinIn = mesh(PAL.skinM, "skinIn");
  revolve(skinIn, profIn, segSkin, A0, A1, 1, () => [70, 78, 88]);
  if (ui.cut) { rim(skin, prof, profIn, CUT_A, [150,168,182]); rim(skin, prof, profIn, CUT_B, [150,168,182]); }
  out.push(skin, skinIn);

  // ---- 梁（前后各一道环形梁） ----
  const spars = mesh(PAL.spar, "spar");
  sparRing(spars, CFG.zSparF, 0.042, 0.030, CFG.R, Math.max(24, segSkin / 2), PAL.spar);
  sparRing(spars, CFG.zSparR, 0.034, 0.024, CFG.R, Math.max(24, segSkin / 2), PAL.spar);
  out.push(spars);

  // ---- 肋 ----
  const ribs = mesh(PAL.rib, "rib");
  const nRib = detail >= 2 ? CFG.nRib : 16;
  const profRib = offsetInward(prof, (CFG.tSkin * 1.15) / CFG.c);
  for (let i = 0; i < nRib; i++) {
    rib(ribs, profRib, TAU * i / nRib, 0.0022, PAL.rib);
  }
  out.push(ribs);

  // ---- 作动器组（12 组：舵机 + 摇臂 + 推杆） ----
  const act = mesh(PAL.act, "act");
  const nAct = CFG.nAct;
  for (let i = 0; i < nAct; i++) {
    const th = TAU * i / nAct + Math.PI / nAct;
    const rAct = CFG.R + 0.012;
    // 舵机本体
    localBox(act, th, rAct, -0.10, 0.026, 0.038, 0.030, PAL.act);
    // 摇臂（横向小块）
    localBox(act, th, rAct + 0.030, -0.10, 0.014, 0.014, 0.022, [214, 170, 104]);
    // 推杆（沿轴向伸向后缘）
    const base = act.verts.length;
    const ct = Math.cos(th), st = Math.sin(th);
    const r0 = rAct + 0.030, z0 = -0.086, z1 = 0.24;
    localBox(act, th, r0, (z0 + z1) / 2, 0.008, 0.008, (z1 - z0), [206, 160, 96]);
    // 后缘接头
    localBox(act, th, r0 + 0.006, z1, 0.012, 0.016, 0.020, [190, 196, 206]);
  }
  out.push(act);

  // ---- 中央毂 + 双电机 + 轴承 ----
  const hub = mesh(PAL.hub, "hub");
  cylZ(hub, 0, 0, CFG.rHub, -0.16, 0.16, detail >= 2 ? 32 : 18, PAL.hub);
  cylZ(hub, 0, 0, CFG.rHub * 1.12, -0.10, -0.02, detail >= 2 ? 32 : 18, PAL.motor);
  cylZ(hub, 0, 0, CFG.rHub * 1.12, 0.02, 0.10, detail >= 2 ? 32 : 18, PAL.motor);
  out.push(hub);

  // ---- 静子叶片（3 片，翼型截面） ----
  const st = mesh(PAL.stator, "stator");
  for (let i = 0; i < 3; i++) {
    statorVane(st, TAU * i / 3 + 0.52, CFG.rHub * 1.02, CFG.R - 0.056, 0.26, 0.11, PAL.stator);
  }
  out.push(st);

  // ---- 对转桨（两组，各自独立网格，便于轴向分离） ----
  for (const [zoff, dir, ph, grp] of [[0.055, 1, 0, "propF"], [-0.055, -1, 0.52, "propB"]]) {
    const pb = mesh(PAL.prop, grp);
    for (let b = 0; b < 3; b++) {
      blade(pb, 0.098, CFG.rProp, detail >= 2 ? 8 : 5, detail >= 2 ? 4 : 3,
        ph + b * TAU / 3, dir, PAL.prop);
    }
    for (const v of pb.verts) v[2] += zoff;
    out.push(pb);
  }

  // 整流锥
  const spin = mesh(PAL.motor, "spinner");
  coneZ(spin, 0, 0, CFG.rHub * 0.92, 0.10, 0.20, detail >= 2 ? 24 : 14, PAL.motor);
  out.push(spin);

  // ---- 能源与任务模块 ----
  const bat = mesh(PAL.batt, "batt");
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * 0.056, y = -0.165 + (i > 2 ? 0.052 : 0);
    cylZ(bat, x, y, 0.020, -0.235, 0.015, detail >= 2 ? 12 : 8, PAL.batt);
  }
  out.push(bat);

  const gen = mesh(PAL.gen, "gen");
  cylZ(gen, 0, 0.185, 0.050, -0.28, 0.02, detail >= 2 ? 16 : 10, PAL.gen);
  for (let i = 0; i < 6; i++) {   // 散热片
    const a = TAU * i / 6;
    localBox(gen, a, 0.185, -0.16, 0.008, 0.008, 0.20, PAL.gen);
  }
  out.push(gen);

  const tank = mesh(PAL.tank, "tank");
  cylZ(tank, 0, -0.235, 0.046, -0.30, -0.02, detail >= 2 ? 16 : 10, PAL.tank);
  out.push(tank);

  const pay = mesh(PAL.payload, "payload");
  cylZ(pay, 0, -0.315, 0.056, -0.12, 0.10, detail >= 2 ? 16 : 10, PAL.payload);
  out.push(pay);

  return out;
}





