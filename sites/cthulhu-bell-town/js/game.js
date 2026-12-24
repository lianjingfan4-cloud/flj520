/* ============================================================
   沉钟镇 · The Bell Below
   克苏鲁六章连续主线 · 离线可玩 · SVG/WebAudio 全程序化
   玩法：场景热点 / 道具收集与合成 / 8 道谜题 / 主线任务日志 /
        支线 / 理智值 / 4 结局收集 / 章节卡片 / 存档
   ============================================================ */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const byId = (id) => document.getElementById(id);

  /* ================= 状态 ================= */
  const S = { room: "study", sanity: 100, inv: [], qty: {}, flags: {}, seenOnce: {}, chapter: 1 };
  const SAVE_KEY = "deepbell_save_v1";
  const END_KEY = "deepbell_endings_v1";

  const ITEMS = {
    badge:    { name: "镇徽",       glyph: "🪙", desc: "沉钟镇镇徽，浮雕一只从钟里探出的手。老板娘说这就是通行证。" },
    keybell:  { name: "钟楼钥匙",   glyph: "🗝", desc: "镇长交出的黄铜大钥匙。齿痕像浪。" },
    almanac:  { name: "潮汐历书",   glyph: "📕", desc: "记载每年潮汐与钟响的线装历书。七月廿一·寅时——潮退至最浅。" },
    bellkey:  { name: "钟匙",       glyph: "🔑", desc: "地窖石匣中与新钟同铸的一枚小匙，浸过多年潮水，仍寒得握不住。" },
    oil:      { name: "防潮油",     glyph: "🧴", desc: "老药师调制的防潮油，涂上后短时间滴水不进。下潜前的救命物。" },
    boneflute:{ name: "骨笛",       glyph: "🦴", desc: "矿鬼遗下的骨笛，笛孔数着矿道里死过的人。吹响时，潮声会停顿。" },
    seastar:  { name: "星尘贝",     glyph: "🐚", desc: "浅湾深处吸附在礁壁上的贝，月光下泛着星尘般的磷光。" },
    note1:    { name: "药方",       glyph: "📄", desc: "药铺老板记错地方的药方。背面写着“井底再见”。" },
    note2:    { name: "矿工遗书",   glyph: "✉️", desc: "老矿工穆尔的遗书。他死前听见的钟响，与你听见的是同一声。" },
    sedative: { name: "镇静剂",     glyph: "💊", desc: "随行李带的旧镇静剂。使用后恢复 25 点理智。", use: true },
  };

  function has(id) { return S.inv.indexOf(id) >= 0; }
  function give(id) {
    if (has(id)) return;
    S.inv.push(id);
    S.qty[id] = ITEMS[id].use ? 2 : 1;
    nar('你获得了 <span class="loot">' + ITEMS[id].name + "</span>。");
  }
  function take(id) { const i = S.inv.indexOf(id); if (i >= 0) S.inv.splice(i, 1); }
  function flag(k) { S.flags[k] = true; }

  function sanity(delta, reason) {
    S.sanity = Math.max(0, Math.min(100, S.sanity + delta));
    updateHud();
    if (reason) nar('<span class="cam">（' + reason + "）</span>");
    if (S.sanity <= 0) setTimeout(() => showEnding("sunder_bottom", ""), 900);
  }

  /* ================= 音效 ================= */
  const Snd = {
    ctx: null, master: null, hb: null,
    ensure() {
      if (Snd.ctx) return;
      try {
        Snd.ctx = new (window.AudioContext || window.webkitAudioContext)();
        Snd.master = Snd.ctx.createGain(); Snd.master.gain.value = 0.8; Snd.master.connect(Snd.ctx.destination);
      } catch (e) {}
    },
    startAmbient() {
      if (!Snd.ctx || Snd._a) return;
      const ctx = Snd.ctx, g = ctx.createGain();
      g.gain.value = 0.04; g.connect(Snd.master);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 200; lp.connect(g);
      [48, 51.4].forEach((f) => { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(lp); o.start(); });
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
      const lg = ctx.createGain(); lg.gain.value = 0.018; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      Snd._a = true;
      setInterval(() => { if (Math.random() < 0.3) Snd.whale(); if (Math.random() < 0.2) Snd.drip(); }, 14000);
    },
    whale() {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(90, t);
      o.frequency.exponentialRampToValueAtTime(58, t + 3.4);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.045, t + 0.9);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 4.6);
      o.connect(gn); gn.connect(Snd.master); o.start(t); o.stop(t + 4.8);
    },
    drip() {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(1200 + Math.random() * 400, t);
      o.frequency.exponentialRampToValueAtTime(300, t + 0.12);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.06, t + 0.01);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(gn); gn.connect(Snd.master); o.start(t); o.stop(t + 0.2);
    },
    bell(num) {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      [num, num * 2.76].forEach((f, i) => {
        const o = ctx.createOscillator(), gn = ctx.createGain();
        o.type = "sine"; o.frequency.value = f;
        gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 - i * 0.6);
        o.connect(gn); gn.connect(Snd.master); o.start(t); o.stop(t + 2.6);
      });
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
      o.type = "sawtooth"; o.frequency.setValueAtTime(200, t);
      o.frequency.exponentialRampToValueAtTime(32, t + 1.5);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g); g.connect(Snd.master); o.start(t); o.stop(t + 1.7);
    },
    tick() {
      if (!Snd.ctx) return;
      const ctx = Snd.ctx, t = ctx.currentTime;
      const b = ctx.createBuffer(1, 120, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < 120; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / 120, 2);
      const src = ctx.createBufferSource(); src.buffer = b;
      const gn = ctx.createGain(); gn.gain.value = 0.03; src.connect(gn); gn.connect(Snd.master); src.start(t);
    },
    heartbeat() {
      if (Snd.hb) return;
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
      beat(); Snd.hb = setInterval(beat, 2600);
    },
  };

  /* ================= 文字 ================= */
  const NARRATION = byId("narration");
  function nar(html) {
    const d = document.createElement("div");
    d.className = "n-line";
    d.innerHTML = html;
    NARRATION.appendChild(d);
    NARRATION.scrollTop = NARRATION.scrollHeight;
    if (Math.random() < 0.6) Snd.tick();
  }

  /* ================= SVG 美术 ================= */
  const P = { sky1: "#0a1020", sky2: "#141c30", sea: "#0e2733", sea2: "#16554e", moon: "#dbe4c8", gold: "#c9a25a", bell: "#9fb7c8" };
  function wrap(inner, vb) { return '<svg viewBox="' + (vb || "0 0 900 520") + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax slice">' + inner + "</svg>"; }
  function sky() {
    return '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.sky1 + '"/><stop offset="1" stop-color="' + P.sky2 + '"/></linearGradient></defs><rect width="900" height="520" fill="url(#sky)"/>';
  }
  function moon(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + P.moon + '" opacity="0.85"/><circle cx="' + (x - r * 0.35) + '" cy="' + (y + r * 0.25) + '" r="' + r * 0.28 + '" fill="#aab394" opacity="0.5"/>';
  }
  function sea() {
    let s = '<path d="M0 430 Q 150 415 300 430 T 600 430 T 900 430 V520 H0 Z" fill="' + P.sea + '"/>';
    s += '<path d="M0 456 Q 220 444 450 456 T 900 456" stroke="' + P.sea2 + '" stroke-width="2" fill="none" opacity="0.7"><animate attributeName="d" values="M0 456 Q 220 444 450 456 T 900 456;M0 456 Q 220 468 450 456 T 900 456;M0 456 Q 220 444 450 456 T 900 456" dur="8s" repeatCount="indefinite"/></path>';
    return s;
  }
  function fog(n) {
    let s = '<defs><filter id="fblur"><feGaussianBlur stdDeviation="14"/></filter></defs>';
    for (let i = 0; i < n; i++) {
      const x = (i * 137 + 60) % 900, y = 380 + ((i * 71) % 110), r = 150 + (i % 3) * 55;
      s += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="38" fill="#bcc8be" opacity="0.045" filter="url(#fblur)"><animate attributeName="cx" values="' + x + ";" + (x + 60) + ";" + x + '" dur="' + (22 + i * 3) + 's" repeatCount="indefinite"/></ellipse>';
    }
    return s;
  }
  function tentacles(x, y, sc, color, anim) {
    let s = "";
    for (let i = 0; i < 6; i++) {
      const h = 46 + (i % 3) * 26, x0 = x + i * 7 - 20;
      const d = "M" + x0 + " " + y + " C " + (x0 - 18) + " " + (y - h * 0.6) + " " + (x0 + 26) + " " + (y - h) + " " + (x0 + 10) + " " + (y - h * 0.75);
      const d2 = "M" + x0 + " " + y + " C " + (x0 - 12) + " " + (y - h * 0.66) + " " + (x0 + 30) + " " + (y - h * 0.9) + " " + (x0 + 10) + " " + (y - h * 0.8);
      s += '<path d="' + d + '" stroke="' + color + '" stroke-width="' + 5 * sc + '" fill="none" stroke-linecap="round" opacity="0.8"' +
        (anim ? ">" : ">") + (anim ? '<animate attributeName="d" values="' + d + ";" + d2 + ";" + d + '" dur="' + (3 + i * 0.7) + 's" repeatCount="indefinite"/>' : "") + "</path>";
    }
    return s;
  }
  function bigBell(x, y, sc, color) {
    return '<g transform="translate(' + x + "," + y + ') scale(' + sc + ')">' +
      '<path d="M-46 -70 C -46 -100 -30 -116 -20 -120 L 20 -120 C 30 -116 46 -100 46 -70 L 54 -40 L 36 -28 L -36 -28 L -54 -40 Z" fill="#151b22" stroke="' + color + '" stroke-width="2.5"/>' +
      '<circle cx="0" cy="-126" r="9" fill="none" stroke="' + color + '" stroke-width="3"/>' +
      '<rect x="-10" y="-118" width="20" height="26" fill="#0b0e12"/>' +
      '<circle cx="0" cy="26" r="10" fill="' + color + '" opacity="0.85"/></g>';
  }

  function artStudy() {
    return wrap(sky() + moon(740, 100, 40) +
      '<rect x="120" y="180" width="660" height="340" fill="#12151c"/>' +
      '<rect x="300" y="230" width="300" height="180" fill="#0a0c10"/>' +
      '<rect x="330" y="260" width="46" height="60" fill="#1c2530"/><rect x="400" y="260" width="46" height="60" fill="#1c2530"/><rect x="470" y="260" width="46" height="60" fill="#1c2530"/>' +
      '<rect x="330" y="340" width="46" height="40" fill="#1c2530"/>' +
      '<path d="M240 380 h320" stroke="#3a3427" stroke-width="8"/>' +
      '<path d="M250 368 l20 22 20 -22" fill="#3a3427"/>' +
      '<text x="450" y="120" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">修 复 室</text>' +
      fog(3));
  }
  function artBoat() {
    return wrap(sky() + moon(160, 100, 38) + sea() +
      '<path d="M340 420 L 560 420 L 600 480 L 300 480 Z" fill="#231c12"/>' +
      '<rect x="420" y="330" width="26" height="96" fill="#3a3427"/>' +
      '<path d="M446 330 L 630 360 L 446 386 Z" fill="#4a4233"/>' +
      '<path d="M446 340 L 300 362 L 446 384 Z" fill="#3d372b"/>' +
      tentacles(120, 500, 1.1, "#2a5a4c", true) +
      '<text x="450" y="110" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">去往 沉钟镇</text>' +
      fog(5));
  }
  function artSquare() {
    return wrap(sky() + moon(700, 90, 42) +
      '<rect x="0" y="430" width="900" height="90" fill="#10131a"/>' +
      '<g stroke="#2e342c" fill="#141820"><rect x="120" y="260" width="150" height="170"/><rect x="620" y="250" width="160" height="180"/></g>' +
      '<rect x="150" y="200" width="0" height="0"/>' +
      '<g transform="translate(450,300)"><path d="M0 -150 L8 -140 L8 -20 L-8 -20 L-8 -140 Z" fill="#1a2028"/>' +
      bigBell(0, -60, 0.8, P.bell) +
      '</g>' +
      '<rect x="380" y="430" width="140" height="90" fill="#0c1016"/>' +
      '<text x="450" y="120" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">镇 集 广 场</text>' +
      fog(6));
  }
  function artInn() {
    return wrap(sky() + '<rect x="0" y="420" width="900" height="100" fill="#0e1116"/>' +
      '<rect x="180" y="180" width="540" height="250" fill="#161a20"/>' +
      '<rect x="220" y="220" width="180" height="120" fill="#0d1015"/><rect x="440" y="220" width="240" height="120" fill="#0d1015"/>' +
      '<rect x="220" y="360" width="460" height="50" fill="#0a0c10"/>' +
      '<circle cx="290" cy="330" r="16" fill="#2a3428"/><circle cx="580" cy="330" r="16" fill="#2a3428"/>' +
      '<text x="450" y="110" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">潮 声 旅 馆</text>' +
      fog(3));
  }
  function artShop() {
    return wrap(sky() + '<rect x="0" y="420" width="900" height="100" fill="#0e1116"/>' +
      '<rect x="200" y="170" width="500" height="260" fill="#141820"/>' +
      '<rect x="240" y="210" width="64" height="90" fill="#0d1015"/><rect x="320" y="210" width="64" height="90" fill="#0d1015"/><rect x="400" y="210" width="64" height="90" fill="#0d1015"/><rect x="480" y="210" width="64" height="90" fill="#0d1015"/><rect x="560" y="210" width="64" height="90" fill="#0d1015"/>' +
      '<rect x="360" y="340" width="180" height="70" fill="#0a0c10"/>' +
      '<text x="450" y="110" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">老 药 铺</text>' +
      fog(3));
  }
  function artManor() {
    return wrap(sky() + moon(160, 100, 36) +
      '<rect x="220" y="160" width="460" height="280" fill="#131720"/>' +
      '<path d="M200 160 L 450 90 L 700 160 Z" fill="#0d1017"/>' +
      '<rect x="410" y="300" width="90" height="140" fill="#0a0c10"/>' +
      '<circle cx="455" cy="366" r="4" fill="#c9a25a"/>' +
      '<rect x="300" y="220" width="70" height="90" fill="#0c0f14"/><rect x="530" y="220" width="70" height="90" fill="#0c0f14"/>' +
      '<text x="450" y="112" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">镇 长 宅</text>' +
      fog(4));
  }
  function artTower() {
    let s = wrap(sky() +
      '<rect x="250" y="120" width="400" height="400" fill="#10141b"/>' +
      '<path d="M290 520 L 290 160 L 610 160 L 610 520 Z" fill="#0d1016"/>' +
      '<text x="450" y="90" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">钟 楼 内 部</text>');
    const bells = [["潮", 320, "#3f7d6a"], ["风", 380, "#9fb7c8"], ["火", 440, "#a05548"], ["土", 500, "#8a7a4a"], ["魂", 560, "#4a3a5a"]];
    bells.forEach((b) => {
      s += '<g transform="translate(' + b[1] + ',300)"><path d="M-20 -30 C -20 -46 -12 -52 -8 -54 L 8 -54 C 12 -52 20 -46 20 -30 L 24 -14 L 16 -8 L -16 -8 L -24 -14 Z" fill="#151b22" stroke="' + b[2] + '" stroke-width="2"/>' +
        '<text x="0" y="-72" text-anchor="middle" fill="' + b[2] + '" font-size="18" font-family="serif">' + b[0] + "</text></g>";
    });
    s += fog(3);
    return s;
  }
  function artMineGate() {
    return wrap(sky() + moon(120, 90, 34) +
      '<path d="M330 520 L 330 300 L 570 300 L 570 520 Z" fill="#0b0e12"/>' +
      '<path d="M360 300 Q 450 220 540 300" fill="#10141a"/>' +
      '<rect x="360" y="360" width="180" height="90" fill="#141a22"/>' +
      '<circle cx="380" cy="404" r="26" fill="#0c1016" stroke="#3a4a3a" stroke-width="3"/>' +
      '<circle cx="450" cy="404" r="26" fill="#0c1016" stroke="#3a4a3a" stroke-width="3"/>' +
      '<circle cx="520" cy="404" r="26" fill="#0c1016" stroke="#3a4a3a" stroke-width="3"/>' +
      '<text x="450" y="110" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">老 矿 井 口</text>' +
      fog(4));
  }
  function artMine() {
    return wrap(
      '<rect width="900" height="520" fill="#05070a"/>' +
      '<path d="M0 170 L 260 210 L 300 360 L 60 520 L 0 520 Z" fill="#0a0d12"/>' +
      '<path d="M900 150 L 640 200 L 600 340 L 860 520 L 900 520 Z" fill="#0a0d12"/>' +
      '<rect x="300" y="360" width="300" height="160" fill="#0d1015"/>' +
      '<circle cx="450" cy="330" r="40" fill="#f4e6b8" opacity="0.10"><animate attributeName="r" values="36;46;36" dur="2.4s" repeatCount="indefinite"/></circle>' +
      '<circle cx="450" cy="330" r="16" fill="#f4e6b8" opacity="0.4"/>' +
      eyeSVG(700, 200, 26, "#b04a4a") +
      tentacles(120, 480, 1.2, "#1b3a34", true) +
      '<text x="450" y="70" text-anchor="middle" fill="#8fa8a0" font-size="24" font-family="serif" letter-spacing="10" opacity="0.8">矿 道</text>' +
      fog(2));
  }
  function eyeSVG(x, y, r, color) {
    return '<g transform="translate(' + x + "," + y + ')"><ellipse rx="' + r * 1.5 + '" ry="' + r + '" fill="#0b0f12" stroke="' + color + '" stroke-width="2"/><circle r="' + r * 0.55 + '" fill="' + color + '"><animate attributeName="r" values="' + r * 0.5 + ";" + r * 0.62 + ";" + r * 0.5 + '" dur="4.2s" repeatCount="indefinite"/></circle><circle r="' + r * 0.2 + '" fill="#000"/></g>';
  }
  function artGate() {
    return wrap(sky() + moon(720, 90, 38) + sea() +
      '<path d="M140 430 L 140 250 L 760 250 L 760 430 Z" fill="#12161d"/>' +
      '<path d="M240 250 L 240 380 L 660 380 L 660 250" fill="none" stroke="#2e342c" stroke-width="4"/>' +
      '<path d="M340 380 L 360 430 L 440 430 L 460 380" fill="#0b0e12"/> ' +
      '<path d="M0 380 Q 220 366 450 380 T 900 380" stroke="' + P.sea2 + '" stroke-width="3" fill="none" opacity="0.8"><animate attributeName="d" values="M0 380 Q 220 366 450 380 T 900 380;M0 380 Q 220 396 450 380 T 900 380;M0 380 Q 220 366 450 380 T 900 380" dur="6s" repeatCount="indefinite"/></path>' +
      '<text x="450" y="110" text-anchor="middle" fill="' + P.gold + '" font-size="26" font-family="serif" letter-spacing="8">海 崖 裂 谷</text>' +
      fog(5));
  }
  function artShoal() {
    return wrap(
      '<defs><radialGradient id="uw" cx="0.5" cy="0.3" r="0.8"><stop offset="0" stop-color="#0e3a44" stop-opacity="0.9"/><stop offset="1" stop-color="#040a12"/></radialGradient></defs>' +
      '<rect width="900" height="520" fill="url(#uw)"/>' +
      '<path d="M0 460 Q 220 420 450 460 T 900 460 V520 H0 Z" fill="#071118"/>' +
      '<path d="M200 400 Q 220 300 210 220" stroke="#12303a" stroke-width="5" fill="none" opacity="0.7"/>' +
      '<circle cx="586" cy="240" r="5" fill="#bfe8ff"><animate attributeName="opacity" values="1;0.2;1" dur="3s" repeatCount="indefinite"/></circle>' +
      '<circle cx="344" cy="332" r="5" fill="#bfe8ff"><animate attributeName="opacity" values="0.2;1;0.2" dur="4s" repeatCount="indefinite"/></circle>' +
      tentacles(60, 480, 1.3, "#12303a", true) + tentacles(850, 484, 1.3, "#12303a", true) +
      '<text x="450" y="80" text-anchor="middle" fill="#8fd0c2" font-size="24" font-family="serif" letter-spacing="10" opacity="0.85">浅 湾 · 水 下</text>' +
      fog(2));
  }
  function artSanctumGate() {
    return wrap(
      '<defs><radialGradient id="sg" cx="0.5" cy="0.35" r="0.7"><stop offset="0" stop-color="#16ecff" stop-opacity="0.08"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="900" height="520" fill="#04060c"/><rect width="900" height="520" fill="url(#sg)"/>' +
      '<rect x="0" y="400" width="900" height="120" fill="#0a0e14"/>' +
      '<g transform="translate(450,260)"><path d="M-150 140 L-150 -60 Q 0 -160 150 -60 L 150 140 Z" fill="#10141c" stroke="#2e4242" stroke-width="3"/>' +
      '<circle cx="-90" cy="-30" r="14" fill="none" stroke="#16ecff" stroke-width="2" opacity="0.7"/>' +
      '<circle cx="0" cy="-10" r="14" fill="none" stroke="#16ecff" stroke-width="2" opacity="0.7"/>' +
      '<circle cx="90" cy="-30" r="14" fill="none" stroke="#16ecff" stroke-width="2" opacity="0.7"/>' +
      '<circle cx="0" cy="70" r="18" fill="#0b0e12" stroke="#c9a25a" stroke-width="2"/></g>' +
      '<text x="450" y="90" text-anchor="middle" fill="#16ecff" font-size="24" font-family="serif" letter-spacing="10" opacity="0.8">圣 所 之 门</text>' +
      fog(2));
  }
  function artSanctum() {
    let s = wrap(
      '<defs><radialGradient id="sc" cx="0.5" cy="0.3" r="0.75"><stop offset="0" stop-color="#16ecff" stop-opacity="0.09"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="900" height="520" fill="#05070c"/><rect width="900" height="520" fill="url(#sc)"/>' +
      '<rect x="0" y="420" width="900" height="100" fill="#0a0e14"/>' +
      '<text x="450" y="86" text-anchor="middle" fill="#16ecff" font-size="24" font-family="serif" letter-spacing="10" opacity="0.85">共 鸣 厅</text>' +
      fog(2)
    );
    [["北", 250, "#16ecff"], ["东", 450, "#c9a25a"], ["西", 650, "#b04a4a"]].forEach((p) => {
      s += '<g transform="translate(' + p[1] + ',380)"><rect x="-18" y="-160" width="36" height="160" fill="#10141c" stroke="#2e4242" stroke-width="2"/>' +
        '<circle cx="0" cy="-130" r="17" fill="' + p[2] + '" opacity="0.35"/><circle cx="0" cy="-130" r="8" fill="' + p[2] + '" opacity="0.8"/>' +
        '<text x="0" y="-186" text-anchor="middle" fill="' + p[2] + '" font-size="18" font-family="serif">' + p[0] + "</text></g>";
    });
    s += bigBell(450, 330, 1.5, P.bell);
    return s;
  }

  /* ================= 弹层 ================= */
  const OV = {
    wrap: "position:fixed;inset:0;background:rgba(3,4,8,.86);display:flex;align-items:center;justify-content:center;z-index:80",
    box: "background:#0c0d17;border:1px solid rgba(201,162,90,.4);padding:26px 34px;max-width:660px;width:92%;text-align:center;box-shadow:0 0 60px #000",
    h2: "color:#c9a25a;letter-spacing:6px;font-weight:500;margin-bottom:8px;font-size:20px",
    p: "color:#7e8577;font-size:14px;line-height:1.8;margin:8px 0 14px",
    row: "display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:12px 0",
    slot: "width:60px;height:60px;border:1px solid #2f362f;background:#0a0b0f;color:#cfd3c8;font-size:24px;display:flex;align-items:center;justify-content:center;border-radius:6px",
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
  function popup(inner, onClose) {
    const wrap = document.createElement("div");
    wrap.style.cssText = OV.wrap;
    const box = document.createElement("div");
    box.style.cssText = OV.box;
    box.appendChild(inner);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    return { close: () => { wrap.remove(); if (onClose) onClose(); } };
  }
  function wordPuzzle(meta) {
    const state = [];
    const box = document.createElement("div");
    box.appendChild(mk(meta.title, OV.h2));
    box.appendChild(mk(meta.desc, OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      for (let i = 0; i < meta.len; i++) {
        const s = document.createElement("div"); s.style.cssText = OV.slot;
        s.textContent = state[i] !== undefined ? state[i] : "·";
        row.appendChild(s);
      }
    };
    render();
    const pick = document.createElement("div"); pick.style.cssText = OV.row;
    meta.chars.forEach((c) => pick.appendChild(mkBtn(c, OV.pick, () => { if (state.length < meta.len) { state.push(c); render(); } })));
    box.appendChild(row); box.appendChild(pick);
    box.appendChild(mkBtn("清除", OV.pick, () => { state.length = 0; render(); }));
    box.appendChild(mkBtn(meta.okLabel, OV.done, () => {
      if (state.join("") === meta.answer) {
        Snd.chime(); ui.close(); meta.onOk();
      } else {
        Snd.sting(); state.length = 0; render();
        sanity(meta.sanBad || -5, meta.badMsg || "机关纹丝不动，黑暗里传出低语");
      }
    }));
    box.appendChild(mk(meta.hint, OV.hint));
    const ui = popup(box, null);
  }
  function numberPuzzle(meta) {
    const state = [];
    const box = document.createElement("div");
    box.appendChild(mk(meta.title, OV.h2));
    box.appendChild(mk(meta.desc, OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      for (let i = 0; i < meta.len; i++) {
        const s = document.createElement("div"); s.style.cssText = OV.slot;
        s.textContent = state[i] !== undefined ? state[i] : "·";
        row.appendChild(s);
      }
    };
    render();
    const pick = document.createElement("div"); pick.style.cssText = OV.row;
    for (let d = 0; d <= 9; d++) pick.appendChild(mkBtn(String(d), OV.pick, () => { if (state.length < meta.len) { state.push(String(d)); render(); } }));
    box.appendChild(row); box.appendChild(pick);
    box.appendChild(mkBtn("清零", OV.pick, () => { state.length = 0; render(); }));
    box.appendChild(mkBtn(meta.okLabel, OV.done, () => {
      if (state.join("") === meta.answer) { Snd.chime(); ui.close(); meta.onOk(); }
      else { Snd.sting(); state.length = 0; render(); sanity(meta.sanBad || -4, meta.badMsg || "锁没有动。"); }
    }));
    box.appendChild(mk(meta.hint, OV.hint));
    const ui = popup(box, null);
  }
  function orderPuzzle(meta) {
    const state = [];
    const box = document.createElement("div");
    box.appendChild(mk(meta.title, OV.h2));
    box.appendChild(mk(meta.desc, OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      state.forEach((s) => { const d = document.createElement("div"); d.style.cssText = OV.slot; d.textContent = s; row.appendChild(d); });
      if (!state.length) { const d = document.createElement("div"); d.style.cssText = OV.slot; d.textContent = "·"; row.appendChild(d); }
    };
    render();
    const pick = document.createElement("div"); pick.style.cssText = OV.row;
    meta.opts.forEach((o) => pick.appendChild(mkBtn(o.label, OV.pick, () => {
      if (state.length < meta.len) { state.push(o.id); render(); }
      if (state.length === meta.len) {
        if (meta.check(state)) { Snd.chime(); ui.close(); meta.onOk(); }
        else { Snd.sting(); state.length = 0; render(); sanity(meta.sanBad || -6, meta.badMsg || "错序——钟声、机括一同哑火。"); }
      }
    })));
    box.appendChild(row); box.appendChild(pick);
    box.appendChild(mkBtn("清除", OV.pick, () => { state.length = 0; render(); }));
    box.appendChild(mk(meta.hint, OV.hint));
    const ui = popup(box, null);
  }

  /* ================= 章节卡片 ================= */
  let cardTimer = null;
  function showChapter(cn, title, sub, bell) {
    byId("cc-tag").textContent = cn;
    byId("cc-title").textContent = title;
    byId("cc-sub").textContent = sub;
    const card = byId("chapter-card");
    card.style.display = "flex";
    if (bell) Snd.bell(bell);
    clearTimeout(cardTimer);
    cardTimer = setTimeout(() => { card.style.display = "none"; }, 3400);
  }

  /* ================= 任务日志 ================= */
  const QUESTS = {
    m1: { label: "通行证 · 镇徽", done: () => S.flags.m1, obj: () => S.flags.m1 ? "已取得镇徽。" : "旅馆账台里锁着通行凭证——老板娘知道暗号的来历。" },
    m2: { label: "钟楼钥匙", done: () => S.flags.m2, obj: () => S.flags.m2 ? "持镇徽见过镇长，拿到钟楼钥匙。" : "持镇徽去镇长宅邸。" },
    m3: { label: "潮汐历书", done: () => S.flags.m3, obj: () => S.flags.m3 ? "五音钟奏毕，历书到手，发现退潮时刻。" : "进入钟楼，按石板所示顺序敲响五音钟；钟响暗格开，历书在顶层。" },
    m4: { label: "矿井深处", done: () => S.flags.m4, obj: () => S.flags.m4 ? "矿闸开启。矿道深处的东西，让潮沟的路向你敞开。" : "井口矿闸按工头告示顺序扳动：灌水、顶山、压星。" },
    m5: { label: "三件圣物", done: () => S.flags.m5, obj: () => S.flags.m5 ? "骨笛、星尘贝、钟匙齐备。" : "凑齐：矿道里的骨笛（第四章）· 浅湾的星尘贝（需防潮油与退潮）· 钟楼地窖的钟匙。" },
    m6: { label: "共鸣之钥", done: () => S.flags.m6, obj: () => S.flags.m6 ? "共鸣之钥已成，三柱灯亮，巨钟苏醒。" : "圣所共鸣盘按「匙、笛、贝」入钥；再按碑文转亮三根灯柱：北青、东金、西绯。" },
    s1: { side: true, label: "老药铺的跑腿", done: () => S.flags.s1, obj: () => S.flags.s1 ? "药方找回，防潮油到手。（潮沟下潜所需）" : "老板的药方丢在了水井底——找回交给老药师。" },
    s2: { side: true, label: "矿工穆尔", done: () => S.flags.s2, obj: () => S.flags.s2 ? "已读完穆尔的遗书。他曾与你听见同一声钟响。" : "矿道深处的遗骸边，有矿工穆尔的油布包。" },
  };
  function openLog() {
    const body = byId("log-body");
    body.innerHTML = "";
    Object.keys(QUESTS).forEach((k) => {
      const q = QUESTS[k];
      const div = document.createElement("div");
      div.className = "quest-" + (q.side ? "side" : "main") + (q.done() ? " quest-done" : "");
      div.innerHTML = '<div class="quest-title">' + (q.done() ? "✓ " : "◇ ") + (q.side ? "〔支线〕" : "〔主线〕") + q.label + "</div>" +
        '<div class="quest-obj">' + q.obj() + "</div>";
      body.appendChild(div);
    });
    byId("log-pop").style.display = "flex";
  }

  /* ================= 谜题实例 ================= */
  function pSeal() {
    wordPuzzle({
      title: "蜡封木盒", len: 3,
      chars: ["沉", "钟", "镇", "雾", "海", "声"],
      answer: "沉钟镇",
      desc: "包裹上没有寄件人。蜡封上压着一行字：「以此为名者，即为回信之人。」",
      hint: "提示：信封一角写着“北境海岸 一九二七”，以及……正是地名。",
      okLabel: "开了",
      onOk() {
        flag("p1");
        nar('<span class="mark">蜡封应声而裂。盒中是一封匿名信「钟响三声，必有归人」。</span>');
        nar("信末附着一张船票：沉钟镇 · 潮声旅馆。你的假期，在三十年后第一次有了安排。");
      },
    });
  }
  function pCabinet() {
    numberPuzzle({
      title: "旅馆账台 · 密码箱", len: 4,
      answer: "0715",
      desc: "老板娘把镇徽锁进了账台下的铁箱——密码是镇子里人人记得的日子。",
      hint: "提示：灶台后贴的旧船历：「七月十五 · 大潮 · 钟响」。",
      okLabel: "开箱",
      badMsg: "箱子纹丝不动。老板娘的眼神更冷了。",
      onOk() {
        flag("m1"); give("badge");
        nar('<span class="mark">铁箱弹开——镇徽静静躺在绒布上，像一只从钟里探出的手。</span>');
        nar("老板娘看了你一眼：“现在，镇长会把钟楼的钥匙给你。但愿他知道自己在做什么。”");
      },
    });
  }
  const BELLS = { chao: "潮钟", feng: "风钟", huo: "火钟", tu: "土钟", hun: "魂钟" };
  function pBells() {
    orderPuzzle({
      title: "五音钟 · 奏响", len: 5,
      opts: [
        { id: "chao", label: "☽ 潮钟" }, { id: "feng", label: "☯ 风钟" }, { id: "huo", label: "☲ 火钟" },
        { id: "tu", label: "☷ 土钟" }, { id: "hun", label: "☿ 魂钟" },
      ],
      check: (s) => s.join(",") === "chao,feng,huo,tu,hun",
      desc: "五口钟悬于穹顶。石板刻着那首诗：先闻潮，再闻风；火在土前，魂在殿后。",
      hint: "提示：顺序是「潮 → 风 → 火 → 土 → 魂」。",
      sanBad: -6,
      badMsg: "错序——五口钟同时嗡鸣，塔里仿佛有谁在笑",
      onOk() {
        flag("m3"); give("almanac");
        Snd.bell(110);
        nar('<span class="mark">钟声依次亮起，在塔内荡开——像海潮退了一步。暗格无声滑开。</span>');
        nar("你取出潮汐历书。其中一页的墨迹比别处新：『<span class='gold'>七月廿一 · 寅时 · 潮退至浅——巨钟可见。</span>』");
      },
    });
  }
  const VALS = { hai: "海", shan: "山", xing: "星" };
  function pValves() {
    orderPuzzle({
      title: "井口矿闸", len: 3,
      opts: [
        { id: "hai", label: "🌊 海" }, { id: "shan", label: "⛰ 山" }, { id: "xing", label: "✦ 星" },
      ],
      check: (s) => s.join(",") === "hai,shan,xing",
      desc: "三道轮盘：海、山、星。工头告示板写着——「先把海水灌进去，山脉顶住，再让星压上。」",
      hint: "提示：按告示板顺序：海 → 山 → 星。",
      onOk() {
        flag("m4");
        nar('<span class="mark">轮盘依次咬合，井底的抽水声由远及近——矿道在一阵轰响中敞开了。</span>');
      },
    });
  }
  const COLS = { qing: "青", jin: "金", fei: "绯" };
  function pPillars(onOk) {
    const state = { north: null, east: null, west: null };
    let sel = null;
    const box = document.createElement("div");
    box.appendChild(mk("共鸣之厅 · 三根灯柱", OV.h2));
    box.appendChild(mk("北、东、西三根灯柱。碑文说——北星青，东钟金，西渊绯。先点一根柱，再挑一枚宝石安上。", OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      [["north", "北柱"], ["east", "东柱"], ["west", "西柱"]].forEach((k) => {
        row.appendChild(mkBtn((state[k[0]] ? "● " + state[k[0]] : "○ ") + k[1], OV.pick, () => {
          sel = k[0]; st.textContent = "目标柱：" + k[1] + " —— 再挑一枚宝石。";
        }));
      });
    };
    render();
    const cm = document.createElement("div"); cm.style.cssText = OV.row;
    [["qing", "青"], ["jin", "金"], ["fei", "绯"]].forEach((c) => {
      cm.appendChild(mkBtn(c[1], OV.pick, () => {
        if (sel) { state[sel] = c[1]; sel = null; render(); st.textContent = "先点一根柱，再挑一枚宝石。"; }
        else st.textContent = "请先点一根灯柱。";
      }));
    });
    const st = mk("先点一根柱，再挑一枚宝石。", OV.hint);
    box.appendChild(row); box.appendChild(cm);
    box.appendChild(mkBtn("点亮三柱", OV.done, () => {
      if (state.north === "青" && state.east === "金" && state.west === "绯") {
        Snd.chime(); ui.close();
        nar('<span class="mark">三根灯柱次第点亮——青、金、绯，像三声不同的钟鸣。中央巨钟的锈迹开始剥落。</span>');
        onOk();
      } else { Snd.sting(); sanity(-8, "灯柱齐灭。碑文上的暗语，你还没有全部读懂"); }
    }));
    box.appendChild(mk("提示：浅湾礁石碑文——「北星青，东钟金，西渊绯。」", OV.hint));
    const ui = popup(box, null);
  }
  function pDisc(onOk) {
    const order = [];
    const box = document.createElement("div");
    box.appendChild(mk("共鸣盘 · 组装之钥", OV.h2));
    box.appendChild(mk("共鸣盘上三处凹槽，形状分别对应钟匙、骨笛、星尘贝。铭牌小字：「其序——钥先，笛次，贝后。」", OV.p));
    const row = document.createElement("div"); row.style.cssText = OV.row;
    const render = () => {
      row.innerHTML = "";
      ["钟匙", "骨笛", "星尘贝"].forEach((n, i) => {
        const d = document.createElement("div"); d.style.cssText = OV.slot + "font-size:15px";
        d.textContent = order[i] ? order[i] : "·";
        row.appendChild(d);
      });
    };
    render();
    const pick = document.createElement("div"); pick.style.cssText = OV.row;
    [["bellkey", "钟匙"], ["boneflute", "骨笛"], ["seastar", "星尘贝"]].forEach((i) => {
      pick.appendChild(mkBtn(i[1], OV.pick, () => { if (order.length < 3) { order.push(i[1]); render(); } }));
    });
    box.appendChild(row); box.appendChild(pick);
    box.appendChild(mkBtn("清除", OV.pick, () => { order.length = 0; render(); }));
    box.appendChild(mkBtn("压入共鸣盘", OV.done, () => {
      if (order.join("") === "钟匙骨笛星尘贝") {
        Snd.bell(150); ui.close();
        nar('<span class="mark">三件圣物咬合成一把无声之钥。共鸣盘下沉，脚下的石道通向巨钟的正下方。</span>');
        onOk();
      } else {
        Snd.sting(); order.length = 0; render();
        sanity(-6, "凹槽拒绝了你——共鸣盘震了一下，像一声没响完的钟");
      }
    }));
    box.appendChild(mk("提示：铭牌——「钥先，笛次，贝后」＝钟匙 → 骨笛 → 星尘贝。", OV.hint));
    const ui = popup(box, null);
  }

  /* ================= 对话 ================= */
  function dialog(title, options) {
    const box = document.createElement("div");
    box.style.cssText = OV.box;
    box.appendChild(mk(title, OV.h2));
    options.forEach((o) => box.appendChild(mkBtn(o.label, OV.done, () => { ui.close(); o.fn(); })));
    const wrap = document.createElement("div");
    wrap.style.cssText = OV.wrap;
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    const ui = { close: () => wrap.remove() };
  }

  /* ================= 场景 ================= */
  const rooms = {};

  rooms.study = {
    name: "修复室 · 夜", chapter: "序章 · 包裹", art: artStudy,
    enter() {
      if (!S.seenOnce.study) {
        S.seenOnce.study = true;
        nar("雨敲着修复室的窗。桌上躺着今天到的包裹，没有寄件人。");
        nar("压在你手边的那封信还在——来自沉钟镇老屋的信已然泛黄，信末只有一句：<span class='gold'>「钟响三声，必有归人。」</span>");
      }
    },
    hotspots() {
      return [{ id: "box", label: "拆开蜡封木盒（谜题）" }, { id: "go", label: "带上船票出发" }];
    },
    act(id) {
      if (id === "box") {
        if (S.flags.p1) { nar("木盒已经打开。信纸、蜡屑和船票在桌上泛着微光。"); return; }
        pSeal();
      } else if (id === "go") {
        goto("boat");
      }
    },
  };

  rooms.boat = {
    name: "渡轮 · 海上", chapter: "第一章 · 登陆", art: artBoat,
    enter() {
      if (!S.seenOnce.boat) {
        S.seenOnce.boat = true;
        nar("换乘的渡轮很小，风浪里像个木匣。水手老杨在船尾抽烟，自言自语般地说——");
        nar('“沉钟镇？十七年前就没人出海了。<span class="horror">镇底下有口大钟，涨潮就响。</span> 听老人们讲，钟响一次，走一个人。”');
        nar("“你问为什么？要我讲——不是人走丢了，是钟<strong>收</strong>了他。”");
        sanity(-3, "浪声里，你第一次听见了它——很远，又很近");
      }
    },
    hotspots() {
      return [{ id: "ask", label: "问老杨更多" }, { id: "go", label: "船靠岸了 · 下船" }];
    },
    act(id) {
      if (id === "ask") {
        if (!S.flags.yang) {
          flag("yang");
          nar("老杨掐灭烟：“镇长说钟楼钥匙锁起来了，得镇上的人放行。先找潮声旅馆的老板娘——她那儿有镇徽。喏，北斗星底下那栋两层楼。”");
        } else nar("老杨摆摆手：“到了。老板娘姓陈，眼睛毒，心不坏。”");
      } else if (id === "go") {
        goto("square");
      }
    },
  };

  rooms.square = {
    name: "镇集广场", chapter: "第一章 · 登陆", art: artSquare,
    enter() {
      if (!S.seenOnce.square) {
        S.seenOnce.square = true;
        nar("广场中央的钟楼高得像根钉子，钟是黑的——<span class='horror'>像一块从海底捞上来的铁。</span>");
        if (!S.flags.bell_heard) {
          flag("bell_heard");
          Snd.bell(92);
          nar('<span class="cam">（就在你抬头时，钟——响了一声。）</span>');
          sanity(-2, "是……风吗？");
        }
      }
    },
    hotspots() {
      const hs = [
        { id: "inn", label: "潮声旅馆" },
        { id: "shop", label: "老药铺" },
        { id: "manor", label: "镇长宅邸" },
        { id: "bell", label: "钟楼" },
        { id: "mine", label: "教堂后 · 老矿井口" },
        { id: "gate", label: "后山 · 海崖裂谷" },
        { id: "well", label: "水井" },
        { id: "wat", label: "望塔 · 看大钟" },
      ];
      return hs;
    },
    act(id) {
      const go = (room, need, msg) => {
        if (need && !S.flags[need]) { nar(msg); return; }
        goto(room);
      };
      if (id === "inn") goto("inn");
      else if (id === "shop") goto("shop");
      else if (id === "manor") go("manor", "m1", "台阶上的老仆拦住你：“镇长不见生人——除非，你有镇徽。”");
      else if (id === "bell") go("belltower", "m2", "钟楼的门上了锁，一把黄铜大锁。去镇长宅邸要钥匙。");
      else if (id === "mine") go("mine_shaft", "m3", "老矿井口的闸门锈住了。总得有下井的理由——或许钟楼的历书里写着。");
      else if (id === "gate") go("tidal_gate", "oil_got", "海崖下的裂谷覆着潮水。你需要防潮油（药铺支线），还要等一次退潮。");
      else if (id === "well") {
        if (S.flags.note1_got) { nar("水井底只剩青苔。药方早被你取走了。"); return; }
        if (!S.flags.s1_start) { nar("水井深不见底，水面映着钟楼的影子。老药师似乎丢了什么……先问问药铺吧。"); return; }
        flag("note1_got"); give("note1");
        flag("well_done");
        nar("你在井底的石缝里摸到一张油纸——<span class='loot'>药方</span>。背面那行字让你脊背发凉：<span class='horror'>「井底再见」</span>。");
      }
      else if (id === "wat") {
        nar("大钟悬在黑铁架里，钟舌上缠着海藻。<span class='cam'>（你数了数——钟身有三道裂痕。）</span>");
        sanity(-2, "你盯着钟太久。它好像也盯着你");
      }
    },
  };

  rooms.inn = {
    name: "潮声旅馆", chapter: "第二章 · 内幕", art: artInn,
    enter() {
      if (!S.seenOnce.inn) {
        S.seenOnce.inn = true;
        nar("老板娘在账台后擦杯子，听见「沉钟镇」三个字，指节捏得发白。");
        nar("“房间给你留着。”她压低声音，“镇徽在账台下的铁箱里——密码是镇里谁都知道的那天。别看我，看船历。”");
      }
    },
    hotspots() {
      const hs = [{ id: "cab", label: "账台下铁箱（谜题）" }];
      if (S.flags.m1) hs.push({ id: "boss", label: "与老板娘深谈" });
      hs.push({ id: "rest", label: "回房休息" });
      hs.push({ id: "leave", label: "离开 · 回镇集广场" });
      return hs;
    },
    act(id) {
      if (id === "cab") {
        if (S.flags.m1) { nar("铁箱已经空了——镇徽就在你怀里，金属的凉。"); return; }
        pCabinet();
      } else if (id === "boss") {
        if (S.flags.boss_talked) { nar("老板娘的声音低下去：“钥匙拿到后……替我们一整个镇子，看一眼那口钟。”"); return; }
        flag("boss_talked");
        nar("老板娘盯着窗外的钟楼：“十七年前，我男人也在井里。那口钟收人，也给东西——一枚钥，一把笛，一只贝。”");
        nar("“镇长把钥匙给谁，谁就得替镇子守夜。你……真要去钟楼？”");
      } else if (id === "rest") {
        if (!S.flags.rest_once) { flag("rest_once"); sanity(30, "你睡了一觉。旅馆的被子有海腥味，但一夜无梦。"); }
        else sanity(6, "迷迷糊糊的午睡。潮声依旧，你渐渐听不大清了");
      } else if (id === "leave") {
        goto("square");
      }
    },
  };

  rooms.shop = {
    name: "老药铺", chapter: "第二章 · 内幕", art: artShop,
    enter() {
      if (!S.seenOnce.shop) {
        S.seenOnce.shop = true;
        nar("老药师正在捣药。见你进来，他瞥了一眼窗外，说：“买药？”");
      }
    },
    hotspots() {
      const hs = [{ id: "talk", label: "与老药师交谈" }];
      if (S.flags.well_done && !S.flags.oil_got) hs.push({ id: "give", label: "交还药方" });
      hs.push({ id: "leave", label: "回镇集广场" });
      return hs;
    },
    act(id) {
      if (id === "talk") {
        if (S.flags.s1_done) { nar("老药师在捣药：“下潜的时候，油要抹到胸口深。钟响的时候，别回头。”"); return; }
        if (!S.flags.s1_start) {
          flag("s1_start");
          dialog("老药师", [
            { label: "“听老板娘说，你是给下井的人配药的。”", fn: () => {
              nar("他苦笑：“钟啊。下过浪的人，回来都喊冷。我这里有一瓶<strong>防潮油</strong>——可惜配方的药方让我弄丢了。”");
              nar("“记性不好。你若是得闲，去广场那口水井看看……我大约是落在那儿了。”");
            } },
            { label: "告辞", fn: () => nar("老药师点点头：“井口窄，留心脚下。”") },
          ]);
        } else { nar("老药师望向你：“药方找到了吗？水井里湿气重，要当心。”"); }
      } else if (id === "give") {
        flag("s1"); flag("s1_done"); flag("oil_got"); give("oil");
        nar("老药师接过药方，愣了愣：“……好孩子。”他转身从药柜深处取出一瓶油——<span class='loot'>防潮油</span>。");
        nar('“下潜时涂在胸口。还有——「<span class="horror">井底再见</span>」那句话，不是你我要见面。是那里面的东西，在等你。”');
      } else if (id === "leave") {
        goto("square");
      }
    },
  };

  rooms.manor = {
    name: "镇长宅邸", chapter: "第二章 · 内幕", art: artManor,
    enter() {
      if (!S.seenOnce.manor) {
        S.seenOnce.manor = true;
        nar("镇长已经老了，看着像被潮水泡了二十年。桌上的铃铛在无风自动。");
      }
    },
    hotspots() {
      const hs = [{ id: "talk", label: "与镇长交谈" }];
      hs.push({ id: "leave", label: "告辞 · 回镇集广场" });
      return hs;
    },
    act(id) {
      if (id === "talk") {
        if (S.flags.m2) { nar("镇长背对着你：“钟楼钥匙你已经有了。去吧——历书拿走，别让它再响第三声。”"); return; }
        dialog("镇长宅邸", [
          { label: "“我要去钟楼。”", fn: () => {
            flag("m2"); give("keybell");
            nar("镇长盯了你很久，从怀里掏出一把黄铜大钥匙，重重放在桌上：“钟楼钥匙。”");
            nar("“顶层有五口钟。塔内石板上刻着怎么敲——<span class='gold'>先闻潮，再闻风；火在土前，魂在殿后。</span> 敲对了，暗格会开。历书在里头。”");
            nar("他顿了顿：“历书……写的是退潮的时刻。七月廿一，寅时。你要看巨钟，就在那时下海。”");
          } },
          { label: "“镇徽还给夫人。”", fn: () => nar("镇长摇头：“拿着。它护过镇子十七年，现在轮到它护你。”") },
        ]);
      } else if (id === "leave") {
        nar("镇长的铃铛仍在响。你知道那不是风。");
        goto("square");
      }
    },
  };

  rooms.belltower = {
    name: "钟楼 · 塔身", chapter: "第三章 · 钟谱", art: artTower,
    enter() {
      if (!S.seenOnce.belltower) {
        S.seenOnce.belltower = true;
        nar("钥匙咬合得很涩，像锈了十年的骨头。门终于开了——一股凉气卷出来，带着钟味。");
      }
    },
    hotspots() {
      const hs = [{ id: "top", label: "登上钟楼顶层（谜题）" }];
      if (S.flags.m3 && !S.flags.cellkey_got) hs.push({ id: "cellar", label: "下到地窖" });
      hs.push({ id: "leave", label: "离开 · 回镇集广场" });
      return hs;
    },
    act(id) {
      if (id === "top") {
        if (S.flags.m3) { nar("五口钟静悬。奏毕的暗格开着，历书已经在你手上。"); return; }
        pBells();
      } else if (id === "cellar") {
        flag("cellkey_got"); give("bellkey");
        nar('地窖里有一口石匣，渍着黑白的盐垢。你打开它——一枚温凉的<span class="loot">钟匙</span>。');
        nar('<span class="cam">（你松开手时才发觉，自己一直在攥着它。）</span>');
      } else if (id === "leave") {
        goto("square");
      }
    },
  };

  rooms.mine_shaft = {
    name: "老矿井口", chapter: "第四章 · 矿道", art: artMineGate,
    enter() {
      if (!S.seenOnce.mine_shaft) {
        S.seenOnce.mine_shaft = true;
        nar("井口的木架被海风啃成了白骨。三道轮盘立在闸门前，锈得发黑。告示板上的字被雨冲得模糊——还能认出三行。");
      }
    },
    hotspots() {
      const hs = [{ id: "board", label: "读工头告示板" }, { id: "valve", label: "扳动三道轮盘（谜题）" }];
      if (S.flags.m4) hs.push({ id: "down", label: "下井" });
      hs.push({ id: "leave", label: "回镇集广场" });
      return hs;
    },
    act(id) {
      if (id === "board") {
        if (!S.flags.board_read) {
          flag("board_read");
          nar('告示板：“本年矿闸操作：<span class="gold">先灌海水，山海顶住，再压星灯。</span> 无故启闸者，自付矿里风声。——工头 穆尔”');
        } else nar("告示板：“先灌海水，山海顶住，再压星灯。”");
      } else if (id === "valve") {
        if (S.flags.m4) { nar("轮盘已经扳到底。抽水声在井底稳定地响着。"); return; }
        if (!S.flags.board_read) { nar("三道轮盘：海、山、星。你需要知道操作顺序——先看看告示板吧。"); return; }
        pValves();
      } else if (id === "down") {
        goto("mine_deep");
      } else if (id === "leave") {
        goto("square");
      }
    },
  };

  rooms.mine_deep = {
    name: "矿道深处", chapter: "第四章 · 矿道", art: artMine,
    enter() {
      if (!S.seenOnce.mine_deep) {
        S.seenOnce.mine_deep = true;
        nar("矿道深处没有风，只有一种嗡嗡的、像钟余震的声音。矿灯照到尽头的黑暗时，光像被吞掉了。");
        nar("你听见脚步声——但那是你自己脚步的回声。<span class='horror'>快三步慢三步，你数着数着就数岔了。</span>");
        sanity(-6, "回声比你的脚步慢半拍。你不再数了");
      }
    },
    hotspots() {
      const hs = [{ id: "bones", label: "矿鬼……遗骸旁那具白骨前的骨笛" }];
      hs.push({ id: "pack", label: "查看遗骸旁的油布包（穆尔的遗书）" });
      hs.push({ id: "back", label: "原路返回矿井口" });
      return hs;
    },
    act(id) {
      if (id === "bones") {
        if (S.flags.bone_got) { nar("白骨静静躺着。骨笛已经在你手里。"); return; }
        if (!S.flags.bone_event) {
          flag("bone_event");
          nar("你弯腰时，矿灯灭了。黑暗里有什么在呼吸——潮湿、巨大、近在耳畔。");
          nar('<span class="cam">（……不是呼吸。是钟。它在你颅骨里响，一声，又一声。）</span>');
          Snd.sting(); Snd.bell(88);
          sanity(-25, "你再睁眼时，矿灯自行亮起。白骨的手里，多了一支骨笛");
        }
        flag("bone_got"); give("boneflute");
        nar("你拾起那支灰白的<strong>骨笛</strong>——笛孔共有七个，数到第七个时，潮声停了。");
      } else if (id === "pack") {
        if (S.flags.s2) { nar("油布包还在原地。穆尔的遗书你已经读过了。"); return; }
        flag("s2"); flag("miner_note"); give("note2");
        nar('你解开油布包——里面是一封写着<span class="loot">穆尔</span>名字的遗书。');
        nar('“……钟声二十年不断。今晚我亲自下井听，听清了：<span class="horror">不是钟在响，是有人替它数数。</span> 数到三，就要接一个。愿后来的人，把我埋在向阳的坡上。”');
        nar("（读完，你无端想起镇长打铃时望向海的那一眼。）");
      } else if (id === "back") {
        goto("mine_shaft");
      }
    },
  };
  rooms.mine_deep._post = function () {};

  rooms.tidal_gate = {
    name: "海崖裂谷", chapter: "第五章 · 退潮", art: artGate,
    enter() {
      if (!S.seenOnce.tidal_gate) {
        S.seenOnce.tidal_gate = true;
        if (S.flags.m3) nar("历书说，七月廿一寅时潮退至浅。崖下的裂谷安静地等待着。");
        else nar("裂谷下是墨色的水。没有历书，你不知道潮会在什么时候退。");
      }
    },
    hotspots() {
      const hs = [{ id: "wat", label: "观察潮位" }];
      if (S.flags.tide_wait) hs.push({ id: "dive", label: "涂上防潮油 · 下潜" });
      hs.push({ id: "leave", label: "回镇集广场" });
      return hs;
    },
    act(id) {
      if (id === "wat") {
        if (S.flags.tide_wait) { nar("潮水正在最低处。礁石上渗出绿光——是时候了。"); return; }
        if (!S.flags.m3) { nar("你需要知道退潮的时刻。钟楼顶层的潮汐历书里写着。"); return; }
        dialog("海崖裂谷", [
          { label: "等待一次潮汐（借历书推算，等至寅时）", fn: () => {
            flag("tide_wait");
            nar("你在礁石后等待。潮水像一块退下去的布，一寸一寸离开裂谷。寅时整，最浅的礁床露了出来——"),
            nar('<span class="mark">“午后的海，退成一个巨大的钟形。”</span>');
            sanity(-2, "等待的时候，你听见远处有钟在数数");
          } },
          { label: "算了，改日再来", fn: () => nar("你退离崖边。潮声在身后追了很久。") },
        ]);
      } else if (id === "dive") {
        if (!has("oil")) { nar("水太冷。你需要老药师的防潮油才能下潜。"); return; }
        nar("你涂好防潮油，浸入墨绿色的水中——冷得像被一只大手握住。");
        goto("shoal");
      } else if (id === "leave") {
        goto("square");
      }
    },
  };

  rooms.shoal = {
    name: "浅湾 · 水下", chapter: "第五章 · 退潮", art: artShoal,
    enter() {
      if (!S.seenOnce.shoal) {
        S.seenOnce.shoal = true;
        nar("浅湾的水能见度低得可怕。礁壁上挂着星星点点的磷光——你分辨不出哪些是真的，哪些是幻觉。");
        nar("耳膜里，钟声放大了十倍。<span class='cam'>（数了一，数了二……）</span>");
        sanity(-8, "水下无风，可你听见风在问你要不要数第三");
      }
    },
    hotspots() {
      const hs = [{ id: "pearl", label: "礁壁磷光点" }, { id: "rune", label: "读礁石碑文" }, { id: "up", label: "浮回裂谷" }];
      return hs;
    },
    act(id) {
      if (id === "pearl") {
        if (S.flags.seastar_got) { nar("磷光点都已归寂。星尘贝在你怀里发着温光。"); return; }
        if (!S.flags.pearl_try) {
          flag("pearl_try");
          nar("你向最近的一处磷光摸去——是幻觉。它在你指尖化成一缕银丝，钻进水底。");
          sanity(-8, "银丝消失的地方，黑暗收紧了一层");
        } else {
          flag("seastar_got"); give("seastar");
          nar("你摸向第二处磷光。它不动。它在等你。一枚<strong>星尘贝</strong>伏在礁壁上，月光进不来的地方，它自己发光。");
          nar("取下它的时候，你数到的那声钟响，恰好落下。");
        }
      } else if (id === "rune") {
        flag("rune_read");
        nar('<span class="gold">礁石碑文：</span>“北星青，东钟金，西渊绯。匙石笛贝，序不可乱。夜潮退时，巨钟可见。”');
      } else if (id === "up") {
        goto("tidal_gate");
      }
    },
  };

  rooms.sanctum_gate = {
    name: "圣所之门", chapter: "第五章 · 退潮", art: artSanctumGate,
    enter() {
      if (!S.seenOnce.sanctum_gate) {
        S.seenOnce.sanctum_gate = true;
        nar("裂谷的尽头,石门屏息而立。石门上的三孔与三件圣物完全吻合——钥、笛、贝。");
      }
    },
    hotspots() {
      const hs = [];
      if (has("bellkey") && has("boneflute") && has("seastar")) {
        if (!S.flags.m5_open) hs.push({ id: "open", label: "以三圣物开启圣所" });
        else hs.push({ id: "in", label: "进入共鸣厅" });
      } else {
        hs.push({ id: "need", label: "检查圣物孔（尚缺）" });
      }
      hs.push({ id: "exit", label: "返回海崖裂谷" });
      return hs;
    },
    act(id) {
      if (id === "open") {
        flag("m5"); flag("m5_open");
        nar("钟匙、骨笛、星尘贝逐一对入，石门深处的机括一层层松开——像有人替你把这扇门准备了十七年。");
        nar("门开时，海水的味道里混进一丝……温暖。");
      } else if (id === "in") {
        goto("sanctum");
      } else if (id === "need") {
        nar("三孔的形状：一枚匙形、一支笛形、一贝形。你还没有集齐（骨笛：矿道；星尘贝：浅湾；钟匙：钟楼地窖）。");
      } else if (id === "exit") {
        goto("tidal_gate");
      }
    },
  };

  rooms.sanctum = {
    name: "共鸣厅", chapter: "第六章 · 共鸣", art: artSanctum,
    enter() {
      if (!S.seenOnce.sanctum) {
        S.seenOnce.sanctum = true;
        nar("穹顶之下，巨钟静静伫立。它比广场上那口大一倍，钟身缠满海藻——但新得不像沉没之物。<span class='horror'>它在长锈，锈迹却是朝着钟心长的。</span>");
        sanity(-12, "你离钟十步。它像离你很近。近得听见你的心跳");
        if (!S.flags.rune_read) nar("（碑文似乎在别处——浅湾礁石上。）三根灯柱的密钥，刻在礁石碑文里。");
      }
    },
    hotspots() {
      const hs = [];
      if (!S.flags.m6) {
        if (!S.flags.disc_done) hs.push({ id: "disc", label: "共鸣盘 · 组装之钥（谜题）" });
        else hs.push({ id: "pillars", label: "三根灯柱（谜题）" });
      } else hs.push({ id: "final", label: "走向巨钟" });
      if (!S.flags.rune_read) hs.push({ id: "rune", label: "回想滩上那句碑文" });
      hs.push({ id: "exit", label: "退回圣所之门" });
      return hs;
    },
    act(id) {
      if (id === "disc") {
        if (!(has("bellkey") && has("boneflute") && has("seastar"))) { nar("共鸣盘的三处凹槽空着。圣物还未集齐。"); return; }
        pDisc(() => { flag("disc_done"); });
      } else if (id === "pillars") {
        pPillars(() => { flag("m6"); });
      } else if (id === "final") {
        finalChoice();
      } else if (id === "rune") {
        flag("rune_read");
        nar('<span class="gold">你闭上眼回想浅湾礁石上的刻字：</span>“北星青，东钟金，西渊绯。匙石笛贝，序不可乱。”');
      } else if (id === "exit") {
        goto("sanctum_gate");
      }
    },
  };

  /* ================= 终局 ================= */
  function finalChoice() {
    nar("巨钟开始自鸣——不是声音，是震动，沿着你的脚踝往上爬。钟底的黑水里，有什么在与你对视。");
    nar("你听清了那句低语：「<span class='horror'>三声已过，还差一声。来了的，要接着数。</span>」");
    const box = document.createElement("div");
    box.style.cssText = OV.box;
    box.appendChild(mk("巨 钟 之 下", OV.h2));
    box.appendChild(mk("潮水开始上涨。你只有一次选择。", OV.p));
    if (S.flags.m6) {
      box.appendChild(mkBtn("🔨 抡起钟绳，砸碎巨钟", OV.done, () => { ui.close(); showEnding("crash"); }));
      box.appendChild(mkBtn("🔔 敲响三声，念「吾名即钟，钟即吾名」", OV.done, () => { ui.close(); showEnding("keeper"); }));
    } else {
      box.appendChild(mk("（先完成共鸣之钥：组合圣物 + 点亮三柱，才能撼动巨钟。）", OV.hint));
    }
    box.appendChild(mkBtn("🌊 走向钟底黑水", OV.done, () => { ui.close(); showEnding("sunder_bottom"); }));
    box.appendChild(mkBtn("🚪 转身 · 离开", OV.done, () => { ui.close(); showEnding("leaver"); }));
    const wrap = document.createElement("div");
    wrap.style.cssText = OV.wrap;
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    const ui = { close: () => wrap.remove() };
  }

  const ENDINGS = {
    crash: {
      tag: "结 局 · 一", title: "钟声之外", tone: "tone-good",
      text: "钟绳在你手里断成两截——但第一声已经砸实了。巨钟从正中裂开，锈与海藻像内脏一样倾落，共鸣厅开始坍塌。\n\n你随潮水冲出裂谷，回头时，整个海湾都在崩落。沉钟镇从此听不见钟声了。\n\n十七年后，镇上的人说那口钟被打捞上来，成了一个报时的钟摆。没有人认得它了。\n\n只有你记得：钟裂开的那一瞬，你数到了第四声。而这一次，它没能数完。\n\n每年潮满，你都会梦见它的半张脸。它很知足，你说。",
    },
    keeper: {
      tag: "结 局 · 二", title: "守钟人", tone: "tone-night",
      text: "三声钟响。第三声落下时，潮水停了。\n\n「吾名即钟，钟即吾名。」\n\n你本以为自己会死在下一瞬间——但没有。钟底的黑水向你伸出手，像一位认识了十七年的故人。它把一切都交给了你：湾里的每一道潮汐，镇下的每一次涨落，和那句永远数不完的三声。\n\n沉钟镇恢复了海的沉默。人们不再失踪，也不再提起那口钟。\n\n只有走到海崖边的人，偶尔会看见一个背影蹲在礁石上，数着浪。\n\n他数得很慢。因为他替所有人，数着那一声还没落下的钟。",
    },
    sunder_bottom: {
      tag: "结 局 · 三", title: "沉于钟底", tone: "tone-bad",
      text: "你走向钟底的黑水。水凉得不需要更凉了。\n\n下沉的时候，你终于听清了那口钟在数什么——它在数自己还有几百年才能回到水面。而你是它等到的第一件会呼吸的东西。\n\n镇子依然安静。钟声照样在涨潮时响起，没人再提失踪的人。\n\n只有老板娘每晚擦杯子时，会多摆一付碗筷，碗里放着一枚镇徽。\n\n她总说，那个人还会回来的。\n\n钟底的回声这么回答：他已经回来了。",
    },
    leaver: {
      tag: "结 局 · 四", title: "离开者", tone: "tone-dim",
      text: "你转身离开了共鸣厅。身后没有追来任何东西——巨钟只发出了一声长长叹息，像海风把一段往事吹平。\n\n你坐最近的船离开了沉钟镇。发票、信、镇徽，全都留在了旅馆的床底。\n\n后来你在南方的城市里工作、结婚、变老。一切都好——除了每年涨潮的那几天，你会梦到自己站在一扇石门下，手里攥着三件圣物，手里攥着钥匙。\n\n梦里那口钟从不响。\n\n它只是抬起半张脸，问你：第三声，你还数不数了？\n\n你每次都认真地回答：不数了。\n\n然后你醒来，日历上写着七月廿一。窗外潮声正盛。",
    },
  };

  function showEnding(key, note) {
    const e = ENDINGS[key] || ENDINGS.sunder_bottom;
    collectEnding(key);
    const scr = byId("ending");
    scr.className = "screen " + e.tone;
    byId("ending-tag").textContent = e.tag;
    byId("ending-title").textContent = e.title;
    byId("ending-text").textContent = e.text;
    byId("game").style.display = "none";
    scr.style.display = "flex";
    save();
  }
  function collectEnding(key) {
    try {
      const a = JSON.parse(localStorage.getItem(END_KEY) || "[]");
      if (a.indexOf(key) < 0) a.push(key);
      localStorage.setItem(END_KEY, JSON.stringify(a));
    } catch (e) {}
  }
  function endingsCount() {
    try { return JSON.parse(localStorage.getItem(END_KEY) || "[]").length; } catch (e) { return 0; }
  }

  /* ================= 地图 ================= */
  const MAP = [
    { id: "square", x: 360, y: 250, label: "镇集广场", links: ["inn", "shop", "manor", "belltower", "mine_shaft", "tidal_gate"] },
    { id: "inn", x: 120, y: 90, label: "旅馆", links: ["square"] },
    { id: "shop", x: 620, y: 90, label: "药铺", links: ["square"] },
    { id: "manor", x: 620, y: 430, label: "镇长宅", links: ["square"] },
    { id: "belltower", x: 360, y: 60, label: "钟楼", links: ["square"] },
    { id: "mine_shaft", x: 100, y: 430, label: "矿井口", links: ["square"] },
    { id: "tidal_gate", x: 200, y: 250, label: "海崖裂谷", links: ["square"] },
    { id: "shoal", x: 520, y: 250, label: "浅湾水底", links: ["tidal_gate"] },
    { id: "sanctum", x: 360, y: 470, label: "共鸣厅", links: ["tidal_gate"] },
  ];
  function openMap() {
    const cur = MAP.find((m) => m.id === S.room);
    if (!cur) { nar("（你不在镇上的地图里——按原路返回即可。）"); return; }
    const pop = byId("map-pop");
    const svg = byId("map-svg");
    let s = '<rect width="720" height="520" fill="#0a0b10"/>' +
      '<path d="M0 250 Q 360 210 720 250" stroke="#16333f" stroke-width="90" fill="none" opacity="0.5"/>' +
      '<circle cx="360" cy="250" r="200" fill="none" stroke="#16222a" stroke-dasharray="4 6"/>';
    MAP.forEach((n) => {
      if (S.room === n.id) return;
      const ax = 60 + n.x * 0.85, ay = 40 + n.y * 0.85;
      const reachable = !!cur && (cur.links || []).includes(n.id);
      s += '<g>' +
        '<circle cx="' + ax + '" cy="' + ay + '" r="17" fill="' + (reachable ? "#1d2b2b" : "#14161c") + '" stroke="' + (reachable ? "#3f7d6a" : "#25282e") + '" stroke-width="2"' +
        (reachable ? ' style="cursor:pointer" data-go="' + n.id + '"' : "") + "></circle>" +
        '<text x="' + ax + '" y="' + (ay + 40) + '" text-anchor="middle" fill="' + (reachable ? "#8fbfa8" : "#3a3f3a") + '" font-size="14" font-family="serif">' + n.label + "</text>" +
        "</g>";
    });
    if (cur) {
      const ax = 60 + cur.x * 0.85, ay = 40 + cur.y * 0.85;
      s += '<circle cx="' + ax + '" cy="' + ay + '" r="22" fill="#c9a25a" stroke="#e6d3a3" stroke-width="2"><animate attributeName="r" values="19;25;19" dur="1.6s" repeatCount="indefinite"/></circle>' +
        '<text x="' + ax + '" y="' + (ay + 44) + '" text-anchor="middle" fill="#e6d3a3" font-size="14" font-family="serif">◉ ' + cur.label + "</text>";
    }
    svg.innerHTML = s;
    $$("[data-go]", svg).forEach((g) => g.addEventListener("click", () => { goto(g.dataset.go); closePop("map-pop"); }));
    pop.style.display = "flex";
  }

  /* ================= 提示 ================= */
  const HINTS = {
    study: ["木盒上的字提示了地名；信封角上也有——三个字。", "蜡封：「以此为名者，即为回信之人。」老屋的邮戳地址在哪？", "答案：沉、钟、镇。"],
    inn: ["老板娘让你看船历；馆内灶台后贴着一张旧船历。", "七月十五：大潮。写下日期。", "密码是 0-7-1-5。"],
    belltower: ["塔内石板刻着顺序；镇长也念过一遍。", "「先闻潮，再闻风；火在土前，魂在殿后。」", "顺序：潮 → 风 → 火 → 土 → 魂。"],
    mine_shaft: ["告示板上写得很清楚：灌水、顶山、压星。", "海 → 山 → 星。", "先选「海」，再选「山」，最后选「星」。"],
    tidal_gate: ["需要防潮油（药铺支线）方能下潜；需要历书推算退潮时刻。", "历书：七月廿一 · 寅时。选择“等待”。", "在裂谷选择「等待一次潮汐」，然后涂油下潜。"],
    shoal: ["照亮的一处是幻象；真正的星尘贝在第二处磷光。", "第一次摸到的是银丝幻觉。再去摸一次，那就是真的。", "继续点「礁壁磷光点」直到星尘贝入手。"],
    sanctum: ["碑文（浅湾礁石）给出灯柱色：北青、东金、西绯；铭牌给出组装序。", "共鸣盘：钟匙 → 骨笛 → 星尘贝；灯柱：北=青，东=金，西=绯。", "先组装（匙笛贝），再点「三根灯柱」——整盘选色后按铭文验证。"],
  };
  let hintIdx = 0;
  function openHint() {
    const list = HINTS[S.room];
    if (!list) { nar("（此处没有谜题。）"); return; }
    const idx = hintIdx % list.length; hintIdx++;
    nar('<span class="gold">🕯 提示 · ' + (idx + 1) + "/" + list.length + "：" + list[idx] + "</span>");
  }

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
      w.textContent = ["三声……", "第三声……", "谁在数数……", "钟底……"][Math.floor(Math.random() * 4)];
      w.style.left = 20 + Math.random() * 70 + "%";
      w.style.top = 20 + Math.random() * 50 + "%";
      document.body.appendChild(w);
      setTimeout(() => w.remove(), 6000);
    }
  }
  function renderRoom() {
    const r = rooms[S.room];
    byId("hud-room").textContent = r.name;
    byId("hud-chapter").textContent = r.chapter;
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
        sanity(25, "药力让钟声远了一些");
        renderInv(); closePop("item-pop");
      }
    };
    pop.style.display = "flex";
  }
  function itemArt(id) {
    const g = { badge: "🪙", keybell: "🗝", almanac: "📕", bellkey: "🔑", oil: "🧴", boneflute: "🦴", seastar: "🐚", note1: "📄", note2: "✉️", sedative: "💊" };
    return '<svg viewBox="0 0 120 110"><text x="60" y="82" text-anchor="middle" font-size="64">' + (g[id] || "❔") + "</text></svg>";
  }
  function closePop(id) { byId(id).style.display = "none"; }

  const CHAPTERS = {
    "序章 · 包裹": ["序 章", "包 裹", "雨夜，一枚无署名的木盒，与一句「钟响三声，必有归人」。", 70],
    "第一章 · 登陆": ["第 一 章", "登 陆", "渡轮靠岸。潮声旅馆、黑色大钟、与每一个闭口不谈的人。", 92],
    "第二章 · 内幕": ["第 二 章", "内 幕", "镇徽之下，是一张十七年没人打开的口子。", 110],
    "第三章 · 钟谱": ["第 三 章", "钟 谱", "五口钟的谱子刻在石板上——先闻潮，再闻风。", 96],
    "第四章 · 矿道": ["第 四 章", "矿 道", "井底的钟声，比你想象得更近。", 88],
    "第五章 · 退潮": ["第 五 章", "退 潮", "寅时。潮水退成一口钟的样子。", 110],
    "第六章 · 共鸣": ["第 六 章", "共 鸣", "它等了你十七年。第三声，还差一声。", 92],
  };

  function goto(room) {
    if (!rooms[room]) return;
    const prev = S.room === room ? S.room : S.room;
    S.room = room;
    const r = rooms[room];
    const chKey = r.chapter;
    byId("narration").innerHTML = "";
    renderRoom();
    r.enter();
    const ch = CHAPTERS[chKey];
    if (ch && prev !== room && !S.seenOnce["chap_" + chKey]) {
      S.seenOnce["chap_" + chKey] = true;
      showChapter(ch[0], ch[1], ch[2], ch[3]);
    }
  }
  function refreshUI() {
    if (!S.flags.m5 && has("bellkey") && has("boneflute") && has("seastar")) flag("m5");
    renderRoom();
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

  /* ================= 启动 ================= */
  function resetState() {
    Object.keys(S).forEach((k) => delete S[k]);
    Object.assign(S, { room: "study", sanity: 100, inv: [], qty: {}, flags: {}, seenOnce: {}, chapter: 1 });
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

  /* ================= 连线 ================= */
  byId("btn-start").addEventListener("click", () => { Snd.ensure(); startNew(); });
  byId("btn-continue").addEventListener("click", () => { Snd.ensure(); continueGame(); });
  byId("btn-map").addEventListener("click", () => byId("map-pop").style.display === "flex" ? closePop("map-pop") : openMap());
  byId("btn-log").addEventListener("click", () => byId("log-pop").style.display === "flex" ? closePop("log-pop") : openLog());
  byId("btn-hint").addEventListener("click", openHint);
  byId("btn-save").addEventListener("click", () => { save(); nar('<span class="mark">档案已封存。</span>'); });
  byId("btn-quit").addEventListener("click", () => {
    save();
    byId("game").style.display = "none";
    byId("title").style.display = "flex";
    byId("btn-continue").style.display = load() ? "" : "none";
    refreshEndingsLine();
  });
  byId("btn-replay").addEventListener("click", () => { localStorage.removeItem(SAVE_KEY); startNew(); });
  byId("btn-title").addEventListener("click", () => {
    byId("ending").style.display = "none";
    byId("title").style.display = "flex";
    byId("btn-continue").style.display = load() ? "" : "none";
    refreshEndingsLine();
  });
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => closePop(b.dataset.close)));
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "m") { if (byId("map-pop").style.display === "flex") closePop("map-pop"); else openMap(); }
    if (k === "q") { if (byId("log-pop").style.display === "flex") closePop("log-pop"); else openLog(); }
    if (k === "h") openHint();
    if (k === "s") { save(); nar('<span class="mark">档案已封存。</span>'); }
    if (k === "escape") $$(".overlay").forEach((o) => (o.style.display = "none"));
  });
  function refreshEndingsLine() {
    const n = endingsCount();
    byId("endings-line").textContent = n > 0 ? "结局收集：" + n + " / 4" : "";
  }

  /* 标题装饰：沉钟 */
  (function () {
    const svg = byId("title-svg");
    svg.innerHTML = '<svg viewBox="0 0 900 460" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><radialGradient id="tg" cx="0.5" cy="0.5" r="0.55"><stop offset="0" stop-color="#16ecff" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="900" height="460" fill="url(#tg)"/>' +
      bigBell(450, 300, 2.1, P.bell) +
      '<path d="M0 430 Q 220 414 450 430 T 900 430" stroke="#16333f" stroke-width="46" fill="none" opacity="0.6">' +
      '<animate attributeName="d" values="M0 430 Q 220 414 450 430 T 900 430;M0 430 Q 220 446 450 430 T 900 430;M0 430 Q 220 414 450 430 T 900 430" dur="9s" repeatCount="indefinite"/></path>' +
      tentacles(120, 452, 1.2, "#1b3a34", true) + tentacles(790, 452, 1.2, "#1b3a34", true) +
      "</svg>";
  })();

  refreshEndingsLine();
  if (load()) byId("btn-continue").style.display = "";
})();
