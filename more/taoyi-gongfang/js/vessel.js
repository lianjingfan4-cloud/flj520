/* 陶艺工坊 · 器物渲染内核
   纯参数化 SVG：由器形轮廓 + 釉色 + 纹理 + 缺陷实时生成，
   不依赖任何外部位图，保证离线可用且每件器物都不同。 */
(function () {
  const NS = 'ty';

  /* 器形基准轮廓：[归一化高度 t(0口→1底), 归一化半径 r(1=最宽)] */
  const PROFILES = {
    meiping: [[0, .20], [.05, .21], [.11, .28], [.20, .47], [.29, .61], [.40, .62], [.54, .53], [.70, .44], [.86, .35], [.95, .31], [1, .34]],
    yuhuchun: [[0, .26], [.06, .24], [.16, .30], [.30, .52], [.46, .68], [.62, .64], [.78, .48], [.92, .36], [1, .38]],
    guan: [[0, .66], [.03, .66], [.10, .73], [.26, .82], [.44, .86], [.62, .82], [.78, .67], [.90, .51], [.96, .45], [1, .46]],
    zun: [[0, .62], [.05, .66], [.18, .72], [.38, .78], [.58, .72], [.78, .55], [.92, .42], [1, .44]],
    shiliu: [[0, .30], [.06, .34], [.16, .55], [.34, .72], [.55, .70], [.74, .55], [.90, .38], [1, .40]],
    huaping: [[0, .17], [.07, .15], [.18, .20], [.37, .34], [.53, .50], [.69, .63], [.84, .52], [1, .43]],
    huagu: [[0, .62], [.12, .55], [.28, .34], [.42, .30], [.55, .42], [.70, .36], [.86, .28], [1, .34]],
    gaiwan: [[0, .72], [.16, .78], [.38, .66], [.62, .50], [.84, .40], [1, .42]],
    wan: [[0, 1.0], [.14, .93], [.32, .74], [.56, .53], [.80, .42], [.93, .37], [1, .39]],
    zhan: [[0, .96], [.18, .86], [.46, .64], [.74, .46], [.91, .36], [1, .38]],
    bei: [[0, .84], [.07, .78], [.19, .70], [.44, .62], [.72, .52], [.90, .44], [1, .46]],
    gongdao: [[0, .78], [.14, .80], [.36, .70], [.62, .55], [.86, .44], [1, .46]],
    die: [[0, 1.0], [.18, .90], [.40, .68], [.68, .48], [.90, .38], [1, .40]],
    pan: [[0, 1.0], [.22, .93], [.48, .72], [.74, .50], [.90, .38], [1, .42]],
    xi: [[0, .86], [.16, .84], [.40, .72], [.66, .56], [.88, .44], [1, .46]],
    bitong: [[0, .72], [.04, .74], [.5, .72], [.9, .70], [1, .66]],
    hu: [[0, .40], [.07, .44], [.19, .62], [.38, .77], [.58, .80], [.78, .64], [.91, .46], [1, .48]],
    bo: [[0, .58], [.14, .66], [.38, .76], [.62, .70], [.84, .54], [1, .44]]
  };

  function rnd(seed) { // 确定性伪随机
    let s = seed | 0 || 1;
    return function () {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
  }

  /* Catmull-Rom → 贝塞尔平滑闭合路径 */
  function smoothClosed(pts) {
    if (pts.length < 3) return '';
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[(i - 1 + pts.length) % pts.length];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const p3 = pts[(i + 2) % pts.length];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ',' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ',' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d + ' Z';
  }

  function sampleProfile(shape, wScale, hScale) {
    const base = PROFILES[shape] || PROFILES.guan;
    const maxR = 96 * wScale;
    const bodyH = 196 * hScale;
    const bottomY = 300;
    const footH = Math.min(26, bodyH * 0.12);
    const bodyBottom = bottomY - footH;
    const bodyTop = bodyBottom - bodyH;

    // 细分插值，得到更柔的曲线
    const pts = [];
    for (let i = 0; i < base.length - 1; i++) {
      const [t0, r0] = base[i], [t1, r1] = base[i + 1];
      const steps = 6;
      for (let k = 0; k < steps; k++) {
        const u = k / steps;
        const tt = t0 + (t1 - t0) * u;
        const rr = r0 + (r1 - r0) * (u * u * (3 - 2 * u));
        pts.push([150 + rr * maxR, bodyTop + tt * bodyH, tt, rr]);
      }
    }
    const last = base[base.length - 1];
    pts.push([150 + last[1] * maxR, bodyTop + last[0] * bodyH, last[0], last[1]]);
    return { pts, maxR, bodyH, bodyTop, bodyBottom, bottomY, footH, footR: last[1] * maxR * 0.94 };
  }

  function outlinePath(p, warp) {
    const right = [], left = [];
    p.pts.forEach(function (q) {
      const wob = warp ? Math.sin(q[2] * Math.PI * 2.2) * warp * 6 : 0;
      right.push([q[0] + wob, q[1]]);
      left.push([300 - q[0] - wob, q[1]]);
    });
    const closed = right.concat(left.slice().reverse());
    return smoothClosed(closed);
  }

  function glazeFill(id, g) {
    const c = g.color;
    return 'url(#g' + id + ')';
  }

  /* 纹理图层 */
  function textureLayer(id, g, seed, amount) {
    const R = rnd(seed + 77);
    const t = g.texture || 'none';
    let s = '';

    if (t === 'crackle' || t === 'crackle-fine' || t === 'crackle-two') {
      const n = t === 'crackle-fine' ? 14 : 20;
      const dark = t === 'crackle-two' ? '#3a3028' : '#5b4a3c';
      const gold = '#b58a4e';
      for (let layer = 0; layer < 2; layer++) {
        const col = (t === 'crackle-two' && layer === 0) ? dark : (t === 'crackle-two' ? gold : '#6a5847');
        s += '<g stroke="' + col + '" fill="none" stroke-opacity="' + (layer === 0 ? .75 : .5) + '" stroke-width="' + (layer === 0 ? 1.1 : .8) + '">';
        for (let i = 0; i < n; i++) {
          let x = 20 + R() * 260, y = 20 + R() * 300;
          let d = 'M' + x.toFixed(0) + ' ' + y.toFixed(0);
          const steps = 3 + Math.floor(R() * 4);
          for (let k = 0; k < steps; k++) {
            x += (R() - .5) * 46; y += (R() - .5) * 40;
            d += ' L' + x.toFixed(0) + ' ' + y.toFixed(0);
          }
          s += '<path d="' + d + '"/>';
        }
        s += '</g>';
      }
    }

    if (t === 'hare') {
      s += '<g>';
      for (let i = 0; i < 70; i++) {
        const x = 14 + R() * 272;
        const w = .6 + R() * 1.8;
        const len = 40 + R() * 170;
        const op = .18 + R() * .5;
        const y0 = 30 + R() * (300 - len);
        s += '<path d="M' + x.toFixed(1) + ' ' + y0.toFixed(0) + ' L' + (x + (R() - .5) * 8).toFixed(1) + ' ' + (y0 + len).toFixed(0) + '" stroke="#b08b52" stroke-width="' + w.toFixed(2) + '" stroke-opacity="' + op.toFixed(2) + '" fill="none"/>';
      }
      s += '</g>';
    }

    if (t === 'oilspot') {
      s += '<g>';
      for (let i = 0; i < 58; i++) {
        const x = 16 + R() * 268, y = 28 + R() * 280, r = 2 + R() * 6.5;
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="url(#spot' + id + ')" opacity="' + (.35 + R() * .5).toFixed(2) + '"/>';
      }
      s += '</g>';
    }

    if (t === 'flambe' || t === 'flambe-soft') {
      s += '<g filter="url(#turb' + id + ')">';
      for (let i = 0; i < 9; i++) {
        const x = 20 + R() * 260, y = 25 + R() * 300, r = 22 + R() * 55;
        const col = i % 2 ? 'url(#flam' + id + ')' : 'url(#flam2' + id + ')';
        s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + r.toFixed(0) + '" ry="' + (r * (.7 + R() * .7)).toFixed(0) + '" fill="' + col + '" opacity="' + (.25 + R() * .35).toFixed(2) + '"/>';
      }
      s += '</g>';
    }

    if (t === 'crystal') {
      s += '<g>';
      for (let i = 0; i < 12; i++) {
        const cx = 20 + R() * 260, cy = 25 + R() * 300, rr = 8 + R() * 22, rot = R() * 360;
        let d = '';
        const arms = 5 + Math.floor(R() * 3);
        for (let a = 0; a < arms; a++) {
          const ang = (a / arms) * Math.PI * 2 + rot;
          const ex = cx + Math.cos(ang) * rr, ey = cy + Math.sin(ang) * rr * .8;
          const px = cx + Math.cos(ang + .4) * rr * .35, py = cy + Math.sin(ang + .4) * rr * .3;
          d += (a ? ' L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1);
        }
        s += '<path d="' + d + ' Z" fill="#f6f8ee" fill-opacity=".34" stroke="#ffffff" stroke-opacity=".5" stroke-width=".7"/>';
      }
      s += '</g>';
    }

    if (t === 'yaobian') {
      s += '<g>';
      for (let i = 0; i < 26; i++) {
        const x = 30 + R() * 240, y = 40 + R() * 240, r = 10 + R() * 34;
        s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + r.toFixed(0) + '" ry="' + (r * .55).toFixed(0) + '" fill="url(#iris' + id + ')" opacity="' + (.18 + R() * .35).toFixed(2) + '" transform="rotate(' + (R() * 40 - 20).toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
      }
      s += '</g>';
    }

    if (t === 'rainbow') {
      s += '<g opacity=".55"><ellipse cx="150" cy="190" rx="130" ry="150" fill="url(#rain' + id + ')" style="mix-blend-mode:screen"/></g>';
    }

    if (t === 'blue') {
      // 缠枝：中心一朵折枝花 + 上下弦纹
      s += '<g stroke="#2c4a7c" fill="none" stroke-opacity=".85" stroke-width="1.6" stroke-linecap="round">';
      s += '<ellipse cx="150" cy="150" rx="118" ry="7" stroke-opacity=".5" stroke-width="2.2"/>';
      s += '<ellipse cx="150" cy="238" rx="96" ry="6" stroke-opacity=".45" stroke-width="2"/>';
      const cx = 150, cy = 190;
      for (let a = 0; a < 6; a++) {
        const ang = a * Math.PI / 3;
        s += '<path d="M' + cx + ' ' + cy + ' C' + (cx + Math.cos(ang) * 22).toFixed(0) + ' ' + (cy + Math.sin(ang) * 16).toFixed(0) + ',' + (cx + Math.cos(ang + .5) * 34).toFixed(0) + ' ' + (cy + Math.sin(ang + .5) * 26).toFixed(0) + ',' + (cx + Math.cos(ang) * 42).toFixed(0) + ' ' + (cy + Math.sin(ang) * 32).toFixed(0) + '"/>';
      }
      s += '<circle cx="150" cy="190" r="5" fill="#2c4a7c" stroke="none"/>';
      for (let i = 0; i < 5; i++) {
        const x = 60 + i * 45;
        s += '<path d="M' + x + ' 120 C' + (x + 14) + ' 108,' + (x + 20) + ' 126,' + (x + 34) + ' 116" stroke-width="1.3" stroke-opacity=".7"/>';
      }
      s += '</g>';
    }

    if (t === 'speckle') {
      s += '<g fill="#e8d9a8" fill-opacity=".5">';
      for (let i = 0; i < 130; i++) {
        const x = 18 + R() * 264, y = 28 + R() * 280, r = .5 + R() * 1.4;
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '"/>';
      }
      s += '</g>';
    }

    if (t === 'rust') {
      s += '<g>';
      for (let i = 0; i < 26; i++) {
        const x = 24 + R() * 252, y = 40 + R() * 250, r = 3 + R() * 12;
        s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + r.toFixed(1) + '" ry="' + (r * .6).toFixed(1) + '" fill="#8a5a2e" fill-opacity="' + (.25 + R() * .4).toFixed(2) + '"/>';
      }
      s += '</g>';
    }

    if (t === 'youlihong') {
      s += '<g stroke="#9c3a32" fill="none" stroke-opacity=".85" stroke-width="1.7" stroke-linecap="round">';
      s += '<path d="M70 230 C100 190 120 170 150 150 C180 170 200 190 230 230"/>';
      for (let i = 0; i < 5; i++) {
        const x = 84 + i * 33, y = 178 + Math.sin(i) * 22;
        s += '<path d="M' + x + ' ' + y + ' q10 -12 20 -4 q-10 12 -20 4 Z" fill="#9c3a32" fill-opacity=".55" stroke="none"/>';
      }
      s += '<circle cx="150" cy="150" r="6" fill="#9c3a32" stroke="none"/>';
      s += '</g>';
    }

    if (t === 'fencai') {
      const cols = ['#c98a8a', '#8fb08a', '#d8b86a', '#9aa8c9'];
      s += '<g>';
      for (let i = 0; i < 7; i++) {
        const x = 40 + R() * 220, y = 60 + R() * 200, r = 8 + R() * 12;
        const col = cols[i % cols.length];
        for (let p = 0; p < 5; p++) {
          const ang = p * Math.PI * 2 / 5;
          s += '<ellipse cx="' + (x + Math.cos(ang) * r * .7).toFixed(1) + '" cy="' + (y + Math.sin(ang) * r * .7).toFixed(1) + '" rx="' + (r * .5).toFixed(1) + '" ry="' + (r * .32).toFixed(1) + '" fill="' + col + '" fill-opacity=".6"/>';
        }
        s += '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="#d8b86a" fill-opacity=".8"/>';
      }
      s += '</g>';
    }

    if (t === 'wucai') {
      const cols = ['#b23a2e', '#3f7a5a', '#d8a83a', '#5c4470'];
      s += '<g stroke="#3a2c22" stroke-width="1" fill-opacity=".85">';
      for (let i = 0; i < 6; i++) {
        const x = 46 + R() * 208, y = 70 + R() * 180;
        s += '<path d="M' + x + ' ' + y + ' l14 -8 l14 8 l-14 10 Z" fill="' + cols[i % cols.length] + '"/>';
      }
      s += '<path d="M60 220 C110 190 190 190 240 220" fill="none" stroke="#3a2c22" stroke-opacity=".5"/>';
      s += '</g>';
    }

    return s;
  }

  function motif(pat, cx, cy, col, sw, R) {
    let g = '';
    switch (pat) {
      case 'chanzhilian':
        g = '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="' + col + '"/>';
        for (let a = 0; a < 6; a++) {
          const ang = a * Math.PI / 3;
          g += '<ellipse cx="' + (cx + Math.cos(ang) * 13).toFixed(0) + '" cy="' + (cy + Math.sin(ang) * 11).toFixed(0) + '" rx="9" ry="5" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        }
        g += '<path d="M' + (cx - 40) + ' ' + (cy + 18) + ' C' + (cx - 20) + ' ' + (cy + 4) + ',' + (cx + 20) + ' ' + (cy + 30) + ',' + (cx + 40) + ' ' + (cy + 14) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        break;
      case 'juancao':
        for (let i = 0; i < 4; i++) { const x = 40 + i * 56; g += '<path d="M' + x + ' ' + (cy + 10) + ' q14 -18 28 0 q-14 18 -28 0" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>'; }
        break;
      case 'zhezhi':
        g += '<path d="M' + (cx - 20) + ' ' + (cy + 22) + ' C' + (cx - 6) + ' ' + (cy + 6) + ',' + (cx + 8) + ' ' + (cy - 4) + ',' + (cx + 20) + ' ' + (cy - 16) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        g += '<ellipse cx="' + (cx + 20) + '" cy="' + (cy - 16) + '" rx="8" ry="5" fill="' + col + '" fill-opacity=".6"/>';
        g += '<ellipse cx="' + (cx - 4) + '" cy="' + cy + '" rx="7" ry="4" fill="' + col + '" fill-opacity=".5"/>';
        break;
      case 'lianban':
        for (let i = 0; i < 6; i++) { const x = 44 + i * 42; g += '<path d="M' + x + ' ' + (cy + 16) + ' q10 -18 20 0" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>'; }
        break;
      case 'kaiguang':
        g += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="58" ry="46" fill="none" stroke="' + col + '" stroke-width="' + (sw + .6) + '"/>';
        g += '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="' + col + '"/>';
        break;
      case 'yugao':
        g += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="18" ry="9" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        g += '<path d="M' + (cx + 18) + ' ' + cy + ' l10 -7 l0 14 Z" fill="' + col + '"/>';
        for (let i = 0; i < 4; i++) { g += '<path d="M' + (cx - 30 + i * 18) + ' ' + (cy + 16) + ' q4 -10 0 -18" fill="none" stroke="' + col + '" stroke-width="1" stroke-opacity=".6"/>'; }
        break;
      case 'meilan':
        g += '<path d="M' + (cx - 24) + ' ' + (cy + 20) + ' L' + (cx + 18) + ' ' + (cy - 18) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        g += '<ellipse cx="' + (cx - 8) + '" cy="' + cy + '" rx="8" ry="3" fill="' + col + '" fill-opacity=".6" transform="rotate(-30 ' + (cx - 8) + ' ' + cy + ')"/>';
        g += '<ellipse cx="' + (cx + 8) + '" cy="' + (cy - 10) + '" rx="8" ry="3" fill="' + col + '" fill-opacity=".6" transform="rotate(-30 ' + (cx + 8) + ' ' + (cy - 10) + ')"/>';
        break;
      case 'baoxiang':
        for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4; g += '<ellipse cx="' + (cx + Math.cos(ang) * 15).toFixed(0) + '" cy="' + (cy + Math.sin(ang) * 13).toFixed(0) + '" rx="8" ry="4" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>'; }
        g += '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="' + col + '"/>';
        break;
      case 'huiwen':
        g += '<ellipse cx="150" cy="' + (cy - 18) + '" rx="110" ry="7" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        g += '<ellipse cx="150" cy="' + (cy + 18) + '" rx="96" ry="6" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        break;
      case 'long':
        g += '<path d="M60 ' + (cy + 6) + ' C100 ' + (cy - 16) + ',140 ' + (cy + 16) + ',180 ' + (cy - 6) + ' C200 ' + (cy - 16) + ',220 ' + (cy - 6) + ',236 ' + (cy + 8) + '" fill="none" stroke="' + col + '" stroke-width="' + (sw + .4) + '"/>';
        break;
      case 'huaniao':
        g += '<path d="M' + (cx - 26) + ' ' + (cy + 18) + ' L' + (cx + 22) + ' ' + (cy - 10) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
        g += '<ellipse cx="' + (cx + 6) + '" cy="' + (cy - 6) + '" rx="10" ry="7" fill="' + col + '" fill-opacity=".7"/>';
        break;
      default:
        g += '<path d="M70 ' + (cy + 14) + ' L110 ' + (cy - 12) + ' L140 ' + (cy + 8) + ' L176 ' + (cy - 16) + ' L216 ' + (cy + 14) + ' Z" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>';
    }
    return g;
  }

  function decorLayer(id, o, p, seed) {
    const d = o.decor;
    if (!d || !d.tech || d.tech === 'none') return '';
    const R = rnd(seed + 313);
    const pal = o.paletteColor || '#2c4a7c';
    const engrave = '#4e3d2c';
    let col = pal, sw = 1.5;
    const tech = d.tech;
    if (['kehua', 'huahua', 'yinhua', 'tihua'].indexOf(tech) > -1) { col = engrave; sw = 1.1; }
    if (tech === 'miaojin') { col = '#b98f3e'; sw = 1.4; }
    if (tech === 'shangcai') { col = '#c98a8a'; }
    const cx = 150, cy = p.bodyTop + p.bodyH * 0.5;
    let s = '<g>';
    if (tech === 'jiaotai') {
      for (let i = 0; i < 7; i++) {
        const x = 40 + i * 36;
        s += '<path d="M' + x + ' ' + p.bodyTop + ' q12 60 0 ' + p.bodyH + '" fill="none" stroke="' + (i % 2 ? '#8a6a4c' : '#c6b096') + '" stroke-width="14" stroke-opacity=".4"/>';
      }
    } else if (tech === 'loukong') {
      for (let i = 0; i < 10; i++) {
        const x = 50 + R() * 200, y = p.bodyTop + 30 + R() * Math.max(20, p.bodyH - 60);
        s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="5" fill="#1d1409" fill-opacity=".8"/>';
      }
    } else if (tech === 'tiezhu') {
      for (let i = 0; i < 6; i++) {
        const x = 60 + R() * 180, y = p.bodyTop + 30 + R() * Math.max(20, p.bodyH - 70);
        s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="12" ry="7" fill="' + shade(o.bodyColor || '#c6b096', 10) + '" stroke="#6d5a42" stroke-opacity=".5"/>';
      }
    } else {
      s += motif(d.pattern, cx, cy, col, sw, R);
    }
    s += '</g>';
    return s;
  }

  function defectLayer(id, defects, seed, g, prof) {
    const R = rnd(seed + 991);
    let s = '';
    const list = defects || [];
    if (list.indexOf('bubble') > -1) {
      s += '<g>';
      for (let i = 0; i < 9; i++) {
        const x = 40 + R() * 220, y = 60 + R() * 200, r = 1.8 + R() * 3.4;
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + g.color.base + '" stroke="#7b6a58" stroke-opacity=".35" stroke-width="1"/>';
        s += '<circle cx="' + (x - r * .3).toFixed(1) + '" cy="' + (y - r * .3).toFixed(1) + '" r="' + (r * .32).toFixed(1) + '" fill="#ffffff" opacity=".7"/>';
      }
      s += '</g>';
    }
    if (list.indexOf('pinhole') > -1) {
      s += '<g fill="#6a5b4c" fill-opacity=".55">';
      for (let i = 0; i < 90; i++) {
        const x = 30 + R() * 240, y = 45 + R() * 230;
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (.7 + R() * 1.1).toFixed(1) + '"/>';
      }
      s += '</g>';
    }
    if (list.indexOf('stain') > -1) {
      s += '<g fill="#4a3a2c" fill-opacity=".5">';
      for (let i = 0; i < 7; i++) {
        const x = 110 + R() * 80, y = prof.bodyBottom - 4 + R() * 10;
        s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (2 + R() * 5).toFixed(1) + '"/>';
      }
      s += '</g>';
    }
    return s;
  }

  /* 主渲染 */
  function render(o) {
    o = o || {};
    const shape = o.shape || 'guan';
    const seed = o.seed || 12345;
    const id = 'x' + (seed % 99991);
    const wS = o.width || 1;
    const hS = o.height || 1;
    const warp = (o.warp || 0);
    const g = o.glaze || { color: { base: '#c9b69c', deep: '#b0a089', hi: '#e2d6c2' }, sheen: 'matte', texture: 'none' };
    const fired = !!o.fired;
    const p = sampleProfile(shape, wS, hS);
    const bodyPath = outlinePath(p, warp);
    const bodyColor = o.bodyColor || '#c6b096';

    // 未烧泥坯：哑光、略粗糙
    const clayMode = !fired;
    const sheenOpacity = clayMode ? .10 : (g.sheen === 'gloss' ? .78 : g.sheen === 'metal' ? .9 : .42);

    let glazePath = '';
    if (o.glazed) glazePath = glazeFill(id, g);
    else glazePath = bodyColor;

    // 釉滴 / 流釉
    let drip = '';
    if ((o.defects || []).indexOf('run') > -1) {
      drip = '<g fill="' + (o.glazed ? g.color.deep : bodyColor) + '" opacity=".9">';
      for (let i = 0; i < 5; i++) {
        const x = 60 + i * 45 + (i % 2 ? 8 : 0);
        drip += '<path d="M' + x + ' ' + (p.bodyBottom - 20) + ' q6 40 0 54 q-6 -14 0 -54 Z"/>';
      }
      drip += '</g>';
    }

    const open = (TY.DB.shapes.filter(function (s) { return s.id === shape; })[0] || {}).open;

    let svg = '<svg class="pot-svg" viewBox="0 0 300 322" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">';
    svg += '<defs>';
    // 主体渐变：左上暖光，右下阴影
    svg += '<linearGradient id="g' + id + '" x1="0.08" y1="0" x2="0.92" y2="1">' +
      '<stop offset="0" stop-color="' + g.color.hi + '"/>' +
      '<stop offset="0.34" stop-color="' + g.color.base + '"/>' +
      '<stop offset="0.78" stop-color="' + g.color.base + '"/>' +
      '<stop offset="1" stop-color="' + g.color.deep + '"/></linearGradient>';
    // 竖向明暗（底沉）
    svg += '<linearGradient id="v' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".18"/>' +
      '<stop offset="0.45" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="0.9" stop-color="#000" stop-opacity=".16"/>' +
      '<stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>';
    // 胎色
    svg += '<linearGradient id="b' + id + '" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="' + bodyColor + '"/>' +
      '<stop offset=".5" stop-color="' + shade(bodyColor, 12) + '"/>' +
      '<stop offset="1" stop-color="' + shade(bodyColor, -22) + '"/></linearGradient>';
    // 油滴金属点
    svg += '<radialGradient id="spot' + id + '"><stop offset="0" stop-color="#d8b478"/><stop offset=".55" stop-color="#8a6a3c"/><stop offset="1" stop-color="#3b2f22" stop-opacity=".2"/></radialGradient>';
    // 窑变斑
    svg += '<radialGradient id="flam' + id + '"><stop offset="0" stop-color="#8c3a3a" stop-opacity=".85"/><stop offset=".6" stop-color="#6d3f45" stop-opacity=".45"/><stop offset="1" stop-color="#6d3f45" stop-opacity="0"/></radialGradient>';
    svg += '<radialGradient id="flam2' + id + '"><stop offset="0" stop-color="#6f6a86" stop-opacity=".8"/><stop offset=".7" stop-color="#5c5a70" stop-opacity=".3"/><stop offset="1" stop-color="#5c5a70" stop-opacity="0"/></radialGradient>';
    // 虹彩
    svg += '<linearGradient id="iris' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#6b5fa8" stop-opacity=".7"/><stop offset=".35" stop-color="#3f7f8f" stop-opacity=".55"/>' +
      '<stop offset=".7" stop-color="#8f6f3f" stop-opacity=".5"/><stop offset="1" stop-color="#5a4f8a" stop-opacity=".6"/></linearGradient>';
    svg += '<linearGradient id="rain' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#b9a4d0" stop-opacity=".7"/><stop offset=".25" stop-color="#8fc4c9" stop-opacity=".6"/>' +
      '<stop offset=".5" stop-color="#d8c78f" stop-opacity=".6"/><stop offset=".75" stop-color="#d9a0b0" stop-opacity=".55"/>' +
      '<stop offset="1" stop-color="#9fb6d0" stop-opacity=".6"/></linearGradient>';
    // 扰动滤镜
    svg += '<filter id="turb' + id + '"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="' + (seed % 100) + '" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter>';
    // 高光（柔化）
    svg += '<radialGradient id="sh' + id + '" cx="0.5" cy="0.5" r="0.5">' +
      '<stop offset="0" stop-color="#fff" stop-opacity="' + (clayMode ? .18 : .85) + '"/>' +
      '<stop offset=".55" stop-color="#fff" stop-opacity="' + (clayMode ? .06 : .22) + '"/>' +
      '<stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>';
    // 右侧形体阴影
    svg += '<linearGradient id="sd' + id + '" x1="0.42" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#1d1409" stop-opacity="0"/>' +
      '<stop offset=".72" stop-color="#1d1409" stop-opacity=".10"/>' +
      '<stop offset="1" stop-color="#1d1409" stop-opacity=".28"/></linearGradient>';
    // 左缘暗边
    svg += '<linearGradient id="eg' + id + '" x1="0" y1="0" x2="0.18" y2="0">' +
      '<stop offset="0" stop-color="#1d1409" stop-opacity=".22"/>' +
      '<stop offset="1" stop-color="#1d1409" stop-opacity="0"/></linearGradient>';
    // 口内阴影
    svg += '<linearGradient id="in' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + shade(o.glazed && fired ? g.color.deep : bodyColor, -42) + '"/>' +
      '<stop offset="1" stop-color="' + shade(o.glazed && fired ? g.color.base : bodyColor, -8) + '"/></linearGradient>';
    // 泥料颗粒
    svg += '<pattern id="spk' + id + '" width="9" height="9" patternUnits="userSpaceOnUse">' +
      '<circle cx="2" cy="3" r=".8" fill="#6d5a42" opacity=".5"/><circle cx="7" cy="7" r=".6" fill="#8a7357" opacity=".45"/><circle cx="5" cy="1.5" r=".5" fill="#4f4231" opacity=".4"/></pattern>';
    // 底部积釉
    svg += '<radialGradient id="bs' + id + '"><stop offset="0" stop-color="' + shade(o.glazed && fired ? g.color.deep : bodyColor, -26) + '" stop-opacity=".55"/><stop offset=".7" stop-color="' + shade(o.glazed && fired ? g.color.deep : bodyColor, -18) + '" stop-opacity=".18"/><stop offset="1" stop-color="' + shade(o.glazed && fired ? g.color.deep : bodyColor, -10) + '" stop-opacity="0"/></radialGradient>';
    svg += '<clipPath id="c' + id + '"><path d="' + bodyPath + '"/></clipPath>';
    svg += '</defs>';

    // 投影
    svg += '<ellipse cx="150" cy="' + (p.bottomY + 4) + '" rx="' + (p.maxR * .62).toFixed(0) + '" ry="8" fill="#3a2a1e" opacity=".16"/>';

    // 底部圈足（在器身之后，但先画，让器身压住接缝）
    const fr = p.footR;
    svg += '<path d="M' + (150 - fr * .96).toFixed(1) + ' ' + (p.bodyBottom - 4) + ' L' + (150 - fr * .78).toFixed(1) + ' ' + p.bottomY + ' L' + (150 + fr * .78).toFixed(1) + ' ' + p.bottomY + ' L' + (150 + fr * .96).toFixed(1) + ' ' + (p.bodyBottom - 4) + ' Z" fill="' + shade(bodyColor, -16) + '"/>';
    svg += '<path d="M' + (150 - fr * .96).toFixed(1) + ' ' + (p.bodyBottom - 4) + ' L' + (150 - fr * .78).toFixed(1) + ' ' + p.bottomY + ' L' + (150 + fr * .78).toFixed(1) + ' ' + p.bottomY + ' L' + (150 + fr * .96).toFixed(1) + ' ' + (p.bodyBottom - 4) + ' Z" fill="url(#sd' + id + ')"/>';
    svg += '<ellipse cx="150" cy="' + p.bottomY + '" rx="' + (fr * .78).toFixed(0) + '" ry="3.5" fill="' + shade(bodyColor, -32) + '"/>';

    // 器身
    svg += '<path d="' + bodyPath + '" fill="' + glazePath + '"/>';
    svg += '<path d="' + bodyPath + '" fill="url(#v' + id + ')" opacity=".95"/>';
    svg += '<path d="' + bodyPath + '" fill="url(#sd' + id + ')"/>';
    svg += '<path d="' + bodyPath + '" fill="url(#eg' + id + ')"/>';

    // 泥坯颗粒感
    if (clayMode) {
      svg += '<g clip-path="url(#c' + id + ')"><rect x="0" y="0" width="300" height="360" fill="url(#spk' + id + ')" opacity=".32"/></g>';
    }

    // 纹理（裁剪在器身内）
    if (o.glazed && fired && o.texture !== false) {
      svg += '<g clip-path="url(#c' + id + ')">' + textureLayer(id, g, seed, 1) + '</g>';
    }

    // 装饰层（刻划 / 贴塑 / 镂空 / 彩绘 / 描金 / 绞胎）
    if (o.decor && o.decor.tech && o.decor.tech !== 'none') {
      svg += '<g clip-path="url(#c' + id + ')">' + decorLayer(id, o, p, seed) + '</g>';
    }

    // 底部积釉（轮廓不再描边，避免口沿被横线穿过）
    svg += '<g clip-path="url(#c' + id + ')"><ellipse cx="150" cy="' + (p.bodyBottom - 6) + '" rx="' + (p.maxR * 1.15).toFixed(0) + '" ry="' + (p.bodyH * .16).toFixed(0) + '" fill="url(#bs' + id + ')"/></g>';

    // 口沿内壁（开器形）
    if (open) {
      const rimW = p.pts[0][0] - 150;
      const ry = Math.max(6, rimW * .22);
      svg += '<g clip-path="url(#c' + id + ')">';
      svg += '<ellipse cx="150" cy="' + (p.bodyTop + ry * .85) + '" rx="' + (rimW * .92).toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="url(#in' + id + ')"/>';
      svg += '<ellipse cx="150" cy="' + (p.bodyTop + ry * .85) + '" rx="' + (rimW * .92).toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="none" stroke="#fff" stroke-opacity="' + (clayMode ? .35 : .6) + '" stroke-width="1.2"/>';
      // 口沿下的一圈暗影，让口"开"起来
      svg += '<path d="M' + (150 - rimW * .92).toFixed(1) + ' ' + (p.bodyTop + ry * .7).toFixed(1) + ' Q150 ' + (p.bodyTop + ry * 1.8).toFixed(1) + ' ' + (150 + rimW * .92).toFixed(1) + ' ' + (p.bodyTop + ry * .7).toFixed(1) + '" fill="none" stroke="' + (o.glazed && fired ? shade(g.color.deep, -28) : shade(bodyColor, -26)) + '" stroke-opacity=".45" stroke-width="1.2"/>';
      svg += '</g>';
    }
    // 口沿外沿的一道柔光（贴着口沿，不外扩）
    const rx0 = p.pts[0][0] - 150;
    svg += '<path d="M' + (150 - rx0 * .96).toFixed(1) + ' ' + (p.bodyTop + 1).toFixed(1) + ' Q150 ' + (p.bodyTop + Math.max(3, rx0 * .1)).toFixed(1) + ' ' + (150 + rx0 * .96).toFixed(1) + ' ' + (p.bodyTop + 1).toFixed(1) + '" fill="none" stroke="#fff" stroke-opacity="' + (clayMode ? .2 : .4) + '" stroke-width="1.1"/>';

    // 釉面柔光
    if (o.glazed && fired) {
      svg += '<g clip-path="url(#c' + id + ')">';
      svg += '<ellipse cx="' + (150 - p.maxR * .28).toFixed(0) + '" cy="' + (p.bodyTop + p.bodyH * .34).toFixed(0) + '" rx="' + (p.maxR * .62).toFixed(0) + '" ry="' + (p.bodyH * .5).toFixed(0) + '" fill="url(#sh' + id + ')" opacity="' + sheenOpacity + '" transform="rotate(-8 ' + (150 - p.maxR * .28).toFixed(0) + ' ' + (p.bodyTop + p.bodyH * .34).toFixed(0) + ')"/>';
      // 右下的一块积色，打破平整
      svg += '<ellipse cx="' + (150 + p.maxR * .42).toFixed(0) + '" cy="' + (p.bodyBottom - p.bodyH * .22).toFixed(0) + '" rx="' + (p.maxR * .58).toFixed(0) + '" ry="' + (p.bodyH * .34).toFixed(0) + '" fill="url(#bs' + id + ')" opacity=".34"/>';
      svg += '</g>';
    }

    // 缺陷
    if (fired) {
      svg += '<g clip-path="url(#c' + id + ')">' + defectLayer(id, o.defects, seed, g, p) + '</g>';
      if ((o.defects || []).indexOf('crawl') > -1) {
        svg += '<g clip-path="url(#c' + id + ')"><path d="M' + (150 - p.maxR * .6) + ' ' + (p.bodyTop + p.bodyH * .18) + ' q20 20 10 46 q-10 -18 -10 -46 Z" fill="url(#b' + id + ')" opacity=".9"/></g>';
      }
      if ((o.defects || []).indexOf('smoke') > -1) {
        svg += '<g clip-path="url(#c' + id + ')"><rect x="0" y="0" width="300" height="360" fill="#3c3a34" opacity=".24"/></g>';
      }
      if ((o.defects || []).indexOf('blind') > -1) {
        svg += '<g clip-path="url(#c' + id + ')"><rect x="0" y="' + (p.bodyTop - 4) + '" width="300" height="16" fill="url(#b' + id + ')" opacity=".95"/></g>';
      }
    }
    // 裂纹
    if ((o.defects || []).indexOf('crack') > -1) {
      const R = rnd(seed + 5);
      let cx = 150 + (R() - .5) * 120;
      let cy = p.bodyTop + 30;
      svg += '<path d="M' + cx.toFixed(0) + ' ' + cy.toFixed(0) + ' L' + (cx + 14).toFixed(0) + ' ' + (cy + 46).toFixed(0) + ' L' + (cx - 6).toFixed(0) + ' ' + (cy + 92).toFixed(0) + ' L' + (cx + 10).toFixed(0) + ' ' + (cy + 138).toFixed(0) + '" stroke="#2b211a" stroke-width="2.4" stroke-opacity=".8" fill="none"/>';
    }

    svg += drip;
    svg += '</svg>';
    return svg;
  }

  function shade(hex, amt) {
    const c = hex.replace('#', '');
    const f = amt / 100;
    function mix(v) { return Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); }
    const r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
    return '#' + [mix(r), mix(g), mix(b)].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

  TY.Pottery = {
    render: render,
    shade: shade,
    profiles: PROFILES
  };
})();

