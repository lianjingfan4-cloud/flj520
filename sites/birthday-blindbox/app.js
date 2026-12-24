/* =============================================================================
 * 生日盲盒 app.js —— 零依赖、零后端、零埋点
 * 结构：工具 → 状态 → 加密 → 音效/粒子 → 渲染 → 事件
 * ============================================================================= */
(function () {
"use strict";

/* ---------------------------- 0. 小工具 ---------------------------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isHttp = /^https?:$/.test(location.protocol);

/* 答案归一化：全角→半角(NFKC)、忽略大小写、去掉所有空白与常见标点 */
function normalize(s) {
  return String(s == null ? "" : s)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\u00a0\u3000]/g, "")
    .replace(/[·—…,。、；;：:!！?？~～"'“”‘’()（）\[\]【】<>《》\-_+.·]/g, "");
}
function matchAnswer(input, aliases, mode) {
  const n = normalize(input);
  if (!n) return false;
  for (const raw of aliases || []) {
    const a = normalize(raw);
    if (!a) continue;
    if (n === a) return true;
    if (mode !== "exact") {
      // 宽松：互相包含即算对（短别名要求至少 2 字，避免“的”“了”误伤）
      const min = Math.min(2, a.length);
      if (n.length >= min && (n.includes(a) || (a.length >= 2 && a.includes(n)))) return true;
    }
  }
  return false;
}
const pad2 = (n) => String(n).padStart(2, "0");
function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) return "--:--";
  return Math.floor(sec / 60) + ":" + pad2(Math.floor(sec % 60));
}
function fmtDate(d) {
  if (!d) return "";
  const s = String(d).replace(/[.\/]/g, "-");
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? `${m[1]} 年 ${+m[2]} 月 ${+m[3]} 日` : s;
}

let toastTimer = null;
function toast(msg, ms) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), ms || 2200);
}

const PLACEHOLDER = "data:image/svg+xml;charset=utf8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#f7e6eb"/>
   <text x="200" y="240" font-size="20" fill="#b98d9b" text-anchor="middle" font-family="sans-serif">照片加载中…</text></svg>`);

/* ---------------------------- 1. 配置与状态 ---------------------------- */
const CFG = window.BB_CONFIG || {};
const meta = CFG.meta || {};
const gate = CFG.gate || {};
const feat = Object.assign({ confetti: true, typewriter: true, sound: true, nightMode: "auto", shareLockTip: true }, CFG.features);
const copy = Object.assign({ correctText: "答对啦！", wrongText: "差一点点", lockedToast: "先把前面的盲盒打开吧" }, CFG.copy);

const KEY = "bb:" + (meta.slug || "default") + ":" + (meta.version || 1);
const DEFAULTS = { passed: false, unlocked: [], prefs: {}, finished: false, attempts: {} };
let state = load();
let storageOK = true;
let DATA = { puzzles: CFG.puzzles || [], finale: CFG.finale || {} };   // 加密模式下会被替换

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULTS));
    return Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), JSON.parse(raw));
  } catch (e) { storageOK = false; return JSON.parse(JSON.stringify(DEFAULTS)); }
}
function save() {
  if (!storageOK) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) {
    storageOK = false;
    toast("这台设备不允许保存进度，刷新后会回到起点（微信无痕模式常见）", 3200);
  }
}
const pref = (k, d) => (state.prefs[k] === undefined ? d : state.prefs[k]);
function setPref(k, v) { state.prefs[k] = v; save(); }

const puzzleCount = () => DATA.puzzles.length;
const unlockedSet = () => new Set(state.unlocked);
function firstLockedIdx() {
  for (let i = 0; i < DATA.puzzles.length; i++) if (!unlockedSet().has(DATA.puzzles[i].id || ("q" + (i + 1)))) return i;
  return -1;
}

/* ---------------------------- 2. 口令 / 可选加密 ---------------------------- */
const SECRET = window.BB_SECRET || null;
const useSecret = !!(CFG.secret && CFG.secret.enabled && SECRET);

function b64ToBuf(b64) {
  const bin = atob(b64);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}
async function decryptPayload(pass) {
  if (!window.crypto || !crypto.subtle) throw new Error("insecure-context");
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", enc.encode(normalize(pass)), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64ToBuf(SECRET.salt), iterations: SECRET.iters || 150000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64ToBuf(SECRET.iv) }, key, b64ToBuf(SECRET.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
function checkPasscodePlain(input) {
  const pool = [gate.passcode].concat(gate.alternatives || []).filter(Boolean);
  if (!pool.length) return true;
  return matchAnswer(input, pool, "loose");
}
/* 是否需要口令页 */
function needGate() {
  if (gate.enabled === false) return false;
  return useSecret || !!gate.passcode || (gate.alternatives || []).length > 0;
}

/* 通过口令后调用；返回 true 表示拿到了可玩内容 */
let unlockInFlight = false;
async function tryPass(pass) {
  if (unlockInFlight) return false;
  unlockInFlight = true;
  try {
    if (useSecret) {
      if (!isHttp && location.protocol !== "file:") {
        $("gate-err").textContent = "当前打开方式不支持解密，请用 https 链接或 file:// 直接双击 index.html。";
        return false;
      }
      try {
        const payload = await decryptPayload(pass);
        if (!payload || !payload.puzzles) throw new Error("bad-payload");
        DATA = { puzzles: payload.puzzles, finale: payload.finale || {} };
      } catch (e) {
        $("gate-err").textContent = e && e.message === "insecure-context"
          ? "浏览器在 http 明文下禁用了加密功能，请改用 https 或本地文件打开。"
          : "暗号不对，解不开这份内容。";
        return false;
      }
    } else if (!checkPasscodePlain(pass)) {
      $("gate-err").textContent = copy.failText || gate.failText || "不对哦，再想想～";
      return false;
    }
    state.passed = true; save();
    fx.burst(0.6); snd.ding();
    go(firstLockedIdx() === -1 ? "finale" : "home");
    return true;
  } finally { unlockInFlight = false; }
}

/* ---------------------------- 3. 轻音效（WebAudio 现生成，不用素材） ---------------------------- */
const snd = (function () {
  let ctx = null;
  function ensure() {
    if (!feat.sound || !pref("sound", true)) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type, vol, delay) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0, c.currentTime);
    const t0 = c.currentTime + (delay || 0);
    g.gain.linearRampToValueAtTime(vol || 0.16, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  return {
    ding() { tone(880, 0.28, "triangle", 0.14); tone(1320, 0.34, "sine", 0.09, 0.09); },
    nope() { tone(300, 0.16, "sine", 0.1); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, "triangle", 0.12, i * 0.13)); },
  };
})();

/* ---------------------------- 4. 彩带粒子 ---------------------------- */
const fx = (function () {
  const cv = $("fx"); const ctx = cv && cv.getContext("2d");
  let parts = [], raf = 0, dpr = 1;
  const COLORS = ["#ff8fab", "#ffb3c6", "#f4b942", "#a8dadc", "#c8b6ff", "#ffffff"];
  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener("resize", resize, { passive: true }); resize();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function burst(scale) {
    if (!ctx) return;
    if (!feat.confetti || !pref("confetti", true)) return;
    if (feat.reduceMotionRespect !== false && reduced.matches) return;
    const n = Math.round(80 * (scale || 1));
    for (let i = 0; i < n; i++) {
      parts.push({
        x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight * 0.32 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 7, vy: -4 - Math.random() * 8,
        g: 0.14 + Math.random() * 0.1, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        s: 4 + Math.random() * 7, c: COLORS[(Math.random() * COLORS.length) | 0], life: 1,
      });
    }
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.004;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.62);
      ctx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(step);
    else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  return { burst };
})();

/* ---------------------------- 5. 打字机 ---------------------------- */
function typewrite(el, text, done) {
  const s = String(text || "");
  /* 同一段文字再次触发时直接补完，不能停在半句上还标记为已完成 */
  if (el.__typingText === s) { clearInterval(el.__timer); el.textContent = s; el.classList.add("done"); done && done(); return; }
  clearInterval(el.__timer);
  el.__typingText = s;
  if (!feat.typewriter || !pref("typewriter", true) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = s; el.classList.add("done"); done && done(); return;
  }
  el.textContent = ""; el.classList.remove("done");
  let i = 0;
  const finish = () => { clearInterval(el.__timer); el.textContent = s; el.classList.add("done"); done && done(); };
  el.__timer = setInterval(() => {
    i++; el.textContent = s.slice(0, i);
    if (i % 3 === 0) el.scrollTop = el.scrollHeight;
    if (i >= s.length) finish();
  }, 42);
  el.onclick = finish;
}

/* ---------------------------- 6. 音频/视频播放器 ---------------------------- */
const players = new Map();
let seq = 0;
function playerHTML(r, title, caption) {
  const pid = "pl" + (++seq);
  const bars = new Array(24).fill('<i></i>').join("");
  return `<div class="player" data-pid="${pid}">
    <button class="pbtn" data-act="toggle" data-src="${esc(r.src)}" aria-label="播放：${esc(title || "语音")}">▶</button>
    <div class="pmeta">
      <div class="rv-title">${esc(title || "一段语音")}</div>
      ${caption ? `<div class="rv-cap">${esc(caption)}</div>` : ""}
      <div class="wave">${bars}</div>
      <div class="ptime"><span class="cur">0:00</span> / <span class="dur">${fmtDate(r.date)}</span></div>
      <div class="pwarn"></div>
    </div></div>`;
}
function wirePlayers(root) {
  root.querySelectorAll(".pbtn[data-act]").forEach((btn) => {
    if (btn.__wired) return; btn.__wired = true;
    btn.addEventListener("click", () => toggle(btn));
  });
}
function toggle(btn) {
  const wrap = btn.closest(".player");
  const pid = wrap.getAttribute("data-pid");
  let rec = players.get(pid);
  if (!rec) {
    const a = new Audio();
    a.preload = "auto";
    a.src = btn.getAttribute("data-src");
    rec = { a, btn, wrap };
    players.set(pid, rec);
    a.addEventListener("timeupdate", () => paint(rec));
    a.addEventListener("loadedmetadata", () => paint(rec, true));
    a.addEventListener("ended", () => { btn.textContent = "▶"; btn.classList.remove("playing"); paint(rec); });
    a.addEventListener("error", () => {
      wrap.querySelector(".pwarn").textContent = "音频没找到：请检查 " + a.src.split("/").slice(-2).join("/") + " 是否存在、格式是否支持（推荐 mp3 / m4a）。";
      btn.textContent = "▶";
    });
  }
  const a = rec.a;
  if (a.paused) {
    // 先把别人的关掉，避免同时说话
    players.forEach((r) => { if (r !== rec && !r.a.paused) { r.a.pause(); r.btn.textContent = "▶"; r.btn.classList.remove("playing"); } });
    const p = a.play();
    if (p && p.catch) p.catch((err) => {
      const name = (err && err.name) || "";
      wrap.querySelector(".pwarn").textContent = name === "NotSupportedError"
        ? "这个格式浏览器放不了，换成 mp3 或 m4a 再试。"
        : "浏览器拦住了自动播放，请再点一次播放键。";
      btn.textContent = "▶";
    });
    else { btn.textContent = "❚❚"; btn.classList.add("playing"); }
  } else {
    a.pause(); btn.textContent = "▶"; btn.classList.remove("playing");
  }
}
function paint(rec, meta) {
  const a = rec.a, w = rec.wrap;
  const cur = w.querySelector(".cur"); if (cur) cur.textContent = fmtTime(a.currentTime);
  if (meta) { const d = w.querySelector(".dur"); if (d) d.textContent = fmtTime(a.duration); }
  const bars = w.querySelectorAll(".wave i");
  const ratio = a.duration ? a.currentTime / a.duration : 0;
  bars.forEach((b, i) => b.classList.toggle("on", i / bars.length <= ratio));
}

/* ---------------------------- 7. 渲染：奖励 ---------------------------- */
function rewardBlocks(p) {
  const r = p.reward || {};
  const label = { photo: "PHOTO · 一张照片", audio: "VOICE · 一段语音", card: "PRAISE · 一张夸夸卡", video: "VIDEO · 一段视频" }[r.kind] || "奖励";
  let body = "";
  if (r.kind === "photo") {
    body = `<div class="rv-photo" data-zoom="${esc(r.src)}" data-alt="${esc(r.alt || r.title || "")}">
      <img class="ph" src="${esc(r.src)}" alt="${esc(r.alt || r.title || "照片")}" loading="lazy" decoding="async"
           onload="this.classList.add('loaded')" onerror="BB.broken(this,'${esc(r.src)}')">
      <span class="rv-date">${esc(fmtDate(r.date))}</span></div>`;
  } else if (r.kind === "video") {
    body = `<div class="video-tile"><video controls playsinline webkit-playsinline="true" preload="metadata"
      ${r.poster ? `poster="${esc(r.poster)}"` : ""} src="${esc(r.src)}"></video>
      <span class="rv-date">${esc(fmtDate(r.date))}</span></div>`;
  } else if (r.kind === "audio") {
    body = playerHTML(r, r.title, r.caption);
  } else if (r.kind === "card") {
    const c = r.card || {};
    body = `<div class="praise"><div class="tag">${esc(c.tag || "夸夸卡")}</div>
      <div class="lines">${(c.lines || []).map((l) => `<p>${esc(l)}</p>`).join("")}</div>
      ${c.stamp ? `<div class="stamp">${esc(c.stamp)}</div>` : ""}</div>`;
  } else {
    body = `<p class="muted">这个奖励类型暂不支持：${esc(r.kind)}</p>`;
  }
  return `<div class="reveal-inner">
    <div class="rv-type">${esc(label)}${p.__debug ? " ·（调试跳过的）" : ""}</div>
    ${body}
    ${r.title && r.kind !== "audio" && r.kind !== "card" ? `<div class="rv-title" style="margin-top:10px">${esc(r.title)}</div>` : ""}
    ${r.caption && r.kind !== "audio" ? `<div class="rv-cap">${esc(r.caption)}</div>` : ""}
    <div class="rv-cap tw" style="margin-top:10px"></div>
  </div>`;
}
window.BB = {
  broken(img, src) {
    const d = document.createElement("div");
    d.className = "broken";
    d.textContent = "照片没加载出来 → " + src + "（确认 assets 里的文件名和大小写一致）";
    img.replaceWith(d);
  },
};

/* 懒加载兜底：图片可能在我们挂事件之前就已解码完成（命中缓存），
   这种情况 onload 不会再触发，会让照片一直 opacity:0 看不见。 */
function reviveImgs(root) {
  if (!root) return;
  root.querySelectorAll("img").forEach((im) => {
    if (im.complete && im.naturalWidth === 0 && !im.classList.contains("loaded")) BB.broken(im, im.getAttribute("src"));
    else if (im.complete) im.classList.add("loaded");
    /* 某些内核（含隐藏视口）会把 loading=lazy 的图永远挂在“不下载”，超时后强制拉 */
    setTimeout(() => { if (im.isConnected && !im.complete) im.loading = "eager"; }, 1200);
    setTimeout(() => { if (im.isConnected && im.naturalWidth) im.classList.add("loaded"); }, 2600);
  });
}

/* ---------------------------- 8. 视图切换 ---------------------------- */
const VIEWS = ["gate", "home", "quiz", "finale"];
let current = "gate";
function go(name) {
  current = name;
  VIEWS.forEach((v) => { const el = $("view-" + v); if (el) el.hidden = v !== name; });
  $("dock-home").setAttribute("aria-current", String(name === "home"));
  $("dock-quiz").setAttribute("aria-current", String(name === "quiz"));
  $("dock-finale").setAttribute("aria-current", String(name === "finale"));
  if (name === "quiz") renderQuiz();
  if (name === "home") renderHome();
  if (name === "finale") renderFinale();
  syncBar();
  window.scrollTo(0, 0);
}
function syncBar() {
  const n = state.unlocked.length, t = puzzleCount();
  $("prog-num").textContent = n; $("prog-total").textContent = t;
  $("bar-fill").style.width = (t ? (n / t) * 100 : 0) + "%";
  $("bar").setAttribute("aria-valuenow", n); $("bar").setAttribute("aria-valuemax", t);
}

/* ---------------------------- 9. 首页 ---------------------------- */
function renderHome() {
  $("home-title").textContent = meta.title || "生日快乐";
  $("home-sub").textContent = meta.subtitle || "";
  $("home-kicker").textContent = meta.from || "";
  $("home-intro").textContent = copy.homeIntro || "";
  $("home-rules").innerHTML = esc(copy.homeRules || "") + '<br><span class="tiny">' + esc(copy.footNote || "") + "</span>";
  $("gate-label") && ($("gate-label").textContent = gate.label || "输入暗号");
  $("gate-hint").textContent = (useSecret ? "暗号就是解密钥匙（内容已加密，猜不出来）" : (gate.hint || ""));

  // 倒计时
  const cd = $("countdown");
  const bd = meta.birthdayDate ? new Date(String(meta.birthdayDate).replace(/-/g, "/") + " 00:00:00") : null;
  if (bd && !isNaN(bd)) {
    const now = new Date();
    const days = Math.ceil((bd - now) / 86400000);
    cd.hidden = false;
    cd.innerHTML = days > 0 ? `距离生日还有 <b>${days}</b> 天`
      : days === 0 ? `今天就是你的生日 🎂`
      : `生日快乐 · <b>${Math.abs(days)}</b> 天前`;
  } else cd.hidden = true;

  // 已收集货架
  const shelf = $("shelf"); const list = DATA.puzzles;
  $("shelf-wrap").hidden = state.unlocked.length === 0;
  shelf.innerHTML = list.map((p, i) => {
    const on = unlockedSet().has(p.id || "q" + (i + 1));
    const r = p.reward || {};
    const inner = !on ? '<span class="lk">🔒</span>'
      : r.kind === "photo" ? `<img src="${esc(r.src)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'🖼'}))">`
      : r.kind === "audio" ? "🎧" : r.kind === "video" ? "🎬" : "💌";
    return `<button class="chip ${on ? "on" : ""}" data-open="${i}" ${on ? "" : "disabled"}
      aria-label="${on ? "回看" + (r.title || "奖励") : "未解锁"}">${inner}</button>`;
  }).join("");
}

/* ---------------------------- 10. 答题页 ---------------------------- */
let viewIdx = 0;      // 当前展示的题目（可能是回看）
let revealMode = null; // null | 'new' | 'preview'

function renderQuiz() {
  const locked = firstLockedIdx();
  if (revealMode === "preview") { /* 回看，保留 viewIdx */ }
  else if (locked === -1) { go("finale"); return; }
  else viewIdx = locked;

  const p = DATA.puzzles[viewIdx];
  if (!p) { go("home"); return; }
  $("q-label").textContent = p.label || `第 ${viewIdx + 1} 个盲盒`;
  $("q-text").textContent = p.question || "";
  $("hints").innerHTML = ""; $("hints").classList.remove("on");
  $("feedback").textContent = ""; $("feedback").className = "feedback";
  $("answer-input").value = "";
  $("btn-skip").hidden = !pref("debug", false);
  const already = unlockedSet().has(p.id || "q" + (viewIdx + 1));
  $("answer-form").hidden = already || revealMode === "new";
  const rv = $("reveal");
  if (already && revealMode !== "new") showReveal(viewIdx, "preview");
  else rv.hidden = true;
}

function showReveal(i, mode) {
  const p = DATA.puzzles[i];
  const rv = $("reveal");
  rv.hidden = false;
  $("reveal-inner").innerHTML = rewardBlocks(p);
  wirePlayers($("reveal-inner"));
  reviveImgs($("reveal-inner"));
  $("btn-next").textContent = (firstLockedIdx() === -1 || mode === "preview")
    ? (firstLockedIdx() === -1 ? "去最终页 →" : "看完了") : "收下啦，继续";
  const tw = rv.querySelector(".tw");
  if (tw) { tw.textContent = ""; if (p.successText) typewrite(tw, p.successText); }
  rv.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
}

function submitAnswer(e) {
  e.preventDefault();
  const p = DATA.puzzles[viewIdx];
  const val = $("answer-input").value.trim();
  const fb = $("feedback");
  if (!val) { fb.textContent = "先写点什么吧～"; fb.className = "feedback bad"; return; }
  const ok = matchAnswer(val, p.answers, p.match);
  if (ok) {
    const id = p.id || "q" + (viewIdx + 1);
    if (!unlockedSet().has(id)) { state.unlocked.push(id); }
    save(); syncBar();
    fb.textContent = copy.correctText + "（" + (viewIdx + 1) + "/" + puzzleCount() + "）";
    fb.className = "feedback ok";
    revealMode = "new";
    $("answer-form").hidden = true;
    snd.ding(); fx.burst(1);
    showReveal(viewIdx, "new");
    if (firstLockedIdx() === -1) snd.fanfare();
  } else {
    state.attempts[viewIdx] = (state.attempts[viewIdx] || 0) + 1; save();
    fb.textContent = copy.wrongText; fb.className = "feedback bad";
    snd.nope();
    revealHints(Math.min(1 + Math.floor(state.attempts[viewIdx] / 2), (p.hints || []).length));
    $("answer-input").select();
  }
}
function revealHints(n) {
  const p = DATA.puzzles[viewIdx];
  const ul = $("hints");
  ul.innerHTML = (p.hints || []).slice(0, n).map((h) => `<li>${esc(h)}</li>`).join("");
  ul.classList.toggle("on", n > 0);
}
function nextAfterReveal() {
  const wasPreview = revealMode === "preview";
  revealMode = null;
  if (wasPreview) { go(current === "finale" ? "finale" : "home"); return; }
  if (firstLockedIdx() === -1) { go("finale"); }
  else { renderQuiz(); window.scrollTo({ top: 0, behavior: "smooth" }); }
}
function renderHomeShelfSilently() { /* 进度已由 syncBar 更新，回首页时再重绘货架 */ }

/* ---------------------------- 11. 最终页 ---------------------------- */
function unlockedRewards() {
  const set = unlockedSet();
  return DATA.puzzles.filter((p, i) => set.has(p.id || "q" + (i + 1))).map((p) => p.reward || {});
}
function renderFinale() {
  const f = DATA.finale || {};
  $("f-title").textContent = f.title || "专属生日页面";
  $("f-sub").textContent = f.subtitle || "";
  $("f-kicker").textContent = copy.finaleEntryText || "";

  /* 照片墙 / 时间线 */
  let items = unlockedRewards().filter((r) => r.kind === "photo" || r.kind === "video");
  if (f.timelineSort === "date") items = items.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  $("wall").innerHTML = items.length ? items.map((r) => {
    if (r.kind === "video") {
      return `<div class="tile video-tile"><video controls playsinline preload="none"
        ${r.poster ? `poster="${esc(r.poster)}"` : ""} src="${esc(r.src)}"></video>
        <div class="cap">${esc(r.title || "视频")} · ${esc(fmtDate(r.date))}</div></div>`;
    }
    return `<button class="tile" data-zoom="${esc(r.src)}" data-alt="${esc(r.alt || r.title || "")}">
      <img src="${esc(r.src)}" alt="${esc(r.alt || r.title || "照片")}" loading="lazy" decoding="async"
           onerror="BB.broken(this,'${esc(r.src)}')">
      <span class="cap">${esc(r.title || "")}${r.date ? " · " + esc(fmtDate(r.date)) : ""}</span></button>`;
  }).join("") : '<p class="muted">还没有已解锁的照片。答对题目后会自动出现在这里。</p>';
  reviveImgs($("wall"));

  /* 夸夸卡墙 */
  let praises = (f.praises || []).slice();
  if (f.mergePuzzleCards === true) {
    unlockedRewards().filter((r) => r.kind === "card").forEach((r) => praises.push(r.card || {}));
  }
  $("praises").innerHTML = praises.length ? praises.map((c) => `<div class="praise">
    <div class="tag">${esc(c.tag || "夸夸卡")}</div>
    <div class="lines">${(c.lines || []).map((l) => `<p>${esc(l)}</p>`).join("")}</div>
    ${c.stamp ? `<div class="stamp">${esc(c.stamp)}</div>` : ""}</div>`).join("")
    : '<p class="muted">在 config.js 的 finale.praises 里写你的 5 条夸夸文案。</p>';

  /* 语音区 */
  const voices = unlockedRewards().filter((r) => r.kind === "audio");
  $("voice-list").innerHTML = voices.length
    ? voices.map((r) => `<div class="voice-item">${playerHTML(r, r.title, r.caption)}</div>`).join("")
    : '<p class="muted">解锁带语音的盲盒后，这里会出现播放按钮。</p>';
  wirePlayers($("voice-list"));

  /* 祝福 */
  const bl = $("blessing");
  const text = (f.blessing || []).join("\n\n");
  if (!bl.__done) { typewrite(bl, text, () => { bl.__done = true; }); }
  else { bl.textContent = text; bl.classList.add("done"); }
  $("f-sign").textContent = f.sign || "";

  /* 彩蛋 */
  const egg = $("egg"); const box = $("egg-box");
  const e = f.easterEgg || {};
  egg.hidden = !(e.enabled && firstLockedIdx() === -1);
  egg.setAttribute("aria-label", e.hint || "彩蛋");
  if (!egg.hidden) toast(e.hint || "", 2600);
  box.innerHTML = "";

  buildPrintArea();
}
function buildPrintArea() {
  const f = DATA.finale || {};
  $("print-area").innerHTML =
    `<h1>${esc(f.title || "专属生日页面")}</h1>` +
    (f.blessing || []).map((x) => `<p>${esc(x)}</p>`).join("") +
    `<p>${esc(f.sign || "")}</p>`;
}

/* 彩蛋点击 */
$("egg").addEventListener("click", () => {
  const e = (DATA.finale || {}).easterEgg || {};
  const box = $("egg-box");
  if (!box.hidden) { box.hidden = true; $("egg").setAttribute("aria-expanded", "false"); return; }
  box.hidden = false; $("egg").setAttribute("aria-expanded", "true");
  box.innerHTML = `<div class="praise"><div class="tag">${esc(e.title || "彩蛋")}</div>
    <div class="lines">${(e.lines || []).map((l) => `<p>${esc(l)}</p>`).join("")}</div></div>
    ${e.image ? `<div class="rv-photo" style="margin-top:12px" data-zoom="${esc(e.image)}"><img class="ph" src="${esc(e.image)}" alt="彩蛋" loading="lazy" onerror="BB.broken(this,'${esc(e.image)}')"></div>` : ""}`;
  snd.fanfare(); fx.burst(1.4);
});

/* ---------------------------- 12. 灯箱 ---------------------------- */
document.addEventListener("click", (ev) => {
  const z = ev.target.closest("[data-zoom]");
  if (z) {
    const src = z.getAttribute("data-zoom");
    $("lightbox-img").src = src;
    $("lightbox-img").alt = z.getAttribute("data-alt") || "";
    $("lightbox-cap").textContent = (z.getAttribute("data-alt") || "") + "　（长按可保存 / 截图）";
    $("lightbox").hidden = false;
    return;
  }
  const open = ev.target.closest("[data-open]");
  if (open) {
    viewIdx = +open.getAttribute("data-open");
    revealMode = "preview";
    go("quiz");
    showReveal(viewIdx, "preview");
  }
});
$("lightbox-close").addEventListener("click", () => { $("lightbox").hidden = true; });
$("lightbox").addEventListener("click", (e) => { if (e.target.id === "lightbox") $("lightbox").hidden = true; });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { $("lightbox").hidden = true; closeSheet(); }
});

/* ---------------------------- 13. 纪念卡（canvas 现场绘制） ---------------------------- */
function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    if (isHttp) im.crossOrigin = "anonymous";      // 便于 http 部署后仍能导出图片
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}
async function makeCard() {
  const f = DATA.finale || {};
  const c = Object.assign({ width: 1080, height: 1440, accent: "#ff8fab" }, f.card);
  const cv = document.createElement("canvas");
  cv.width = c.width; cv.height = c.height;
  const x = cv.getContext("2d");
  const W = c.width, H = c.height;
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#fff8f9"); g.addColorStop(1, "#ffe9f0");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = c.accent; x.lineWidth = 6;
  roundRect(x, 40, 40, W - 80, H - 80, 42); x.stroke();

  x.fillStyle = "#2b2226";
  x.textAlign = "center";
  x.font = "bold 66px -apple-system,'PingFang SC',sans-serif";
  x.fillText(meta.title || "生日快乐", W / 2, 165);
  x.font = "30px -apple-system,'PingFang SC',sans-serif";
  x.fillStyle = "#8a6f78";
  x.fillText(fmtDate(meta.birthdayDate) + " · " + (f.title || "专属生日页面"), W / 2, 215);

  /* 照片网格（最多 5 张） */
  const photos = unlockedRewards().filter((r) => r.kind === "photo");
  const cols = photos.length >= 3 ? 3 : Math.max(1, photos.length);
  const rows = Math.ceil(photos.length / cols) || 1;
  const gx = 60, gy = 250, gw = W - 120;
  const cell = Math.min((gw - (cols - 1) * 16) / cols, 300);
  let drew = 0;
  for (let i = 0; i < photos.length; i++) {
    try {
      const im = await loadImage(photos[i].src);
      const cx = gx + (i % cols) * (cell + 16), cy = gy + Math.floor(i / cols) * (cell * 1.25 + 16);
      x.save(); roundRect(x, cx, cy, cell, cell * 1.25, 18); x.clip();
      drawCover(x, im, cx, cy, cell, cell * 1.25); x.restore();
      drew++;
    } catch (e) { /* 单张失败不影响整卡 */ }
  }
  let ty = gy + rows * (cell * 1.25 + 16) + 30;

  /* 夸夸卡摘要 */
  x.textAlign = "left";
  x.fillStyle = "#2b2226";
  x.font = "30px -apple-system,'PingFang SC',sans-serif";
  const lines = (f.praises || []).slice(0, 3).map((p) => "✦ " + (p.lines && p.lines[0] || "")).filter((s) => s.length > 2);
  lines.forEach((l) => {
    if (ty > H - 170) return;
    x.fillText(wrap(x, l, W - 160)[0], 80, ty); ty += 48;
  });

  x.textAlign = "center";
  x.fillStyle = c.accent; x.font = "bold 34px -apple-system,'PingFang SC',sans-serif";
  x.fillText((c.title || "纪念卡") + " · 已解锁 " + state.unlocked.length + "/" + puzzleCount(), W / 2, H - 110);
  x.fillStyle = "#a58c95"; x.font = "24px -apple-system,sans-serif";
  x.fillText(c.footer || "", W / 2, H - 68);

  let dataURL = null;
  try { dataURL = cv.toDataURL("image/png"); } catch (e) { dataURL = null; }
  if (!dataURL) {
    toast("浏览器不允许把照片导出成图片（本地 file:// 打开时常见）。已改用打印方式，你在打印预览里“另存为 PDF”即可。", 4200);
    window.print(); return;
  }
  if (drew === 0 && photos.length) toast("照片都没画进纪念卡，检查一下 assets 路径。", 3200);
  // 展示在灯箱：微信里长按即可保存，比 download 更可靠
  $("lightbox-img").src = dataURL; $("lightbox-img").alt = "生日纪念卡";
  $("lightbox-cap").textContent = "长按图片保存 · 或截图留念";
  $("lightbox").hidden = false;
  try {
    const a = document.createElement("a");
    a.href = dataURL; a.download = "birthday-card.png"; a.click();
  } catch (e) { /* 不支持下载就算了，灯箱里已经有图 */ }
  fx.burst(1.2);
}
function roundRect(x, a, b, w, h, r) {
  x.beginPath();
  x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
  x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
}
function drawCover(x, im, a, b, w, h) {
  const s = Math.max(w / im.width, h / im.height);
  const dw = im.width * s, dh = im.height * s;
  x.drawImage(im, a + (w - dw) / 2, b + (h - dh) / 2, dw, dh);
}
function wrap(ctx, text, maxW) {
  const out = []; let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW) { out.push(line); line = ch; }
    else line += ch;
  }
  if (line) out.push(line);
  return out;
}

/* ---------------------------- 14. 设置面板 ---------------------------- */
function openSheet() {
  $("sheet-mask").hidden = false; $("sheet").hidden = false;
  paintSwitch("op-night", pref("night", false));
  paintSwitch("op-confetti", pref("confetti", true));
  paintSwitch("op-typewriter", pref("typewriter", true));
  paintSwitch("op-sound", pref("sound", true));
  paintSwitch("op-debug", pref("debug", false));
  paintSwitch("op-bgm", pref("bgm", false));
  $("sec-note").innerHTML = useSecret
    ? "本副本已开启 <b>内容加密</b>：题目与文案在 secrets.js 里是密文，口令错了解不出来。"
    : "本副本是<b>纯静态</b>：懂技术的人查看源码能看到题目与答案路径。极度私密的内容请用 tools/encrypt.mjs 加密，或做轻后端。<br>· 页面不上传任何数据，进度只存本机 localStorage。";
}
function closeSheet() { $("sheet-mask").hidden = true; $("sheet").hidden = true; }
function paintSwitch(id, on) { $(id).setAttribute("aria-checked", String(!!on)); }

/* 背景音乐 */
let bgmEl = null;
function setBgm(on) {
  const src = ((DATA.finale || {}).bgm || {}).src;
  if (!on) { if (bgmEl) { bgmEl.pause(); } return; }
  if (!src) { toast("没配背景音乐：在 config.js 的 finale.bgm.src 填路径"); return; }
  if (!bgmEl) { bgmEl = new Audio(src); bgmEl.loop = ((DATA.finale || {}).bgm || {}).loop !== false; bgmEl.volume = 0.5; bgmEl.onerror = () => toast("背景音乐没找到：" + src); }
  const p = bgmEl.play(); if (p && p.catch) p.catch(() => toast("浏览器拦住了播放，再点一次开关"));
}

function applyTheme() {
  const night = pref("night", false);
  const mode = feat.nightMode || "auto";
  document.documentElement.setAttribute("data-theme", night ? "night" : (mode === "on" ? "night" : mode === "off" ? "day" : "auto"));
  const c = document.querySelector('meta[name="theme-color"]');
  if (c) c.setAttribute("content", night ? "#16121a" : "#fff6f7");
}

/* ---------------------------- 15. 事件接线 ---------------------------- */
$("gate-form").addEventListener("submit", (e) => { e.preventDefault(); tryPass($("gate-input").value); });
$("answer-form").addEventListener("submit", submitAnswer);
$("btn-hint").addEventListener("click", () => {
  const p = DATA.puzzles[viewIdx]; const shown = $("hints").children.length;
  revealHints(Math.min(shown + 1, (p.hints || []).length));
});
$("btn-next").addEventListener("click", nextAfterReveal);
$("btn-back-home").addEventListener("click", () => { revealMode = null; go("home"); });
$("btn-skip").addEventListener("click", () => {
  const p = DATA.puzzles[viewIdx]; const id = p.id || "q" + (viewIdx + 1);
  if (!unlockedSet().has(id)) state.unlocked.push(id);
  p.__debug = true; save(); revealMode = "new"; $("answer-form").hidden = true; showReveal(viewIdx, "new"); syncBar();
});
$("btn-start").addEventListener("click", () => {
  if (firstLockedIdx() === -1) go("finale"); else go("quiz");
});
$("dock-home").addEventListener("click", () => go("home"));
$("dock-quiz").addEventListener("click", () => {
  if (!state.passed) { go("gate"); return; }
  if (firstLockedIdx() === -1) go("finale"); else go("quiz");
});
$("dock-finale").addEventListener("click", () => {
  if (!state.passed) { go("gate"); return; }
  if (firstLockedIdx() !== -1 && !pref("debug", false)) { toast(copy.lockedToast); return; }
  go("finale");
});
$("dock-set").addEventListener("click", openSheet);
$("sheet-close").addEventListener("click", closeSheet);
$("sheet-mask").addEventListener("click", closeSheet);
$("op-night").addEventListener("click", () => { const v = !pref("night", false); setPref("night", v); paintSwitch("op-night", v); applyTheme(); });
$("op-confetti").addEventListener("click", () => { const v = !pref("confetti", true); setPref("confetti", v); paintSwitch("op-confetti", v); });
$("op-typewriter").addEventListener("click", () => { const v = !pref("typewriter", true); setPref("typewriter", v); paintSwitch("op-typewriter", v); });
$("op-sound").addEventListener("click", () => { const v = !pref("sound", true); setPref("sound", v); paintSwitch("op-sound", v); if (v) snd.ding(); });
$("op-debug").addEventListener("click", () => { const v = !pref("debug", false); setPref("debug", v); paintSwitch("op-debug", v); if (current === "quiz") renderQuiz(); toast(v ? "调试模式已开启：可跳题、可直看最终页" : "调试模式已关闭"); });
$("op-bgm").addEventListener("click", () => { const v = !pref("bgm", false); setPref("bgm", v); paintSwitch("op-bgm", v); setBgm(v); });
$("op-reset").addEventListener("click", () => {
  if (!confirm("清空已解锁进度、提示和设置？素材不会删除。")) return;
  players.forEach((r) => { try { r.a.pause(); } catch (e) {} }); players.clear();
  try { localStorage.removeItem(KEY); } catch (e) {}
  state = JSON.parse(JSON.stringify(DEFAULTS));
  save(); applyTheme(); closeSheet();
  go(needGate() ? "gate" : "home");
  toast("已重置，回到起点");
});
$("btn-card").addEventListener("click", makeCard);
$("btn-print").addEventListener("click", () => window.print());

/* 防误触刷新丢进度 */
addEventListener("beforeunload", (e) => {
  if (revealMode === "new") { e.preventDefault(); e.returnValue = ""; }
});
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });

/* ---------------------------- 16. 启动 ---------------------------- */
(function boot() {
  applyTheme();
  syncBar();
  renderHome();
  /* 加密模式：密钥不落盘，每次打开都要重新输暗号 */
  const gateNeeded = needGate() && (!state.passed || useSecret);
  if (gateNeeded) {
    go("gate");
    if (useSecret) $("gate-label").textContent = gate.label || "输入暗号解锁内容";
    $("gate-input").focus({ preventScroll: true });
  } else {
    go(firstLockedIdx() === -1 ? "finale" : "home");
  }
  if (!storageOK) toast("当前环境禁止本地存储，刷新后进度会丢失（可用无痕/微信缓存导致）", 3600);
  document.title = meta.title || "生日盲盒";
})();

})();
