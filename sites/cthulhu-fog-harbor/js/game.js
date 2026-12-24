/* ============================================================
   雾港低语 · Whispers of Mist Harbor
   克苏鲁风格冒险解谜 —— 单文件离线引擎（SVG + WebAudio 全程序化）
   玩法：点选场景热点 / 背包道具 / 五道谜题 / 理智值 / 三结局 / 存档 / 提示
   ============================================================ */
(function () {
  "use strict";

  /* ================= 小工具 ================= */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const byId = (id) => document.getElementById(id);

  /* ================= 全局状态 ================= */
  const S = { room: "pier", sanity: 100, inv: [], qty: {}, flags: {}, seenOnce: {}, chapter: 1 };
  const SAVE_KEY = "whispers_harbor_save_v1";

  const ITEMS = {
    matches:   { name: "火柴",       glyph: "🕯", desc: "受潮仍能擦燃的半盒红头火柴。烛台需要它。" },
    holywater: { name: "圣水",       glyph: "⚗️", desc: "圣坛下取出的银瓶圣水，微微发凉。或许能净化石雕。" },
    nail:      { name: "银钉",       glyph: "🥈", desc: "沉睡于礼拜堂长椅夹层里的银钉，色泽不锈，永远冰凉。" },
    sedative:  { name: "镇静剂",     glyph: "💊", desc: "大夫的老处方，深眠与安稳。使用后恢复 25 点理智。", use: true },
    stone:     { name: "星石",       glyph: "🌠", desc: "壁龛碎石间拾得的墨色星石，握在掌心温热，表面有细若蛛丝的纹路。" },
    scroll:    { name: "死灵残页",   glyph: "📜", desc: "残页上的文字不属于任何人类语言。读它的人，会听见潮声变近。" },
  };

  function hasItem(id) { return S.inv.indexOf(id) >= 0; }
  function give(id) {
    if (hasItem(id)) { return; }
    S.inv.push(id);
    S.qty[id] = ITEMS[id].use ? 2 : 1;
    nar('你获得了 <span class="loot">' + ITEMS[id].name + "</span>。");
  }
  function take(id) { const i = S.inv.indexOf(id); if (i >= 0) S.inv.splice(i, 1); }
  function flag(k, v) { S.flags[k] = v === undefined ? true : v; }

  /* ================= 理智 ================= */
  function sanity(delta, reason) {
    S.sanity = Math.max(0, Math.min(100, S.sanity + delta));
    updateHud();
    if (reason) nar('<span class="cam">（' + reason + "）</span>");
    if (S.sanity <= 0) setTimeout(() => showEnding("sacrifice", ""), 900);
  }

  /* ================= 音效（WebAudio 程序化） ================= */
  const Snd = {
    ctx: null, master: null, hbTimer: null,
    ensure() {
      if (Snd.ctx) return;
      try {
        Snd.ctx = new (window.AudioContext || window.webkitAudioContext)();
        Snd.master = Snd.ctx.createGain(); Snd.master.gain.value = 0.8; Snd.master.connect(Snd.ctx.destination);
      } catch (e) { /* 无声降级 */ }
    },
    startAmbient() {
      if (!Snd.ctx || Snd._ambient) return;
      const ctx = Snd.ctx, g = ctx.createGain();
      g.gain.value = 0.045; g.connect(Snd.master);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 220; lp.connect(g);
      const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 54;
      const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = 57.5;
      o1.connect(lp); o2.connect(lp); o1.start(); o2.start();
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lg = ctx.createGain(); lg.gain.value = 0.02; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      Snd._ambient = true;
      setInterval(() => { if (Math.random() < 0.35) Snd.whale(); }, 16000);
    },
    whale() {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(98, t);
      o.frequency.exponentialRampToValueAtTime(64, t + 3.2);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.05, t + 0.8);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
      o.connect(gn); gn.connect(Snd.master); o.start(t); o.stop(t + 4.6);
    },
    tick() {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      const b = ctx.createBuffer(1, 120, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < 120; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / 120, 2);
      const src = ctx.createBufferSource(); src.buffer = b;
      const gn = ctx.createGain(); gn.gain.value = 0.03; src.connect(gn); gn.connect(Snd.master); src.start(t);
    },
    chime() {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      [660, 880, 1320].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.09 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.9);
        o.connect(g); g.connect(Snd.master); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 1);
      });
    },
    sting() {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(36, t + 1.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      o.connect(g); g.connect(Snd.master); o.start(t); o.stop(t + 1.6);
    },
    startHeartbeat() {
      if (Snd.hbTimer) return;
      const beat = () => {
        if (S.sanity >= 35 || !Snd.ctx) return;
        const ctx = Snd.ctx, t = ctx.currentTime;
        [0, 0.28].forEach((off) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "sine"; o.frequency.setValueAtTime(52, t + off);
          o.frequency.exponentialRampToValueAtTime(38, t + off + 0.12);
          g.gain.setValueAtTime(0.0001, t + off); g.gain.exponentialRampToValueAtTime(0.18, t + off + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.16);
          o.connect(g); g.connect(Snd.master); o.start(t + off); o.stop(t + off + 0.2);
        });
      };
      beat();
      Snd.hbTimer = setInterval(beat, 2600);
    },
  };

  /* ================= 文字（行级淡入 + 打字机节拍音） ================= */
  const NARRATION = byId("narration");
  let typeBusy = false;
  function nar(html) {
    const show = document.createElement("div");
    show.className = "n-line";
    show.innerHTML = html;
    NARRATION.appendChild(show);
    NARRATION.scrollTop = NARRATION.scrollHeight;
    if (Math.random() < 0.6) Snd.tick();
  }

  /* ================= 场景 SVG（程序化美术） ================= */
  const PAL = { sky1: "#0a1020", sky2: "#131b2e", sea: "#0e2733", sea2: "#16554e", moon: "#dbe4c8", gold: "#c9a25a" };

  function svgWrap(inner, viewBox) {
    return '<svg viewBox="' + (viewBox || "0 0 900 520") + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax slice">' + inner + "</svg>";
  }
  function fogBlobs(n) {
    let s = '<defs><filter id="fblur"><feGaussianBlur stdDeviation="14"/></filter></defs>';
    for (let i = 0; i < n; i++) {
      const x = (i * 137 + 60) % 900, y = 380 + ((i * 71) % 110), r = 150 + (i % 3) * 55;
      s += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="38" fill="#bcc8be" opacity="0.045" filter="url(#fblur)"><animate attributeName="cx" values="' + x + ";" + (x + 60) + ";" + x + '" dur="' + (22 + i * 3) + 's" repeatCount="indefinite"/></ellipse>';
    }
    return s;
  }
  function tentacles(x, y, scale, color, anim) {
    let s = "";
    const n = 6;
    for (let i = 0; i < n; i++) {
      const h = 46 + (i % 3) * 26;
      const x0 = x + i * 7 - 20;
      const d = "M" + x0 + " " + y + " C " + (x0 - 18) + " " + (y - h * 0.6) + " " + (x0 + 26) + " " + (y - h) + " " + (x0 + 10) + " " + (y - h * 0.75);
      const d2 = "M" + x0 + " " + y + " C " + (x0 - 12) + " " + (y - h * 0.66) + " " + (x0 + 30) + " " + (y - h * 0.9) + " " + (x0 + 10) + " " + (y - h * 0.8);
      s += '<path d="' + d + '" stroke="' + color + '" stroke-width="' + 5 * scale + '" fill="none" stroke-linecap="round" opacity="0.8"' +
        (anim ? '><animate attributeName="d" values="' + d + ";" + d2 + ";" + d + '" dur="' + (3 + i * 0.7) + 's" repeatCount="indefinite"/' : "") + '></path>';
    }
    return s;
  }
  function eyeSVG(x, y, r, color) {
    return '<g transform="translate(' + x + "," + y + ')"><ellipse rx="' + r * 1.5 + '" ry="' + r + '" fill="#0b0f12" stroke="' + color + '" stroke-width="2"/>' +
      '<circle r="' + r * 0.55 + '" fill="' + color + '"><animate attributeName="r" values="' + r * 0.5 + ";" + r * 0.62 + ";" + r * 0.5 + '" dur="4.2s" repeatCount="indefinite"/></circle>' +
      '<circle r="' + r * 0.2 + '" fill="#000"/></g>';
  }
  function moon(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + PAL.moon + '" opacity="0.85"/>' +
      '<circle cx="' + (x - r * 0.35) + '" cy="' + (y + r * 0.25) + '" r="' + r * 0.28 + '" fill="#aab394" opacity="0.5"/>';
  }
  function seaLine() {
    let s = '<path d="M0 430 Q 150 415 300 430 T 600 430 T 900 430 V520 H0 Z" fill="' + PAL.sea + '"/>';
    s += '<path d="M0 456 Q 220 444 450 456 T 900 456" stroke="' + PAL.sea2 + '" stroke-width="2" fill="none" opacity="0.7"><animate attributeName="d" values="M0 456 Q 220 444 450 456 T 900 456;M0 456 Q 220 468 450 456 T 900 456;M0 456 Q 220 444 450 456 T 900 456" dur="8s" repeatCount="indefinite"/></path>';
    return s;
  }
  function sky() {
    return '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + PAL.sky1 + '"/><stop offset="1" stop-color="' + PAL.sky2 + '"/></linearGradient></defs>' +
      '<rect width="900" height="520" fill="url(#sky)"/>';
  }

  function artPier() {
    return svgWrap(sky() + moon(710, 110, 46) + seaLine() +
      '<rect x="40" y="330" width="180" height="120" fill="#0d0f14"/>' +
      '<g fill="#131820"><rect x="52" y="344" width="30" height="34"/><rect x="96" y="344" width="30" height="34"/><rect x="140" y="344" width="30" height="34"/><rect x="52" y="392" width="30" height="34"/><rect x="140" y="392" width="30" height="34"/></g>' +
      '<rect x="120" y="292" width="26" height="48" fill="#2b2f26"/><rect x="112" y="284" width="42" height="12" fill="#3a3f34"/>' +
      '<circle cx="133" cy="278" r="5" fill="#c9a25a"><animate attributeName="opacity" values="0.9;0.2;0.9" dur="2.6s" repeatCount="indefinite"/></circle>' +
      '<path d="M330 520 C 340 470 310 440 350 400" stroke="#5a4a2f" fill="none" opacity="0.7"/>' +
      '<path d="M360 520 C 355 462 330 440 372 402" stroke="#5a4a2f" fill="none" opacity="0.7"/>' +
      tentacles(830, 470, 1.1, "#2a5a4c", true) + fogBlobs(5));
  }
  function artLighthouse() {
    const tower = '<g>' +
      '<path d="M430 160 L 480 160 L 500 500 L 410 500 Z" fill="#1b2026"/>' +
      '<path d="M424 196 L 455 150 L 486 196 Z" fill="#141a22"/>' +
      '<circle cx="455" cy="224" r="16" fill="#f4e6b8"><animate attributeName="r" values="16;19;16" dur="3.4s" repeatCount="indefinite"/></circle>' +
      '<circle cx="455" cy="224" r="34" fill="#f4e6b8" opacity="0.14"><animate attributeName="r" values="34;46;34" dur="3.4s" repeatCount="indefinite"/></circle>' +
      '<rect x="444" y="286" width="22" height="130" rx="11" fill="#0b0e12"/>' +
      '<path d="M448 296 h14 M448 326 h14 M448 356 h14 M448 386 h14" stroke="#c9a25a" stroke-width="2" opacity="0.7"/>' +
      "</g>";
    return svgWrap(sky() + moon(150, 96, 40) + seaLine() + tower +
      tentacles(620, 470, 1.3, "#2a5a4c", true) +
      '<text x="455" y="64" text-anchor="middle" fill="' + PAL.gold + '" font-size="26" font-family="serif" letter-spacing="8">灯 塔</text>' +
      fogBlobs(6));
  }
  function artChurch() {
    const glass = (x, c) => '<g transform="translate(' + x + ',210)"><path d="M0 0 L30 -60 L60 0 Z" fill="' + c + '" opacity="0.5"/>' +
      '<circle cx="30" cy="-8" r="9" fill="' + c + '" opacity="0.9"/><circle cx="30" cy="-8" r="2.5" fill="#fff" opacity="0.8"/></g>';
    return svgWrap(sky() + moon(760, 90, 38) +
      '<path d="M200 520 L 200 250 Q 450 130 700 250 L 700 520 Z" fill="#12161d"/>' +
      '<path d="M210 520 L210 256 Q 450 142 690 256 L690 520" fill="none" stroke="#2e342c" stroke-width="3"/>' +
      '<path d="M420 190 L 450 120 L 480 190 Z" fill="#0d0f14"/><circle cx="450" cy="112" r="6" fill="#b04a4a"/>' +
      glass(360, "#7a5a20") + glass(450, "#2a6a5a") + glass(540, "#5a4a7a") +
      '<rect x="392" y="330" width="116" height="60" rx="24" fill="#0b0e12"/>' +
      '<circle cx="418" cy="360" r="4" fill="#c9a25a"/><circle cx="450" cy="360" r="4" fill="#c9a25a"/><circle cx="482" cy="360" r="4" fill="#c9a25a"/>' +
      '<text x="450" y="92" text-anchor="middle" fill="' + PAL.gold + '" font-size="26" font-family="serif" letter-spacing="8">圣墓教堂</text>' +
      fogBlobs(5));
  }
  function artClinic() {
    return svgWrap(sky() + moon(120, 100, 36) +
      '<rect x="230" y="190" width="440" height="300" fill="#14181f"/>' +
      '<path d="M330 190 L 330 160 L 570 160 L 570 190 Z" fill="#1d232b"/>' +
      '<text x="450" y="205" text-anchor="middle" fill="#4a5a50" font-size="36" font-family="serif">✚</text>' +
      '<rect x="290" y="270" width="90" height="120" fill="#0d1015"/>' +
      '<rect x="520" y="270" width="90" height="120" fill="#0d1015"/>' +
      '<rect x="380" y="320" width="140" height="70" fill="#0d1015"/>' +
      '<text x="450" y="112" text-anchor="middle" fill="' + PAL.gold + '" font-size="26" font-family="serif" letter-spacing="8">旧 诊 所</text>' +
      fogBlobs(4));
  }
  function artLibrary() {
    const shelf = (x, y, w, h) => '<g fill="#0d0f14" stroke="#262c24">' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>' +
      '<line x1="' + x + '" y1="' + (y + h / 3) + '" x2="' + (x + w) + '" y2="' + (y + h / 3) + '" stroke="#262c24"/>' +
      '<line x1="' + x + '" y1="' + (y + (2 * h) / 3) + '" x2="' + (x + w) + '" y2="' + (y + (2 * h) / 3) + '" stroke="#262c24"/></g>';
    return svgWrap(sky() + moon(730, 100, 40) +
      '<rect x="80" y="180" width="740" height="340" fill="#11141a"/>' +
      shelf(120, 220, 620, 60) + shelf(120, 300, 620, 60) + shelf(120, 380, 620, 60) +
      '<rect x="150" y="228" width="10" height="44" fill="#3a4238"/><rect x="168" y="234" width="8" height="38" fill="#4a3a2a"/><rect x="184" y="226" width="12" height="46" fill="#2a3a4a"/>' +
      '<rect x="420" y="308" width="12" height="44" fill="#3a4a3a"/><rect x="440" y="314" width="9" height="38" fill="#5a2a2a"/><rect x="456" y="306" width="13" height="46" fill="#2a4a5a"/>' +
      '<rect x="600" y="388" width="11" height="44" fill="#4a3a2a"/><rect x="620" y="394" width="9" height="38" fill="#3a4238"/>' +
      '<text x="450" y="120" text-anchor="middle" fill="' + PAL.gold + '" font-size="26" font-family="serif" letter-spacing="8">残卷图书馆</text>' +
      fogBlobs(4));
  }
  function artCave() {
    const stal = (x, y, h) => '<path d="M' + x + " " + y + " L " + (x - 16) + " " + (y + h) + " L " + (x + 16) + " " + (y + h) + ' Z" fill="#0c0f12"/>';
    return svgWrap(
      '<defs><radialGradient id="glow" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#16ecff" stop-opacity="0.10"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="900" height="520" fill="#05070c"/>' +
      '<rect width="900" height="520" fill="url(#glow)"/>' +
      stal(60, 180, 240) + stal(180, 160, 300) + stal(320, 150, 260) + stal(640, 150, 270) + stal(780, 170, 230) + stal(850, 180, 260) +
      '<path d="M330 300 Q 450 340 570 300 L 570 520 L 330 520 Z" fill="#0a0c10"/>' +
      '<ellipse cx="450" cy="452" rx="230" ry="40" fill="#10262a"/>' +
      '<g transform="translate(450,428)"><path d="M-150 40 C -140 10 -80 -20 0 -30 C 80 -20 140 10 150 40" fill="#0d1316" stroke="#1b2e2a" stroke-width="2"/>' +
      '<path d="M-90 18 Q -70 30 -50 18 M -20 22 Q 0 36 22 22 M 60 18 Q 80 30 96 16" stroke="#20504a" stroke-width="3" fill="none" opacity="0.8"/></g>' +
      eyeSVG(450, 400, 34, "#16ecff") +
      '<text x="450" y="70" text-anchor="middle" fill="#16ecff" font-size="24" font-family="serif" letter-spacing="10" opacity="0.8">海崖洞窟</text>' +
      tentacles(120, 500, 1.5, "#1b3a34", true) + tentacles(790, 502, 1.4, "#1b3a34", true));
  }

  /* ================= 谜题弹层 ================= */
  const OV = {
    wrap: "position:fixed;inset:0;background:rgba(3,4,8,.86);display:flex;align-items:center;justify-content:center;z-index:80",
    box: "background:#0c0d16;border:1px solid rgba(201,162,90,.4);padding:26px 34px;max-width:640px;width:92%;text-align:center;box-shadow:0 0 60px #000",
    h2: "color:#c9a25a;letter-spacing:6px;font-weight:500;margin-bottom:8px;font-size:20px",
    p: "color:#7e8577;font-size:14px;line-height:1.8;margin:8px 0 14px",
    row: "display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:12px 0",
    slot: "width:64px;height:64px;border:1px solid #2f362f;background:#0a0b0f;color:#cfd3c8;font-size:26px;display:flex;align-items:center;justify-content:center;border-radius:6px",
    pick: "padding:8px 16px;border:1px solid #2f362f;background:rgba(255,255,255,.03);color:#b9c0b2;font-size:16px;font-family:serif",
    done: "padding:9px 24px;border:1px solid #8a6f3c;color:#c9a25a;background:transparent;font-size:15px;letter-spacing:3px;font-family:serif",
    hint: "color:#5f6a63;font-size:13px;margin-top:12px;line-height:1.7",
  };
  function mk(text, style) { const d = document.createElement("div"); d.textContent = text; d.style.cssText = style; return d; }
  function mkBtn(text, style, fn) {
    const b = document.createElement("button");
    b.textContent = text; b.style.cssText = style;
    b.onclick = () => { b.blur(); fn(); };
    return b;
  }
  function popup(innerHtml, onClose) {
    const wrap = document.createElement("div");
    wrap.style.cssText = OV.wrap;
    const box = document.createElement("div");
    box.style.cssText = OV.box;
    box.appendChild(innerHtml);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    return { wrap, close: () => { wrap.remove(); if (onClose) onClose(); } };
  }

  const LAMP_SYMBOLS = [
    { id: "anchor", g: "⚓", n: "锚" }, { id: "shell", g: "🐚", n: "海螺" }, { id: "star", g: "✦", n: "星" },
    { id: "octopus", g: "🌊", n: "海潮" }, { id: "eye", g: "👁", n: "眼" }, { id: "serpent", g: "🐍", n: "蛇" },
  ];
  const LAMP_SOLUTION = ["anchor", "shell", "star", "eye"];

  function lampPuzzle(onSolved) {
    const picked = [];
    const box = document.createElement("div");
    box.appendChild(mk("灯塔门 · 灯语转盘", OV.h2));
    box.appendChild(mk("四个符槽，六枚镇纸符石。门楣刻诗暗指的顺序——「鱼人先收锚；潮声既起，海螺作响；星升雾散；独眼西睁。」", OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      for (let i = 0; i < 4; i++) {
        const s = document.createElement("div"); s.style.cssText = OV.slot;
        const sym = picked[i] ? LAMP_SYMBOLS.find((x) => x.id === picked[i]) : null;
        s.textContent = sym ? sym.g : "·";
        if (sym) s.style.color = "#d9b96c";
        row.appendChild(s);
      }
    };
    render();
    const pickRow = document.createElement("div"); pickRow.style.cssText = OV.row;
    LAMP_SYMBOLS.forEach((sym) => {
      pickRow.appendChild(mkBtn(sym.g + " " + sym.n, OV.pick, () => { if (picked.length < 4) { picked.push(sym.id); render(); } }));
    });
    box.appendChild(row); box.appendChild(pickRow);
    box.appendChild(mkBtn("清除", OV.pick, () => { picked.length = 0; render(); }));
    box.appendChild(mkBtn("转动灯盘", OV.done, () => {
      if (picked.join("") === LAMP_SOLUTION.join("")) {
        Snd.chime(); ui.close();
        nar('<span class="mark">灯盘咔嗒咬合，机括回响——门开了。</span>');
        onSolved();
      } else {
        Snd.sting(); picked.length = 0; render();
        sanity(-5, "灯盘吞下了错误的符号，阁楼深处传来笑声");
      }
    }));
    const ui = popup(box, null);
  }

  const CANDLE_ORDER = ["sun", "star", "eye", "fish"];
  const CANDLES = { sun: "东窗 · 日", star: "西窗 · 星", eye: "北窗 · 眼", fish: "南窗 · 鱼" };
  function candlePuzzle(onSolved) {
    const lit = [];
    const box = document.createElement("div");
    box.appendChild(mk("圣坛 · 四烛仪式", OV.h2));
    box.appendChild(mk("东、西、南、北四座烛台。祈祷书说，点燃的顺序自有其理；错一步，烛火尽灭。", OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const setLit = () => {
      row.innerHTML = "";
      ["sun", "star", "eye", "fish"].forEach((k) => {
        row.appendChild(mkBtn((lit.indexOf(k) >= 0 ? "🕯" : "○") + " " + CANDLES[k], OV.pick, () => {
          lit.push(k);
          if (lit.length === 4) {
            if (lit.join("") === CANDLE_ORDER.join("")) {
              Snd.chime(); ui.close();
              nar('<span class="mark">四簇烛火齐亮，圣坛后的暗格应声弹开。</span>');
              onSolved();
            } else {
              Snd.sting(); lit.length = 0;
              sanity(-5, "烛火依次熄灭，黑暗里似乎有什么在数你的心跳");
            }
          }
          setLit();
        }));
      });
    };
    setLit();
    box.appendChild(row);
    box.appendChild(mk("提示：祈祷书——「日之初升，为先；星之陨落，为次；独眼之合，为三；鱼群之归，为末。」", OV.hint));
    const ui = popup(box, null);
  }

  function clinicPuzzle(onSolved) {
    const state = [];
    const box = document.createElement("div");
    box.appendChild(mk("药柜 · 转盘锁", OV.h2));
    box.appendChild(mk("三位数字。答案就藏在诊所相框与病历里。", OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      for (let i = 0; i < 3; i++) {
        const s = document.createElement("div"); s.style.cssText = OV.slot;
        s.textContent = state[i] !== undefined ? state[i] : "·";
        row.appendChild(s);
      }
    };
    render();
    const pickRow = document.createElement("div"); pickRow.style.cssText = OV.row;
    for (let d = 0; d <= 9; d++) {
      pickRow.appendChild(mkBtn(String(d), OV.pick, () => { if (state.length < 3) { state.push(String(d)); render(); } }));
    }
    box.appendChild(row); box.appendChild(pickRow);
    box.appendChild(mkBtn("清零", OV.pick, () => { state.length = 0; render(); }));
    box.appendChild(mkBtn("转开药柜", OV.done, () => {
      if (state.join("") === "307") {
        Snd.chime(); ui.close();
        nar('<span class="mark">柜锁轻响——弹出的药瓶上贴着老处方。</span>');
        onSolved();
      } else {
        Snd.sting(); state.length = 0; render();
        sanity(-3, "锁没有动，诊所的钟嘀嗒得格外响");
      }
    }));
    box.appendChild(mk("提示：相框背面——「她走的那天，钟停在三时零七分——三月七日。」", OV.hint));
    const ui = popup(box, null);
  }

  const LIB_WORD = ["无", "名", "之", "海"];
  const LIB_CHARS = ["无", "名", "之", "海", "暗", "渊", "潮", "眼"];
  function libraryPuzzle(onSolved) {
    const state = [];
    const box = document.createElement("div");
    box.appendChild(mk("禁书架 · 石匣字锁", OV.h2));
    box.appendChild(mk("一排会随水汽滑动的字符，需拼出藏书人留下的四个字。", OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      for (let i = 0; i < 4; i++) {
        const s = document.createElement("div"); s.style.cssText = OV.slot;
        s.textContent = state[i] !== undefined ? state[i] : "·";
        row.appendChild(s);
      }
    };
    render();
    const pickRow = document.createElement("div"); pickRow.style.cssText = OV.row;
    LIB_CHARS.forEach((c) => {
      pickRow.appendChild(mkBtn(c, OV.pick, () => { if (state.length < 4) { state.push(c); render(); } }));
    });
    box.appendChild(row); box.appendChild(pickRow);
    box.appendChild(mkBtn("清除", OV.pick, () => { state.length = 0; render(); }));
    box.appendChild(mkBtn("移开石匣", OV.done, () => {
      if (state.join("") === LIB_WORD.join("")) {
        Snd.chime(); ui.close();
        nar('<span class="mark">石匣滑开，一股陈年海腥味涌出。</span>');
        onSolved();
      } else {
        Snd.sting(); state.length = 0; render();
        sanity(-4, "字符哗啦归位，仿佛有谁摇了摇头");
      }
    }));
    box.appendChild(mk("提示：石碑铭文——「潮水退尽，唯有无名之海长存。」", OV.hint));
    const ui = popup(box, null);
  }

  const RITUAL = [
    { slot: "east", name: "东基座", carv: "鱼群", item: "holywater" },
    { slot: "west", name: "西基座", carv: "独眼", item: "nail" },
    { slot: "north", name: "北基座", carv: "坠星", item: "stone" },
  ];
  function ritualPuzzle(onSolved) {
    const placed = {};
    let selItem = null;
    const box = document.createElement("div");
    box.appendChild(mk("祭坛 · 三座圣位", OV.h2));
    box.appendChild(mk("三座基座，三件圣物。祷言说：东窗之鱼奉水，西窗之眼以钉镇之，北窗坠星安放其上。", OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      RITUAL.forEach((r) => {
        const done = placed[r.slot] === r.item;
        row.appendChild(mkBtn((done ? "✦" : "○") + " " + r.name + " · " + r.carv, OV.pick, () => {
          if (done) return;
          if (!selItem) { nar("请先在下方选择一件圣物。"); return; }
          if (selItem === r.item) {
            placed[r.slot] = selItem; selItem = null; Snd.tick(); render();
            if (RITUAL.every((x) => placed[x.slot] === x.item)) {
              Snd.chime(); ui.close();
              nar('<span class="mark">三件圣物各归其位——石座下的纹路逐一亮起，海潮声骤然退去。</span>');
              onSolved();
            }
          } else {
            Snd.sting(); RITUAL.forEach((x) => { placed[x.slot] = null; }); selItem = null;
            sanity(-20, "基座喷出黑色触须把你掀开——圣物滚落在地");
            render();
          }
        }));
      });
    };
    render();
    const itemRow = document.createElement("div"); itemRow.style.cssText = OV.row;
    RITUAL.forEach((r) => { if (hasItem(r.item)) itemRow.appendChild(mkBtn(ITEMS[r.item].name, OV.pick, () => { selItem = r.item; selP.textContent = "当前选中：" + ITEMS[r.item].name; })); });
    const selP = mk("当前选中：无", OV.hint);
    box.appendChild(row); box.appendChild(itemRow); box.appendChild(selP);
    const ui = popup(box, null);
  }

  /* ================= 场景内容 ================= */
  const rooms = {};

  rooms.pier = {
    name: "码头 · 夜幕",
    art: artPier,
    enter() {
      if (!S.seenOnce.pier) {
        S.seenOnce.pier = true;
        nar("黑水拍打着防波堤。雾里没有月亮，只有把海天照成一片灰的、若有若无的微光。");
        nar('你攥着那封信——<span class="gold">「恩斯特·卡本教授于灯塔失踪三日，望君速来，雾港镇。」</span>');
        nar("码头尽头，一个佝偻的老渔夫背对着你，正把一段淌着水的缆绳往船柱上缠。");
      }
    },
    hotspots() {
      const hs = [{ id: "talk", label: "与老渔夫交谈" }, { id: "view", label: "眺望海面" }];
      if (S.flags.relic_complete) hs.push({ id: "cave", label: "海崖小径（通往洞窟）" });
      return hs;
    },
    act(id) {
      if (id === "talk") {
        if (S.flags.pier_talked) { nar("老渔夫只是用浑浊的眼盯着灯塔方向，喃喃：“别去……那里的灯，不是人点的。”"); return; }
        flag("pier_talked");
        nar("渔夫没有回头，声音像从水底浮上来：“教授夜里登塔，塔顶亮了三回……”");
        nar('“第三回亮起时，我听见海里有东西应了他。跟唱诗一样——<span class="horror">“鱼人先收锚；潮声既起，海螺作响；星升雾散；独眼西睁。”</span>”');
        nar("他顿了顿：“灯塔的门吃不进钥匙，只吃得进那首诗。灯塔，也是。”");
      } else if (id === "view") {
        nar("雾贴着水面爬向灯塔。潮声，像某种巨大的生物呼吸的尾音。");
        sanity(-1, "你隐约觉得雾的深处有什么在注视你");
      } else if (id === "cave") {
        goto("cave");
      }
    },
  };

  rooms.lighthouse = {
    name: "灯塔前庭",
    art: artLighthouse,
    enter() {
      if (!S.seenOnce.lighthouse) {
        S.seenOnce.lighthouse = true;
        nar('灯塔的门是铜的，正中嵌着一面四槽灯盘。门楣刻着一行小字：<span class="gold">「以诗为匙。」</span>');
        if (S.flags.pier_talked) nar("你想起渔夫那句唱诗。潮声在塔基处低声应和。");
      }
    },
    hotspots() {
      const hs = [{ id: "door", label: "查看门前灯盘（谜题）" }, { id: "note", label: "读门缝里塞的一角纸" }];
      if (S.flags.lamp_open && !S.flags.lamp_up) hs.push({ id: "up", label: "登上旋梯" });
      return hs;
    },
    act(id) {
      if (id === "note") {
        if (!S.flags.lamp_note) {
          flag("lamp_note");
          nar('纸条上水渍泡得模糊，只剩一行：“诗在我手，灯在诗里。若你读到此句——<span class="mark">先收锚</span>。”');
        } else nar("纸条已经被你收好了。");
      } else if (id === "door") {
        if (S.flags.lamp_open) { nar("门已经开了。里面只有向下的黑暗，和向上的旋梯。"); return; }
        lampPuzzle(() => { flag("lamp_open"); });
      } else if (id === "up") {
        flag("lamp_up");
        nar('旋梯尽头是一间圆室。窗台上放着受潮的<span class="loot">火柴</span>，还有一本摊开的日志。');
        nar('<span class="gold">教授日志：</span>“潮汐与月相吻合。第三夜，海里有东西爬了上来……我把两样东西藏进了诊所与图书馆。若我回不来——请替我完成仪式，也请替我阻止它。”');
        give("matches");
      }
    },
  };

  rooms.church = {
    name: "圣墓教堂",
    art: artChurch,
    enter() {
      if (!S.seenOnce.church) {
        S.seenOnce.church = true;
        nar("祭坛被烛泪糊住。东、南、西、北四座烛台空着。彩窗上画着四景：<span class='mark'>东——日；南——鱼群；西——星；北——独眼。</span>");
        nar("一本翻开的祈祷书躺在读经台上，潮湿地卷着边。");
      }
    },
    hotspots() {
      return [{ id: "glass", label: "细看彩窗" }, { id: "book", label: "翻看祈祷书" }, { id: "candles", label: "点燃四座烛台（谜题）" }];
    },
    act(id) {
      if (id === "glass") {
        nar("东窗的日被海蚀得发灰；南窗的鱼群首尾相接绕教堂而游；西窗的星落在檐角；北窗的独眼——<span class='horror'>离远看，它像在看你。</span>");
        sanity(-2, "北窗的独眼似乎转了一下");
      } else if (id === "book") {
        if (S.flags.candle_done) { nar("祈祷书最后一页多出一行新墨：「日之初升，为先；星之陨落，为次；独眼之合，为三；鱼群之归，为末。」"); return; }
        nar('<span class="gold">祈祷书：</span>“四烛齐明，圣坛自开。记住烛的顺序——<span class="mark">日、星、眼、鱼</span>。一步错，烛火尽灭，黑暗会耐心地再等一夜。”');
      } else if (id === "candles") {
        if (!hasItem("matches")) { nar("烛台生着银灰的烛芯，但没有火。也许灯塔上能找到火柴。"); return; }
        if (S.flags.candle_done) { nar("四座烛台仍亮着。圣坛后的暗格开着。"); return; }
        candlePuzzle(() => {
          give("holywater"); give("nail");
          nar('<span class="mark">暗格里，你找到一瓶掌心大小的圣水，和一枚锈迹不染的银钉。</span>');
        });
      }
    },
  };

  rooms.clinic = {
    name: "旧诊所",
    art: artClinic,
    enter() {
      if (!S.seenOnce.clinic) {
        S.seenOnce.clinic = true;
        nar("诊所里坐着个戴眼镜的医生，正对着墙喃喃自语。墙上挂着一幅褪色的家庭合影。");
        nar("“教授走之前托我保管一个药方，和一个相框……”他忽然抬头看你，眼神清醒得可怕，“他说若有人来寻，就把相框翻给他看。”");
      }
    },
    hotspots() {
      return [{ id: "photo", label: "翻看相框背面" }, { id: "diary", label: "看桌上的病历簿" }, { id: "cabi", label: "药柜（谜题）" }];
    },
    act(id) {
      if (id === "photo") {
        nar('相框背面用铅笔写着：<span class="gold">「她走的那天，钟停在三时零七分——三月七日。」</span> 数字被反复描过：<span class="mark">三·零·七</span>。');
      } else if (id === "diary") {
        nar('<span class="gold">病历簿：</span>“患者教授：夜间幻听，自述‘听懂了海里的话’。建议……关窗。窗帘被他撕掉了。”');
        nar("病历经末页压着一张新闻剪报：「雾港镇八旬老妇三日失踪，警方疑其“随潮水散步”。」");
        sanity(-2, "剪报的墨迹让你想起北窗的那只眼");
      } else if (id === "cabi") {
        if (S.flags.cab_open) { nar("药柜的门开着，里面只剩一个空药瓶——老处方药，还剩两次的量。"); return; }
        clinicPuzzle(() => { flag("cab_open"); give("sedative"); });
      }
    },
  };

  rooms.library = {
    name: "残卷图书馆",
    art: artLibrary,
    enter() {
      if (!S.seenOnce.library) {
        S.seenOnce.library = true;
        nar("书架上的书很少能读出书名——封皮像是被潮水泡过。院子里的石碑立着，铭文只有一句。");
      }
    },
    hotspots() {
      return [{ id: "stone", label: "读石碑铭文" }, { id: "desk", label: "查看藏书桌（谜题）" }, { id: "niche", label: "检查壁龛碎石" }];
    },
    act(id) {
      if (id === "stone") {
        flag("stone_read");
        nar('<span class="gold">石碑：</span>“潮水退尽，唯有无名之海长存。” 落款——一道蜿蜒的、像海蛇又像波浪的签名。');
      } else if (id === "desk") {
        if (S.flags.lib_open) { nar("石匣已经移开。禁书架上那叠残页就躺在里面。"); return; }
        if (!S.flags.stone_read) { nar("藏书桌的抽屉锁着一排字符。抽屉边压着纸条：“谜底在院子里。”——去读石碑吧。"); return; }
        libraryPuzzle(() => { flag("lib_open"); });
      } else if (id === "niche") {
        if (S.flags.stone_got) { nar("壁龛空了，碎石间只剩一圈干燥的凹痕。"); return; }
        if (!S.flags.lib_open) { nar("壁龛碎石下露出一点墨色——却被什么压着。也许解开藏书桌的石匣后能腾出手。"); return; }
        flag("stone_got");
        give("stone");
        nar("你在碎石间拾起那块温热的墨色石头——<span class='loot'>星石</span>。");
      }
    },
  };

  rooms.cave = {
    name: "海崖洞窟",
    art: artCave,
    enter() {
      if (!S.seenOnce.cave) {
        S.seenOnce.cave = true;
        nar("潮声在这里变得具体——像心跳。洞窟中央的石座呈三角排列，北、东、西各刻一物：<span class='mark'>坠星、鱼群、独眼。</span>");
        nar("石座之后，一尊庞大的雕像半沉在积水里。你不敢看它的第一眼——<span class='horror'>因为你怕它也在看你。</span>");
        sanity(-10, "洞窟深处的低语灌进耳朵");
        sanity(-15, "那雕像，与你记忆中海沟的形状完全吻合");
      }
      if (!S.flags.relic_complete) nar("（祭坛似乎在等待：圣水归于东、银钉镇于西、星石安于北。）");
    },
    hotspots() {
      const hs = [{ id: "altar", label: "祭坛（谜题）" }];
      if (S.flags.ritual_done) hs.push({ id: "final", label: "面对潮水与雕像" });
      return hs;
    },
    act(id) {
      if (id === "altar") {
        if (S.flags.ritual_done) { nar("圣物各归其位。雕像前的潮水退开，露出一条通往海心的石道。"); return; }
        if (!(hasItem("holywater") && hasItem("nail") && hasItem("stone"))) {
          nar("基座空空如也。三件圣物尚未齐聚——圣水与银钉在教堂，星石在图书馆的壁龛里。");
          return;
        }
        ritualPuzzle(() => { flag("ritual_done"); });
      } else if (id === "final") {
        finalChoice();
      }
    },
  };

  /* ================= 最终抉择与结局 ================= */
  function finalChoice() {
    nar("潮水彻底退尽。石道尽头，那东西正缓缓升起——只有轮廓，没有细节，因为你的眼睛不敢聚焦。");
    nar("你听见它的低语，像一万条鱼在同时说话。它给了你三个选择。");
    const box = document.createElement("div");
    box.style.cssText = OV.box;
    box.appendChild(mk("最 终 的 选 择", OV.h2));
    box.appendChild(mk("雾散之后，你要做什么？", OV.p));
    box.appendChild(mkBtn("▣ 净化祭坛，趁潮水未合离开", OV.done, () => { ui.close(); showEnding("escape"); }));
    const opt2 = hasItem("scroll")
      ? mkBtn("◈ 展开死灵残页，念出声——「无名之海，收吾为灯」", OV.done, () => { ui.close(); showEnding("keeper"); })
      : mkBtn("◈ （需要死灵残页）——图书馆石匣里的那叠纸", OV.done, () => { ui.close(); nar("你手里没有残页。图书馆的石匣里，或许还藏着它。"); });
    box.appendChild(opt2);
    box.appendChild(mkBtn("◈ 跪下去，把头伏进水里", OV.done, () => { ui.close(); showEnding("sacrifice"); }));
    const wrap = document.createElement("div");
    wrap.style.cssText = OV.wrap;
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    const ui = { close: () => wrap.remove() };
  }

  const ENDINGS = {
    escape: {
      tag: "结 局 · 一", title: "雾中归途", tone: "tone-good",
      text: "你砸掉了祭坛上最后一块石座。潮水以不可思议的速度退去——像某种被惊扰的巨物缩回了深海。\n\n你逃出雾港镇，把教授的信与那叠残页一起埋进旧坟场。此后每年三月七日，你会给雾港镇寄一封没有字的信。\n\n有人告诉过你：深渊从不真正关闭，它只是在等。但今夜，灯塔的灯确实是暗的——你可当它是真的。",
    },
    keeper: {
      tag: "结 局 · 二", title: "守灯人", tone: "tone-night",
      text: "残页上的字在你口中化作潮水的声音。那东西没有升起——它在听。\n\n「无名之海，收吾为灯。」\n\n一夜之间，雾散了。你走出洞窟，爬上旋梯，坐进了灯塔的圆室。镜子里的你瞳孔变窄——像鱼的，像星石的。\n\n潮声从此与你同眠。你替镇子记住了潮汐，替深渊记住了时间。雾港镇的灯再也没有灭过。\n\n而镇民们提起你，只说：“守灯人脾气古怪，不见生人。夜里有雾的时候，他爱唱歌，唱海里的词。”",
    },
    sacrifice: {
      tag: "结 局 · 三", title: "献给海沟的先知", tone: "tone-bad",
      text: "你的额头触到了水。冰凉，咸，带着近乎温顺的接纳。\n\n低语不再是低语——它成了你的一部分。你想起自己其实从未来过雾港镇：你一直都在这里，在水底，在每一夜等待着的黑暗里。\n\n海面重新合拢。第二天，镇上的人说海崖的雾更浓了，有人夜里看见一个熟悉的身影站在礁石上——\n\n它朝灯塔挥了挥手。像回家的人。",
    },
  };
  function showEnding(key) {
    const e = ENDINGS[key];
    const scr = byId("ending");
    scr.className = "screen " + e.tone;
    byId("ending-tag").textContent = e.tag;
    byId("ending-title").textContent = e.title;
    byId("ending-text").textContent = e.text;
    byId("game").style.display = "none";
    scr.style.display = "flex";
    save();
  }

  /* ================= 地图 ================= */
  const MAP = [
    { id: "pier", x: 360, y: 240, label: "码头", links: ["lighthouse", "church", "clinic", "library"] },
    { id: "lighthouse", x: 540, y: 90, label: "灯塔" },
    { id: "church", x: 120, y: 90, label: "教堂" },
    { id: "clinic", x: 90, y: 360, label: "诊所" },
    { id: "library", x: 630, y: 330, label: "图书馆" },
    { id: "cave", x: 360, y: 430, label: "海崖洞窟", links: ["pier"] },
  ];
  function openMap() {
    const pop = byId("map-pop");
    const svg = byId("map-svg");
    let s = '<rect width="720" height="460" fill="#0a0b10"/>' +
      '<circle cx="360" cy="240" r="150" fill="none" stroke="#1c2a2a" stroke-dasharray="4 6"/>' +
      '<path d="M0 430 Q 180 410 360 430 T 720 430" stroke="#16333f" stroke-width="70" fill="none" opacity="0.5"/>' +
      '<path d="M360 240 C 500 180 560 130 590 100" stroke="#252b25" stroke-width="2" fill="none"/>' +
      '<path d="M360 240 C 220 170 170 130 130 100" stroke="#252b25" stroke-width="2" fill="none"/>' +
      '<path d="M360 240 C 240 320 180 350 120 380" stroke="#252b25" stroke-width="2" fill="none"/>' +
      '<path d="M360 240 C 480 320 580 350 660 380" stroke="#252b25" stroke-width="2" fill="none"/>' +
      '<path d="M360 240 C 360 330 360 380 360 440" stroke="#252b25" stroke-width="2" fill="none"/>';
    const cur = MAP.find((m) => m.id === S.room);
    MAP.forEach((n) => {
      const ax = 60 + n.x * 0.85, ay = 40 + n.y * 0.85;
      let reachable = n.id === "pier" || (!!cur.links && cur.links.includes(n.id));
      if (n.id === "cave") reachable = false; /* 洞窟走码头热点进入 */
      const active = S.room === n.id;
      s += "<g>" +
        '<circle cx="' + ax + '" cy="' + ay + '" r="' + (active ? 24 : 17) + '" fill="' + (active ? "#c9a25a" : reachable ? "#1d2b2b" : "#14161c") + '" stroke="' + (active ? "#e6d3a3" : reachable ? "#3f7d6a" : "#25282e") + '" stroke-width="2"' +
        (reachable && !active ? ' style="cursor:pointer" data-go="' + n.id + '"' : "") + ">" +
        (active ? '<animate attributeName="r" values="21;27;21" dur="1.6s" repeatCount="indefinite"/>' : "") +
        "</circle>" +
        '<text x="' + ax + '" y="' + (ay + (active ? 50 : 42)) + '" text-anchor="middle" fill="' + (active ? "#e6d3a3" : reachable ? "#8fbfa8" : "#3a3f3a") + '" font-size="15" font-family="serif" letter-spacing="2">' + n.label + "</text>" +
        '<text x="' + ax + '" y="' + (ay + 6) + '" text-anchor="middle" fill="#e6d3a3" font-size="15">' + (active ? "◉" : "◯") + "</text>" +
        "</g>";
    });
    svg.innerHTML = s;
    $$("[data-go]", svg).forEach((g) => g.addEventListener("click", () => { goto(g.dataset.go); closePop("map-pop"); }));
    pop.style.display = "flex";
  }

  /* ================= 提示 ================= */
  const HINTS = {
    "lighthouse-door": ["把你听过的诗再念一遍；门边纸条也有半句。", "把它们连起来：锚 → 海螺 → 星 → 眼。", "答案：先点「⚓ 锚」，再点「🐚 海螺」，再点「✦ 星」，最后点「👁 眼」，然后转动灯盘。"],
    "church-candles": ["祈祷书自己写明了顺序。", "顺序是：日（东）→ 星（西）→ 眼（北）→ 鱼（南）。", "就按「东窗·日 → 西窗·星 → 北窗·眼 → 南窗·鱼」依次点烛。"],
    "clinic-cabi": ["数字就在诊所的物品里：相框背面、病历簿。", "三月七日，钟停在三时零七分。", "三位数字：3-0-7。"],
    "library-desk": ["纸条让你去看院子里的石碑。", "石碑铭文只剩一句意味深长的话。", "四字谜底：「无名之海」——无、名、之、海。"],
    "ritual-altar": ["祷言已说清楚：东鱼奉水、西眼以钉、北星安石。", "东基座放圣水，西基座放银钉，北基座放星石。", "选中圣物后再点对应基座：圣水→东·鱼群；银钉→西·独眼；星石→北·坠星。"],
  };
  let hintIdx = 0;

  /* ================= HUD / 渲染 ================= */
  function updateHud() {
    byId("sanity-fill").style.width = S.sanity + "%";
    byId("sanity-num").textContent = S.sanity;
    $(".sanity-bar").classList.toggle("low", S.sanity < 35);
  }
  function nudgeWhisper() {
    if (S.sanity < 45 && Math.random() < 0.6) {
      const w = document.createElement("div");
      w.className = "whisper";
      w.textContent = ["低语……", "潮声……", "无名之海……", "它醒了……"][Math.floor(Math.random() * 4)];
      w.style.left = 20 + Math.random() * 70 + "%";
      w.style.top = 20 + Math.random() * 50 + "%";
      document.body.appendChild(w);
      setTimeout(() => w.remove(), 6000);
    }
  }
  function renderRoom() {
    const r = rooms[S.room];
    byId("hud-room").textContent = r.name;
    byId("hud-chapter").textContent = "章节 " + S.chapter + " · 雾港镇";
    byId("scene").innerHTML = r.art();
    const hsBox = byId("hotspots");
    hsBox.innerHTML = "";
    r.hotspots().forEach((h) => {
      const b = document.createElement("button");
      b.className = "hs";
      b.textContent = h.label;
      b.addEventListener("click", () => { r.act(h.id); refreshUI(); });
      hsBox.appendChild(b);
    });
    renderInv();
    updateHud();
    byId("game").classList.toggle("corrupt", S.sanity < 30);
    nudgeWhisper();
  }
  function renderInv() {
    const box = byId("inventory");
    box.innerHTML = "";
    if (!S.inv.length) { box.innerHTML = '<span class="inv-empty">（还没有随身物）</span>'; return; }
    S.inv.forEach((id) => {
      const it = ITEMS[id];
      const d = document.createElement("div");
      d.className = "inv-item" + (it.use ? " limited" : "");
      d.dataset.n = it.use ? "×" + S.qty[id] : "";
      d.title = it.name;
      d.textContent = it.glyph;
      d.addEventListener("click", () => openItem(id));
      box.appendChild(d);
    });
  }
  function openItem(id) {
    const pop = byId("item-pop");
    byId("item-pop-title").textContent = ITEMS[id].name;
    byId("item-pop-art").innerHTML = itemArt(id);
    byId("item-pop-desc").textContent = ITEMS[id].desc;
    const useBtn = byId("item-pop-use");
    useBtn.style.display = ITEMS[id].use ? "" : "none";
    useBtn.onclick = () => {
      if (ITEMS[id].use && S.qty[id] > 0) {
        S.qty[id]--;
        if (S.qty[id] <= 0) take(id);
        sanity(25, "药力让心跳慢下来，潮声远了一些");
        renderInv(); closePop("item-pop");
      }
    };
    pop.style.display = "flex";
  }
  function itemArt(id) {
    const g = { matches: "🕯", holywater: "⚗️", nail: "🥈", sedative: "💊", stone: "🌠", scroll: "📜" };
    return '<svg viewBox="0 0 120 110"><text x="60" y="82" text-anchor="middle" font-size="64">' + (g[id] || "❔") + "</text></svg>";
  }
  function closePop(id) { byId(id).style.display = "none"; }

  function goto(room) {
    if (!rooms[room]) return;
    S.room = room;
    if (room === "cave") S.chapter = 3;
    else if (room === "library") S.chapter = 2;
    byId("narration").innerHTML = "";
    renderRoom();
    rooms[room].enter();
  }
  function refreshUI() {
    if (!S.flags.relic_complete && hasItem("holywater") && hasItem("nail") && hasItem("stone")) {
      flag("relic_complete");
      nar('<span class="mark">三件圣物齐聚——海崖小径的雾，在你面前散去一条路。</span>');
    }
    if (S.flags.lib_open && !S.flags.scroll_got) {
      flag("scroll_got");
      give("scroll");
      nar("藏书桌的石匣里，那叠残页静静躺着——纸薄得像鱼鳃，边缘湿润。你把它收入怀中。");
    }
    renderRoom();
  }
  function openHint() {
    const key = hintKeyForRoom();
    if (!key) { nar("（此处暂时没有谜题需要提示。）"); return; }
    const steps = HINTS[key];
    const idx = hintIdx % steps.length; hintIdx++;
    nar('<span class="gold">🕯 提示 · ' + (idx + 1) + "/" + steps.length + "：" + steps[idx] + "</span>");
  }
  function hintKeyForRoom() {
    if (S.room === "lighthouse" && !S.flags.lamp_open) return "lighthouse-door";
    if (S.room === "church" && !S.flags.candle_done) return "church-candles";
    if (S.room === "clinic" && !S.flags.cab_open) return "clinic-cabi";
    if (S.room === "library" && !S.flags.lib_open) return "library-desk";
    if (S.room === "cave" && !S.flags.ritual_done) return "ritual-altar";
    return null;
  }

  /* ================= 存档 ================= */
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && d.room && rooms[d.room] ? d : null;
    } catch (e) { return null; }
  }

  /* ================= 启动流程 ================= */
  function resetState() {
    Object.keys(S).forEach((k) => delete S[k]);
    Object.assign(S, { room: "pier", sanity: 100, inv: [], qty: {}, flags: {}, seenOnce: {}, chapter: 1 });
  }
  function startNew() { resetState(); boot(); }
  function continueGame() {
    const d = load();
    if (!d) { startNew(); return; }
    Object.keys(S).forEach((k) => delete S[k]);
    Object.assign(S, d);
    boot();
  }
  function boot() {
    byId("title").style.display = "none";
    byId("ending").style.display = "none";
    byId("game").style.display = "grid";
    hintIdx = 0;
    Snd.ensure(); Snd.startAmbient();
    goto(S.room);
  }

  byId("btn-start").addEventListener("click", () => { Snd.ensure(); startNew(); });
  byId("btn-continue").addEventListener("click", () => { Snd.ensure(); continueGame(); });
  byId("btn-map").addEventListener("click", () => byId("map-pop").style.display === "flex" ? closePop("map-pop") : openMap());
  byId("btn-hint").addEventListener("click", openHint);
  byId("btn-save").addEventListener("click", () => { save(); nar('<span class="mark">档案已封存。</span>'); });
  byId("btn-quit").addEventListener("click", () => {
    save();
    byId("game").style.display = "none";
    byId("title").style.display = "flex";
    byId("btn-continue").style.display = load() ? "" : "none";
  });
  byId("btn-replay").addEventListener("click", () => { localStorage.removeItem(SAVE_KEY); startNew(); });
  byId("btn-title").addEventListener("click", () => {
    byId("ending").style.display = "none";
    byId("title").style.display = "flex";
    byId("btn-continue").style.display = load() ? "" : "none";
  });
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => closePop(b.dataset.close)));
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "m") { if (byId("map-pop").style.display === "flex") closePop("map-pop"); else openMap(); }
    if (k === "h") openHint();
    if (k === "s") { save(); nar('<span class="mark">档案已封存。</span>'); }
    if (k === "escape") $$(".overlay").forEach((o) => (o.style.display = "none"));
  });

  /* 标题画面装饰：章鱼之眼 + 巨影 */
  (function () {
    const svg = byId("title-svg");
    svg.innerHTML =
      '<svg viewBox="0 0 900 420" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><radialGradient id="gse" cx="0.5" cy="0.42" r="0.5"><stop offset="0" stop-color="#16ecff" stop-opacity="0.13"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="900" height="420" fill="url(#gse)"/>' +
      '<path d="M300 420 C 330 300 250 220 380 150" stroke="#1e3a34" stroke-width="9" fill="none" opacity="0.5">' +
      '<animate attributeName="d" values="M300 420 C 330 300 250 220 380 150;M300 420 C 360 300 250 220 380 150;M300 420 C 330 300 250 220 380 150" dur="6s" repeatCount="indefinite"/></path>' +
      '<path d="M560 420 C 530 320 640 240 520 160" stroke="#1e3a34" stroke-width="9" fill="none" opacity="0.5">' +
      '<animate attributeName="d" values="M560 420 C 530 320 640 240 520 160;M560 420 C 560 320 620 240 520 160;M560 420 C 530 320 640 240 520 160" dur="7s" repeatCount="indefinite"/></path>' +
      tentacles(438, 420, 1.1, "#2a5a4c", true) +
      '<circle cx="450" cy="330" r="60" fill="#07141a" stroke="#16ecff" stroke-width="1.6" opacity="0.9"/>' +
      '<circle cx="450" cy="330" r="26" fill="#16ecff" opacity="0.75"><animate attributeName="r" values="24;30;24" dur="4s" repeatCount="indefinite"/></circle>' +
      '<circle cx="450" cy="330" r="9" fill="#000"/>' +
      "</svg>";
  })();

  if (load()) byId("btn-continue").style.display = "";
})();
