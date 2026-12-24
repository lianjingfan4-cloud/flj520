/* ==========================================================================
   椰叶志 · 叶片插画引擎
   不用图片素材：23 种叶形全部用 SVG 按数学轮廓现算，
   每条记录还会按名称生成稳定随机数，让同形叶片也有宽窄、锯齿、脉序差异。
   ========================================================================== */
const LeafArt = (() => {
  const CX = 60;

  /* ---------- 小工具 ---------- */
  const R = n => Math.round(n * 10) / 10;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function hexToRgb(h) {
    const s = h.replace('#', '');
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return '#' + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join('');
  }

  /* Catmull-Rom 折线转贝塞尔，让叶缘呈现自然的弧形 */
  function cr(pts, closed = true) {
    const n = pts.length;
    if (n < 3) return 'M' + pts.map(p => p.join(' ')).join('L') + (closed ? 'Z' : '');
    let d = `M${R(pts[0][0])} ${R(pts[0][1])}`;
    const seg = closed ? n : n - 1;
    for (let i = 0; i < seg; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${R(c1[0])} ${R(c1[1])} ${R(c2[0])} ${R(c2[1])} ${R(p2[0])} ${R(p2[1])}`;
    }
    return d + (closed ? 'Z' : '');
  }

  /* 叶形剖面：t=0 叶尖 → t=1 叶基，返回半宽比例 */
  const prof = {
    ovate: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.28)), .95),
    obovate: t => Math.pow(Math.sin(Math.PI * Math.pow(t, .78)), .95),
    elliptic: t => Math.pow(Math.sin(Math.PI * t), 1.05),
    lance: t => Math.pow(Math.sin(Math.PI * t), 1.8),
    strap: t => Math.min(1, Math.pow(Math.sin(Math.PI * t), .22)),
    heart: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.9)), .9),
    needle: t => Math.pow(Math.sin(Math.PI * t), 2.6)
  };

  /* 单叶轮廓：可调宽窄、锯齿、皱边、扭转 */
  function blade(o) {
    const { p = 'ovate', W = 33, tipY = 15, baseY = 99, teeth = 0, tf = 9,
      ruffle = 0, twist = 0, rnd = () => .5, samples = 74 } = o;
    const f = prof[p], k = .82 + rnd() * .38;
    const pts = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples, y = tipY + (baseY - tipY) * t;
      let w = W * k * f(t);
      if (t < 1 && w > 1.2) {
        let edge = 1;
        if (teeth) edge += teeth * Math.max(0, Math.sin(t * Math.PI * tf)) * (t > .1 && t < .94 ? 1 : .15);
        if (ruffle) edge += ruffle * Math.sin(t * Math.PI * (tf * .6)) + ruffle * .5 * Math.sin(t * Math.PI * (tf * 1.7));
        w *= edge;
      }
      const off = twist * Math.sin(t * Math.PI) * 9;
      pts.push([CX + w + off, R(y)]);
    }
    const back = pts.slice().reverse().map(([x, y]) => [CX - (x - CX), y]);
    return cr(pts.concat(back.slice(1, -1)));
  }

  /* 羽状脉：中脉 + 成对侧脉 */
  function pinnateVeins(o) {
    const { p = 'ovate', W = 33, tipY = 15, baseY = 99, pairs = 5, rnd = () => .5 } = o;
    const f = prof[p], k = .82 + rnd() * .38, out = [];
    out.push(`M${CX} ${R(tipY + 3)}L${CX} ${R(baseY - 2)}`);
    for (let i = 0; i < pairs; i++) {
      const t = .16 + (i + .5) / pairs * .72;
      const y = tipY + (baseY - tipY) * t;
      const w = W * k * f(t) * .93;
      const t2 = Math.max(.02, t - .22);
      const y2 = tipY + (baseY - tipY) * t2;
      out.push(`M${CX} ${R(y)}Q${R(CX + w * .55)} ${R((y + y2) / 2)} ${R(CX + w * .92)} ${R(y2)}`);
      out.push(`M${CX} ${R(y)}Q${R(CX - w * .55)} ${R((y + y2) / 2)} ${R(CX - w * .92)} ${R(y2)}`);
    }
    return out;
  }

  /* ---------- 各叶形构建器：返回 SVG 片段数组 ---------- */
  const builders = {
    ovate: (c, r) => poly(blade({ p: 'ovate', teeth: r() > .5 ? .1 : 0, tf: 11, rnd: r }), pinnateVeins({ p: 'ovate', pairs: 5, rnd: r })),
    elliptic: (c, r) => poly(blade({ p: 'elliptic', W: 30, rnd: r }), pinnateVeins({ p: 'elliptic', W: 30, pairs: 6, rnd: r })),
    lance: (c, r) => poly(blade({ p: 'lance', W: 21, tipY: 9, baseY: 104, twist: (r() - .5) * .8, rnd: r }), pinnateVeins({ p: 'lance', W: 21, tipY: 9, baseY: 104, pairs: 7, rnd: r })),
    strap: (c, r) => {
      const bend = (r() - .5) * 2;
      return poly(blade({ p: 'strap', W: 15, tipY: 7, baseY: 108, twist: bend, samples: 60 }),
        [[`M${CX + bend * 4} 14L${CX + bend * 3} 104`, 'v'], [`M${CX - 6 + bend * 4} 18L${CX - 5 + bend * 3} 102`, 'v'], [`M${CX + 6 + bend * 4} 18L${CX + 5 + bend * 3} 102`, 'v']]);
    },
    ruffle: (c, r) => poly(blade({ p: r() > .5 ? 'ovate' : 'obovate', W: 30, teeth: .16, tf: 15, ruffle: .17, rnd: r }),
      pinnateVeins({ p: 'ovate', W: 30, pairs: 5, rnd: r }).map(d => d.replace(/Q(\d+\.?\d*) (\d+\.?\d*)/, (m, a, b) => `Q${a} ${Number(b) - 3}`)), 1.9),
    cordate: (c, r) => {
      const j = () => (r() - .5) * 8;
      const d = `M${CX} ${R(18 + j())}C${R(94 + j())} ${R(34 + j())} ${R(102 + j())} ${R(66 + j())} ${R(82 + j())} ${R(88 + j())}
        C${R(72)} ${R(97)} ${R(CX + 6)} ${R(92)} ${CX} ${R(80)}
        C${R(CX - 6)} ${R(92)} ${R(48)} ${R(97)} ${R(38 + j())} ${R(88 + j())}
        C${R(18 + j())} ${R(66 + j())} ${R(26 + j())} ${R(34 + j())} ${CX} ${R(18 + j())}Z`;
      const veins = [`M${CX} 80L${CX} 108`,
        `M${CX} 80C${R(CX + 16)} ${R(74)} ${R(CX + 26)} ${R(60)} ${R(CX + 30)} ${R(44)}`,
        `M${CX} 80C${R(CX - 16)} ${R(74)} ${R(CX - 26)} ${R(60)} ${R(CX - 30)} ${R(44)}`];
      return poly(d, veins);
    },
    arrow: (c, r) => {
      const s = .9 + r() * .25;
      const d = `M${CX} ${R(10)}C${R(CX + 13 * s)} ${R(42)} ${R(CX + 11 * s)} ${R(64)} ${CX} ${R(76)}
        C${R(CX - 11 * s)} ${R(64)} ${R(CX - 13 * s)} ${R(42)} ${CX} ${R(10)}Z
        M${CX} ${R(74)}C${R(CX + 14)} ${R(78)} ${R(CX + 30)} ${R(88)} ${R(CX + 40)} ${R(104)}
        C${R(CX + 24)} ${R(101)} ${R(CX + 10)} ${R(92)} ${CX} ${R(84)}Z
        M${CX} ${R(74)}C${R(CX - 14)} ${R(78)} ${R(CX - 30)} ${R(88)} ${R(CX - 40)} ${R(104)}
        C${R(CX - 24)} ${R(101)} ${R(CX - 10)} ${R(92)} ${CX} ${R(84)}Z`;
      return poly(d, [`M${CX} 16L${CX} 80`, `M${CX} 78L${R(CX + 30)} ${R(98)}`, `M${CX} 78L${R(CX - 30)} ${R(98)}`, `M${CX} 80L${CX} 112`]);
    },
    orb: (c, r) => {
      const rr = 38 + r() * 5, cy = 58;
      const veins = [`M${CX} ${R(cy + rr - 2)}L${CX} 112`];
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI / 2 + (i - 5) * .28;
        veins.push(`M${CX} ${cy}L${R(CX + Math.cos(a) * rr * .93)} ${R(cy + Math.sin(a) * rr * .93)}`);
      }
      return poly(`<circle cx="${CX}" cy="${cy}" r="${R(rr)}" fill="url(@G@)" stroke="@S@" stroke-width="1.4"/>`, veins);
    },
    palmate: (c, r) => {
      const lobes = 5 + Math.round(r()), R0 = 42 + r() * 4, cy = 60, pts = [];
      for (let i = 0; i <= 240; i++) {
        const a = -Math.PI / 2 + i / 240 * Math.PI * 2;
        const shape = .42 + .58 * Math.pow(Math.abs(Math.cos(lobes * a / 2)), .55 + r() * .3);
        pts.push([CX + Math.cos(a) * R0 * shape, cy + Math.sin(a) * R0 * shape * .95]);
      }
      const veins = [`M${CX} ${cy + 6}L${CX} 112`];
      for (let i = 0; i < lobes; i++) {
        const a = -Math.PI / 2 + (i - (lobes - 1) / 2) * (Math.PI * 1.5 / lobes) * .92;
        veins.push(`M${CX} ${cy + 4}L${R(CX + Math.cos(a) * R0 * .82)} ${R(cy + Math.sin(a) * R0 * .82)}`);
      }
      return poly(cr(pts), veins);
    },
    lobed: (c, r) => {
      const tf = 7 + Math.round(r() * 4), pts = [];
      const f = prof.ovate, W = 26 + r() * 5;
      for (let i = 0; i <= 100; i++) {
        const t = i / 100, y = 16 + 84 * t;
        let w = W * f(t);
        if (w > 1.5) w *= (1 + .42 * Math.sin(t * Math.PI * tf) * (r() * .3 + .85));
        pts.push([CX + w, y]);
      }
      const back = pts.slice().reverse().map(([x, y]) => [CX - (x - CX), y]);
      return poly(cr(pts.concat(back.slice(1, -1))), pinnateVeins({ p: 'ovate', W: 24, pairs: 4, rnd: r }));
    },
    ginkgo: (c, r) => {
      const R0 = 56 + r() * 5, cy = 98, a0 = -Math.PI * .78, a1 = -Math.PI * .22, pts = [];
      for (let i = 0; i <= 90; i++) {
        const u = i / 90, a = a0 + (a1 - a0) * u;
        const wave = 1 + .045 * Math.sin(u * Math.PI * 7);
        const notch = 1 - .2 * Math.exp(-Math.pow((u - .5) * 11, 2));
        pts.push([CX + Math.cos(a) * R0 * wave * notch, cy + Math.sin(a) * R0 * notch]);
      }
      const veins = [`M${CX} ${R(cy - 1)}L${CX} 116`];
      for (let i = 0; i < 13; i++) {
        const a = a0 + (i + .5) / 13 * (a1 - a0);
        veins.push(`M${CX} ${R(cy - 3)}L${R(CX + Math.cos(a) * R0 * .93)} ${R(cy + Math.sin(a) * R0 * .93)}`);
      }
      const ring = [pts[0], ...pts, pts[pts.length - 1]];
      return poly(cr(ring, false) + `L${CX} ${R(cy)}Z`, veins);
    },
    fan: (c, r) => {
      const n = 11 + Math.round(r() * 6), base = [CX, 104], span = Math.PI * (.82 + r() * .16), out = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 - span / 2 + (i + .5) / n * span;
        const len = 74 + 14 * Math.cos((i + .5 - n / 2) / n * Math.PI) * .9;
        const tip = [base[0] + Math.cos(a) * len, base[1] + Math.sin(a) * len];
        const wid = 4.2 + r() * 2.2, perp = a + Math.PI / 2;
        const p = [[base[0] + Math.cos(perp) * 2.2, base[1] + Math.sin(perp) * 2.2],
        [tip[0] + Math.cos(perp) * wid, tip[1] + Math.sin(perp) * wid],
        [tip[0], tip[1] - 3],
        [tip[0] - Math.cos(perp) * wid, tip[1] - Math.sin(perp) * wid],
        [base[0] - Math.cos(perp) * 2.2, base[1] - Math.sin(perp) * 2.2]];
        out.push(cr(p));
      }
      return out.map(d => ({ d })).concat([{ d: `M${CX} 104L${CX} 116`, role: 'line' }]);
    },
    pinnate: (c, r) => {
      const pairs = 5 + Math.round(r() * 4), out = [], bend = (r() - .5) * 10;
      const spine = [];
      for (let i = 0; i <= 30; i++) { const t = i / 30; spine.push([CX + bend * Math.sin(t * Math.PI) * .5, 10 + 96 * t]); }
      out.push({ d: cr(spine, false), role: 'line' });
      for (let i = 0; i < pairs; i++) {
        const t = .06 + (i + .5) / pairs * .86, y = 10 + 96 * t;
        const size = (12 + r() * 4) * (1 - Math.abs(t - .42) * .85);
        for (const dir of [1, -1]) {
          const x = CX + bend * Math.sin(t * Math.PI) * .5 + dir * (size * .78 + 3);
          out.push({ d: bladeAt(x, y - size * .28, size, dir * .5, r) });
        }
      }
      out.push({ d: bladeAt(CX + bend * .5, 8, 11 + r() * 3, 0, r) });
      return out;
    },
    trifoliate: (c, r) => {
      const out = [], s = 15 + r() * 5;
      out.push({ d: `M${CX} 104L${CX} 64`, role: 'line' });
      out.push({ d: bladeAt(CX, 44 - s * .2, s * 1.05, 0, r) });
      for (const dir of [1, -1]) {
        out.push({ d: bladeAt(CX + dir * (s * 1.15), 58 - s * .1, s * .92, dir * .9, r) });
      }
      if (r() > .55) out.push({ d: `M${CX} 66c8 -6 14 4 8 10`, role: 'line' });
      return out;
    },
    palm: (c, r) => {
      const n = 26 + Math.round(r() * 10), out = [];
      const arc = .5 + r() * .35;
      const spine = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        spine.push([CX + Math.sin(t * 1.6) * 20 * arc - 12 * arc, 8 + t * 102]);
      }
      out.push({ d: cr(spine, false), role: 'line', sw: 2.4 });
      for (let i = 0; i < n; i++) {
        const t = .05 + (i + .5) / n * .9;
        const idx = Math.round(t * 40), a = spine[idx], b = spine[Math.min(40, idx + 2)];
        const len = (40 * (1 - Math.pow(Math.abs(t - .45) * 1.55, 2)) + 5) * (.86 + r() * .28);
        for (const dir of [1, -1]) {
          const tx = a[0] + dir * len * .86, ty = a[1] + len * (t * .8 - .12);
          const dx = tx - a[0], dy = ty - a[1], L = Math.hypot(dx, dy) || 1;
          const px = -dy / L * 3.4, py = dx / L * 3.4;
          const mx = (a[0] + tx) / 2, my = (a[1] + ty) / 2;
          out.push({ d: `M${R(a[0])} ${R(a[1])}Q${R(mx + px)} ${R(my + py)} ${R(tx)} ${R(ty)}Q${R(mx + px * .3)} ${R(my + py * .3)} ${R(b[0])} ${R(b[1])}Z` });
        }
      }
      return out;
    },
    thread: (c, r) => {
      const out = [], branches = 7 + Math.round(r() * 4);
      out.push({ d: `M${CX} 110L${CX} 62`, role: 'line' });
      for (let i = 0; i < branches; i++) {
        const t = i / (branches - 1), y = 62 - t * 44, spread = 30 * (1 - t * .45);
        for (const dir of [1, -1]) {
          const x1 = CX + dir * spread, y1 = y - 10 - r() * 6;
          out.push({ d: `M${CX} ${R(y)}Q${R(CX + dir * spread * .5)} ${R(y - 6)} ${R(x1)} ${R(y1)}`, role: 'line', sw: 1.5 });
          for (let k = 0; k < 3; k++) {
            const f = .3 + k * .28;
            out.push({ d: `M${R(CX + dir * spread * f)} ${R(y - 6 * f)}l${dir * (4 + r() * 4)} ${R(-6 - r() * 5)}`, role: 'line', sw: 1.1 });
          }
        }
      }
      return out;
    },
    scale: (c, r) => {
      const out = [], rows = 9 + Math.round(r() * 4);
      out.push({ d: `M${CX} 112L${CX} 16`, role: 'line', sw: 2 });
      for (let i = 0; i < rows; i++) {
        const t = i / rows, y = 18 + t * 92, w = 8 + 12 * Math.sin(Math.PI * (t * .8 + .1));
        for (const dir of [1, -1]) {
          const x = CX + dir * w;
          out.push({ d: `M${CX} ${R(y + 5)}Q${R(x)} ${R(y + 2)} ${R(x + dir * 5)} ${R(y - 8)}Q${R(x)} ${R(y - 2)} ${CX} ${R(y + 5)}Z` });
        }
      }
      return out;
    },
    needle: (c, r) => {
      const out = [], rows = 9 + Math.round(r() * 4), lean = (r() - .5) * 8;
      out.push({ d: `M${CX} 112L${R(CX + lean)} 16`, role: 'line', sw: 2.2 });
      for (let i = 0; i < rows; i++) {
        const t = i / (rows - 1), y = 100 - t * 80, bx = CX + lean * ((112 - y) / 96);
        const len = (17 + 11 * Math.sin(Math.PI * (t * .7 + .2))) * (.85 + r() * .3);
        for (const dir of [1, -1]) {
          const tx = bx + dir * len * .78, ty = y - len * .62;
          out.push({ d: `M${R(bx)} ${R(y)}Q${R(bx + dir * len * .34)} ${R(y - len * .34)} ${R(tx)} ${R(ty)}L${R(bx + dir * 1.8)} ${R(y + 1.8)}Z` });
        }
      }
      return out;
    },
    tube: (c, r) => {
      const out = [], n = 3 + Math.round(r() * 2);
      for (let i = 0; i < n; i++) {
        const dx = (i - (n - 1) / 2) * 15, tilt = dx * .18;
        const top = 14 + Math.abs(dx) * .35, w = 6.5 + r() * 1.6;
        out.push({ d: `M${R(CX + dx - w)} ${R(top + 3)}L${R(CX + dx - w * .8 + tilt)} ${R(108)}L${R(CX + dx + w * .8 + tilt)} ${R(108)}L${R(CX + dx + w)} ${R(top + 3)}Z` });
        out.push({ d: `<ellipse cx="${R(CX + dx)}" cy="${R(top + 3)}" rx="${R(w)}" ry="${R(w * .42)}" fill="@D@" stroke="@S@" stroke-width="1.1"/>` });
      }
      return out;
    },
    succulent: (c, r) => {
      const out = [], n = 7 + Math.round(r() * 5);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * (.32 + r() * .1);
        const len = 50 + 22 * (1 - Math.abs(i - (n - 1) / 2) / (n / 2));
        const w = 8 + r() * 5;
        const bx = CX + Math.cos(a + Math.PI / 2) * 6, by = 100 + Math.sin(a + Math.PI / 2) * 3;
        const tx = CX + Math.cos(a) * len, ty = by + Math.sin(a) * len;
        const perp = a + Math.PI / 2;
        out.push({
          d: cr([[bx - Math.cos(perp) * w * .5, by - Math.sin(perp) * w * .5],
          [(bx + tx) / 2 - Math.cos(perp) * w, (by + ty) / 2 - Math.sin(perp) * w],
          [tx, ty],
          [(bx + tx) / 2 + Math.cos(perp) * w, (by + ty) / 2 + Math.sin(perp) * w],
          [bx + Math.cos(perp) * w * .5, by + Math.sin(perp) * w * .5]])
        });
      }
      return out;
    },
    split: (c, r) => {
      /* 龟背竹式：叶缘向内切出裂口 */
      const pts = [], cuts = 4, W = 33, f = prof.ovate;
      const side = [];
      for (let i = 0; i <= 120; i++) {
        const t = i / 120, y = 14 + 88 * t;
        let w = W * f(t) * (.9 + r() * .15);
        for (let k = 0; k < cuts; k++) {
          const ct = .22 + k * .18;
          const d = Math.abs(t - ct);
          if (d < .055) w *= (.16 + .84 * Math.pow(d / .055, .6));
        }
        side.push([CX + Math.max(0, w), y]);
      }
      const mirror = side.slice().reverse().map(([x, y]) => [CX - (x - CX), y]);
      pts.push(...side, ...mirror.slice(1, -1));
      const holes = [];
      for (let k = 0; k < 2; k++) {
        const y = 42 + k * 24;
        holes.push(`<ellipse cx="${R(CX + 12)}" cy="${R(y)}" rx="4.6" ry="7.4" fill="@D@" opacity=".85" transform="rotate(12 ${CX + 12} ${y})"/>`);
        holes.push(`<ellipse cx="${R(CX - 12)}" cy="${R(y + 8)}" rx="4" ry="6.4" fill="@D@" opacity=".85" transform="rotate(-12 ${CX - 12} ${y + 8})"/>`);
      }
      return poly(cr(pts), [`M${CX} 18L${CX} 104`], 1.5).concat(holes.map(d => ({ raw: d })));
    },
    pocket: (c, r) => {
      const bend = (r() - .5) * 10;
      const body = `M${R(CX - 15 + bend)} ${R(96)}C${R(CX - 22 + bend)} ${R(64)} ${R(CX - 17)} ${R(34)} ${R(CX - 9)} ${R(24)}
        C${R(CX - 2)} ${R(18)} ${R(CX + 8)} ${R(19)} ${R(CX + 12)} ${R(26)}
        C${R(CX + 18)} ${R(40)} ${R(CX + 19)} ${R(74)} ${R(CX + 14 + bend)} ${R(96)}
        C${R(CX + 6)} ${R(103)} ${R(CX - 7)} ${R(103)} ${R(CX - 15 + bend)} ${R(96)}Z`;
      const lid = `M${R(CX - 12)} ${R(26)}C${R(CX - 6)} ${R(10)} ${R(CX + 16)} ${R(10)} ${R(CX + 18)} ${R(24)}
        C${R(CX + 10)} ${R(22)} ${R(CX - 4)} ${R(24)} ${R(CX - 12)} ${R(26)}Z`;
      return poly(body, [`M${R(CX - 8 + bend)} 92L${R(CX - 6)} 34`, `M${R(CX + 6 + bend)} 92L${R(CX + 5)} 36`])
        .concat([{ d: lid, role: 'accent' }, { d: `M${CX} 103L${CX} 114`, role: 'line' }]);
    },
    trap: (c, r) => {
      const open = .35 + r() * .4, out = [];
      for (const dir of [1, -1]) {
        const tipX = CX + dir * (20 + open * 16), tipY = 22;
        out.push({
          d: `M${CX} ${R(96)}C${R(CX + dir * 6)} ${R(70)} ${R(tipX - dir * 6)} ${R(tipY + 8)} ${R(tipX)} ${R(tipY)}
            C${R(tipX + dir * 12)} ${R(tipY + 16)} ${R(CX + dir * 22)} ${R(74)} ${CX} ${R(96)}Z`
        });
        for (let k = 0; k < 7; k++) {
          const t = (k + 1) / 8;
          const x = CX + dir * (6 + t * 20), y = 92 - t * 66;
          out.push({ d: `M${R(x)} ${R(y)}l${dir * (5 - t * 3)} ${R(-9 - t * 4)}`, role: 'line', sw: 1.6 });
        }
      }
      out.push({ d: `M${CX} 96L${CX} 114`, role: 'line', sw: 2.4 });
      out.push({ d: `M${CX - 4} 78l3 6M${CX + 4} 72l-3 6M${CX} 60l2 5`, role: 'hair' });
      return out;
    },
    dew: (c, r) => {
      const out = [], n = 12 + Math.round(r() * 5);
      out.push({ d: `<circle cx="${CX}" cy="${R(62)}" r="${R(16 + r() * 4)}" fill="url(@G@)" stroke="@S@" stroke-width="1.3"/>` });
      out.push({ d: `M${CX} ${R(78)}L${CX} 112`, role: 'line', sw: 1.6 });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, rr = 15 + r() * 3;
        const x = CX + Math.cos(a) * rr, y = 62 + Math.sin(a) * rr;
        const ex = x + Math.cos(a) * 9, ey = y + Math.sin(a) * 9;
        out.push({ d: `M${R(x)} ${R(y)}L${R(ex)} ${R(ey)}`, role: 'line', sw: 1 });
        out.push({ d: `<circle cx="${R(ex)}" cy="${R(ey)}" r="2.3" fill="@L@" opacity=".95"/>` });
      }
      return out;
    }
  };

  function bladeAt(cx, cy, s, tilt, r) {
    const pts = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26, a = -Math.PI / 2 + (t - .5) * Math.PI * 1.05 + tilt * .6;
      const w = s * Math.pow(Math.sin(Math.PI * t), .8) * (.9 + r() * .2);
      pts.push([cx + Math.cos(a) * s * .55 + Math.cos(a + Math.PI / 2) * w, cy + Math.sin(a) * s * .55 + Math.sin(a + Math.PI / 2) * w]);
    }
    const back = [];
    for (let i = 26; i >= 0; i--) {
      const t = i / 26, a = -Math.PI / 2 + (t - .5) * Math.PI * 1.05 + tilt * .6;
      const w = s * Math.pow(Math.sin(Math.PI * t), .8);
      back.push([cx + Math.cos(a) * s * .55 - Math.cos(a + Math.PI / 2) * w, cy + Math.sin(a) * s * .55 - Math.sin(a + Math.PI / 2) * w]);
    }
    return cr(pts.concat(back));
  }

  /* 统一成片段结构：填充体 + 叶脉线 */
  function poly(d, veins, sw = 1.4) {
    const out = [{ d }];
    (veins || []).forEach(v => out.push(typeof v === 'string' ? { d: v, role: 'vein', sw } : { d: v[0], role: 'vein', sw }));
    return out;
  }

  /* ---------- 对外：渲染一片叶 ---------- */
  let uid = 1;
  function render(entry, opts = {}) {
    const size = opts.size || 120;
    const seed = hash(entry.n + entry.l);
    const id = 'lf' + (uid++).toString(36);
    const [c1, c2] = entry.c;
    const stroke = mix(c1, '#0d2620', .45);
    const vein = mix(c2, '#ffffff', .35);
    const deep = mix(c1, '#0b1f18', .28);
    const r = rng(seed);
    const build = builders[entry.s] || builders.ovate;
    const parts = build(entry.c, r);

    let inner = '';
    for (const p of parts) {
      if (p.raw) { inner += p.raw.replace(/@D@/g, deep).replace(/@G@/g, `#${id}`); continue; }
      if (p.d.startsWith('<')) {
        inner += p.d.replace(/@G@/g, `#${id}`).replace(/@S@/g, stroke).replace(/@D@/g, deep).replace(/@L@/g, vein);
        continue;
      }
      const role = p.role || 'body';
      if (role === 'line' || role === 'vein') {
        inner += `<path d="${p.d}" fill="none" stroke="${role === 'vein' ? vein : stroke}" stroke-width="${p.sw || 1.4}" stroke-linecap="round" opacity="${role === 'vein' ? .72 : .9}"/>`;
      } else if (role === 'hair') {
        inner += `<path d="${p.d}" fill="none" stroke="${vein}" stroke-width="1" opacity=".8"/>`;
      } else if (role === 'accent') {
        inner += `<path d="${p.d}" fill="${deep}" stroke="${stroke}" stroke-width="1.2"/>`;
      } else {
        inner += `<path d="${p.d}" fill="url(#${id})" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round"/>`;
      }
    }

    return `<svg class="leaf-svg" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${entry.n}的叶片示意图">
      <defs>
        <linearGradient id="${id}" x1="12%" y1="4%" x2="88%" y2="96%">
          <stop offset="0%" stop-color="${c2}"/>
          <stop offset="52%" stop-color="${mix(c2, c1, .62)}"/>
          <stop offset="100%" stop-color="${c1}"/>
        </linearGradient>
      </defs>
      <g>${inner}</g>
    </svg>`;
  }

  /* 叶脉解剖示意图（科普版块用） */
  function anatomy() {
    const g = 'an';
    const d = blade({ p: 'ovate', W: 34, rnd: () => .5 });
    const veins = pinnateVeins({ p: 'ovate', pairs: 5, rnd: () => .5 });
    return `<svg viewBox="0 0 260 200" class="anatomy-svg" role="img" aria-label="叶片结构示意图">
      <defs><linearGradient id="${g}" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stop-color="#bfe48a"/><stop offset="100%" stop-color="#2f7a52"/></linearGradient></defs>
      <g transform="translate(70,4) scale(1.05)">
        <path d="${d}" fill="url(#${g})" stroke="#1d4a38" stroke-width="1.4" opacity=".95"/>
        ${veins.map(v => `<path d="${v}" fill="none" stroke="#e8f4c8" stroke-width="1.2" opacity=".75"/>`).join('')}
        <path d="M60 99L60 140" stroke="#1d4a38" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M60 130q-16 -4 -22 6" stroke="#1d4a38" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      </g>
      <g class="anatomy-labels" font-size="12.5" fill="#20463a">
        <g text-anchor="start">
          <line x1="192" y1="28" x2="135" y2="21" stroke="#7a9b78" stroke-dasharray="3 3"/><circle cx="135" cy="21" r="2.6" fill="#2f7a52"/><text x="196" y="32">叶尖</text>
          <line x1="192" y1="70" x2="152" y2="72" stroke="#7a9b78" stroke-dasharray="3 3"/><circle cx="152" cy="72" r="2.6" fill="#2f7a52"/><text x="196" y="76">侧脉</text>
          <line x1="192" y1="112" x2="165" y2="90" stroke="#7a9b78" stroke-dasharray="3 3"/><circle cx="165" cy="90" r="2.6" fill="#2f7a52"/><text x="196" y="116">叶缘</text>
        </g>
        <g text-anchor="end">
          <line x1="66" y1="44" x2="133" y2="55" stroke="#7a9b78" stroke-dasharray="3 3"/><circle cx="133" cy="55" r="2.6" fill="#2f7a52"/><text x="62" y="48">中脉</text>
          <line x1="66" y1="126" x2="131" y2="132" stroke="#7a9b78" stroke-dasharray="3 3"/><circle cx="131" cy="132" r="2.6" fill="#2f7a52"/><text x="62" y="130">叶柄</text>
          <line x1="66" y1="158" x2="110" y2="146" stroke="#7a9b78" stroke-dasharray="3 3"/><circle cx="110" cy="146" r="2.6" fill="#2f7a52"/><text x="62" y="162">托叶</text>
        </g>
      </g>
    </svg>`;
  }

  return { render, anatomy, hash, mix };
})();
