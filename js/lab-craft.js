/* ============================================================
   lab-craft.js — 项目试玩场 · 造物三则
   20 museum-book / 25 piano-matlab / 33 tessera
   ------------------------------------------------------------
   纯客户端、零依赖、零网络请求。所有可视化由 Canvas/CSS 现算。
   不修改 lab-core.js / lab.css / lab.html；样式全部收在 .lcr- 前缀下。
   数据、配色名与图案名取自各仓库的真实源码（见每则下方的出处说明）。
   ============================================================ */
(function () {
  'use strict';
  if (!window.Lab || typeof window.Lab.register !== 'function') return;

  /* ------------------------------------------------------------
     0. 公共小工具（本文件内使用）
     ------------------------------------------------------------ */
  function ce(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // mulberry32：可复现的 32-bit 种子随机数
  function makeRng(seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(ix, iy, seed) {
    let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 1442695041)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // 平滑二维 value noise，用于等高线 / 流场
  function noise2(x, y, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function colorToRgb(color) {
    let c = String(color || '').trim();
    if (c.charAt(0) === '#') {
      if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      const n = parseInt(c.slice(1, 7), 16);
      if (!isNaN(n)) return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }
    const m = c.match(/rgba?\(([^)]+)\)/i);
    if (m) {
      const p = m[1].split(/[,\s\/]+/).filter(Boolean).map(parseFloat);
      if (p.length >= 3 && p.every(isFinite)) return { r: p[0], g: p[1], b: p[2] };
    }
    return { r: 136, g: 140, b: 150 };
  }
  function rgba(color, a) {
    const c = colorToRgb(color);
    return 'rgba(' + Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b) + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }
  function mixRgb(a, b, t) {
    const x = colorToRgb(a), y = colorToRgb(b);
    t = clamp(t, 0, 1);
    return 'rgb(' + Math.round(x.r + (y.r - x.r) * t) + ',' + Math.round(x.g + (y.g - x.g) * t) + ',' + Math.round(x.b + (y.b - x.b) * t) + ')';
  }
  function readSiteColors() {
    const cs = getComputedStyle(document.documentElement);
    const g = function (n, fb) { const v = cs.getPropertyValue(n).trim(); return v || fb; };
    return { bg: g('--bg', '#07080a'), fg: g('--fg', '#eef2f5'), a1: g('--a1', '#5f7f9f'), a2: g('--a2', '#8fb0c9'), a3: g('--a3', '#cfe3ef') };
  }
  function luminance(color) {
    const c = colorToRgb(color);
    const f = function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function prefersReduced() {
    try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; }
  }

  /* ------------------------------------------------------------
     1. 只注入一次的公共样式（全部 .lcr- 前缀）
     ------------------------------------------------------------ */
  const STYLE_ID = 'lcr-craft-style';
  const CSS = `
.lcr { color: var(--fg); font-family: var(--font-song); --lcr-ease: var(--ease-out, cubic-bezier(.16,1,.3,1)); min-width: 0; }
.lcr *, .lcr *::before, .lcr *::after { box-sizing: border-box; }
.lcr :focus-visible { outline: 2px solid var(--a1-t, var(--a1)); outline-offset: 3px; }
.lcr-sr { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.lcr-note { margin: 13px 0 0; font-family: var(--font-song); font-size: 11.5px; line-height: 1.95; color: var(--fg-faint); max-width: 82ch; text-wrap: pretty; }
.lcr-note strong { color: var(--fg-dim); font-weight: 600; }
.lcr-code { font-family: var(--font-mono); font-size: .88em; color: var(--a1-t, var(--a1)); background: color-mix(in srgb, var(--a1) 10%, transparent); padding: 1px 4px; border-radius: 3px; }
.lcr-kbd { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px; padding: 0 4px; border: 1px solid var(--line-strong); border-bottom-width: 2px; border-radius: 4px; font-family: var(--font-mono); font-size: 8px; line-height: 1; color: var(--fg-dim); background: color-mix(in srgb, var(--fg) 4%, transparent); }
.lcr-label { display: block; margin: 0 0 6px; font-family: var(--font-mono); font-size: 8px; line-height: 1.5; letter-spacing: .14em; text-transform: uppercase; color: var(--fg-faint); }
.lcr-ctl-name { font-family: var(--font-mono); font-size: 8px; line-height: 1.5; letter-spacing: .13em; text-transform: uppercase; color: var(--fg-faint); }
.lcr-btn { appearance: none; -webkit-appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 36px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 999px; background: transparent; color: var(--fg); font-family: var(--font-mono); font-size: 9.5px; line-height: 1; letter-spacing: .07em; white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: border-color .22s, background-color .22s, color .22s, transform .22s var(--lcr-ease); }
.lcr-btn:hover { border-color: var(--a1); color: var(--a1-t, var(--a1)); background: color-mix(in srgb, var(--a1) 7%, transparent); }
.lcr-btn:active { transform: translateY(1px); }
.lcr-btn--solid { background: var(--a1); border-color: var(--a1); color: var(--on-accent, var(--bg)); font-weight: 500; }
.lcr-btn--solid:hover { background: var(--a2); border-color: var(--a2); color: var(--on-accent, var(--bg)); }
.lcr-btn--sm { min-height: 30px; padding: 0 10px; font-size: 8.5px; }
.lcr-btn:disabled, .lcr-btn[aria-disabled="true"] { opacity: .42; cursor: not-allowed; transform: none; }
.lcr-btn-glyph { font-family: var(--font-mono); font-size: 11px; line-height: 1; }
.lcr-chip { appearance: none; -webkit-appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--fg-dim); padding: 8px 11px; font-family: var(--font-song); font-size: 11.5px; line-height: 1.15; white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: border-color .22s, background-color .22s, color .22s; }
.lcr-chip:hover { border-color: var(--line-strong); color: var(--fg); }
.lcr-chip[aria-pressed="true"] { border-color: var(--a1); color: var(--fg); background: color-mix(in srgb, var(--a1) 14%, transparent); }
.lcr-selectwrap { position: relative; min-width: 0; display: block; }
.lcr-selectwrap::after { content: "⌄"; position: absolute; right: 11px; top: 50%; transform: translateY(-58%); color: var(--a1-t, var(--a1)); font-family: var(--font-mono); font-size: 12px; line-height: 1; pointer-events: none; }
.lcr-select { appearance: none; -webkit-appearance: none; display: block; width: 100%; height: 38px; padding: 0 30px 0 11px; border: 1px solid var(--line-strong); border-radius: 7px; background-color: color-mix(in srgb, var(--bg) 74%, var(--fg) 4%); color: var(--fg); font-family: var(--font-song); font-size: 12.5px; line-height: 1.4; text-overflow: ellipsis; cursor: pointer; }
.lcr-select:hover { border-color: color-mix(in srgb, var(--a1) 55%, var(--line-strong)); }
.lcr-select option { color: var(--fg); background: var(--bg); }
.lcr-range { -webkit-appearance: none; appearance: none; display: block; width: 100%; height: 20px; margin: 0; padding: 0; background: transparent; cursor: pointer; accent-color: var(--a1); }
.lcr-range::-webkit-slider-runnable-track { height: 3px; border-radius: 99px; background: color-mix(in srgb, var(--fg) 17%, transparent); }
.lcr-range::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: -5.5px; border-radius: 50%; border: 2px solid var(--bg); background: var(--a1-t, var(--a1)); box-shadow: 0 0 0 1px var(--a1); }
.lcr-range::-moz-range-track { height: 3px; border-radius: 99px; background: color-mix(in srgb, var(--fg) 17%, transparent); }
.lcr-range::-moz-range-thumb { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--bg); background: var(--a1-t, var(--a1)); box-shadow: 0 0 0 1px var(--a1); }
.lcr-input { display: block; width: 100%; height: 36px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: 7px; background: color-mix(in srgb, var(--bg) 74%, var(--fg) 4%); color: var(--fg); font-family: var(--font-mono); font-size: 11px; line-height: 1.4; }
.lcr-input:hover { border-color: color-mix(in srgb, var(--a1) 55%, var(--line-strong)); }

/* ============ 20 · museum-book ============ */
.lcr-book-toolbar { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr) auto; gap: 12px 14px; align-items: end; }
.lcr-book-field { min-width: 0; }
.lcr-book-styles { min-width: 0; }
.lcr-book-style-row { display: flex; flex-wrap: wrap; gap: 5px; }
.lcr-book-style-row .lcr-chip { padding: 8px 12px; }
.lcr-book-stage { position: relative; margin-top: 16px; padding: clamp(10px, 2.4vw, 28px); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; background: radial-gradient(ellipse at 50% -10%, color-mix(in srgb, var(--a1) 12%, transparent), transparent 62%), color-mix(in srgb, var(--bg) 84%, var(--fg) 3%); }
.lcr-book-stage::before { content: ""; position: absolute; inset: 0; pointer-events: none; background-image: radial-gradient(color-mix(in srgb, var(--fg) 12%, transparent) .6px, transparent .8px); background-size: 7px 7px; opacity: .22; }
.lcr-book-spread { --lcr-ink: color-mix(in srgb, var(--fg) 94%, var(--bg) 6%); --lcr-soft: color-mix(in srgb, var(--fg) 76%, var(--bg) 24%); --lcr-faint: color-mix(in srgb, var(--fg) 58%, var(--bg) 42%); --lcr-rule: color-mix(in srgb, var(--fg) 17%, transparent); --lcr-rule-strong: color-mix(in srgb, var(--fg) 28%, transparent); --lcr-paper: color-mix(in srgb, var(--bg) 89%, var(--fg) 5%); --lcr-paper-hi: color-mix(in srgb, var(--bg) 84%, var(--fg) 6%); --lcr-accent: var(--a1); --lcr-accent-ink: var(--a1-t, var(--a1)); --lcr-seal: var(--a3); --lcr-accent-soft: color-mix(in srgb, var(--a1) 46%, transparent); position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, .96fr) minmax(0, 1.04fr); max-width: 980px; margin: 0 auto; border-radius: 3px; overflow: hidden; isolation: isolate; border: 1px solid var(--lcr-rule-strong); box-shadow: 0 28px 60px -34px color-mix(in srgb, var(--bg) 76%, transparent); transition: background-color .3s; }
.lcr-book-spread[data-treatment="silk"] { --lcr-paper: color-mix(in srgb, var(--bg) 80%, var(--a2) 12%); --lcr-paper-hi: color-mix(in srgb, var(--bg) 75%, var(--a2) 14%); --lcr-accent: var(--a2); --lcr-accent-ink: color-mix(in srgb, var(--a2) 62%, var(--fg) 38%); --lcr-accent-soft: color-mix(in srgb, var(--a2) 46%, transparent); --lcr-seal: var(--a3); }
.lcr-book-spread[data-treatment="rubbing"] { --lcr-paper: color-mix(in srgb, var(--bg) 95%, var(--fg) 2%); --lcr-paper-hi: color-mix(in srgb, var(--bg) 91%, var(--fg) 4%); --lcr-accent: var(--a3); --lcr-accent-ink: color-mix(in srgb, var(--a3) 64%, var(--fg) 36%); --lcr-accent-soft: color-mix(in srgb, var(--a3) 44%, transparent); --lcr-seal: var(--a3); }
.lcr-book-spread::after { content: ""; position: absolute; top: 0; bottom: 0; left: 50%; width: 34px; transform: translateX(-50%); z-index: 3; pointer-events: none; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--bg) 48%, transparent) 40%, color-mix(in srgb, var(--bg) 48%, transparent) 60%, transparent); opacity: .7; }
.lcr-page { position: relative; z-index: 1; display: flex; flex-direction: column; min-width: 0; min-height: 620px; padding: clamp(22px, 2.7vw, 37px) clamp(18px, 2.9vw, 40px); color: var(--lcr-ink); background-color: var(--lcr-paper); background-image: radial-gradient(circle at 16% 10%, color-mix(in srgb, var(--lcr-accent) 9%, transparent), transparent 48%), radial-gradient(circle at 86% 92%, color-mix(in srgb, var(--lcr-accent) 6%, transparent), transparent 46%), radial-gradient(color-mix(in srgb, var(--lcr-ink) 8%, transparent) .55px, transparent .8px); background-size: auto, auto, 4px 4px; overflow: hidden; }
.lcr-page > * { position: relative; z-index: 1; }
.lcr-page::before { content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none; background: linear-gradient(90deg, transparent 74%, color-mix(in srgb, var(--bg) 32%, transparent) 100%); opacity: .8; }
.lcr-page--right::before { background: linear-gradient(90deg, color-mix(in srgb, var(--bg) 32%, transparent) 0%, transparent 26%); }
.lcr-page-head, .lcr-page-foot { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-family: var(--font-mono); font-size: 7.5px; line-height: 1.7; letter-spacing: .14em; text-transform: uppercase; color: var(--lcr-faint); }
.lcr-page-head { padding-bottom: 10px; border-bottom: 1px solid var(--lcr-rule); }
.lcr-page-head span:last-child { color: var(--lcr-accent-ink); }
.lcr-page-foot { margin-top: auto; padding-top: 12px; border-top: 1px solid var(--lcr-rule); align-items: baseline; }
.lcr-page-num { font-family: var(--font-serif); font-style: italic; font-size: 22px; line-height: 1; letter-spacing: 0; color: var(--lcr-ink); }
.lcr-page-total { font-family: var(--font-mono); font-size: 7px; letter-spacing: .08em; color: var(--lcr-faint); margin-left: 3px; }
.lcr-plate { position: relative; width: 100%; max-width: 300px; aspect-ratio: 4 / 5; margin: clamp(16px, 2.6vh, 26px) auto 10px; overflow: hidden; border: 1px solid var(--lcr-rule-strong); background: linear-gradient(155deg, var(--lcr-paper-hi), var(--lcr-paper)); flex: 0 0 auto; }
.lcr-plate::after { content: ""; position: absolute; inset: 7px; border: 1px solid color-mix(in srgb, var(--lcr-ink) 22%, transparent); pointer-events: none; z-index: 3; }
.lcr-plate canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
.lcr-plate-overlay { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
.lcr-plate-glyph { width: 57%; max-width: 210px; aspect-ratio: 1; display: flex; align-items: center; justify-content: center; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--lcr-ink) 38%, transparent); outline: 1px solid color-mix(in srgb, var(--lcr-ink) 15%, transparent); outline-offset: 6px; background: color-mix(in srgb, var(--lcr-paper) 80%, transparent); color: var(--lcr-ink); font-family: var(--font-song); font-weight: 600; font-size: clamp(44px, 5vw, 64px); line-height: 1; letter-spacing: .1em; padding-left: .1em; text-indent: .0em; }
.lcr-plate-vertical { position: absolute; left: 18px; top: 20px; writing-mode: vertical-rl; font-family: var(--font-mono); font-size: 7px; line-height: 1.5; letter-spacing: .3em; text-transform: uppercase; color: var(--lcr-faint); }
.lcr-plate-seal { position: absolute; right: 17px; bottom: 17px; width: 28px; height: 28px; display: grid; place-items: center; border: 1px solid var(--lcr-seal); border-radius: 2px; color: var(--lcr-seal); font-family: var(--font-song); font-size: 15px; line-height: 1; transform: rotate(-3deg); background: color-mix(in srgb, var(--lcr-paper) 60%, transparent); }
.lcr-plate-cap { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 10px; padding-bottom: 8px; border-bottom: 1px solid var(--lcr-rule); font-family: var(--font-mono); font-size: 7px; line-height: 1.6; letter-spacing: .11em; text-transform: uppercase; color: var(--lcr-faint); }
.lcr-views { margin: 9px 0 0; font-family: var(--font-song); font-size: 10px; line-height: 1.85; color: var(--lcr-soft); text-wrap: pretty; }
.lcr-views b { font-family: var(--font-mono); font-weight: 400; font-size: 7px; letter-spacing: .12em; text-transform: uppercase; color: var(--lcr-accent-ink); margin-right: 5px; }
.lcr-book-kind { display: flex; align-items: center; gap: 7px; margin: 0; font-family: var(--font-mono); font-size: 7.5px; line-height: 1.5; letter-spacing: .16em; text-transform: uppercase; color: var(--lcr-accent-ink); }
.lcr-book-kind::before { content: ""; width: 16px; height: 1px; background: currentColor; opacity: .8; }
.lcr-book-title { margin: 9px 0 0; font-family: var(--font-song); font-weight: 600; font-size: clamp(25px, 2.8vw, 36px); line-height: 1.42; letter-spacing: .01em; color: var(--lcr-ink); text-wrap: balance; overflow-wrap: anywhere; }
.lcr-book-year { margin: 8px 0 0; font-family: var(--font-mono); font-size: 8.5px; line-height: 1.6; letter-spacing: .07em; color: var(--lcr-soft); }
.lcr-book-rule { display: flex; align-items: center; gap: 10px; margin: 15px 0 13px; }
.lcr-book-rule::before, .lcr-book-rule::after { content: ""; flex: 1; height: 1px; background: var(--lcr-rule); }
.lcr-book-rule i { display: block; width: 5px; height: 5px; background: var(--lcr-accent); transform: rotate(45deg); flex: 0 0 auto; }
.lcr-book-text { margin: 0; font-family: var(--font-song); font-size: clamp(12.2px, 1.03vw, 13.2px); line-height: 2.03; letter-spacing: .012em; color: var(--lcr-ink); text-align: justify; text-justify: inter-ideograph; text-indent: 2em; overflow-wrap: anywhere; text-wrap: pretty; }
.lcr-book-museum { display: flex; align-items: flex-start; gap: 10px; margin-top: 16px; padding-top: 11px; border-top: 1px solid var(--lcr-rule); }
.lcr-museum-mark { flex: 0 0 auto; width: 27px; height: 27px; display: grid; place-items: center; border: 1px solid var(--lcr-accent); border-radius: 50%; color: var(--lcr-accent-ink); font-family: var(--font-song); font-size: 13px; line-height: 1; }
.lcr-museum-name { margin: 0; font-family: var(--font-song); font-weight: 600; font-size: 13.5px; line-height: 1.5; color: var(--lcr-ink); }
.lcr-museum-sub { margin: 2px 0 0; font-family: var(--font-song); font-size: 10.5px; line-height: 1.8; color: var(--lcr-soft); text-wrap: pretty; }
.lcr-book-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 15px; }
.lcr-book-count { margin-left: auto; font-family: var(--font-mono); font-size: 8px; line-height: 1.6; letter-spacing: .08em; color: var(--fg-faint); white-space: nowrap; }
.lcr-book-spread.is-turning .lcr-page--left { animation: lcr-page-l .46s var(--lcr-ease) both; }
.lcr-book-spread.is-turning .lcr-page--right { animation: lcr-page-r .46s var(--lcr-ease) both; }
@keyframes lcr-page-l { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
@keyframes lcr-page-r { from { opacity: 0; transform: translateX(12px); } to { opacity: 1; transform: translateX(0); } }

/* ============ 25 · piano-matlab ============ */
.lcr-piano { --lcr-key-white: color-mix(in srgb, var(--fg) 91%, var(--bg) 9%); --lcr-key-white-2: color-mix(in srgb, var(--fg) 82%, var(--bg) 18%); --lcr-key-ink: var(--bg); --lcr-key-black: color-mix(in srgb, var(--bg) 62%, var(--fg) 38%); --lcr-key-black-2: color-mix(in srgb, var(--bg) 82%, var(--fg) 18%); --lcr-key-edge: color-mix(in srgb, var(--bg) 62%, transparent); }
.lcr-piano-top { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(260px, .65fr); gap: 13px; align-items: stretch; }
.lcr-scope-panel, .lcr-piano-controls { min-width: 0; border: 1px solid var(--line); border-radius: 10px; background: color-mix(in srgb, var(--bg) 64%, var(--fg) 3%); }
.lcr-scope-panel { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px 12px; }
.lcr-panel-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-family: var(--font-mono); font-size: 7.5px; line-height: 1.5; letter-spacing: .14em; text-transform: uppercase; color: var(--fg-faint); }
.lcr-panel-head b { font-weight: 500; color: var(--a1-t, var(--a1)); letter-spacing: .08em; }
.lcr-scope-status { display: inline-flex; align-items: center; gap: 5px; }
.lcr-scope-status::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--fg-faint); transition: background-color .15s; }
.lcr-scope-status.is-live { color: var(--a1-t, var(--a1)); }
.lcr-scope-status.is-live::before { background: var(--a1-t, var(--a1)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--a1) 20%, transparent); }
.lcr-scope { display: block; width: 100%; height: auto; aspect-ratio: 900 / 248; border: 1px solid var(--line); border-radius: 6px; background: color-mix(in srgb, var(--bg) 84%, var(--fg) 2%); }
.lcr-readouts { display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1fr) minmax(0, .7fr); gap: 8px; margin-top: 2px; }
.lcr-readout { min-width: 0; padding-top: 8px; border-top: 1px solid var(--line); }
.lcr-readout-k { display: block; font-family: var(--font-mono); font-size: 7px; line-height: 1.5; letter-spacing: .14em; text-transform: uppercase; color: var(--fg-faint); }
.lcr-readout-v { display: block; margin-top: 2px; font-family: var(--font-serif); font-style: italic; font-size: clamp(22px, 2.4vw, 30px); line-height: 1.15; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lcr-readout-v--mono { font-family: var(--font-mono); font-style: normal; font-size: clamp(12px, 1.2vw, 14px); letter-spacing: -.01em; line-height: 2.1; color: var(--fg-dim); }
.lcr-piano-controls { display: flex; flex-direction: column; gap: 9px; padding: 12px 14px 13px; }
.lcr-ctl-row { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.lcr-piano-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.lcr-piano-chips .lcr-chip { padding: 7px 9px; font-size: 10.5px; }
.lcr-vol-row { display: flex; align-items: center; gap: 8px; }
.lcr-vol-row .lcr-range { flex: 1; min-width: 0; }
.lcr-vol-val { flex: 0 0 auto; min-width: 30px; text-align: right; font-family: var(--font-mono); font-size: 9px; color: var(--a1-t, var(--a1)); }
.lcr-mute-btn { flex: 0 0 auto; min-height: 28px; padding: 0 9px; font-size: 8px; }
.lcr-keys-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; margin: 13px 0 7px; font-family: var(--font-mono); font-size: 7.5px; line-height: 1.6; letter-spacing: .12em; text-transform: uppercase; color: var(--fg-faint); }
.lcr-keys-head b { color: var(--a1-t, var(--a1)); font-weight: 500; }
.lcr-keys { position: relative; height: 200px; border: 1px solid var(--line-strong); border-radius: 8px; overflow: hidden; background: color-mix(in srgb, var(--bg) 72%, var(--fg) 5%); touch-action: none; -webkit-user-select: none; user-select: none; }
.lcr-keys-whites { display: flex; align-items: stretch; gap: 2px; height: 100%; padding: 0 2px; }
.lcr-key { appearance: none; -webkit-appearance: none; position: relative; margin: 0; padding: 0; cursor: pointer; touch-action: none; -webkit-tap-highlight-color: transparent; font-family: var(--font-mono); }
.lcr-key--white { flex: 1 1 0; min-width: 0; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 5px; padding: 11px 2px 10px; border: 1px solid var(--lcr-key-edge); border-top: 0; border-radius: 0 0 7px 7px; background: linear-gradient(180deg, var(--lcr-key-white) 0%, var(--lcr-key-white-2) 100%); color: var(--lcr-key-ink); transition: background-color .08s, transform .08s; }
.lcr-key--white:hover:not(.is-down) { background: linear-gradient(180deg, color-mix(in srgb, var(--fg) 96%, var(--a1) 4%) 0%, var(--lcr-key-white-2) 100%); }
.lcr-key--black { position: absolute; top: 0; z-index: 2; width: 6.2%; height: 62%; left: calc((var(--k) + 1) * 10% - 3.1%); display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 4px; padding: 10px 1px 9px; border: 1px solid color-mix(in srgb, var(--bg) 70%, transparent); border-top: 0; border-radius: 0 0 5px 5px; background: linear-gradient(180deg, var(--lcr-key-black) 0%, var(--lcr-key-black-2) 100%); color: var(--fg); box-shadow: 0 3px 5px color-mix(in srgb, var(--bg) 55%, transparent); transition: background-color .08s, transform .08s; }
.lcr-key--black:hover:not(.is-down) { background: linear-gradient(180deg, color-mix(in srgb, var(--fg) 42%, var(--bg) 58%) 0%, var(--lcr-key-black-2) 100%); }
.lcr-key.is-down, .lcr-key:active { background: linear-gradient(180deg, var(--a1-t, var(--a1)) 0%, var(--a1) 100%); color: var(--on-accent, var(--bg)); border-color: var(--a1); transform: translateY(1px); }
.lcr-key--white.is-down, .lcr-key--white:active { background: linear-gradient(180deg, color-mix(in srgb, var(--a1-t, var(--a1)) 78%, var(--fg) 22%) 0%, var(--a1) 100%); }
.lcr-key-kbd { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px; padding: 0 4px; border: 1px solid currentColor; border-radius: 3px; font-size: 8px; line-height: 1; opacity: .64; }
.lcr-key-note { font-family: var(--font-mono); font-size: 9px; font-weight: 500; line-height: 1; letter-spacing: .02em; opacity: .78; }
.lcr-key--black .lcr-key-note { font-size: 8px; opacity: .74; }
.lcr-key:focus-visible { outline-offset: -3px; }
.lcr-presets { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 11px; }
.lcr-presets > .lcr-ctl-name { margin-right: 2px; }
.lcr-preset { appearance: none; -webkit-appearance: none; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 7px 10px 6px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--fg-dim); text-align: left; font-family: var(--font-song); font-size: 11px; line-height: 1.4; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: border-color .2s, color .2s, background-color .2s; }
.lcr-preset:hover { border-color: var(--line-strong); color: var(--fg); }
.lcr-preset[aria-pressed="true"] { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 12%, transparent); color: var(--fg); }
.lcr-preset small { font-family: var(--font-mono); font-size: 6.8px; line-height: 1.4; letter-spacing: .06em; color: var(--fg-faint); }
.lcr-preset[aria-pressed="true"] small { color: var(--a1-t, var(--a1)); }
.lcr-piano-warn { margin-top: 9px; padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: 7px; font-family: var(--font-song); font-size: 11px; line-height: 1.8; color: var(--fg-dim); }
.lcr-piano-warn[hidden] { display: none !important; }

/* ============ 33 · tessera ============ */
.lcr-tess-top { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 10px 18px; margin-bottom: 13px; }
.lcr-tess-id { min-width: 0; }
.lcr-tess-name { margin: 5px 0 0; font-family: var(--font-song); font-weight: 600; font-size: clamp(21px, 2.2vw, 29px); line-height: 1.3; letter-spacing: .02em; color: var(--fg); }
.lcr-tess-idmeta { margin: 4px 0 0; font-family: var(--font-mono); font-size: 7.5px; line-height: 1.6; letter-spacing: .1em; text-transform: uppercase; color: var(--fg-faint); }
.lcr-tess-idmeta b { font-weight: 500; color: var(--a1-t, var(--a1)); }
.lcr-tess-actions { display: flex; flex-wrap: wrap; gap: 7px; }
.lcr-tess-main { display: grid; grid-template-columns: minmax(0, 284px) minmax(0, 1fr); gap: 15px; align-items: start; }
.lcr-tess-panel { order: 1; display: flex; flex-direction: column; gap: 13px; min-width: 0; padding: 14px; border: 1px solid var(--line); border-radius: 10px; background: color-mix(in srgb, var(--bg) 63%, var(--fg) 3%); }
.lcr-tess-stage { order: 2; min-width: 0; }
.lcr-tess-group { min-width: 0; }
.lcr-tess-group + .lcr-tess-group { padding-top: 12px; border-top: 1px solid var(--line); }
.lcr-swatches { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; margin-top: 7px; }
.lcr-swatch { appearance: none; -webkit-appearance: none; display: flex; align-items: center; gap: 6px; min-width: 0; padding: 6px 7px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--fg-dim); font-family: var(--font-song); font-size: 10.5px; line-height: 1.4; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: border-color .2s, color .2s, background-color .2s; }
.lcr-swatch:hover { border-color: var(--line-strong); color: var(--fg); }
.lcr-swatch[aria-pressed="true"] { border-color: var(--a1); color: var(--fg); background: color-mix(in srgb, var(--a1) 10%, transparent); }
.lcr-swatch-dots { flex: 0 0 auto; display: inline-flex; width: 27px; height: 17px; border-radius: 3px; overflow: hidden; border: 1px solid color-mix(in srgb, var(--fg) 18%, transparent); }
.lcr-swatch-dots i { display: block; flex: 1; height: 100%; }
.lcr-swatch-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lcr-patterns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; margin-top: 7px; }
.lcr-pattern { appearance: none; -webkit-appearance: none; display: flex; align-items: baseline; justify-content: space-between; gap: 6px; min-width: 0; padding: 7px 8px; border: 1px solid var(--line); border-radius: 7px; background: transparent; color: var(--fg-dim); font-family: var(--font-song); font-size: 11px; line-height: 1.4; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: border-color .2s, color .2s, background-color .2s; }
.lcr-pattern:hover { border-color: var(--line-strong); color: var(--fg); }
.lcr-pattern[aria-pressed="true"] { border-color: var(--a1); color: var(--fg); background: color-mix(in srgb, var(--a1) 10%, transparent); }
.lcr-pattern small { font-family: var(--font-mono); font-size: 6.8px; line-height: 1; letter-spacing: .06em; color: var(--fg-faint); }
.lcr-tess-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 6px; }
.lcr-slider-head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
.lcr-slider-val { font-family: var(--font-mono); font-size: 8.5px; color: var(--a1-t, var(--a1)); }
.lcr-seed-row { display: flex; align-items: stretch; gap: 6px; margin-top: 5px; }
.lcr-seed-row .lcr-input { flex: 1 1 auto; min-width: 0; height: 34px; }
.lcr-seed-row .lcr-btn { flex: 0 0 auto; min-height: 34px; }
.lcr-art-frame { position: relative; padding: clamp(6px, .75vw, 10px); border: 1px solid var(--line-strong); border-radius: 10px; background: color-mix(in srgb, var(--bg) 80%, var(--fg) 4%); }
.lcr-art-frame canvas { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; border-radius: 4px; background: var(--bg); }
.lcr-art-frame:fullscreen { display: flex; align-items: center; justify-content: center; width: 100vw; height: 100vh; padding: clamp(10px, 2.4vw, 28px); border: 0; border-radius: 0; background: var(--bg); }
.lcr-art-frame:fullscreen canvas { width: min(96vw, 153.6vh); height: auto; max-width: 100%; max-height: 100%; aspect-ratio: 16 / 10; border-radius: 0; }
.lcr-art-meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 14px; margin-top: 8px; font-family: var(--font-mono); font-size: 7.5px; line-height: 1.7; letter-spacing: .08em; color: var(--fg-faint); }
.lcr-art-meta em { font-family: var(--font-song); font-style: normal; font-size: 10.5px; letter-spacing: .01em; color: var(--fg-dim); }
.lcr-tess-hint { margin: 8px 0 0; font-family: var(--font-song); font-size: 10.5px; line-height: 1.85; color: var(--fg-faint); }
.lcr-tess-toast { margin: 6px 0 0; font-family: var(--font-mono); font-size: 8px; line-height: 1.6; color: var(--a1-t, var(--a1)); min-height: 0; }
.lcr-tess-toast:empty { display: none; }

/* ============ 响应式 ============ */
@media (max-width: 980px) {
  .lcr-piano-top { grid-template-columns: 1fr; }
  .lcr-tess-main { grid-template-columns: minmax(0, 250px) minmax(0, 1fr); }
}
@media (max-width: 900px) {
  .lcr-book-toolbar { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .lcr-book-styles { grid-column: 1 / -1; }
}
@media (max-width: 820px) {
  .lcr-tess-main { grid-template-columns: 1fr; }
  .lcr-tess-stage { order: 1; }
  .lcr-tess-panel { order: 2; }
  .lcr-tess-panel { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 14px; align-items: start; }
  .lcr-tess-panel .lcr-tess-group { padding-top: 0; border-top: 0; }
  .lcr-tess-panel .lcr-tess-group--wide { grid-column: 1 / -1; padding-top: 11px; border-top: 1px solid var(--line); }
}
@media (max-width: 720px) {
  .lcr-book-spread { grid-template-columns: 1fr; }
  .lcr-book-spread::after { display: none; }
  .lcr-page { min-height: 0; padding: 22px 18px 18px; }
  .lcr-page--left { border-bottom: 1px solid var(--lcr-rule); }
  .lcr-page--left::before, .lcr-page--right::before { display: none; }
  .lcr-plate { max-width: 280px; margin-top: 16px; }
  .lcr-book-title { font-size: clamp(24px, 5.8vw, 32px); }
}
@media (max-width: 620px) {
  .lcr-book-toolbar { grid-template-columns: 1fr; }
  .lcr-book-styles { grid-column: auto; }
  .lcr-book-stage { padding: 9px; border-radius: 8px; }
  .lcr-page { padding: 19px 16px 16px; }
  .lcr-page-head, .lcr-page-foot { font-size: 6.8px; letter-spacing: .1em; }
  .lcr-page-num { font-size: 20px; }
  .lcr-plate { max-width: 258px; margin-top: 14px; }
  .lcr-plate-glyph { font-size: 46px; }
  .lcr-book-text { font-size: 12.4px; line-height: 2; }
  .lcr-book-actions .lcr-book-count { flex-basis: 100%; margin-left: 0; order: 9; }
  .lcr-book-actions .lcr-btn { flex: 1 1 auto; padding: 0 9px; }
  .lcr-keys { height: 156px; }
  .lcr-key--white { padding: 9px 1px 8px; gap: 4px; }
  .lcr-key--black { padding: 8px 0 7px; gap: 3px; width: 6.6%; left: calc((var(--k) + 1) * 10% - 3.3%); }
  .lcr-key-kbd { min-width: 15px; height: 15px; padding: 0 3px; font-size: 7.5px; }
  .lcr-key-note { font-size: 8px; }
  .lcr-key--black .lcr-key-note { font-size: 7px; }
  .lcr-readouts { gap: 6px; }
  .lcr-readout-v { font-size: 25px; }
  .lcr-readout-v--mono { font-size: 11.5px; line-height: 2.2; }
  .lcr-presets { gap: 6px; }
  .lcr-preset { flex: 1 1 120px; }
  .lcr-tess-panel { display: flex; }
  .lcr-tess-top { align-items: flex-start; flex-direction: column; }
  .lcr-tess-actions { width: 100%; }
  .lcr-tess-actions .lcr-btn { flex: 1 1 auto; }
  .lcr-swatch { font-size: 10px; padding: 6px 6px; }
  .lcr-note { font-size: 11px; line-height: 1.9; }
}
@media (max-width: 380px) {
  .lcr-page { padding: 16px 13px 14px; }
  .lcr-book-style-row .lcr-chip { padding: 8px 10px; }
  .lcr-tess-actions .lcr-btn { font-size: 8.8px; }
  .lcr-key-note { font-size: 7.5px; }
  .lcr-key--black .lcr-key-note { font-size: 6.7px; }
}
@media (prefers-reduced-motion: reduce) {
  .lcr *, .lcr *::before, .lcr *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
  .lcr-book-spread.is-turning .lcr-page--left, .lcr-book-spread.is-turning .lcr-page--right { animation: none; }
}
`;
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------
     2. 20 · 《中国100座博物馆国宝全书》生成器
        真数据：仓库 simulation-lab/museum-book/book_data.py
        （100 馆 × 每馆 4 件馆藏 + 镇馆之宝；本站取 12 馆样本）
     ------------------------------------------------------------ */
  const MUSEUMS = [{"seq":1,"name":"故宫博物院","city":"北京","subtitle":"明清两代皇家宫殿，世界最大的木结构建筑群，华夏文明最恢弘的心脏","motif":"ink","items":[{"name":"《清明上河图》","year":"北宋 · 张择端","text":"《清明上河图》是北宋画家张择端留给世界的一幅「动态长卷」，画芯绵延五米多，描绘了汴京（今开封）清明时节市井百态的繁盛景象。画里有人物八百余位，牛马牲畜四十多只，船只楼阁、桥梁街道一一铺陈，连船夫撑篙、孩童嬉戏的细小动作都活灵活现。它不只画风景，更画出了一个王朝的烟火气与生命力：挑担的货郎、围坐的茶客、忙碌的漕船，都在白描的笔意里缓缓流动。作为中国十大传世名画之首，它被视为「中国古代纪实绘画的奇迹」。今天我们在灯下细细端详，仿佛能听见汴河的水声与街市的喧闹，那是一种能把千年岁月温柔地拉回眼前的魔力。","kind":"treasure","views":["《清明上河图》局部 · 虹桥","《清明上河图》局部 · 市井细部","《清明上河图》整体画面留白"]},{"name":"《千里江山图》","year":"北宋 · 王希孟","text":"北宋画师王希孟十八岁所作的青绿山水长卷，用矿物颜料画出层峦叠嶂、水色连天。山是那样浓的青，水是那样净的绿，整卷铺展近十二米，像一幅可以走进去的梦境。它把北宋人对山川的深情与技法的高妙，一并留给了后世。","kind":"artifact","views":[]},{"name":"金瓯永固杯","year":"清 · 乾隆","text":"乾隆皇帝举行新年开笔仪式时专用的酒杯，金胎上雕满缠枝莲与珍珠宝石，寓意「江山永固」。杯体鎏金璀璨，镶嵌的宝石温润生辉，是清代宫廷金银器工艺的巅峰之作，也是「皇家浪漫」最直接的注脚。","kind":"artifact","views":[]},{"name":"《步辇图》","year":"唐 · 阎立本","text":"唐代画家阎立本描绘唐太宗接见吐蕃使臣禄东赞的历史画卷，记录了文成公主入藏和亲的盛世故事。人物神态生动，衣裳设色典雅，是研究唐王朝与周边民族往来的珍贵图像见证，被誉为中国人物画的传世经典。","kind":"artifact","views":[]},{"name":"石鼓","year":"战国 · 秦","text":"十块形似鼓的黑色花岗岩，上刻中国现存最早的石刻文字「石鼓文」，记述秦国国君的狩猎与宴饮。那些圆润古朴的笔画，是汉字从大篆走向小篆的活化石，被历代文人尊为「石刻之祖」。","kind":"artifact","views":[]}]},{"seq":2,"name":"中国国家博物馆","city":"北京","subtitle":"中国最高规格的历史艺术殿堂，一馆之内可览中华五千年","motif":"bronze","items":[{"name":"后母戊鼎","year":"商 · 商代晚期","text":"后母戊鼎是中国已知最重的青铜器，通体高一百三十三厘米，重八百三十二点八四公斤，1939年出土于河南安阳殷墟。它是商王祖庚为祭祀母亲「戊」而铸造的礼器，鼎身以云雷纹为地，腹面装饰狰狞的饕餮纹，口沿下还铸有「后母戊」三字铭文，庄严肃穆。铸造这样一件巨鼎，需要近千名工匠分工协作、一次浇铸成型，其规模与技艺在三千年前的世界堪称奇迹。它不仅代表了商代青铜铸造技术的最高水平，更是一部凝固的「王室家书」，向后人诉说着古人对祖先的敬畏与对传承的重视。今天，它静静立在国博展厅，像一位沉默的帝王，让每一位到访者都不由得放轻了脚步。","kind":"treasure","views":["后母戊鼎 · 正面全貌","后母戊鼎 · 铭文细节","后母戊鼎 · 饕餮纹特写"]},{"name":"四羊方尊","year":"商 · 商代晚期","text":"1938年出土于湖南宁乡，是其中一份兼具大象与精工的礼器。器身四面各铸一只卷角公羊，羊头前伸、姿态昂扬，通体布满繁复的纹饰，熔铸错落有致。它被誉为「臻于极致的青铜典范」，是商代铸造技艺与审美想象的完美结合。","kind":"artifact","views":[]},{"name":"人面鱼纹彩陶盆","year":"新石器时代 · 仰韶文化","text":"出土于陕西西安半坡遗址，是半坡人「鱼崇拜」的珍贵见证。盆内绘有简洁而神秘的人面与双鱼图形，像孩童也像神灵，配上流畅的黑色线条，把六千年前先民对生命与自然的敬畏，画得既天真又庄严。","kind":"artifact","views":[]},{"name":"错金银云纹青铜犀尊","year":"西汉","text":"1963年出土，是汉代一件做成雄犀造型的青铜酒器，通体以错金银工艺镶嵌出流动的云纹。犀牛体态浑厚、眼神温顺，金银丝线在铜胎上闪烁华丽，展现汉代人对「尊贵」与「自然」结合的浪漫想象。","kind":"artifact","views":[]}]},{"seq":7,"name":"河北博物院","city":"石家庄","subtitle":"燕赵大地的慷慨悲歌，太行山下的文明珍藏","motif":"bronze","items":[{"name":"西汉 · 长信宫灯","year":"西汉","text":"长信宫灯是河北博物院的镇馆之宝，出土于满城汉墓，被誉为「中华第一灯」。它是一件宫女执灯的铜灯，宫女双膝跪地、神情温婉，一手托灯盘，袖口下垂成灯罩，以虹管将灯烟导入体内，既挡风又可让油烟沉淀，设计之巧在两千年前堪称奇迹。整盏灯可拆分成六部分，便于清洗，灯盘还能转动调光，将「环保」与「实用」做得优雅又贴心。灯身通体鎏金，刻有「长信」铭文，原属西汉皇太后窦氏的长信宫，后入中山靖王刘胜之手。它不只是一件灯具，更是一位穿越两千年的「温柔侍女」，在光与影的交错里，把汉代人格物致知的巧思与对生活的热爱，一寸寸照亮给我们看。","kind":"treasure","views":["长信宫灯 · 整体造型","长信宫灯 · 鎏金细节","长信宫灯 · 虹管结构"]},{"name":"西汉 · 金缕玉衣","year":"汉代","text":"满城汉墓出土的「金缕玉衣」，用一千多片玉片以金丝编缀而成，是汉代规格最高的殓服。它寄托了汉代人「以玉殓葬、保护尸身」的浪漫祈愿，也尽显诸侯王级别的奢华与虔诚。","kind":"artifact","views":[]},{"name":"战国 · 错金银铜虎噬鹿屏风座","year":"战国","text":"战国中山国的青铜器座，猛虎捕食幼鹿的瞬间被定格得栩栩如生，错金银工艺光华流转。它把奢侈、凶悍与工艺之美融为一体，是中山国「雄悍」气质的浓缩。","kind":"artifact","views":[]},{"name":"北朝 · 白石造像","year":"北朝","text":"北朝白石造像，面容安详、衣袂飘逸，透出「犍陀罗」与「中原」交融的佛国气象。邺城是北朝佛教中心，这些造像以柔和的微笑与流畅的线条，诉说着那个时代的信仰与慈悲。","kind":"artifact","views":[]},{"name":"清 · 鎏金铜佛像","year":"清代","text":"清代鎏金铜佛，通体鎏金、宝相庄严，衣纹如行云流水。工匠把对佛的敬仰化作一笔一凿的精工，使其成为清代宫廷造像艺术的温润缩影。","kind":"artifact","views":[]}]},{"seq":12,"name":"辽宁省博物馆","city":"沈阳","subtitle":"新中国第一座博物馆，一部东北的文明长卷","motif":"ink","items":[{"name":"北宋 · 宋徽宗《瑞鹤图》","year":"北宋","text":"《瑞鹤图》是辽宁博物馆的镇馆之宝，为宋徽宗赵佶亲笔所绘，堪称中国画史上一件「帝王级的杰作」。政和二年正月，汴京宣德门上空群鹤盘旋、久久不去，徽宗认为这是国家祥瑞之兆，遂命笔作画。画中二十只丹顶鹤姿态各异，有的昂首长鸣，有的回首顾盼，有的振翅欲飞，背景是庄严的宣德门与一抹淡蓝晴空，构图疏朗、设色清雅，配上他瘦金体的题诗与「御制御画」印，书画合一、相映生辉。这幅画既呈现了北宋末年「祥瑞」的政治想象，也把宋徽宗「艺冠古今」的才情永久定格。千年之后，它依然是一片宁静而华美的天空，让人仰望的不仅是仙鹤，更是一位艺术皇帝，在王朝倾覆前留下的最后一个盛世之梦。","kind":"treasure","views":["《瑞鹤图》 · 画面全貌","《瑞鹤图》 · 群鹤细节","《瑞鹤图》 · 徽宗题跋"]},{"name":"唐 · 《簪花仕女图》","year":"唐代","text":"唐代仕女画的代表作，贵妇们高髻簪花、衣袂轻扬，于庭园中慵懒地闲逛。它把盛唐贵妇的华美与闲适画得栩栩如生，是研究唐代服饰与风俗的珍贵图像。","kind":"artifact","views":[]},{"name":"北燕 · 冯素弗墓金步摇","year":"十六国","text":"北燕贵族冯素弗墓出土的金步摇，金枝上缀满可颤动的花叶，佩戴时一步一摇、流光溢彩。它把「步摇」的灵动之美发挥到极致，尽显十六国时期金银工艺的精绝。","kind":"artifact","views":[]},{"name":"辽 · 契丹鎏金佩饰","year":"辽代","text":"辽代契丹贵族墓出土的鎏金佩饰，雕琢繁密、工艺精湛，具草原民族雄浑之韵。它们是契丹人身份与审美的象征，也是辽代金银器工艺的代表之作。","kind":"artifact","views":[]}]},{"seq":16,"name":"陕西历史博物馆","city":"西安","subtitle":"千年古都的『国宝仓库』，一座浓缩的华夏通史","motif":"agate","items":[{"name":"唐 · 镶金兽首玛瑙杯","year":"唐代","text":"镶金兽首玛瑙杯是陕西历史博物馆的镇馆之宝，1970年出土于西安何家村唐代窖藏。它由一整块红褐色的缠丝玛瑙雕琢而成，杯身呈角状，前端雕成一只兽首，双目圆睁、口衔金帽，兽角上扬，造型既像西域的「来通」（角形杯），又充满东方的神韵，是国宝级文物。这只酒杯以玛瑙天然的纹理为「肌理」，工匠巧借材质的红白相间，雕出一只生动欲活的兽，再以黄金为口饰，金玉交映、华贵异常，展现了唐代金银玉器工艺的巅峰。它见证了盛唐与西域诸国的文化交流，也把「丝绸之路」上中西艺术碰撞的光辉，温柔地盛进一只酒杯里。今天，它静静陈列于展柜中央，仿佛仍在等待一场盛大的宴饮，邀世人共饮那个时代的海纳百川。","kind":"treasure","views":["兽首玛瑙杯 · 整体造型","兽首玛瑙杯 · 兽首细节","兽首玛瑙杯 · 缠丝纹理"]},{"name":"唐 · 鸳鸯莲瓣纹金碗","year":"唐代","text":"唐代金银器的代表，碗壁捶揲出双层莲瓣，内刻鸳鸯与缠枝花，金光灿然。它把盛唐的富丽、奢华与精湛工艺融于一器，是「大唐气象」最闪亮的一枚印记。","kind":"artifact","views":[]},{"name":"五代 · 青瓷提梁倒灌壶","year":"五代","text":"五代青瓷精品，壶身做成倒置倒灌的结构，装饰牡丹飞凤，釉色青润。它把设计与实用结合得巧妙无比，是古代瓷器中「构思奇特」的传世名品。","kind":"artifact","views":[]},{"name":"唐 · 三彩载乐驼","year":"唐代","text":"唐三彩骆驼背上坐着胡人乐队，驼身高大、乐俑欢歌，色彩斑斓。它把盛唐「丝绸之路」上的中西交融与市井欢腾定格，是唐三彩中「会唱歌」的名作。","kind":"artifact","views":[]},{"name":"西周 · 多友鼎","year":"西周","text":"西周铭文青铜重器，腹内二百七十余字铭文，记载与猃狁作战事迹。它是研究西周军事与「事戎」的重要史料，被誉为「青铜上的史书」。","kind":"artifact","views":[]}]},{"seq":31,"name":"上海博物馆","city":"上海","subtitle":"文物界的『半壁江山』，一座海纳百川的艺术殿堂","motif":"bronze","items":[{"name":"西周 · 大克鼎","year":"西周","text":"大克鼎是上海博物馆的镇馆之宝，清代光绪年间出土于陕西扶风，与毛公鼎、大盂鼎并称「海内青铜器三宝」。它通高近一米，口沿下饰以兽面纹，腹内壁铸有铭文二百九十字，记载了周王册命贵族「克」的典礼与赏赐，是研究西周世官制度的重要史料。大克鼎为西周晚期青铜器的代表，造型宏伟、纹饰端庄，与同一批出土的「小克鼎」同出于「克」家族。清亡后，此鼎历经战乱与辗转，1951年由潘达于女士捐赠给上海博物馆。它不仅在考古与历史学上价值连城，更因「大克鼎的流转史」，记录了一段中国人与文物同命运、共坚守的动人往事。今天它安然立于上博展厅，鼎身沉稳，仿佛仍在履行它「传国重器」的使命。","kind":"treasure","views":["大克鼎 · 整体造型","大克鼎 · 铭文特写","大克鼎 · 兽面纹饰"]},{"name":"春秋 · 子仲姜盘","year":"春秋","text":"晋国青铜盘，盘内铸有可转动的鱼、蛙、水鸟等小动物，注入水流翻转，栩栩如生。它把「妙趣横生」的机械设计铸进青铜，是春秋工匠的巧思杰作。","kind":"artifact","views":[]},{"name":"唐 · 越窑青瓷","year":"唐代","text":"唐代越窑青瓷，釉色青润、如冰如翠。它是唐代「南青北白」中的南方名瓷，供于宫廷，也远销海外，代表了唐代制瓷工艺的高峰。","kind":"artifact","views":[]},{"name":"明 · 董其昌书画","year":"明代","text":"明代「华亭画派」领袖董其昌的书画作品，笔墨秀润、意境空灵。他提出「南北宗」论，影响中国画坛三百余年，是文人画史上的关键人物。","kind":"artifact","views":[]},{"name":"清 · 乾隆粉彩瓷","year":"清代","text":"清代乾隆朝粉彩瓷器，色彩繁缛、画工精细，富贵气十足。它们是清代御窑「无所不用其极」的代表，把瓷器工艺推向装饰的极致。","kind":"artifact","views":[]}]},{"seq":32,"name":"浙江省博物馆","city":"杭州","subtitle":"良渚玉琮与富春山水，一座『两浙』文明的收藏重镇","motif":"jade","items":[{"name":"良渚 · 玉琮王","year":"新石器时代 · 良渚文化","text":"良渚「玉琮王」是浙江省博物馆的镇馆之宝，1986年出土于杭州余杭反山良渚大墓。这件玉琮通高近九厘米，重达六点五公斤，是迄今发现的最大、最重、纹饰最精美的良渚玉琮，被誉为「琮中之王」。玉琮为内圆外方的柱状玉器，象征「天圆地方」，是良渚人祭天礼地的重要礼器。玉琮王四面以浅浮雕与阴线刻出繁复的神人兽面纹——头戴羽冠的神人，双手叉腰，身下是威严的兽面，线条精细入微，须发毕现，展现了良渚工匠几近于「微雕」的绝技。它不仅是良渚文明的「王权与神权」的象征，更把五千年前中国东南沿海那一支高度发达、神秘而优雅的文明，以一块温润的「玉石之冠」，郑重呈现给今天的世界。","kind":"treasure","views":["玉琮王 · 整体造型","玉琮王 · 神人兽面纹","玉琮王 · 玉质细节"]},{"name":"元 · 黄公望《富春山居图》剩山图","year":"元代","text":"元代黄公望《富春山居图》的前段「剩山图」，笔墨苍润、烟云变幻。它把富春江的秀色与文人的旷达熔于一炉，是中国山水画的不朽巅峰。","kind":"artifact","views":[]},{"name":"春秋 · 越王青铜剑","year":"春秋","text":"浙江出土的越国青铜剑，剑身寒光内敛、铭文清晰，是「越地尚武」的见证。它把越人「十年磨一剑」的坚韧与精湛铸技，静置于展柜之中。","kind":"artifact","views":[]},{"name":"南宋 · 官窑瓷","year":"南宋","text":"南宋官窑瓷器，釉色灰青、开片如冰，温润如玉。它把「雨过天青」的宋人审美推向极致，是南宋临安（杭州）御窑工艺的巅峰之作。","kind":"artifact","views":[]},{"name":"唐 · 越窑秘色瓷","year":"唐代","text":"越窑秘色瓷，釉色青润、胎体轻薄，是唐代宫廷用瓷的上品。它随「海上丝绸之路」远销海外，把江南的青瓷之美传遍了世界。","kind":"artifact","views":[]}]},{"seq":46,"name":"河南博物院","city":"郑州","subtitle":"中原腹地的文明根脉，一座『九朝古都』的通史馆","motif":"bronze","items":[{"name":"春秋 · 莲鹤方壶","year":"春秋","text":"莲鹤方壶是河南博物院的镇馆之宝，1923年出土于新郑李家楼郑国大墓。它通高逾一米，是春秋时期一件体量巨大的青铜礼器，壶身满饰蟠螭纹与夔龙纹，而最引人注目的，是壶顶盛开的双瓣莲花上，立着一只展翅欲飞的仙鹤。这只鹤昂首挺胸、亭亭玉立，仿佛正要从莲花之上振翅而起，灵动而富有力量，打破了商周青铜器那般凝重肃穆的刻板印象，被郭沫若先生誉为「东方最美的青铜器」。它代表了春秋时期青铜艺术从「威严」走向「灵动」的新风尚，也把那个诸侯争霸、思想激荡的「百家争鸣」时代的气象，凝聚成一只振翅的白鹤。鹤立莲上、仙气飘飘，那是中国人对「清高、自由」的精神向往，历经两千五百年，依旧振翅欲飞。","kind":"treasure","views":["莲鹤方壶 · 整体","莲鹤方壶 · 顶立仙鹤","莲鹤方壶 · 器身纹饰"]},{"name":"商 · 妇好鸮尊","year":"商代","text":"商王武丁之妻妇好墓出土的鸮尊，猫头鹰造型圆润庄重、纹饰繁密。它把商代「战神」的威仪与青铜铸造的精致融为一体，是商代青铜器的杰出代表。","kind":"artifact","views":[]},{"name":"唐 · 武则天金简","year":"唐代","text":"1982年出土于嵩山峻极峰的武则天除罪金简，是现存唯一的武则天亲笔文物。简文记述她向嵩山投简祈福之事，把这位女皇的心迹与唐帝国的气象，一同留在了金箔上。","kind":"artifact","views":[]},{"name":"北宋 · 汝窑瓷","year":"北宋","text":"北宋汝窑天青釉瓷，釉色如「雨过天青」、温润开片。作为宋代五大名窑之首，汝窑传世极少，这一件把宋人「清雅含蓄」的审美意境，烧制得可遇不可求。","kind":"artifact","views":[]},{"name":"新石器 · 贾湖骨笛","year":"新石器时代","text":"裴李岗文化贾湖遗址出土的骨笛，以鹤骨制成，仍可吹奏。它把中国音乐史与「八千年前的乐声」一同回响，被誉为「中华第一笛」。","kind":"artifact","views":[]}]},{"seq":52,"name":"湖北省博物馆","city":"武汉","subtitle":"曾侯乙与越王勾践的故乡，一座『荆楚』文化的巅峰殿堂","motif":"blade","items":[{"name":"战国 · 越王勾践剑","year":"春秋晚期","text":"越王勾践剑是湖北省博物馆的镇馆之宝，1965年出土于湖北江陵望山楚墓。它通长近五十六厘米，剑身布满菱形暗格纹，铸有「越王鸠浅自作用剑」八字鸟篆铭文，工艺精绝。出土时，剑身毫无锈蚀、寒光凛冽，经测试仍能一次划破二十余层纸，其锋利如新，堪称「剑中之王」。这把剑历经两千多年依旧锋芒毕露，靠的是古代工匠高超的铸剑、热处理与防锈技术。它正是那位「卧薪尝胆」的越王勾践的自用宝剑：越国被吴国打败后，勾践奋发图强、十年生聚，最终复国称霸，这把剑正是他与那段「苦心人天不负」的历史最直接的见证。它出土于楚国贵族墓，说明越国工匠的「问鼎中原」之器，早已流传于诸侯之间。剑身凛凛，仿佛还凝着两千年前的锋芒与志气。","kind":"treasure","views":["越王勾践剑 · 整体","越王勾践剑 · 鸟篆铭文","越王勾践剑 · 剑身纹饰"]},{"name":"战国 · 曾侯乙编钟","year":"战国","text":"曾侯乙墓出土的青铜编钟，共六十五件，音域宽广、一钟双音，至今仍可演奏。它是中国迄今发现数量最多、保存最好的青铜乐器，被誉为「世界第八大奇迹」。","kind":"artifact","views":[]},{"name":"战国 · 曾侯乙尊盘","year":"战国","text":"曾侯乙墓出土的青铜尊盘，以失蜡法铸造，镂空纹饰繁复玲珑。它把先秦青铜铸造的「黑科技」展现到极致，是无可争议的「青铜之最」。","kind":"artifact","views":[]},{"name":"战国 · 虎座凤架鼓","year":"战国","text":"湖北楚墓出土的漆木乐器，双虎托双凤、中立一鼓，造型奇特。它以楚人「崇凤」的浪漫想象，造就了楚文化最具辨识度的「乐器奇观」。","kind":"artifact","views":[]},{"name":"元 · 青花瓷梅瓶","year":"元代","text":"湖北出土的元代青花瓷梅瓶，白地蓝花、缠枝牡丹满饰。它们的出现印证了「元青花」沿长江传播的盛况，是长江流域陶瓷艺术的珍贵标本。","kind":"artifact","views":[]}]},{"seq":56,"name":"湖南博物院","city":"长沙","subtitle":"马王堆汉墓的惊世发现，一座『湘楚』文明的收藏圣殿","motif":"silk","items":[{"name":"西汉 · 素纱襌衣","year":"西汉","text":"素纱襌衣是湖南博物院的镇馆之宝，1972年出土于长沙马王堆一号汉墓。它通长一百二十八厘米，整件衣服仅重四十九克，折叠起来能放进一只小小的火柴盒，轻若烟雾，薄如蝉翼，是西汉时期丝织工艺的巅峰之作，也是现存最轻、最薄、最薄的古代丝织品。这件襌衣以极细的桑蚕丝织成，纱孔清晰、透光透亮，展示了西汉工匠「缫丝、并丝、织造」的惊人技艺。它出土于西汉长沙国丞相利苍之妻辛追的墓中，是汉代贵族「轻衣禁绡、华服丽裳」奢华的直接见证。历经两千多年，素纱襌衣仍完好如初、轻盈若羽，堪称「薄如蝉翼」的千古传奇。它不只是一件衣服，更把中国古代丝织技术「巧夺天工」的水平，温柔而惊人地呈现在世界面前，是当之无愧的『国宝中的国宝』。","kind":"treasure","views":["素纱襌衣 · 整体","素纱襌衣 · 轻薄纱质","素纱襌衣 · 折叠收纳"]},{"name":"西汉 · T形帛画","year":"西汉","text":"马王堆一号汉墓出土的帛画，绘天上、人间、地下三段，工笔设色精妙。它把汉人「引魂升天」的信仰画成绚烂画卷，是汉代绘画艺术的巅峰之作。","kind":"artifact","views":[]},{"name":"西汉 · 漆器","year":"西汉","text":"马王堆汉墓出土的漆器，耳杯、漆奁、漆盘等黑红相映、纹样精美。它们把西汉「漆器」工艺的实用与华美，几近完好地保存了两千余年。","kind":"artifact","views":[]},{"name":"西汉 · 云纹绣","year":"西汉","text":"马王堆出土的刺绣丝织品，乘云绣、信期绣针法细密、纹样流动如云。它们代表了西汉丝织刺绣的巅峰，是「楚地丝绸」最华美的一页。","kind":"artifact","views":[]},{"name":"战国 · 楚式铜器","year":"战国","text":"湖南出土的楚式青铜器，鼎、壶、尊等器形秀丽。它们把楚文化「南迁」后在湘地的生根与发展，留在了冶铸精良的铜器之上。","kind":"artifact","views":[]}]},{"seq":73,"name":"三星堆博物馆","city":"四川 · 广汉","subtitle":"沉睡三千年的古蜀文明，一出土便惊艳世界的『三星伴月』","motif":"tree","items":[{"name":"商 · 青铜神树","year":"商代","text":"青铜神树是三星堆博物馆的镇馆之宝，出土于三星堆二号祭祀坑，被誉为「中国青铜文明的巅峰之作」。它由多节铸造后拼接而成，通高近四米，是目前中国出土的最大的青铜器之一。树枝分三层，每层三枝，枝条上站着九只神鸟、下垂着果实与龙，树顶却缺失一鸟，仿佛正等待着什么。这棵「神树」被认为是中国古代「扶桑」「若木」神话的立体再现，是古蜀人「沟通天地、神人对话」的宇宙观与太阳崇拜的祭祀重器。三千年前，古蜀工匠以惊人的想象力与精湛的铸造技艺，用青铜把「天」与「神」的想象「种」成了一棵树，其构思之瑰丽、工艺之繁复，在世界古代文明中都极为罕见。它立在那里，神鸟栖于枝头、巨龙盘于树身，仿佛正把古蜀那神秘而浪漫的天地观，静静地诉说给今天的我们听。","kind":"treasure","views":["青铜神树 · 整体","青铜神树 · 神鸟细节","青铜神树 · 龙形枝干"]},{"name":"商 · 青铜纵目面具","year":"商代","text":"三星堆出土的巨大青铜面具，双眼呈柱状突出、双耳极大，造型夸张神秘。它把古蜀人「千里眼、顺风耳」的神灵想象，具象化为一副惊世骇俗的『青铜之面』。","kind":"artifact","views":[]},{"name":"商 · 青铜大立人","year":"商代","text":"三星堆最高大的青铜人像，通高逾两米，双手环握、姿态庄严。它被推测为古蜀国的「群巫之长」或「王」，把古蜀「政教合一」的格局与神秘气息，凝固成青铜。","kind":"artifact","views":[]},{"name":"商 · 金杖","year":"商代","text":"三星堆出土的金皮包木杖，杖面刻有图案，金光灿灿。它被认为是古蜀「王权与神权」的象征，与古埃及、西亚的权杖遥相呼应，尽显古蜀文明的神秘。","kind":"artifact","views":[]},{"name":"商 · 青铜神坛","year":"商代","text":"三星堆出土的青铜神坛，分层铸出神灵、人像与怪鸟，结构繁复、意象奇幻。它把古蜀人对「天、地、神、人」的宇宙图景，一层层铸进青铜，堪称『古蜀的立体神话』。","kind":"artifact","views":[]}]},{"seq":79,"name":"敦煌研究院","city":"甘肃 · 敦煌","subtitle":"千年莫高窟的守护者，一座『墙壁上的大百科全书』","motif":"mural","items":[{"name":"唐 · 『飞天』壁画","year":"唐代","text":"飞天壁画是敦煌莫高窟最负盛名的艺术符号，也是敦煌研究院的镇馆之宝。飞天是佛教中的「香音神」，能歌善舞、凌空翱翔，在莫高窟四百多个洞窟中，几乎每个洞窟都有它们的身影。唐代的飞天，身姿舒展、衣带飘飘，或冲天而起、或回旋而降，线条流畅飞动，色彩绚烂如霞，把「天衣飞扬、满壁风动」的动态美，表现得淋漓尽致。飞天原本来自印度，却在敦煌被中国工匠赋予了「飘带」与「轻盈」，完成了彻底的「中国化」，成为中华艺术最具生命力的符号之一。它们不画翅膀，单凭一条飘带与身体的动势，便「飞」了起来，这正是中国艺术「以虚写实、以动传神」的最高境界。千年前的无名画工把飞天画上墙壁，千年后的今天，她们仍在敦煌的洞窟里衣袂翻飞，把那段「天上的浪漫」永远留在了人间。","kind":"treasure","views":["飞天壁画 · 飘带","飞天壁画 · 反弹琵琶","敦煌 · 洞窟环境"]},{"name":"北朝 · 壁画","year":"北朝","text":"莫高窟北魏、西魏壁画，飞天凌空、本生故事铺陈，色彩浓烈古朴。它们是「敦煌艺术」最初的星光，把北朝对佛国的想象画得飞扬而虔诚。","kind":"artifact","views":[]},{"name":"隋唐 · 壁画","year":"隋唐","text":"隋唐壁画色彩富丽、场面宏大，净土变、经变画气象万千。它们是莫高窟艺术的巅峰，把盛唐「极乐世界」的辉煌与自信，绘满整面墙壁。","kind":"artifact","views":[]},{"name":"唐 · 彩塑","year":"唐代","text":"唐代彩塑佛像与菩萨，体态丰腴、神态安详，是「面如满月」的典型。它们把唐代造像「雍容华贵」的气度，塑造成莫高窟「最美的塑像」。","kind":"artifact","views":[]},{"name":"西夏 · 壁画","year":"西夏","text":"西夏时期的壁画，融藏传佛教与汉地风格，色彩沉稳、技法独特。它们见证了西夏「多元并存」的信仰，是敦煌艺术「晚霞」般的一抹余晖。","kind":"artifact","views":[]}]}];

  const BOOK_TREATMENTS = [
    { id: 'paper', label: '纸本' },
    { id: 'silk', label: '绢本' },
    { id: 'rubbing', label: '拓本' }
  ];

  function bookGlyph(name) {
    let s = String(name || '');
    s = s.replace(/^[^·]*·\s*/, ''); // 去掉「北宋 · 」这样的朝代前缀
    const m = s.match(/[《『「]([^》』」]+)[》』」]/);
    if (m) s = m[1];
    s = s.replace(/[《》『』「」·\s]/g, '');
    return (s || '国宝').slice(0, 2);
  }
  function bookSeed(m, i) { return (m.seq * 1009 + i * 97 + 17) >>> 0; }

  // Canvas 图版：不是文物照片，是依据器类/画种画的抽象纹样意象。
  function drawBookPlate(cv, motif, pal, accent, seed) {
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ink = pal.fg;
    const acc = accent;
    const acc2 = accent === pal.a1 ? pal.a3 : (accent === pal.a2 ? pal.a1 : pal.a2);
    const rnd = makeRng(seed || 7);
    const L = function (x1, y1, x2, y2, col, w, a) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = rgba(col, a); ctx.lineWidth = w; ctx.stroke(); };
    const C = function (cx, cy, r, col, w, a, solid) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); if (solid) { ctx.fillStyle = rgba(col, a); ctx.fill(); } else { ctx.strokeStyle = rgba(col, a); ctx.lineWidth = w; ctx.stroke(); } };
    const P = function (pts, col, w, a, close, fill) {
      ctx.beginPath();
      for (let k = 0; k < pts.length; k++) { if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]); else ctx.lineTo(pts[k][0], pts[k][1]); }
      if (close) ctx.closePath();
      if (fill) { ctx.fillStyle = rgba(col, a); ctx.fill(); }
      else { ctx.strokeStyle = rgba(col, a); ctx.lineWidth = w; ctx.stroke(); }
    };

    // 底光：让纸面有灯下的层次
    let g = ctx.createRadialGradient(W * 0.5, H * 0.4, 10, W * 0.5, H * 0.42, W * 0.7);
    g.addColorStop(0, rgba(acc, 0.10));
    g.addColorStop(1, rgba(acc, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    if (motif === 'ink') {
      // 水墨山水：远山、雾带、飞鸟与一轮淡日
      C(W * 0.71, H * 0.17, W * 0.074, acc, 2, 0.6, true);
      C(W * 0.71, H * 0.17, W * 0.074, acc, 1.5, 0.75);
      C(W * 0.71, H * 0.17, W * 0.116, ink, 1, 0.2);
      for (let layer = 0; layer < 4; layer++) {
        const base = H * (0.6 + layer * 0.085);
        const amp = H * (0.085 - layer * 0.012);
        const pts = [[-20, H + 20]];
        for (let x = -20; x <= W + 20; x += 14) {
          const n = noise2(x * 0.0031 + layer * 1.7 + seed * 0.001, layer * 0.8 + 3, seed);
          const ridge = Math.sin(x * 0.0055 + layer * 2.1) * 0.45 + (n - 0.5) * 1.15;
          pts.push([x, base + ridge * amp]);
        }
        pts.push([W + 20, H + 20]);
        P(pts, ink, 1, 0.055 + layer * 0.035, true, true);
        P(pts.slice(1, -1), ink, 1.4, 0.22 + layer * 0.07, false, false);
      }
      for (let i = 0; i < 6; i++) {
        const y = H * (0.55 + i * 0.045);
        ctx.beginPath();
        ctx.moveTo(-10, y + 12);
        ctx.bezierCurveTo(W * 0.28, y - 18, W * 0.55, y + 26, W + 10, y + 4);
        ctx.strokeStyle = rgba(i % 2 ? acc : ink, 0.26); ctx.lineWidth = i % 2 ? 2 : 1; ctx.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const x = W * (0.12 + rnd() * 0.4), y = H * (0.19 + rnd() * 0.17), s = 7 + rnd() * 6;
        ctx.beginPath(); ctx.moveTo(x - s, y); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.55, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.55, x + s, y);
        ctx.strokeStyle = rgba(ink, 0.42); ctx.lineWidth = 1.5; ctx.stroke();
      }
      for (let i = 0; i < 20; i++) C(W * (0.1 + rnd() * 0.8), H * (0.84 + rnd() * 0.1), 0.8 + rnd() * 1.4, i % 3 ? ink : acc, 0, 0.22, true);
    } else if (motif === 'mural') {
      // 壁画：背光、飘带、莲瓣
      C(W * 0.5, H * 0.38, W * 0.29, acc, 3, 0.35);
      C(W * 0.5, H * 0.38, W * 0.245, ink, 1.2, 0.28);
      C(W * 0.5, H * 0.38, W * 0.325, ink, 1, 0.16);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.2;
        C(W * 0.5 + Math.cos(a) * W * 0.29, H * 0.38 + Math.sin(a) * W * 0.29, i % 3 === 0 ? 5 : 2, i % 3 === 0 ? acc : ink, 0, i % 3 === 0 ? 0.6 : 0.32, true);
      }
      for (let r = 0; r < 6; r++) {
        const y0 = H * (0.52 + r * 0.085);
        ctx.beginPath();
        ctx.moveTo(-30, y0);
        ctx.bezierCurveTo(W * 0.24, y0 - H * (0.16 + r * 0.01), W * 0.38, y0 + H * 0.2, W * 0.56, y0 - H * 0.02);
        ctx.bezierCurveTo(W * 0.72, y0 - H * 0.16, W * 0.86, y0 + H * 0.1, W + 30, y0 - H * 0.05);
        ctx.strokeStyle = rgba(r % 3 === 0 ? acc : ink, 0.2 + (r % 3 === 0 ? 0.3 : 0.08)); ctx.lineWidth = r % 3 === 0 ? 5 : 1.7; ctx.stroke();
      }
      for (let i = 0; i < 9; i++) {
        const x = W * (0.16 + i * 0.085), y = H * 0.885, r = W * 0.09;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - r * 1.3, y - r * 0.7, x - r * 0.6, y - r * 1.3, x, y - r * 1.5); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.3, y - r * 0.7, x, y); ctx.strokeStyle = rgba(i % 2 ? acc : ink, 0.28); ctx.lineWidth = 1.4; ctx.stroke();
      }
      for (let i = 0; i < 26; i++) C(W * (0.08 + rnd() * 0.84), H * (0.12 + rnd() * 0.76), 1 + rnd() * 2.4, i % 4 === 0 ? acc : ink, 0, 0.22 + rnd() * 0.16, true);
    } else if (motif === 'bronze') {
      // 青铜：同心环、回纹带、对称兽目
      const cx = W * 0.5, cy = H * 0.45;
      for (let k = 0; k < 3; k++) C(cx, cy, W * (0.2 + k * 0.065), k === 0 ? acc : ink, k === 0 ? 3.5 : 1.3, k === 0 ? 0.6 : 0.28);
      C(cx, cy, W * 0.38, ink, 1, 0.16);
      // 外圈回纹
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2, r = W * 0.385;
        ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a + Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(-7, 8); ctx.lineTo(-7, -6); ctx.lineTo(7, -6); ctx.lineTo(7, 2); ctx.lineTo(-1, 2); ctx.lineTo(-1, -1);
        ctx.strokeStyle = rgba(i % 4 === 0 ? acc : ink, i % 4 === 0 ? 0.62 : 0.3); ctx.lineWidth = i % 4 === 0 ? 2.2 : 1.2; ctx.stroke(); ctx.restore();
      }
      // 对称的兽面「臣字眼」与卷角
      for (let s = -1; s <= 1; s += 2) {
        const ex = cx + s * W * 0.155, ey = cy - H * 0.012;
        C(ex, ey, 23, ink, 2.2, 0.5); C(ex, ey, 15, ink, 1, 0.28); C(ex, ey, 10, acc, 0, 0.56, true);
        ctx.beginPath();
        ctx.moveTo(ex, ey - 49);
        ctx.bezierCurveTo(ex + s * 25, ey - 92, ex + s * 70, ey - 82, ex + s * 82, ey - 42);
        ctx.bezierCurveTo(ex + s * 88, ey - 18, ex + s * 64, ey - 6, ex + s * 48, ey - 22);
        ctx.strokeStyle = rgba(acc, 0.62); ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ex + s * 20, ey + 27); ctx.bezierCurveTo(ex + s * 46, ey + 58, ex + s * 84, ey + 46, ex + s * 80, ey + 72);
        ctx.strokeStyle = rgba(ink, 0.32); ctx.lineWidth = 1.5; ctx.stroke();
      }
      for (let i = 0; i < 70; i++) C(W * (0.14 + rnd() * 0.72), H * (0.68 + rnd() * 0.2), 0.8 + rnd() * 2.6, i % 3 === 0 ? acc : ink, 0, 0.12 + rnd() * 0.14, true);
      L(W * 0.2, H * 0.85, W * 0.8, H * 0.85, ink, 1, 0.2);
    } else if (motif === 'jade') {
      // 玉琮：天圆地方、层层套叠
      const cx = W * 0.5, cy = H * 0.45;
      for (let k = 0; k < 4; k++) {
        const s = W * (0.26 + k * 0.055), r = s * 0.28;
        ctx.beginPath(); ctx.roundRect(cx - s / 2, cy - s / 2, s, s, r); ctx.strokeStyle = rgba(k === 0 ? acc : ink, k === 0 ? 0.55 : 0.24); ctx.lineWidth = k === 0 ? 3 : 1.2; ctx.stroke();
      }
      C(cx, cy, W * 0.2, ink, 1.4, 0.32); C(cx, cy, W * 0.13, acc, 2.2, 0.52); C(cx, cy, W * 0.06, ink, 1.2, 0.3);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.roundRect(-W * 0.18, -W * 0.18, W * 0.36, W * 0.36, W * 0.08); ctx.strokeStyle = rgba(ink, 0.2); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      for (let i = 0; i < 8; i++) {
        const t = i / 8 * Math.PI * 2 + Math.PI / 8;
        for (let s = -1; s <= 1; s += 2) C(cx + Math.cos(t) * W * 0.335, cy + Math.sin(t) * W * 0.335, 4, acc, 0, 0.5, true);
      }
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; C(cx + Math.cos(a) * W * 0.255, cy + Math.sin(a) * W * 0.255, 2.2, ink, 0, 0.35, true); }
      for (let i = 0; i < 34; i++) C(W * (0.08 + rnd() * 0.84), H * (0.76 + rnd() * 0.16), 0.8 + rnd() * 1.6, i % 4 ? ink : acc, 0, 0.14 + rnd() * 0.12, true);
      L(W * 0.2, H * 0.86, W * 0.8, H * 0.86, ink, 1, 0.2);
    } else if (motif === 'silk') {
      // 素纱：细密的丝缕与飘动的风
      for (let i = 0; i < 34; i++) {
        const y = H * (0.12 + i * 0.023) + 16;
        const amp = 14 + (i % 5) * 9, ph = rnd() * Math.PI * 2;
        ctx.beginPath();
        for (let x = -20; x <= W + 20; x += 12) {
          const yy = y + Math.sin(x * 0.009 + ph + i * 0.11) * amp + Math.sin(x * 0.021 + i) * amp * 0.22;
          if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.strokeStyle = rgba(i % 7 === 0 ? acc : ink, i % 7 === 0 ? 0.42 : 0.14 + rnd() * 0.16); ctx.lineWidth = i % 7 === 0 ? 2.4 : 0.9; ctx.stroke();
      }
      for (let i = 0; i < 8; i++) C(W * (0.07 + rnd() * 0.86), H * (0.14 + rnd() * 0.72), 1 + rnd() * 2, i % 3 ? ink : acc, 0, 0.3, true);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(W * 0.08, H * (0.74 + i * 0.04)); ctx.bezierCurveTo(W * 0.32, H * (0.62 + i * 0.04), W * 0.62, H * (0.88 + i * 0.02), W * 0.92, H * (0.7 + i * 0.04)); ctx.strokeStyle = rgba(acc, 0.24); ctx.lineWidth = 1.2; ctx.stroke();
      }
    } else if (motif === 'tree') {
      // 青铜神树：三层枝桠、立鸟与日轮
      C(W * 0.5, H * 0.42, W * 0.23, ink, 1, 0.18); C(W * 0.5, H * 0.42, W * 0.17, acc, 1.8, 0.32);
      const branch = function (x, y, len, ang, depth) {
        if (depth <= 0) return;
        const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + nx) / 2 + Math.sin(ang) * 10, (y + ny) / 2, nx, ny);
        ctx.strokeStyle = rgba(depth <= 2 ? acc : ink, 0.34 + (6 - depth) * 0.04); ctx.lineWidth = 0.8 + depth * 0.65; ctx.stroke();
        if (depth === 1) { C(nx, ny, 4.5, acc, 0, 0.72, true); }
        branch(nx, ny, len * 0.72, ang - 0.48 - rnd() * 0.16, depth - 1);
        branch(nx, ny, len * 0.68, ang + 0.46 + rnd() * 0.16, depth - 1);
      };
      branch(W * 0.5, H * 0.9, 150, -Math.PI / 2, 6);
      L(W * 0.5, H * 0.94, W * 0.5, H * 0.89, ink, 8, 0.42);
      for (let i = 0; i < 12; i++) C(W * (0.16 + rnd() * 0.68), H * (0.16 + rnd() * 0.16), 1 + rnd() * 1.6, i % 4 ? ink : acc, 0, 0.3, true);
      for (let i = 0; i < 6; i++) {
        const bx = W * (0.15 + i * 0.13), by = H * (0.26 + (i % 2) * 0.1), bs = 8;
        ctx.beginPath(); ctx.moveTo(bx - bs, by); ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.6, bx, by); ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.6, bx + bs, by); ctx.strokeStyle = rgba(acc, 0.42); ctx.lineWidth = 1.6; ctx.stroke();
      }
    } else if (motif === 'blade') {
      // 越王剑：菱形暗格、剑脊与星点
      ctx.save();
      ctx.translate(W * 0.5, H * 0.44);
      ctx.beginPath();
      ctx.moveTo(0, -H * 0.31);
      ctx.bezierCurveTo(38, -H * 0.24, 37, -H * 0.05, 32, H * 0.19);
      ctx.lineTo(-32, H * 0.19);
      ctx.bezierCurveTo(-37, -H * 0.05, -38, -H * 0.24, 0, -H * 0.31);
      ctx.closePath();
      ctx.fillStyle = rgba(ink, 0.07); ctx.fill();
      ctx.strokeStyle = rgba(acc, 0.46); ctx.lineWidth = 2.4; ctx.stroke();
      ctx.save(); ctx.clip();
      for (let i = -8; i <= 8; i++) {
        L(i * 46 - 160, -H * 0.32, i * 46 + 160, H * 0.2, ink, 1, 0.22);
        L(i * 46 + 160, -H * 0.32, i * 46 - 160, H * 0.2, ink, 1, 0.22);
      }
      ctx.restore();
      L(0, -H * 0.29, 0, H * 0.18, acc2, 1.2, 0.5);
      ctx.beginPath(); ctx.moveTo(-24, H * 0.2); ctx.lineTo(24, H * 0.2); ctx.strokeStyle = rgba(acc, 0.7); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-13, H * 0.2, 26, H * 0.15, 4); ctx.fillStyle = rgba(ink, 0.1); ctx.fill(); ctx.strokeStyle = rgba(ink, 0.42); ctx.lineWidth = 1.5; ctx.stroke();
      for (let i = 0; i < 4; i++) L(-18, H * 0.23 + i * 18, 18, H * 0.23 + i * 18, ink, 1, 0.3);
      ctx.restore();
      for (let i = 0; i < 24; i++) C(W * (0.08 + rnd() * 0.84), H * (0.1 + rnd() * 0.72), 0.8 + rnd() * 1.8, i % 5 === 0 ? acc : ink, 0, 0.18 + rnd() * 0.22, true);
      for (let i = 0; i < 10; i++) {
        const x = W * (0.08 + rnd() * 0.84), y = H * (0.16 + rnd() * 0.7), s = 5 + rnd() * 5;
        L(x - s, y, x + s, y, acc, 0.9, 0.28); L(x, y - s, x, y + s, acc, 0.9, 0.28);
      }
    } else {
      // agate：玛瑙缠丝般的流纹
      for (let i = 0; i < 18; i++) {
        const y0 = H * (0.08 + i * 0.047) + 6;
        const amp = 28 + (i % 4) * 12, ph = i * 0.36 + rnd() * 0.4;
        ctx.beginPath();
        for (let x = -20; x <= W + 20; x += 10) {
          const yy = y0 + Math.sin(x * 0.0068 + ph) * amp + Math.sin(x * 0.014 + i * 0.8) * amp * 0.36;
          if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.strokeStyle = rgba(i % 5 === 0 ? acc : (i % 3 === 0 ? ink : acc2), i % 5 === 0 ? 0.58 : 0.16 + rnd() * 0.2); ctx.lineWidth = i % 5 === 0 ? 4 : 1.1 + rnd() * 1.6; ctx.stroke();
      }
      for (let i = 0; i < 45; i++) C(W * (0.08 + rnd() * 0.84), H * (0.12 + rnd() * 0.76), 0.8 + rnd() * 2, i % 4 ? ink : acc, 0, 0.2 + rnd() * 0.2, true);
      for (let i = 0; i < 3; i++) C(W * (0.2 + i * 0.24), H * (0.72 - i * 0.12), W * (0.08 + i * 0.03), acc, 1.4, 0.26);
    }

    // 统一的外框、角标与纸面颗粒
    ctx.strokeStyle = rgba(ink, 0.36); ctx.lineWidth = 1.2; ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.strokeStyle = rgba(ink, 0.18); ctx.lineWidth = 1; ctx.strokeRect(28, 28, W - 56, H - 56);
    const cs = 16;
    [[20, 20, 1, 1], [W - 20, 20, -1, 1], [20, H - 20, 1, -1], [W - 20, H - 20, -1, -1]].forEach(function (c) {
      ctx.strokeStyle = rgba(acc, 0.62); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(c[0] + c[2] * cs, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * cs); ctx.stroke();
    });
    for (let i = 0; i < 220; i++) {
      const x = 30 + rnd() * (W - 60), y = 30 + rnd() * (H - 60);
      C(x, y, 0.5 + rnd() * 1.1, ink, 0, 0.045 + rnd() * 0.065, true);
    }
    ctx.restore();
  }

  Lab.register({
    id: 'museum-book', n: 20,
    name: '《中国100座博物馆国宝全书》生成器',
    repo: 'Simulation Lab',
    source: 'https://github.com/lianjingfan4-cloud/simulation-lab/tree/main/museum-book',
    short: '把一百座博物馆的国宝，排成一本可翻的案头书。',
    lede: '原项目用 python-docx 把 500 件文物排成 A4 书。这里从仓库的 100 馆释文里取出 12 馆，做成可以换馆、换件、翻页的图录样张；图版是 Canvas 画的纹样意象，不是文物照片。',
    hint: '先选展馆与选件，再点「换一件」「翻一页」「随机」；装帧可切换纸本、绢本与拓本。',
    mount: function (root) {
      const wrap = ce('div', 'lcr lcr-book');
      wrap.innerHTML =
        '<div class="lcr-book-toolbar">' +
          '<div class="lcr-book-field"><label class="lcr-label" for="lcr-book-museum">展馆 · 100 馆中取 12 馆</label><span class="lcr-selectwrap"><select class="lcr-select" id="lcr-book-museum"></select></span></div>' +
          '<div class="lcr-book-field"><label class="lcr-label" for="lcr-book-piece">选件 · 镇馆之宝与馆藏</label><span class="lcr-selectwrap"><select class="lcr-select" id="lcr-book-piece"></select></span></div>' +
          '<div class="lcr-book-styles"><span class="lcr-ctl-name" id="lcr-book-style-label">装帧 · 演示</span><div class="lcr-book-style-row" role="group" aria-labelledby="lcr-book-style-label" id="lcr-book-styles"></div></div>' +
        '</div>' +
        '<div class="lcr-book-stage">' +
          '<div class="lcr-book-spread" id="lcr-book-spread" data-treatment="paper">' +
            '<article class="lcr-page lcr-page--left">' +
              '<header class="lcr-page-head"><span>国宝全书 · 图录</span><span id="lcr-book-left-head">MUSEUM 001 / 100</span></header>' +
              '<div class="lcr-plate" role="img" id="lcr-book-plate" aria-label="纹样意象图版"><canvas aria-hidden="true" width="720" height="900"></canvas><div class="lcr-plate-overlay" aria-hidden="true"><span class="lcr-plate-vertical">PLATE · 纹样意象</span><span class="lcr-plate-glyph" id="lcr-book-glyph">国宝</span><span class="lcr-plate-seal">藏</span></div></div>' +
              '<div class="lcr-plate-cap"><span id="lcr-book-plate-no">图版 001</span><span>纹样意象 · 非文物影像</span></div>' +
              '<p class="lcr-views" id="lcr-book-views"></p>' +
              '<footer class="lcr-page-foot"><span>CHINA · 100 MUSEUMS</span><span><span class="lcr-page-num" id="lcr-book-page-l">013</span><span class="lcr-page-total">/ 200</span></span></footer>' +
            '</article>' +
            '<article class="lcr-page lcr-page--right">' +
              '<header class="lcr-page-head"><span id="lcr-book-city">北京 · 中国</span><span id="lcr-book-right-head">MUSEUM 001 / 100</span></header>' +
              '<p class="lcr-book-kind" id="lcr-book-kind">镇馆之宝 · TREASURE</p>' +
              '<h3 class="lcr-book-title" id="lcr-book-title"></h3>' +
              '<p class="lcr-book-year" id="lcr-book-year"></p>' +
              '<div class="lcr-book-rule" aria-hidden="true"><i></i></div>' +
              '<p class="lcr-book-text" id="lcr-book-text"></p>' +
              '<div class="lcr-book-museum"><span class="lcr-museum-mark" id="lcr-book-mark" aria-hidden="true">馆</span><div><p class="lcr-museum-name" id="lcr-book-museum-name"></p><p class="lcr-museum-sub" id="lcr-book-museum-sub"></p></div></div>' +
              '<footer class="lcr-page-foot"><span>FROM · book_data.py</span><span><span class="lcr-page-num" id="lcr-book-page-r">014</span><span class="lcr-page-total">/ 200</span></span></footer>' +
            '</article>' +
          '</div>' +
        '</div>' +
        '<div class="lcr-book-actions">' +
          '<button class="lcr-btn" type="button" id="lcr-book-next-piece"><span class="lcr-btn-glyph" aria-hidden="true">↻</span>换一件</button>' +
          '<button class="lcr-btn" type="button" id="lcr-book-next-page"><span class="lcr-btn-glyph" aria-hidden="true">→</span>翻一页</button>' +
          '<button class="lcr-btn lcr-btn--solid" type="button" id="lcr-book-random"><span class="lcr-btn-glyph" aria-hidden="true">✦</span>随机</button>' +
          '<span class="lcr-book-count" id="lcr-book-count" aria-live="polite"></span>' +
        '</div>' +
        '<p class="lcr-note"><strong>出处：</strong>展馆、文物名、年代、释文与「原书图版」题名均取自仓库 <span class="lcr-code">book_data.py</span> 的 100 馆数据（本站嵌入 12 馆、每馆 3–4 件馆藏 + 1 件镇馆之宝；完整原书为 100 馆 / 500 件）。<strong>编排、装帧、图版与连接性文字是站内演示，不代表原书页面。</strong>Canvas 画的是按器类想象的纹样，不是文物影像；仓库另有 249 张 preview PNG，未随本站内嵌。</p>';
      root.appendChild(wrap);
      const $ = function (id) { return wrap.querySelector('#' + id); };
      const museumSel = $('lcr-book-museum');
      const pieceSel = $('lcr-book-piece');
      const styleRow = $('lcr-book-styles');
      const spread = $('lcr-book-spread');
      const canvas = wrap.querySelector('.lcr-plate canvas');
      const state = { m: 0, i: 0, t: 'paper' };
      const timers = [];
      let disposed = false;

      MUSEUMS.forEach(function (m, idx) {
        const o = document.createElement('option');
        o.value = String(idx);
        o.textContent = String(m.seq).padStart(2, '0') + ' · ' + m.name;
        museumSel.appendChild(o);
      });
      BOOK_TREATMENTS.forEach(function (t) {
        const b = ce('button', 'lcr-chip', t.label);
        b.type = 'button';
        b.dataset.treatment = t.id;
        b.setAttribute('aria-pressed', 'false');
        styleRow.appendChild(b);
      });

      function fillPieces() {
        const m = MUSEUMS[state.m];
        pieceSel.innerHTML = '';
        m.items.forEach(function (it, idx) {
          const o = document.createElement('option');
          o.value = String(idx);
          o.textContent = (it.kind === 'treasure' ? '镇馆 · ' : '馆藏 · ') + it.name;
          pieceSel.appendChild(o);
        });
        pieceSel.value = String(state.i);
      }

      function playTurn() {
        spread.classList.remove('is-turning');
        if (prefersReduced()) return;
        // 强制重排，让动画能再次触发
        void spread.offsetWidth;
        spread.classList.add('is-turning');
        const t = window.setTimeout(function () { spread.classList.remove('is-turning'); }, 520);
        timers.push(t);
      }

      function render(animate) {
        const m = MUSEUMS[state.m];
        const it = m.items[state.i];
        const pal = readSiteColors();
        const accent = state.t === 'paper' ? pal.a1 : (state.t === 'silk' ? pal.a2 : pal.a3);
        spread.dataset.treatment = state.t;
        styleRow.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.treatment === state.t)); });
        museumSel.value = String(state.m);
        pieceSel.value = String(state.i);
        $('lcr-book-left-head').textContent = 'MUSEUM ' + String(m.seq).padStart(3, '0') + ' / 100';
        $('lcr-book-right-head').textContent = 'MUSEUM ' + String(m.seq).padStart(3, '0') + ' / 100';
        $('lcr-book-city').textContent = m.city + ' · CHINA';
        $('lcr-book-kind').textContent = it.kind === 'treasure' ? '镇馆之宝 · TREASURE' : '本馆选件 · COLLECTION';
        $('lcr-book-title').textContent = it.name;
        $('lcr-book-year').textContent = it.year || '';
        $('lcr-book-text').textContent = it.text || '';
        $('lcr-book-museum-name').textContent = m.name;
        $('lcr-book-museum-sub').textContent = m.subtitle || '';
        $('lcr-book-mark').textContent = (m.name || '馆').charAt(0);
        $('lcr-book-glyph').textContent = bookGlyph(it.name);
        const pl = String(2 * m.seq - 1).padStart(3, '0');
        const pr = String(2 * m.seq).padStart(3, '0');
        $('lcr-book-page-l').textContent = pl;
        $('lcr-book-page-r').textContent = pr;
        $('lcr-book-plate-no').textContent = '图版 ' + String(m.seq).padStart(3, '0');
        const views = it.views || [];
        const viewsEl = $('lcr-book-views');
        if (views.length) {
          viewsEl.innerHTML = '';
          viewsEl.appendChild(ce('b', '', '原书图版'));
          viewsEl.appendChild(document.createTextNode(views.join(' / ')));
        } else {
          viewsEl.textContent = '';
        }
        $('lcr-book-plate').setAttribute('aria-label', '纹样意象图版：' + (it.name || '') + '。不是文物影像。');
        $('lcr-book-count').textContent = '第 ' + String(m.seq).padStart(3, '0') + ' 馆 · 选件 ' + (state.i + 1) + ' / ' + m.items.length;
        drawBookPlate(canvas, m.motif, pal, accent, bookSeed(m, state.i));
        if (animate) playTurn();
      }

      museumSel.addEventListener('change', function () {
        state.m = clamp(parseInt(museumSel.value, 10) || 0, 0, MUSEUMS.length - 1);
        state.i = 0;
        fillPieces();
        render(true);
      });
      pieceSel.addEventListener('change', function () {
        state.i = clamp(parseInt(pieceSel.value, 10) || 0, 0, MUSEUMS[state.m].items.length - 1);
        render(true);
      });
      styleRow.addEventListener('click', function (ev) {
        const b = ev.target.closest('button[data-treatment]');
        if (!b) return;
        state.t = b.dataset.treatment;
        render(false);
      });
      $('lcr-book-next-piece').addEventListener('click', function () {
        const n = MUSEUMS[state.m].items.length;
        state.i = (state.i + 1) % n;
        render(true);
      });
      $('lcr-book-next-page').addEventListener('click', function () {
        state.m = (state.m + 1) % MUSEUMS.length;
        state.i = 0;
        fillPieces();
        render(true);
      });
      $('lcr-book-random').addEventListener('click', function () {
        let m = state.m, i = state.i, t = state.t;
        for (let tries = 0; tries < 20; tries++) {
          m = Math.floor(Math.random() * MUSEUMS.length);
          i = Math.floor(Math.random() * MUSEUMS[m].items.length);
          t = BOOK_TREATMENTS[Math.floor(Math.random() * BOOK_TREATMENTS.length)].id;
          if (m !== state.m || i !== state.i || t !== state.t) break;
        }
        state.m = m; state.i = i; state.t = t;
        fillPieces();
        render(true);
      });

      fillPieces();
      render(false);

      return {
        stop: function () {
          disposed = true;
          timers.forEach(function (t) { clearTimeout(t); });
          timers.length = 0;
          // 标记一下，避免 hypothetically late timers touch a detached node
          void disposed;
        }
      };
    }
  });

  /* ------------------------------------------------------------
     3. 25 · matlab 钢琴项目
        真数据：仓库 matlab-audio/piano-matlab
        - 频率：pianoSynthNote.m：f0 = 440 * 2^((midi-69)/12)，A4 = 440 Hz
        - 泛音：f_k = k * f0 * sqrt(1 + B*k^2)，B 默认 0.00023，双弦失谐 ±3.5 cents
        - 旋律：scores/_demo_scale.xml / _demo_odetojoy.xml / BWV 846 MIDI 高声部前 16 音
     ------------------------------------------------------------ */
  const PIANO_WHITE_OFFSETS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16]; // C D E F G A B C D E
  const PIANO_WHITE_LABELS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'];
  const PIANO_BLACKS = [
    { off: 1, k: 0, label: 'W' }, { off: 3, k: 1, label: 'E' },
    { off: 6, k: 3, label: 'T' }, { off: 8, k: 4, label: 'Y' },
    { off: 10, k: 5, label: 'U' }, { off: 13, k: 7, label: 'O' },
    { off: 15, k: 8, label: 'P' }
  ];
  const PIANO_KEY_BY_CODE = {
    KeyA: 0, KeyS: 2, KeyD: 4, KeyF: 5, KeyG: 7, KeyH: 9, KeyJ: 11, KeyK: 12, KeyL: 14, Semicolon: 16,
    KeyW: 1, KeyE: 3, KeyT: 6, KeyY: 8, KeyU: 10, KeyO: 13, KeyP: 15
  };
  const PIANO_TIMBRES = [
    { id: 'piano', label: '泛音钢琴' },
    { id: 'triangle', label: '三角波' },
    { id: 'sine', label: '正弦波' }
  ];
  const PIANO_OCTAVES = [
    { base: 3, label: 'C3–E4' },
    { base: 4, label: 'C4–E5' },
    { base: 5, label: 'C5–E6' }
  ];
  const PIANO_MELODIES = [
    {
      id: 'bach', label: 'BWV 846 前奏曲', meta: '仓库 MIDI · 高声部前 16 音',
      notes: [60, 64, 67, 72, 76, 67, 72, 76, 60, 64, 67, 72, 76, 67, 72, 76],
      step: 0.155, hold: 0.46
    },
    {
      id: 'scale', label: 'C 大调音阶', meta: '_demo_scale.xml · 15 音',
      notes: [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60],
      step: 0.23, hold: 0.38
    },
    {
      id: 'joy', label: '欢乐颂 · 片段', meta: '_demo_odetojoy.xml · 4 音',
      notes: [64, 67, 72, 67],
      step: 0.42, hold: 0.82
    }
  ];
  const PIANO_PITCH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function pianoNoteName(midi) {
    return PIANO_PITCH[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  }
  function pianoFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  Lab.register({
    id: 'piano-matlab', n: 25,
    name: 'matlab 钢琴项目',
    repo: 'MATLAB Audio',
    source: 'https://github.com/lianjingfan4-cloud/matlab-audio/tree/main/piano-matlab',
    short: '浏览器里的合成钢琴，照着 MATLAB 的配方弹。',
    lede: '原项目用 MATLAB 解析 MusicXML/MIDI，再以加法合成钢琴自动演奏。这里沿用它的十二平均律频率与泛音思路，做一个可弹、可听的浏览器小合成器，并把仓库里的旋律选进来试听。',
    hint: '点击琴键，或按键盘 A–K、L、; 与 W E T Y U O P 演奏；先选音色、八度与音量，再点「仓库旋律」试听。',
    mount: function (root) {
      const wrap = ce('div', 'lcr lcr-piano');
      wrap.innerHTML =
        '<div class="lcr-piano-top">' +
          '<div class="lcr-scope-panel">' +
            '<div class="lcr-panel-head"><span>示波器 · OSCILLOSCOPE</span><span class="lcr-scope-status" id="lcr-piano-status">IDLE · 待机</span></div>' +
            '<canvas class="lcr-scope" width="900" height="248" role="img" aria-label="实时声音波形示波器">声音波形的实时示波器。</canvas>' +
            '<div class="lcr-readouts">' +
              '<div class="lcr-readout"><span class="lcr-readout-k">最近音 · NOTE</span><span class="lcr-readout-v" id="lcr-piano-note">—</span></div>' +
              '<div class="lcr-readout"><span class="lcr-readout-k">频率 · f = 440·2^((m−69)/12)</span><span class="lcr-readout-v lcr-readout-v--mono" id="lcr-piano-freq">— Hz</span></div>' +
              '<div class="lcr-readout"><span class="lcr-readout-k">MIDI</span><span class="lcr-readout-v lcr-readout-v--mono" id="lcr-piano-midi">—</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="lcr-piano-controls" role="group" aria-label="合成器控制">' +
            '<div class="lcr-ctl-row"><span class="lcr-ctl-name" id="lcr-piano-timbre-label">音色 · TIMBRE</span><div class="lcr-piano-chips" role="group" aria-labelledby="lcr-piano-timbre-label" id="lcr-piano-timbres"></div></div>' +
            '<div class="lcr-ctl-row"><span class="lcr-ctl-name" id="lcr-piano-octave-label">八度 · OCTAVE</span><div class="lcr-piano-chips" role="group" aria-labelledby="lcr-piano-octave-label" id="lcr-piano-octaves"></div></div>' +
            '<div class="lcr-ctl-row">' +
              '<div class="lcr-slider-head"><label class="lcr-ctl-name" for="lcr-piano-volume">音量 · VOLUME</label><span class="lcr-vol-val" id="lcr-piano-vol-val">70%</span></div>' +
              '<div class="lcr-vol-row"><input class="lcr-range" id="lcr-piano-volume" type="range" min="0" max="100" step="1" value="70" aria-label="主音量"><button class="lcr-btn lcr-btn--sm lcr-mute-btn" type="button" id="lcr-piano-mute" aria-pressed="false">静音</button></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lcr-keys-head"><span>KEYBOARD · <b id="lcr-piano-range">C4–E5</b></span><span>电脑键 <b>A S D F G H J K L ;</b> · 黑键 <b>W E T Y U O P</b></span></div>' +
        '<div class="lcr-keys" id="lcr-piano-keys" role="group" aria-label="钢琴键盘：C4 到 E5"></div>' +
        '<div class="lcr-presets" id="lcr-piano-presets"><span class="lcr-ctl-name">仓库旋律 · PRESETS</span></div>' +
        '<p class="lcr-piano-warn" id="lcr-piano-warn" role="status" hidden></p>' +
        '<p class="lcr-note"><strong>原版用 MATLAB 合成；这里是浏览器演示。</strong> 仓库 <span class="lcr-code">pianoSynthNote.m</span> 用 <span class="lcr-code">f0 = 440 × 2^((midi−69)/12)</span> 定音（A4 = 440 Hz），并以非谐泛音 <span class="lcr-code">f_k = k·f0·√(1+B·k²)</span>（B = 0.00023）和 ±3.5 cents 双弦失谐模拟钢琴。这里用 Web Audio 做了简化：<strong>泛音钢琴</strong>只叠加 5 个非谐分音与轻微失谐，<strong>三角波 / 正弦波</strong>是更单纯的音色。旋律数据取自仓库 <span class="lcr-code">scores/</span>：<span class="lcr-code">_demo_scale.xml</span>、<span class="lcr-code">_demo_odetojoy.xml</span>，以及 <span class="lcr-code">BachJS_wtk1-prelude1/wtk1-prelude1.mid</span> 的高声部前 16 音；为适合 C4–E5 的十白键键盘，音名按此八度显示。</p>';
      root.appendChild(wrap);
      const $ = function (id) { return wrap.querySelector('#' + id); };
      const keysEl = $('lcr-piano-keys');
      const timbresEl = $('lcr-piano-timbres');
      const octavesEl = $('lcr-piano-octaves');
      const presetsEl = $('lcr-piano-presets');
      const volumeEl = $('lcr-piano-volume');
      const muteEl = $('lcr-piano-mute');
      const statusEl = $('lcr-piano-status');
      const warnEl = $('lcr-piano-warn');
      const noteEl = $('lcr-piano-note');
      const freqEl = $('lcr-piano-freq');
      const midiEl = $('lcr-piano-midi');
      const rangeEl = $('lcr-piano-range');
      const scopeCv = wrap.querySelector('.lcr-scope');
      const sctx = scopeCv.getContext('2d');
      const SW = 900, SH = 248;

      let timbre = 'piano';
      let baseOctave = 4;
      let volume = 0.7;
      let muted = false;
      let audioCtx = null;
      let master = null;
      let analyser = null;
      let scopeData = null;
      let audioUnavailable = false;
      let disposed = false;
      let lastMidi = null;
      let melodyId = null;
      let melRun = 0;
      let melTimers = [];
      let tapTimers = [];
      let tapSeq = 0;
      let palCache = readSiteColors();
      let lastScopeDraw = -1;
      let scopeFrames = 0;
      let rafHandle = null;

      const keysByMidi = new Map();
      const voices = new Map();
      const sources = new Map(); // source id -> midi
      const midiCounts = new Map();

      function isDemoSource(s) { return s.indexOf('demo:') === 0; }
      function masterLevel() { return muted ? 0 : 0.9 * volume; }

      function ensureAudio() {
        if (audioUnavailable) return null;
        if (audioCtx) return audioCtx;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) {
          audioUnavailable = true;
          warnEl.hidden = false;
          warnEl.textContent = '当前浏览器不支持 Web Audio；琴键与音乐可视化仍可操作，但不会发声。';
          return null;
        }
        try {
          audioCtx = new AC();
          master = audioCtx.createGain();
          master.gain.value = masterLevel();
          const comp = audioCtx.createDynamicsCompressor();
          comp.threshold.value = -18;
          comp.knee.value = 22;
          comp.ratio.value = 5;
          comp.attack.value = 0.003;
          comp.release.value = 0.26;
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 2048;
          analyser.smoothingTimeConstant = 0.82;
          scopeData = new Uint8Array(analyser.fftSize);
          master.connect(comp);
          comp.connect(analyser);
          analyser.connect(audioCtx.destination);
          return audioCtx;
        } catch (err) {
          audioUnavailable = true;
          warnEl.hidden = false;
          warnEl.textContent = 'Web Audio 初始化失败：' + (err && err.message ? err.message : err) + '。可以继续操作界面，但不会发声。';
          audioCtx = null; master = null; analyser = null;
          return null;
        }
      }

      function resumeAudio() {
        const c = ensureAudio();
        if (!c) return null;
        if (c.state === 'suspended') {
          try { const p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (_) {}
        }
        return c;
      }

      function applyGain() {
        if (master && audioCtx) {
          try { master.gain.setTargetAtTime(masterLevel(), audioCtx.currentTime, 0.025); } catch (_) { master.gain.value = masterLevel(); }
        }
      }

      function createVoice(midi) {
        const c = ensureAudio();
        if (!c) return null;
        const f0 = pianoFreq(midi);
        const now = c.currentTime + 0.004;
        const out = c.createGain();
        out.gain.setValueAtTime(0, now);
        const peak = timbre === 'piano' ? 0.30 : 0.34;
        const attack = timbre === 'piano' ? 0.008 : 0.014;
        out.gain.linearRampToValueAtTime(peak, now + attack);
        out.gain.setTargetAtTime(peak * (timbre === 'piano' ? 0.58 : 0.72), now + attack + 0.012, timbre === 'piano' ? 1.4 : 2.0);
        out.connect(master);
        const oscs = [];
        function add(type, freq, cents, amp) {
          const o = c.createOscillator();
          o.type = type;
          o.frequency.setValueAtTime(freq, now);
          o.detune.setValueAtTime(cents || 0, now);
          const g = c.createGain();
          g.gain.value = amp;
          o.connect(g); g.connect(out);
          o.start(now);
          oscs.push(o);
        }
        if (timbre === 'piano') {
          const B = 0.00023;
          for (let k = 1; k <= 5; k++) {
            const fk = k * f0 * Math.sqrt(1 + B * k * k);
            const amp = 0.42 / Math.pow(k, 1.12);
            if (k === 1) {
              add('sine', fk, 0, amp * 0.5);
              add('sine', fk, 3.5, amp * 0.35);
              add('sine', fk, -3.5, amp * 0.35);
            } else {
              add('sine', fk, 0, amp);
            }
          }
        } else if (timbre === 'triangle') {
          add('triangle', f0, 0, 0.7);
          add('sine', f0 * 2, 0, 0.16);
          add('sine', f0 * 3, 0, 0.04);
        } else {
          add('sine', f0, 0, 0.94);
        }
        return { out: out, oscs: oscs, tau: timbre === 'piano' ? 0.085 : 0.07 };
      }

      function releaseVoice(voice) {
        if (!voice || !audioCtx) return;
        const c = audioCtx;
        const now = c.currentTime;
        const tau = Math.max(0.02, voice.tau || 0.08);
        try {
          if (voice.out.gain.cancelAndHoldAtTime) voice.out.gain.cancelAndHoldAtTime(now);
          else voice.out.gain.cancelScheduledValues(now);
          voice.out.gain.setTargetAtTime(0.0001, now, tau);
        } catch (_) {}
        const stopAt = now + tau * 5 + 0.08;
        voice.oscs.forEach(function (o, idx) {
          try {
            o.stop(stopAt);
            if (idx === voice.oscs.length - 1) {
              o.onended = function () { try { voice.out.disconnect(); } catch (_) {} };
            }
          } catch (_) {}
        });
      }

      function setKeyDown(midi, down) {
        const k = keysByMidi.get(midi);
        if (!k) return;
        k.classList.toggle('is-down', !!down);
        k.setAttribute('aria-pressed', String(!!down));
      }

      function updateStatus() {
        const live = sources.size > 0 || melodyId !== null;
        statusEl.textContent = live ? (melodyId ? 'LIVE · 试听' : 'LIVE · 发声') : 'IDLE · 待机';
        statusEl.classList.toggle('is-live', live);
      }

      function updateReadout(midi) {
        noteEl.textContent = pianoNoteName(midi);
        freqEl.textContent = pianoFreq(midi).toFixed(2) + ' Hz';
        midiEl.textContent = 'MIDI ' + midi;
      }

      function press(midi, source) {
        if (sources.has(source)) return;
        if (!isDemoSource(source) && melodyId !== null) stopMelody();
        resumeAudio();
        sources.set(source, midi);
        const n = (midiCounts.get(midi) || 0) + 1;
        midiCounts.set(midi, n);
        if (n === 1) {
          const v = createVoice(midi);
          if (v) voices.set(midi, v);
          setKeyDown(midi, true);
        }
        lastMidi = midi;
        updateReadout(midi);
        updateStatus();
      }

      function release(source) {
        if (!sources.has(source)) return;
        const midi = sources.get(source);
        sources.delete(source);
        const n = (midiCounts.get(midi) || 1) - 1;
        if (n <= 0) {
          midiCounts.delete(midi);
          setKeyDown(midi, false);
          const v = voices.get(midi);
          if (v) { voices.delete(midi); releaseVoice(v); }
        } else {
          midiCounts.set(midi, n);
        }
        updateStatus();
      }

      function releaseAll() {
        Array.from(sources.keys()).forEach(function (s) { release(s); });
      }

      function stopMelody() {
        melRun++;
        melTimers.forEach(function (t) { clearTimeout(t); });
        melTimers = [];
        Array.from(sources.keys()).forEach(function (s) { if (isDemoSource(s)) release(s); });
        melodyId = null;
        syncPresets();
        updateStatus();
      }

      function stopAll() {
        stopMelody();
        releaseAll();
      }

      function syncPresets() {
        presetsEl.querySelectorAll('button[data-melody]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.melody === melodyId));
        });
      }

      function playMelody(m) {
        if (melodyId === m.id) { stopMelody(); return; }
        stopAll();
        if (baseOctave !== 4) {
          baseOctave = 4;
          buildKeyboard();
          syncOctaves();
        }
        const run = melRun;
        melodyId = m.id;
        syncPresets();
        updateStatus();
        let total = 0;
        m.notes.forEach(function (midi, idx) {
          const at = idx * m.step * 1000;
          const end = at + m.hold * 1000;
          const src = 'demo:' + run + ':' + idx;
          melTimers.push(window.setTimeout(function () { if (run !== melRun || disposed) return; press(midi, src); }, at));
          melTimers.push(window.setTimeout(function () { if (run !== melRun || disposed) return; release(src); }, end));
          total = Math.max(total, end);
        });
        melTimers.push(window.setTimeout(function () {
          if (run !== melRun || disposed) return;
          melodyId = null;
          syncPresets();
          updateStatus();
        }, total + 60));
      }

      function playTap(midi) {
        const src = 'tap:' + (++tapSeq);
        press(midi, src);
        tapTimers.push(window.setTimeout(function () { release(src); }, 300));
      }

      function buildKeyboard() {
        keysEl.innerHTML = '';
        keysByMidi.clear();
        const whites = ce('div', 'lcr-keys-whites');
        PIANO_WHITE_OFFSETS.forEach(function (off, idx) {
          const midi = 12 * (baseOctave + 1) + off;
          const b = ce('button', 'lcr-key lcr-key--white');
          b.type = 'button';
          b.dataset.midi = String(midi);
          b.dataset.offset = String(off);
          b.setAttribute('aria-label', pianoNoteName(midi) + '，电脑键 ' + PIANO_WHITE_LABELS[idx]);
          b.setAttribute('aria-pressed', 'false');
          b.appendChild(ce('span', 'lcr-key-kbd', PIANO_WHITE_LABELS[idx]));
          b.appendChild(ce('span', 'lcr-key-note', pianoNoteName(midi)));
          keysByMidi.set(midi, b);
          whites.appendChild(b);
        });
        keysEl.appendChild(whites);
        PIANO_BLACKS.forEach(function (item) {
          const midi = 12 * (baseOctave + 1) + item.off;
          const b = ce('button', 'lcr-key lcr-key--black');
          b.type = 'button';
          b.dataset.midi = String(midi);
          b.dataset.offset = String(item.off);
          b.style.setProperty('--k', String(item.k));
          b.setAttribute('aria-label', pianoNoteName(midi) + '，电脑键 ' + item.label);
          b.setAttribute('aria-pressed', 'false');
          b.appendChild(ce('span', 'lcr-key-kbd', item.label));
          b.appendChild(ce('span', 'lcr-key-note', pianoNoteName(midi)));
          keysByMidi.set(midi, b);
          keysEl.appendChild(b);
        });
        rangeEl.textContent = PIANO_OCTAVES[PIANO_OCTAVES.findIndex(function (o) { return o.base === baseOctave; })].label;
        keysEl.setAttribute('aria-label', '钢琴键盘：' + rangeEl.textContent);
        updateStatus();
      }

      function syncOctaves() {
        octavesEl.querySelectorAll('button').forEach(function (b) {
          b.setAttribute('aria-pressed', String(Number(b.dataset.base) === baseOctave));
        });
      }
      function syncTimbres() {
        timbresEl.querySelectorAll('button').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.timbre === timbre));
        });
      }
      function syncMute() {
        muteEl.setAttribute('aria-pressed', String(muted));
        muteEl.textContent = muted ? '取消静音' : '静音';
      }

      PIANO_TIMBRES.forEach(function (t) {
        const b = ce('button', 'lcr-chip', t.label);
        b.type = 'button';
        b.dataset.timbre = t.id;
        b.setAttribute('aria-pressed', String(t.id === timbre));
        timbresEl.appendChild(b);
      });
      PIANO_OCTAVES.forEach(function (o) {
        const b = ce('button', 'lcr-chip', o.label);
        b.type = 'button';
        b.dataset.base = String(o.base);
        b.setAttribute('aria-pressed', String(o.base === baseOctave));
        octavesEl.appendChild(b);
      });
      PIANO_MELODIES.forEach(function (m) {
        const b = ce('button', 'lcr-preset');
        b.type = 'button';
        b.dataset.melody = m.id;
        b.setAttribute('aria-pressed', 'false');
        b.appendChild(ce('span', '', m.label));
        b.appendChild(ce('small', '', m.meta));
        b.addEventListener('click', function () { playMelody(m); });
        presetsEl.appendChild(b);
      });

      timbresEl.addEventListener('click', function (ev) {
        const b = ev.target.closest('button[data-timbre]');
        if (!b) return;
        timbre = b.dataset.timbre;
        syncTimbres();
      });
      octavesEl.addEventListener('click', function (ev) {
        const b = ev.target.closest('button[data-base]');
        if (!b) return;
        stopAll();
        baseOctave = Number(b.dataset.base);
        buildKeyboard();
        syncOctaves();
      });
      volumeEl.addEventListener('input', function () {
        volume = clamp(Number(volumeEl.value) / 100, 0, 1);
        $('lcr-piano-vol-val').textContent = Math.round(volume * 100) + '%';
        applyGain();
      });
      muteEl.addEventListener('click', function () {
        muted = !muted;
        syncMute();
        applyGain();
      });

      // 指针：点击 + 多点触控；每次按压用独立 source，松手/取消都能干净收声
      keysEl.addEventListener('pointerdown', function (ev) {
        const k = ev.target.closest('.lcr-key');
        if (!k) return;
        ev.preventDefault();
        const midi = Number(k.dataset.midi);
        const src = 'ptr:' + ev.pointerId;
        try { keysEl.setPointerCapture(ev.pointerId); } catch (_) {}
        press(midi, src);
      });
      function endPointer(ev) {
        const src = 'ptr:' + ev.pointerId;
        if (sources.has(src)) release(src);
      }
      keysEl.addEventListener('pointerup', endPointer);
      keysEl.addEventListener('pointercancel', endPointer);
      keysEl.addEventListener('lostpointercapture', endPointer);
      keysEl.addEventListener('click', function (ev) {
        const k = ev.target.closest('.lcr-key');
        if (!k) return;
        // 键盘 Enter/Space 或读屏调用 click() 时 detail 为 0；指针点击已由 pointerdown 处理
        if (ev.detail === 0) playTap(Number(k.dataset.midi));
      });

      function onKeyDown(ev) {
        if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        const t = ev.target;
        if (t && t.closest) {
          if (t.closest('textarea, select, [contenteditable="true"], input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"])')) return;
        }
        const off = PIANO_KEY_BY_CODE[ev.code];
        if (off == null) return;
        const src = 'key:' + ev.code;
        if (sources.has(src)) return;
        ev.preventDefault();
        press(12 * (baseOctave + 1) + off, src);
      }
      function onKeyUp(ev) {
        if (PIANO_KEY_BY_CODE[ev.code] == null) return;
        release('key:' + ev.code);
      }
      function onWindowBlur() { stopAll(); }
      function onVisibility() { if (document.hidden) stopAll(); }
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onWindowBlur);
      document.addEventListener('visibilitychange', onVisibility);

      // 示波器：AnalyserNode → Canvas，经 Lab.onFrame 驱动，卸载时停
      function drawScope() {
        const ctx = sctx;
        ctx.clearRect(0, 0, SW, SH);
        ctx.save();
        // 网格
        ctx.strokeStyle = rgba(palCache.fg, 0.075);
        ctx.lineWidth = 1;
        for (let i = 1; i < 12; i++) {
          const x = (SW / 12) * i;
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SH); ctx.stroke();
        }
        for (let j = 1; j < 4; j++) {
          const y = (SH / 4) * j;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SW, y); ctx.stroke();
        }
        ctx.strokeStyle = rgba(palCache.fg, 0.18);
        ctx.beginPath(); ctx.moveTo(0, SH / 2); ctx.lineTo(SW, SH / 2); ctx.stroke();
        // 边角刻度
        ctx.strokeStyle = rgba(palCache.a1, 0.5);
        ctx.lineWidth = 1.4;
        [[14, 14, 1, 1], [SW - 14, 14, -1, 1], [14, SH - 14, 1, -1], [SW - 14, SH - 14, -1, -1]].forEach(function (c) {
          ctx.beginPath(); ctx.moveTo(c[0] + c[2] * 10, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * 10); ctx.stroke();
        });
        // 波形
        if (analyser && scopeData) {
          try { analyser.getByteTimeDomainData(scopeData); } catch (_) {}
          ctx.beginPath();
          const N = scopeData.length;
          for (let i = 0; i < N; i++) {
            const x = (i / (N - 1)) * SW;
            const v = (scopeData[i] - 128) / 128;
            const y = SH / 2 + clamp(v, -1, 1) * SH * 0.38;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = rgba(palCache.a1, 0.92);
          ctx.lineWidth = 2;
          ctx.shadowColor = rgba(palCache.a1, 0.55);
          ctx.shadowBlur = 8;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }

      buildKeyboard();
      syncTimbres();
      syncOctaves();
      syncMute();
      drawScope();
      rafHandle = Lab.onFrame(function (t) {
        if (disposed) return false;
        if (lastScopeDraw >= 0 && t - lastScopeDraw < 31) return;
        lastScopeDraw = t;
        if (++scopeFrames % 45 === 0) palCache = readSiteColors();
        drawScope();
      });

      return {
        stop: function () {
          disposed = true;
          if (rafHandle) { try { rafHandle.stop(); } catch (_) {} rafHandle = null; }
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('blur', onWindowBlur);
          document.removeEventListener('visibilitychange', onVisibility);
          melTimers.forEach(function (t) { clearTimeout(t); });
          melTimers = [];
          tapTimers.forEach(function (t) { clearTimeout(t); });
          tapTimers = [];
          stopAll();
          try {
            if (audioCtx && audioCtx.state !== 'closed') {
              const p = audioCtx.close();
              if (p && p.catch) p.catch(function () {});
            }
          } catch (_) {}
          audioCtx = null; master = null; analyser = null; scopeData = null;
        }
      };
    }
  });

  /* ------------------------------------------------------------
     4. 33 · 织色 Tessera · 无限壁纸
        真数据：仓库 tools-and-automation/tessera
        - 配色：Presets.kt 的 BAUHAUS / MORANDI / WABI / RISO / ABYSS / SUNSET
          （按其 OKLCH 基准值，经 ColorMath.kt 同款换算成 sRGB；不叠加种子抖动）
        - 图案名 / 家族 / 一句话说明：Patterns.kt（topo / flow / ripple / meridian / mosaic / hexa）
        - 作品名：沿用 Namer 的二字词库；Canvas 绘制为站内改写，非 Kotlin 源码逐笔移植
     ------------------------------------------------------------ */
  const TESS_PALETTES = [
    { id: 'BAUHAUS', label: '包豪斯', en: 'Bauhaus', dark: false, bg: '#f0ece4', bgAlt: '#e4ddd1', surface: '#e0d8c9', primary: '#cc2827', secondary: '#2f60b2', accent: '#ebc831', light: '#fbfaf7', muted: '#8a7f6c', ink: '#140b05' },
    { id: 'MORANDI', label: '莫兰迪', en: 'Morandi', dark: false, bg: '#cfccc3', bgAlt: '#c2bdb2', surface: '#bcb7ab', primary: '#745149', secondary: '#597b66', accent: '#9d6765', light: '#f1eee9', muted: '#868070', ink: '#181611' },
    { id: 'WABI', label: '和风', en: 'Wabi', dark: false, bg: '#ece7df', bgAlt: '#ded8ce', surface: '#dad4c6', primary: '#182e4b', secondary: '#b05139', accent: '#256346', light: '#faf8f5', muted: '#827966', ink: '#14110d' },
    { id: 'RISO', label: '孔版', en: 'Riso', dark: false, bg: '#efebe2', bgAlt: '#e3ddd2', surface: '#ddd7c9', primary: '#0e74c5', secondary: '#e356a2', accent: '#eed059', light: '#faf8f5', muted: '#9b917e', ink: '#171008' },
    { id: 'ABYSS', label: '深海', en: 'Abyss', dark: true, bg: '#00060e', bgAlt: '#000f19', surface: '#011827', primary: '#068090', secondary: '#62afa0', accent: '#28c9c5', light: '#d0e2e3', muted: '#25424d', ink: '#ebf3f6' },
    { id: 'SUNSET', label: '落日', en: 'Sunset', dark: true, bg: '#180a1b', bgAlt: '#281227', surface: '#331931', primary: '#e3645c', secondary: '#aa4f8b', accent: '#ffbf87', light: '#faebe3', muted: '#573e55', ink: '#fcf3f0' }
  ];
  const TESS_PATTERNS = [
    { id: 'topo', name: '等高线', family: '有机', blurb: '一圈圈起伏的等高线，像一张地形图' },
    { id: 'flow', name: '流场', family: '有机', blurb: '顺着看不见的风画出来的线' },
    { id: 'ripple', name: '涟漪', family: '圆', blurb: '从角落荡开的一圈圈水纹' },
    { id: 'meridian', name: '经纬', family: '线', blurb: '宽窄不一的斜线，像随手划过的笔触' },
    { id: 'mosaic', name: '嵌片', family: '网格', blurb: '一格一格的马赛克，偶尔嵌一片圆弧' },
    { id: 'hexa', name: '蜂巢', family: '网格', blurb: '六边形的巢，随机点亮一些房间' }
  ];
  const TESS_NAME_A = ['暮', '晨', '雾', '潮', '雪', '松', '砾', '釉', '烬', '霁', '澜', '苔', '荒', '星', '夜', '昼', '风', '岩', '汐', '霜', '岫', '洲', '檐', '墨', '烟'];
  const TESS_NAME_B = ['潮', '汐', '岚', '原', '序', '律', '隙', '光', '影', '野', '岸', '谷', '庭', '织', '线', '环', '洲', '礁', '丘', '篱', '间', '庭', '谷'];
  function tessName(seed) {
    const s = (seed >>> 0) || 1;
    const h1 = hashString('tess-a:' + s), h2 = hashString('tess-b:' + s), h3 = hashString('tess-n:' + s);
    return TESS_NAME_A[h1 % TESS_NAME_A.length] + TESS_NAME_B[h2 % TESS_NAME_B.length] + ' · ' + String(1000 + (h3 % 9000));
  }
  function tessAccentLine(p) { return contrast(p.accent, p.bg) >= 2.15 ? p.accent : (p.dark ? p.light : p.ink); }

  // 在 1600 × 1000 的设计坐标里作画；导出 1920 × 1200 时整体等比放大，配方不变。
  function drawTessera(cv, W, H, st) {
    const p = TESS_PALETTES[st.pal];
    const pat = st.pattern;
    const S = st.scale, D = st.density;
    const seed = (st.seed >>> 0) || 1;
    const ctx = cv.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(W / 1600, 0, 0, H / 1000, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 底色 + 光晕
    let g = ctx.createLinearGradient(0, 0, 1600, 1000);
    g.addColorStop(0, p.bg); g.addColorStop(1, p.bgAlt);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1600, 1000);
    const gr = makeRng(seed ^ 0x77aa11);
    for (let i = 0; i < 3; i++) {
      const gx = gr() * 1600, gy = gr() * 1000, grd = 320 + gr() * 520;
      const gl = ctx.createRadialGradient(gx, gy, 0, gx, gy, grd);
      gl.addColorStop(0, rgba(i === 0 ? p.accent : (i === 1 ? p.primary : p.secondary), p.dark ? 0.15 : 0.09));
      gl.addColorStop(1, rgba(i === 0 ? p.accent : p.primary, 0));
      ctx.fillStyle = gl; ctx.fillRect(0, 0, 1600, 1000);
    }

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 1600, 1000); ctx.clip();
    const accentLine = tessAccentLine(p);

    if (pat === 'topo') {
      // 参考 Patterns.kt topo：中心向外的噪声等高环；此处用 value noise + 缩放/密度重写
      const r = makeRng(seed ^ 0x1a2b3c);
      const cx = 800 + (r() - 0.5) * 320, cy = 500 + (r() - 0.5) * 190;
      const count = Math.round(15 + D * 14);
      const maxR = 880 * S;
      const baseAng = r() * Math.PI * 2;
      const steps = 200;
      for (let i = 1; i <= count; i++) {
        const t = i / count;
        const pts = [];
        for (let s = 0; s <= steps; s++) {
          const ang = (s / steps) * Math.PI * 2;
          const nx = Math.cos(ang) * 2.0 + 11.3;
          const ny = Math.sin(ang) * 2.0 + 6.7;
          const w1 = noise2(nx + i * 0.055 + baseAng * 0.1, ny + i * 0.04, seed & 0x7fffffff);
          const w2 = noise2(nx * 2.2 + i * 0.08, ny * 2.2 + 4.1, (seed ^ 0x55aa55aa) & 0x7fffffff);
          const rad = maxR * Math.pow(t, 0.9) * (0.84 + 0.26 * w1 + 0.10 * w2);
          pts.push([cx + Math.cos(ang) * rad * 1.12, cy + Math.sin(ang) * rad * 0.86]);
        }
        ctx.beginPath();
        for (let k = 0; k < pts.length; k++) { if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]); else ctx.lineTo(pts[k][0], pts[k][1]); }
        ctx.closePath();
        if (i % 4 === 0) { ctx.fillStyle = rgba(p.primary, p.dark ? 0.075 : 0.055); ctx.fill(); }
        ctx.strokeStyle = rgba(i % 6 === 0 ? accentLine : mixRgb(p.primary, p.secondary, t), 0.62 + 0.28 * (1 - t));
        ctx.lineWidth = (1.35 + 2.5 * (1 - t)) * Math.max(0.85, S * 0.92);
        ctx.stroke();
      }
      // 山峰标记与少量高程点
      for (let i = 0; i < 7; i++) {
        const a = r() * Math.PI * 2, rad = maxR * (0.12 + r() * 0.62);
        const x = cx + Math.cos(a) * rad * 1.12, y = cy + Math.sin(a) * rad * 0.86;
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fillStyle = rgba(accentLine, 0.7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.strokeStyle = rgba(accentLine, 0.42); ctx.lineWidth = 1.1; ctx.stroke();
      }
    } else if (pat === 'flow') {
      // 参考 Patterns.kt flow：噪声角度场里长出的发丝线；先铺宽而淡的气流，再画细线
      const r = makeRng(seed ^ 0x2b3c4d);
      const stepLen = 12.5 * S;
      const freq = 0.00165 / S;
      const winds = 14;
      for (let i = 0; i < winds; i++) {
        let x = r() * 1600, y = r() * 1000;
        ctx.beginPath(); ctx.moveTo(x, y);
        const n = 28;
        for (let s = 0; s < n; s++) {
          const ang = noise2(x * freq + 42.7, y * freq + 17.3, seed) * Math.PI * 3.4 + 0.4;
          x += Math.cos(ang) * stepLen * 1.7; y += Math.sin(ang) * stepLen * 1.7;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(i % 3 === 0 ? accentLine : (i % 2 ? p.primary : p.secondary), p.dark ? 0.055 : 0.04);
        ctx.lineWidth = 28 + r() * 30; ctx.stroke();
      }
      const count = Math.round(150 + D * 175);
      const cols = p.dark
        ? [p.primary, p.secondary, accentLine, p.light, p.ink, p.secondary, p.primary]
        : [p.primary, p.secondary, p.ink, p.primary, p.secondary, p.muted, accentLine];
      for (let i = 0; i < count; i++) {
        let x = r() * 1600, y = r() * 1000;
        const col = i % 11 === 0 ? accentLine : cols[Math.floor(r() * cols.length)];
        const steps = 14 + Math.floor(r() * 34);
        const w = i % 23 === 0 ? 2.3 : 0.65 + r() * 1.45;
        const alpha = i % 23 === 0 ? 0.62 : (p.dark ? 0.18 + r() * 0.36 : 0.2 + r() * 0.32);
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let s = 0; s < steps; s++) {
          const ang = noise2(x * freq + 42.7, y * freq + 17.3, seed) * Math.PI * 3.4 + 0.4;
          x += Math.cos(ang) * stepLen; y += Math.sin(ang) * stepLen;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = w; ctx.stroke();
        if (i % 17 === 0) { ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fillStyle = rgba(accentLine, 0.75); ctx.fill(); }
      }
    } else if (pat === 'ripple') {
      // 参考 Patterns.kt ripple：从一侧角落荡开的粗细渐变圆弧
      const r = makeRng(seed ^ 0x3c4d5e);
      const cs = [[-70, -70], [1670, -70], [-70, 1070], [1670, 1070]];
      const c = cs[Math.floor(r() * 4)];
      const cx = c[0] + (r() - 0.5) * 160, cy = c[1] + (r() - 0.5) * 160;
      const count = Math.round(22 + D * 20);
      const maxR = 1850 * S;
      const start0 = r() * Math.PI * 2;
      const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, 760 * S);
      gl.addColorStop(0, rgba(p.accent, p.dark ? 0.20 : 0.13));
      gl.addColorStop(1, rgba(p.accent, 0));
      ctx.fillStyle = gl; ctx.fillRect(0, 0, 1600, 1000);
      for (let i = 1; i <= count; i++) {
        const t = i / count;
        const rad = maxR * (0.04 + 0.96 * Math.pow(t, 1.5));
        const sweep = i % 5 === 0 ? Math.PI * 2 : 2.7 + r() * 2.1;
        const start = start0 + (r() - 0.5) * 0.7;
        const col = i % 5 === 0 ? accentLine : mixRgb(p.primary, p.secondary, t);
        const alpha = 0.28 + 0.46 * (1 - t * 0.55);
        const w = (2.8 + 14 * Math.pow(1 - t, 1.65)) * (0.82 + 0.18 * S);
        ctx.beginPath(); ctx.arc(cx, cy, rad, start, start + sweep);
        ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = w; ctx.stroke();
        if (i % 3 === 0) {
          ctx.beginPath(); ctx.arc(cx, cy, rad * 0.94, start + 0.4, start + 0.4 + sweep * 0.7);
          ctx.strokeStyle = rgba(col, alpha * 0.48); ctx.lineWidth = w * 0.32; ctx.stroke();
        }
        if (i % 4 === 0) {
          ctx.beginPath(); ctx.arc(cx, cy, rad * 0.985, start - 0.22, start - 0.22 + sweep * 0.22);
          ctx.strokeStyle = rgba(col, alpha * 0.6); ctx.lineWidth = w * 0.16; ctx.stroke();
        }
      }
      for (let i = 0; i < 18; i++) {
        const a = r() * Math.PI * 2, rad = maxR * (0.12 + r() * 0.74);
        const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
        if (x < -20 || x > 1620 || y < -20 || y > 1020) continue;
        ctx.beginPath(); ctx.arc(x, y, 2 + r() * 4, 0, Math.PI * 2); ctx.fillStyle = rgba(i % 3 ? p.light : p.accent, p.dark ? 0.55 : 0.42); ctx.fill();
      }
    } else if (pat === 'meridian') {
      // 参考 Patterns.kt meridian：宽窄不一的斜向笔触，最宽像绸带、最细像发丝
      const r = makeRng(seed ^ 0x4d5e6f);
      const sign = r() < 0.5 ? 1 : -1;
      const slope = sign * (0.16 + r() * 0.32 + (S - 1) * 0.12);
      const count = Math.round(8 + D * 8);
      const cols = p.dark
        ? [p.primary, p.secondary, accentLine, p.light, p.ink, p.primary]
        : [p.primary, p.secondary, p.ink, p.primary, p.secondary, accentLine];
      for (let i = 0; i < count; i++) {
        const y = -170 + r() * 1340;
        const roll = r();
        let w = roll < 0.15 ? 34 + r() * 44 : (roll < 0.6 ? 6 + r() * 20 : 1.2 + r() * 3.2);
        w *= S;
        const col = i % 9 === 0 ? accentLine : cols[Math.floor(r() * cols.length)];
        const col2 = cols[Math.floor(r() * cols.length)];
        const alpha = roll < 0.15 ? 0.72 + r() * 0.22 : (roll < 0.6 ? 0.42 + r() * 0.38 : 0.34 + r() * 0.34);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.lineWidth = w;
        if (w > 24) {
          const gg = ctx.createLinearGradient(-80, 0, 1680, 0);
          gg.addColorStop(0, col);
          gg.addColorStop(0.55, mixRgb(col, col2, 0.55));
          gg.addColorStop(1, col2);
          ctx.strokeStyle = gg;
        } else {
          ctx.strokeStyle = col;
        }
        ctx.beginPath();
        ctx.moveTo(-80, y - slope * 80);
        ctx.lineTo(1680, y + slope * 1680);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 22; i++) {
        const y = -80 + r() * 1160;
        ctx.beginPath(); ctx.moveTo(-80, y - slope * 80); ctx.lineTo(1680, y + slope * 1680);
        ctx.strokeStyle = rgba(p.dark ? p.light : p.ink, 0.10 + r() * 0.12);
        ctx.lineWidth = 0.8 + r() * 1.2; ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const y = -70 + r() * 1140;
        ctx.beginPath(); ctx.moveTo(-80, y - slope * 80); ctx.lineTo(1680, y + slope * 1680);
        ctx.strokeStyle = rgba(accentLine, 0.58 + r() * 0.25); ctx.lineWidth = 1.5 + r() * 1.4; ctx.stroke();
      }
    } else if (pat === 'mosaic') {
      // 参考 Patterns.kt mosaic：嵌片网格 + 偶发四分之一圆；色块由噪声场牵成流动的色带
      const r = makeRng(seed ^ 0x5e6f70);
      const cols = clamp(Math.round((7 + D * 2.6) / S), 4, 14);
      const cell = 1600 / cols;
      const rows = Math.ceil(1000 / cell);
      const tones = p.dark
        ? [p.surface, p.primary, p.secondary, p.accent, p.muted, p.light, p.primary, p.secondary]
        : [p.bgAlt, p.surface, p.primary, p.secondary, p.accent, p.primary, p.muted, p.secondary];
      const gap = Math.max(1.5, cell * 0.018);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * cell, y = row * cell;
          const n1 = noise2(col * 0.58 + 3.1, row * 0.58 + 8.6, seed & 0x7fffffff);
          const n2 = noise2(col * 0.34 + 9.5, row * 0.34 + 2.2, (seed ^ 0x1234567) & 0x7fffffff);
          let idx = Math.floor(clamp(n1 * 0.74 + n2 * 0.24 + r() * 0.18, 0, 0.999) * tones.length);
          let colr = tones[idx];
          if (r() < 0.09) colr = r() < 0.5 ? p.accent : (p.dark ? p.light : p.ink);
          ctx.fillStyle = colr;
          ctx.fillRect(x + gap, y + gap, cell - gap * 2, cell - gap * 2);
          if (r() < 0.34) {
            const darkTile = luminance(colr) < 0.3;
            const over = darkTile ? p.accent : (p.dark ? p.bg : p.ink);
            ctx.save();
            ctx.beginPath(); ctx.rect(x + gap, y + gap, cell - gap * 2, cell - gap * 2); ctx.clip();
            const kind = Math.floor(r() * 3);
            ctx.fillStyle = rgba(over, 0.9);
            if (kind === 0) {
              const ox = x + (r() < 0.5 ? 0 : cell), oy = y + (r() < 0.5 ? 0 : cell);
              const a0 = Math.floor(r() * 4) * Math.PI / 2;
              ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, cell * 0.84, a0, a0 + Math.PI / 2); ctx.closePath(); ctx.fill();
            } else if (kind === 1) {
              ctx.beginPath(); ctx.arc(x + cell * 0.5, y + cell * 0.5, cell * (0.18 + r() * 0.14), 0, Math.PI * 2); ctx.fill();
            } else {
              const inset = cell * (0.18 + r() * 0.14);
              ctx.fillRect(x + inset, y + inset, cell - inset * 2, cell - inset * 2);
            }
            ctx.restore();
          }
        }
      }
      // 极细的网格线，把块面轻轻缝合
      for (let c = 1; c < cols; c++) {
        ctx.beginPath(); ctx.moveTo(c * cell, 0); ctx.lineTo(c * cell, 1000);
        ctx.strokeStyle = rgba(p.dark ? p.bg : p.bg, 0.22); ctx.lineWidth = 1.2; ctx.stroke();
      }
      for (let rw = 1; rw < rows; rw++) {
        ctx.beginPath(); ctx.moveTo(0, rw * cell); ctx.lineTo(1600, rw * cell);
        ctx.strokeStyle = rgba(p.bg, 0.22); ctx.lineWidth = 1.2; ctx.stroke();
      }
    } else {
      // hexa：蜂巢；由噪声场决定哪些房间亮起，颜色成片流动
      const r = makeRng(seed ^ 0x6f7081);
      const cols = clamp(Math.round((7 + D * 3) / S), 5, 13);
      const rad = 1600 / (Math.sqrt(3) * cols);
      const dx = Math.sqrt(3) * rad, dy = 1.5 * rad;
      const rows = Math.ceil(1000 / dy) + 2;
      const tones = p.dark
        ? [p.primary, p.secondary, p.accent, p.light, p.surface, p.muted, p.primary, p.secondary]
        : [p.primary, p.secondary, p.surface, p.bgAlt, p.accent, p.muted, p.primary, p.secondary];
      function hexPath(cx, cy, rr) {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + k * Math.PI / 3;
          const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
      for (let row = 0; row < rows; row++) {
        const cy = row * dy - rad * 0.5;
        const off = row % 2 ? dx / 2 : 0;
        for (let col = -1; col <= cols + 1; col++) {
          const cx = col * dx + off + 18;
          if (cx < -rad * 2 || cx > 1600 + rad * 2) continue;
          const n1 = noise2(col * 0.72 + 4.3, row * 0.72 + 1.8, seed & 0x7fffffff);
          const n2 = noise2(col * 0.28 + 9.2, row * 0.28 + 6.4, (seed ^ 0x77aa) & 0x7fffffff);
          const fill = (n1 * 0.62 + n2 * 0.38 + (r() - 0.5) * 0.3) > 0.44;
          const dot = r() < 0.28;
          const rr = rad * (r() < 0.1 ? 0.70 : 0.93);
          hexPath(cx, cy, rr);
          if (fill) {
            const idx = Math.floor(clamp(n1 * 0.8 + n2 * 0.2 + r() * 0.14, 0, 0.999) * tones.length);
            const colr = tones[idx];
            ctx.fillStyle = colr; ctx.fill();
            ctx.strokeStyle = rgba(p.bg, 0.34); ctx.lineWidth = Math.max(1.2, rad * 0.045); ctx.stroke();
            if (r() < 0.22) {
              ctx.beginPath(); ctx.arc(cx, cy, rad * 0.23, 0, Math.PI * 2);
              ctx.strokeStyle = rgba(luminance(colr) < 0.3 ? p.accent : (p.dark ? p.bg : p.ink), 0.6);
              ctx.lineWidth = Math.max(1.2, rad * 0.05); ctx.stroke();
            }
          } else {
            ctx.strokeStyle = rgba(p.dark ? accentLine : p.ink, 0.24); ctx.lineWidth = Math.max(1.2, rad * 0.038); ctx.stroke();
            if (dot) { ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, rad * 0.075), 0, Math.PI * 2); ctx.fillStyle = rgba(accentLine, 0.58); ctx.fill(); }
          }
        }
      }
    }
    ctx.restore();

    // 纸感颗粒：让大色面不显得像纯数字色块
    const grainRng = makeRng(seed ^ 0x13572468);
    const grain = Math.round(1600 * 1000 / 3900);
    for (let i = 0; i < grain; i++) {
      const x = grainRng() * 1600, y = grainRng() * 1000;
      ctx.fillStyle = rgba(p.ink, p.dark ? 0.035 + grainRng() * 0.035 : 0.022 + grainRng() * 0.028);
      const s = grainRng() < 0.82 ? 1 : 1.7;
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }

  Lab.register({
    id: 'tessera', n: 33,
    name: '织色 Tessera · 无限壁纸',
    repo: 'Tools & Automation',
    source: 'https://github.com/lianjingfan4-cloud/tools-and-automation/tree/main/tessera',
    short: '只用配方与种子，在画布上织出下一张壁纸。',
    lede: '原项目不存图片、只存配方：596 个图案与 16 套配色在设备上现算。这里把其中的 6 个图案与 6 套配色搬进 Canvas，允许你改种子、调疏密，再存一张 1920 × 1200 的 PNG。',
    hint: '选一套配色与图案，拖动「缩放」「密度」或改种子；点「随机种子」换一张，满意就「下载 PNG」。',
    mount: function (root) {
      const wrap = ce('div', 'lcr lcr-tess');
      wrap.innerHTML =
        '<div class="lcr-tess-top">' +
          '<div class="lcr-tess-id">' +
            '<p class="lcr-eyebrow">GENERATIVE WALLPAPER · 站内试验台</p>' +
            '<h3 class="lcr-tess-name" id="lcr-tess-name">—</h3>' +
            '<p class="lcr-tess-idmeta">种子 <b id="lcr-tess-seed-read">—</b> · 16:10 · 1600 × 1000 现算 · 命名沿用仓库 Namer 词库</p>' +
          '</div>' +
          '<div class="lcr-tess-actions">' +
            '<button class="lcr-btn" type="button" id="lcr-tess-random"><span class="lcr-btn-glyph" aria-hidden="true">✦</span>随机一张</button>' +
            '<button class="lcr-btn lcr-btn--solid" type="button" id="lcr-tess-download"><span class="lcr-btn-glyph" aria-hidden="true">↓</span>下载 PNG</button>' +
            '<button class="lcr-btn" type="button" id="lcr-tess-full" aria-pressed="false" hidden>全屏预览</button>' +
          '</div>' +
        '</div>' +
        '<div class="lcr-tess-main">' +
          '<aside class="lcr-tess-panel" aria-label="壁纸配方">' +
            '<div class="lcr-tess-group">' +
              '<p class="lcr-ctl-name" id="lcr-tess-palette-label">配色 · 取自 Presets.kt</p>' +
              '<div class="lcr-swatches" role="group" aria-labelledby="lcr-tess-palette-label" id="lcr-tess-palettes"></div>' +
            '</div>' +
            '<div class="lcr-tess-group">' +
              '<p class="lcr-ctl-name" id="lcr-tess-pattern-label">图案 · 取自 Patterns.kt</p>' +
              '<div class="lcr-patterns" role="group" aria-labelledby="lcr-tess-pattern-label" id="lcr-tess-patterns"></div>' +
            '</div>' +
            '<div class="lcr-tess-group lcr-tess-group--wide">' +
              '<div class="lcr-tess-sliders">' +
                '<div class="lcr-slider"><div class="lcr-slider-head"><label class="lcr-ctl-name" for="lcr-tess-scale">缩放 · SCALE</label><span class="lcr-slider-val" id="lcr-tess-scale-val">×1.00</span></div><input class="lcr-range" id="lcr-tess-scale" type="range" min="70" max="140" step="5" value="100"></div>' +
                '<div class="lcr-slider"><div class="lcr-slider-head"><label class="lcr-ctl-name" for="lcr-tess-density">密度 · DENSITY</label><span class="lcr-slider-val" id="lcr-tess-density-val">55%</span></div><input class="lcr-range" id="lcr-tess-density" type="range" min="20" max="100" step="5" value="55"></div>' +
              '</div>' +
            '</div>' +
            '<div class="lcr-tess-group lcr-tess-group--wide">' +
            '<label class="lcr-ctl-name" for="lcr-tess-seed">种子 · SEED</label>' +
              '<div class="lcr-seed-row"><input class="lcr-input" id="lcr-tess-seed" type="number" inputmode="numeric" min="1" max="999999" step="1" value="4217" aria-label="种子，1 到 999999"><button class="lcr-btn lcr-btn--sm" type="button" id="lcr-tess-dice"><span class="lcr-btn-glyph" aria-hidden="true">↻</span>随机种子</button></div>' +
            '</div>' +
          '</aside>' +
          '<div class="lcr-tess-stage">' +
            '<div class="lcr-art-frame" id="lcr-tess-frame"><canvas id="lcr-tess-canvas" width="1600" height="1000" role="img" aria-label="生成壁纸"></canvas></div>' +
            '<div class="lcr-art-meta"><span id="lcr-tess-meta-left">1600 × 1000 · 站内 Canvas</span><em id="lcr-tess-blurb"></em></div>' +
            '<p class="lcr-tess-toast" id="lcr-tess-toast" role="status" aria-live="polite"></p>' +
          '</div>' +
        '</div>' +
        '<p class="lcr-note"><strong>出处：</strong>6 套配色名与基准色来自仓库 <span class="lcr-code">Presets.kt</span> 的 OKLCH 预设（经 <span class="lcr-code">ColorMath.kt</span> 同款换算为 sRGB，未叠加仓库的种子抖动）；6 个图案名、家族与一句说明来自 <span class="lcr-code">Patterns.kt</span>；作品名沿用 <span class="lcr-code">Recipe.kt</span> 中 <span class="lcr-code">Namer</span> 的二字段词库。<strong>Canvas 算法是按这些配方重写的站内改编，不是原 Kotlin 引擎的逐笔移植；</strong>原仓库有 596 个图案 / 16 套配色，本页只展示 6 × 6 的试验组合。下载由当前 Canvas 现算，不经过任何外部图片或网络。</p>';
      root.appendChild(wrap);
      const $ = function (id) { return wrap.querySelector('#' + id); };
      const cv = $('lcr-tess-canvas');
      const nameEl = $('lcr-tess-name');
      const seedRead = $('lcr-tess-seed-read');
      const seedInput = $('lcr-tess-seed');
      const scaleInput = $('lcr-tess-scale');
      const densityInput = $('lcr-tess-density');
      const scaleVal = $('lcr-tess-scale-val');
      const densityVal = $('lcr-tess-density-val');
      const palettesEl = $('lcr-tess-palettes');
      const patternsEl = $('lcr-tess-patterns');
      const frame = $('lcr-tess-frame');
      const fullBtn = $('lcr-tess-full');
      const toastEl = $('lcr-tess-toast');
      const state = { pal: 4, pattern: 'topo', seed: 4217, scale: 1, density: 0.55 };
      let pendingRaf = 0;
      let toastTimer = 0;
      let fsTimer = 0;
      let disposed = false;

      TESS_PALETTES.forEach(function (p, idx) {
        const b = ce('button', 'lcr-swatch');
        b.type = 'button';
        b.dataset.pal = String(idx);
        b.setAttribute('aria-pressed', String(idx === state.pal));
        b.setAttribute('aria-label', '配色：' + p.label);
        const dots = ce('span', 'lcr-swatch-dots');
        dots.setAttribute('aria-hidden', 'true');
        [p.bg, p.primary, p.accent].forEach(function (c) { const i = ce('i', ''); i.style.backgroundColor = c; dots.appendChild(i); });
        const nm = ce('span', 'lcr-swatch-name', p.label);
        b.appendChild(dots); b.appendChild(nm);
        palettesEl.appendChild(b);
      });
      TESS_PATTERNS.forEach(function (p) {
        const b = ce('button', 'lcr-pattern');
        b.type = 'button';
        b.dataset.pat = p.id;
        b.setAttribute('aria-pressed', String(p.id === state.pattern));
        b.setAttribute('aria-label', '图案：' + p.name + '，' + p.family + '。' + p.blurb);
        b.appendChild(ce('span', '', p.name));
        b.appendChild(ce('small', '', p.family));
        patternsEl.appendChild(b);
      });

      function toast(msg) {
        toastEl.textContent = msg || '';
        if (toastTimer) clearTimeout(toastTimer);
        if (msg) toastTimer = window.setTimeout(function () { if (!disposed) toastEl.textContent = ''; }, 3600);
      }

      function syncControls() {
        palettesEl.querySelectorAll('button[data-pal]').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.pal) === state.pal)); });
        patternsEl.querySelectorAll('button[data-pat]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pat === state.pattern)); });
        if (document.activeElement !== seedInput) seedInput.value = String(state.seed);
        scaleInput.value = String(Math.round(state.scale * 100));
        densityInput.value = String(Math.round(state.density * 100));
        scaleVal.textContent = '×' + state.scale.toFixed(2);
        densityVal.textContent = Math.round(state.density * 100) + '%';
      }

      function render() {
        const p = TESS_PALETTES[state.pal];
        const pat = TESS_PATTERNS.find(function (x) { return x.id === state.pattern; }) || TESS_PATTERNS[0];
        drawTessera(cv, 1600, 1000, state);
        const nm = tessName(state.seed);
        nameEl.textContent = nm;
        seedRead.textContent = String(state.seed);
        $('lcr-tess-meta-left').textContent = '1600 × 1000 · ' + p.label + ' / ' + pat.name + ' · ' + p.id;
        $('lcr-tess-blurb').textContent = '「' + pat.blurb + '」';
        cv.setAttribute('aria-label', '生成的壁纸：' + nm + '，配色' + p.label + '，图案' + pat.name + '，种子 ' + state.seed);
        syncControls();
      }

      function scheduleRender() {
        if (pendingRaf) return;
        pendingRaf = window.requestAnimationFrame(function () { pendingRaf = 0; if (!disposed) render(); });
      }

      function normalizeSeed(v, fallback) {
        const n = parseInt(v, 10);
        if (!isFinite(n)) return fallback;
        return clamp(n, 1, 999999);
      }
      function randomSeed() { return 1 + Math.floor(Math.random() * 999999); }

      palettesEl.addEventListener('click', function (ev) {
        const b = ev.target.closest('button[data-pal]');
        if (!b) return;
        state.pal = Number(b.dataset.pal);
        render();
      });
      patternsEl.addEventListener('click', function (ev) {
        const b = ev.target.closest('button[data-pat]');
        if (!b) return;
        state.pattern = b.dataset.pat;
        render();
      });
      scaleInput.addEventListener('input', function () {
        state.scale = clamp(Number(scaleInput.value) / 100, 0.7, 1.4);
        scaleVal.textContent = '×' + state.scale.toFixed(2);
        scheduleRender();
      });
      densityInput.addEventListener('input', function () {
        state.density = clamp(Number(densityInput.value) / 100, 0.2, 1);
        densityVal.textContent = Math.round(state.density * 100) + '%';
        scheduleRender();
      });
      seedInput.addEventListener('input', function () {
        const n = parseInt(seedInput.value, 10);
        if (!isFinite(n) || n < 1 || n > 999999) return;
        state.seed = n;
        scheduleRender();
      });
      seedInput.addEventListener('blur', function () {
        state.seed = normalizeSeed(seedInput.value, state.seed);
        seedInput.value = String(state.seed);
        render();
      });
      seedInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); state.seed = normalizeSeed(seedInput.value, state.seed); seedInput.value = String(state.seed); render(); seedInput.blur(); }
      });
      $('lcr-tess-dice').addEventListener('click', function () {
        let s = randomSeed();
        for (let i = 0; i < 8 && s === state.seed; i++) s = randomSeed();
        state.seed = s; seedInput.value = String(s);
        render();
      });
      $('lcr-tess-random').addEventListener('click', function () {
        let pal = state.pal, pat = state.pattern, s = state.seed;
        for (let i = 0; i < 12; i++) {
          pal = Math.floor(Math.random() * TESS_PALETTES.length);
          pat = TESS_PATTERNS[Math.floor(Math.random() * TESS_PATTERNS.length)].id;
          s = randomSeed();
          if (pal !== state.pal || pat !== state.pattern) break;
        }
        state.pal = pal; state.pattern = pat; state.seed = s;
        seedInput.value = String(s);
        render();
        toast('换了一张：' + TESS_PALETTES[pal].label + ' / ' + (TESS_PATTERNS.find(function (x) { return x.id === pat; }) || {}).name);
      });

      // 导出：离屏 1920 × 1200，同一套种子与配方；toDataURL('image/png')，无外部资源
      $('lcr-tess-download').addEventListener('click', function () {
        try {
          const out = document.createElement('canvas');
          out.width = 1920; out.height = 1200;
          drawTessera(out, 1920, 1200, state);
          const url = out.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = url;
          a.download = 'tessera-' + state.pattern + '-' + state.seed + '.png';
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          a.remove();
          toast('PNG 已生成：1920 × 1200 · ' + TESS_PALETTES[state.pal].label + ' / ' + state.pattern + ' / seed ' + state.seed);
        } catch (err) {
          toast('导出失败：' + (err && err.message ? err.message : err) + '。可以直接截取当前画布。');
        }
      });

      // 全屏预览（原生 Fullscreen API；不支持时按钮不出现）
      const canFs = !!(document.fullscreenEnabled && frame.requestFullscreen);
      function onFsChange() {
        const on = document.fullscreenElement === frame;
        if (on && fsTimer) { clearTimeout(fsTimer); fsTimer = 0; }
        fullBtn.textContent = on ? '退出全屏' : '全屏预览';
        fullBtn.setAttribute('aria-pressed', String(on));
      }
      function fsBlocked() {
        if (fsTimer) { clearTimeout(fsTimer); fsTimer = 0; }
        if (!disposed) toast('当前环境不能进入全屏，可以直接下载 PNG。');
      }
      if (canFs) {
        fullBtn.hidden = false;
        fullBtn.addEventListener('click', function () {
          if (document.fullscreenElement === frame) {
            try { const p = document.exitFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (_) {}
          } else {
            if (fsTimer) clearTimeout(fsTimer);
            // 有的内嵌环境 / 无头浏览器既不进全屏也不 reject：给一个温和的兜底提示
            fsTimer = window.setTimeout(function () {
              fsTimer = 0;
              if (!disposed && document.fullscreenElement !== frame) toast('当前环境不能进入全屏，可以直接下载 PNG。');
            }, 700);
            try {
              const p = frame.requestFullscreen();
              if (p && typeof p.then === 'function') {
                p.then(function () {
                  if (fsTimer) { clearTimeout(fsTimer); fsTimer = 0; }
                }, fsBlocked);
              }
            } catch (_) { fsBlocked(); }
          }
        });
        document.addEventListener('fullscreenchange', onFsChange);
      }

      render();
      return {
        stop: function () {
          disposed = true;
          if (pendingRaf) { cancelAnimationFrame(pendingRaf); pendingRaf = 0; }
          if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
          if (fsTimer) { clearTimeout(fsTimer); fsTimer = 0; }
          document.removeEventListener('fullscreenchange', onFsChange);
          try {
            if (document.fullscreenElement === frame) {
              const p = document.exitFullscreen();
              if (p && p.catch) p.catch(function () {});
            }
          } catch (_) {}
        }
      };
    }
  });
})();
