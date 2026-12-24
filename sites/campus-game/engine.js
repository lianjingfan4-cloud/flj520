/* ==========================================================
   校园文字冒险 · 引擎
   分工：data.js 管内容，本文件管规则、渲染、存档、可选 AI 润色。
   数值与结局 100% 本地结算；AI 只能改写文字，改不了数值。
   ========================================================== */

const SAVE_KEY = 'campus-run-v1';
const ARCHIVE_KEY = 'campus-archive-v1';
const MAP_KEY = 'campus-map-v1';
const CFG_KEY = 'campus-cfg-v1';
const TOTAL_DAYS = 14;
const AFF_KEYS = ['zhou', 'lin', 'chen'];
const SPOT_TYPE = { dorm: '宿舍', canteen: '食堂', field: '操场', library: '图书馆', lake: '水边', gate: '校门口' };
const SPOT_ORDER = ['dorm', 'canteen', 'field', 'library', 'lake', 'gate'];

let S = null;
let CFG = { ai: false, base: '', model: '', key: '' };
let ARCHIVES = [];
let scene = null;
let nightChoices = [];
let rng = Math.random;

/* ---------------- 工具 ---------------- */
const $ = sel => document.querySelector(sel);
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const pick = arr => arr[Math.floor(rng() * arr.length)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function makeRng(seed) {
  let t = (seed >>> 0) || 1;
  return function () { t ^= t << 13; t >>>= 0; t ^= t >> 17; t ^= t << 5; t >>>= 0; return t / 4294967296; };
}

/* ---------------- 存档 ---------------- */
function loadCfg() { try { Object.assign(CFG, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); } catch (e) {} }
function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); } catch (e) {} }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function loadRun() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function loadArchives() { try { return JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '[]'); } catch (e) { return []; } }
function saveArchive() { try { localStorage.setItem(ARCHIVE_KEY, JSON.stringify(ARCHIVES)); } catch (e) {} }

/* ---------------- 地图 ---------------- */
function mapNames() {
  const school = SCHOOLS[S ? S.school : 'sjtu'];
  let custom = {};
  try { custom = (JSON.parse(localStorage.getItem(MAP_KEY) || '{}') || {})[school.id] || {}; } catch (e) {}
  const out = {};
  SPOT_ORDER.forEach(k => {
    out[k] = {
      name: (custom[k] && custom[k].name) || school.spots[k].name,
      tag: (custom[k] && custom[k].tag) || school.spots[k].tag,
    };
  });
  return out;
}

function ctx() {
  const school = SCHOOLS[S.school], f = school.flavor, n = mapNames();
  return {
    you: S.name, dept: S.dept, school: school.school, campus: school.campus,
    dorm: n.dorm.name, canteen: n.canteen.name, field: n.field.name,
    library: n.library.name, lake: n.lake.name, gate: n.gate.name,
    tree: f.tree, bird: f.bird, close: f.close, bike: f.bike, hill: f.hill,
  };
}
const fill = t => String(t == null ? '' : t).replace(/\{(\w+)\}/g, (m, k) => {
  const v = ctx()[k]; return v == null ? m : v;
});

/* ---------------- 开局 ---------------- */
function newRun(schoolId, name, dept, seed) {
  rng = makeRng(seed);
  S = {
    school: schoolId, name: name || '你', dept: dept || '还没想好专业',
    day: 1, seed: seed || 1, weather: '', spotToday: null, nightResult: null,
    stats: { li: 62, mood: 55, gpa: 48, spark: 50 },
    aff: { zhou: 0, lin: 0, chen: 0 },
    flags: {}, items: [], done: [], threadIdx: { zhou: 0, lin: 0, chen: 0 },
    log: [], phase: 'spot',
  };
  scene = null;
  startDay();
  save();
  render();
}

const DECAY = { mood: -3, gpa: -2, spark: -3, li: 3 };

function startDay(firstRun) {
  S.weather = pick(SCHOOLS[S.school].weather);
  S.phase = 'spot';
  S.spotToday = null;
  S.nightResult = null;
  if (firstRun || S.day <= 1) { S.decayNote = ''; }
  else {
    const chips = [];
    for (const k in DECAY) {
      const v = DECAY[k];
      const before = S.stats[k];
      S.stats[k] = clamp(before + v);
      if (S.stats[k] !== before) chips.push(`${STATS[k].name} ${v > 0 ? '+' : ''}${S.stats[k] - before}`);
    }
    S.decayNote = '一夜过去：' + chips.join(' · ') + '。这就是学期的磨损——什么都不做也会往下掉。';
  }
  const hits = ECHOES.filter(e => { try { return e.if(S); } catch (err) { return false; } });
  S.dayEcho = hits.length ? pick(hits).line : '';
}

/* ---------------- 抽取 ---------------- */
function spotUnlocked(k) {
  if (k === 'lake') return S.day >= 4;
  if (k === 'gate') return S.day >= 2 || S.aff.chen >= 5;
  return true;
}

function threadAtSpot(spot) {
  for (const c of AFF_KEYS) {
    const i = S.threadIdx[c];
    if (i >= 3) continue;
    const id = c + '-' + (i + 1);
    const t = THREADS.find(x => x.id === id);
    if (t && t.spot === spot && S.day >= t.day) return t;
  }
  return null;
}

function choiceAvailable(c) {
  if (c.need && !S.flags[c.need]) return false;
  if (c.needDay && S.day < c.needDay) return false;
  if (c.needAffAny && !AFF_KEYS.some(k => S.aff[k] >= c.needAffAny)) return false;
  return true;
}

function drawEvent(spot) {
  const t = threadAtSpot(spot);
  if (t) return { ev: t, isThread: true };
  const pool = EVENTS.filter(e => {
    if (e.spot !== spot) return false;
    if (e.once && S.done.includes(e.id)) return false;
    if (e.minDay && S.day < e.minDay) return false;
    if (e.maxDay && S.day > e.maxDay) return false;
    if (e.need && !S.flags[e.need]) return false;
    return true;
  });
  if (!pool.length) return null;
  const bag = [];
  pool.forEach(e => { for (let i = 0; i < (e.weight || 1); i++) bag.push(e); });
  return { ev: pick(bag), isThread: false };
}

/* ---------------- 结算 ---------------- */
function applyFx(fx) {
  const chips = [];
  if (!fx) return chips;
  for (const k in fx) {
    let v = fx[k];
    if (AFF_KEYS.includes(k)) {
      S.aff[k] = clamp(S.aff[k] + v);
      chips.push({ label: FX_LABEL[k], v, kind: 'aff' });
    } else if (S.stats[k] != null) {
      /* 橡皮筋：越接近两端，收益越小，所以十四天内很难把四项全部拉满 */
      const cur = S.stats[k];
      const band = v > 0 ? 0.4 + 0.6 * (100 - cur) / 60 : 0.4 + 0.6 * cur / 60;
      v = Math.sign(fx[k]) * Math.max(1, Math.round(Math.abs(fx[k]) * Math.min(1.15, band)));
      S.stats[k] = clamp(cur + v);
      chips.push({ label: FX_LABEL[k], v, kind: 'stat' });
    }
  }
  return chips;
}

function commitChoice(c) {
  const chips = applyFx(c.fx);
  if (c.aff) chips.push(...applyFx(c.aff));
  if (c.flag) S.flags[c.flag] = true;
  if (c.item && !S.items.includes(c.item)) S.items.push(c.item);
  if (!S.done.includes(scene.ev.id)) S.done.push(scene.ev.id);
  if (scene.isThread) {
    S.threadIdx[scene.ev.char] += 1;
    if (S.threadIdx[scene.ev.char] >= 3) S.flags[scene.ev.char + '-beat'] = true;
  }
  S.log.push({
    day: S.day, spot: mapNames()[scene.spot].name, title: fill(scene.ev.title),
    who: scene.ev.who || scene.ev.char || null,
    choice: fill(c.t), note: fill(c.note), chips, thread: scene.ev.char || null,
  });
  scene.result = { c, chips };
  S.phase = 'result';
  save();
  if (CFG.ai && CFG.key) aiOutcome();
  render();
}

/* ---------------- 渲染：顶栏 ---------------- */
function header() {
  const school = SCHOOLS[S.school];
  const h = el('header', 'top');
  h.appendChild(el('div', 'brand', `<b>${esc(school.school)}</b><span>${esc(school.campus)} · 十四天</span>`));
  h.appendChild(el('div', 'day', `<span class="dnum">第 ${S.day} 天</span><span class="dof">/${TOTAL_DAYS}</span><span class="wx">${esc(S.weather)}</span>`));
  const bar = el('div', 'stats');
  for (const k in STATS) {
    bar.appendChild(el('div', 'stat', `<span class="lbl">${STATS[k].name}</span><span class="val">${S.stats[k]}</span>
      <span class="track"><i style="width:${S.stats[k]}%;background:${STATS[k].color}"></i></span>`));
  }
  h.appendChild(bar);
  const tools = el('div', 'tools');
  [['map', '地图'], ['cast', '人物'], ['arch', '档案'], ['set', '设置']].forEach(([a, t]) => {
    const b = el('button', 'ghost', t);
    b.addEventListener('click', () => openModal(a));
    tools.appendChild(b);
  });
  h.appendChild(tools);
  return h;
}

/* ---------------- 渲染：侧栏 ---------------- */
function castCard(key) {
  const c = CHARS[key], v = S.aff[key];
  let status = c.statuses[0][1];
  c.statuses.forEach(([th, txt]) => { if (v >= th) status = txt; });
  return el('div', 'cast-card', `<img src="${c.img}" alt="${c.name}">
    <div class="cc-body"><b>${c.name}</b><span class="cc-role">${esc(c.role)}</span>
    <span class="cc-aff">好感 ${v}<i><u style="width:${clamp(v * 2)}%"></u></i></span>
    <p>${esc(fill(status))}</p></div>`);
}

function renderSide() {
  const side = el('aside', 'side');
  side.appendChild(el('div', 'player-card', `<b>${esc(S.name)}</b><span>${esc(S.dept)}</span>
    <span class="pc-sub">在这张地图上走了 ${S.day} 天 · 记了 ${S.log.length} 件事</span>`));
  side.appendChild(el('h4', 'sec-title', '今天会遇到的人'));
  const cast = el('div', 'cast');
  AFF_KEYS.forEach(k => cast.appendChild(castCard(k)));
  side.appendChild(cast);
  if (S.items.length) {
    side.appendChild(el('h4', 'sec-title', '身上带着'));
    side.appendChild(el('div', 'items', S.items.map(i => `<span class="item">${esc(i)}</span>`).join('')));
  }
  side.appendChild(el('h4', 'sec-title', '最近记下来的事'));
  const arc = el('div', 'mini-arc');
  const recent = S.log.slice(-3).reverse();
  if (!recent.length) arc.appendChild(el('p', 'empty', '还没有。选一个地方出发。'));
  recent.forEach(l => arc.appendChild(el('div', 'mini', `<span>D${l.day}</span><b>${esc(l.title)}</b><i>${esc(l.choice)}</i>`)));
  side.appendChild(arc);
  return side;
}

/* ---------------- 渲染：地点卡 ---------------- */
function renderSpotPicker() {
  const wrap = el('div', 'spots');
  const names = mapNames();
  SPOT_ORDER.forEach(k => {
    const open = spotUnlocked(k);
    const th = open ? threadAtSpot(k) : null;
    const card = el('button', 'spot-card' + (open ? '' : ' locked'));
    card.innerHTML = `<img src="${SPOT_IMG[k]}" alt=""><span class="sc-in">
      <span class="sc-type">${SPOT_TYPE[k]}</span>
      <b>${esc(names[k].name)}</b><span class="sc-tag">${esc(names[k].tag)}</span>
      ${th ? '<span class="sc-hook">今天这里有人在等你</span>' : ''}
      ${open ? '' : '<span class="sc-lock">还没走到那里</span>'}</span>`;
    if (open) card.addEventListener('click', () => goSpot(k));
    wrap.appendChild(card);
  });
  return wrap;
}

function goSpot(k) {
  const d = drawEvent(k);
  S.spotToday = k;
  S.flags[k + '-open'] = true;
  if (!d) { S.phase = 'night'; startNight(); save(); return render(); }
  scene = {
    spot: k, ev: d.ev, isThread: d.isThread,
    lines: d.ev.lines.map(fill), result: null, aiIntro: null, aiBusy: false,
  };
  S.phase = 'event';
  save();
  render();
  if (CFG.ai && CFG.key) aiIntro();
}

/* ---------------- 渲染：场景 / 结果 / 夜晚 ---------------- */
function deltaChips(chips) {
  const box = el('div', 'chips');
  chips.forEach(c => box.appendChild(el('span', 'chip ' + (c.v >= 0 ? 'up' : 'down') + ' ' + c.kind,
    `${c.label} ${c.v >= 0 ? '+' : ''}${c.v}`)));
  return box;
}

function castRow(ev) {
  const key = ev.char || ev.who;
  if (!key || !CHARS[key]) return null;
  const c = CHARS[key];
  return el('div', 'with-row', `<img src="${c.img}" alt=""><span>在场：<b>${c.name}</b> · ${esc(c.role)}</span>`);
}

function renderScene() {
  const box = el('div', 'scene');
  const names = mapNames();
  box.appendChild(el('div', 'scene-head', `<span class="sh-spot">${esc(names[scene.spot].name)}</span>
    <span class="sh-day">第 ${S.day} 天 · ${esc(S.weather)}</span>`));
  const card = el('div', 'event-card' + (scene.isThread ? ' thread' : ''));
  card.appendChild(el('div', 'ec-img', `<img src="${SPOT_IMG[scene.spot]}" alt="">`));
  const body = el('div', 'ec-body');
  body.appendChild(el('h3', 'ec-title', esc(fill(scene.ev.title)) + (scene.isThread ? '<span class="thread-chip">角色支线</span>' : '')));
  const row = castRow(scene.ev);
  if (row) body.appendChild(row);
  if (scene.aiIntro) body.appendChild(el('p', 'line ai', '✦ ' + esc(scene.aiIntro)));
  scene.lines.forEach(l => body.appendChild(el('p', 'line', esc(l))));
  if (S.dayEcho) body.appendChild(el('p', 'line echo', esc(S.dayEcho)));
  const ch = el('div', 'choices');
  const live = (scene.ev.choices || []).filter(choiceAvailable);
  live.forEach((c, i) => {
    const b = el('button', 'choice', `<span class="c-num">${i + 1}</span><span>${esc(fill(c.t))}</span>`);
    b.addEventListener('click', () => commitChoice(c));
    ch.appendChild(b);
  });
  body.appendChild(ch);
  const foot = el('div', 'ec-foot');
  foot.appendChild(el('span', 'engine-tag',
    CFG.ai && CFG.key ? (scene.aiBusy ? 'AI 正在写…' : 'AI 当场写：开（数值仍由本地结算）') : '本地剧情引擎 · 离线'));
  const cp = el('button', 'link-btn', '复制这段给 AI 续写');
  cp.addEventListener('click', copyScene);
  foot.appendChild(cp);
  body.appendChild(foot);
  card.appendChild(body);
  box.appendChild(card);
  return box;
}

function renderResult() {
  const box = el('div', 'scene');
  const names = mapNames();
  box.appendChild(el('div', 'scene-head', `<span class="sh-spot">${esc(names[scene.spot].name)}</span><span class="sh-day">结果</span>`));
  const card = el('div', 'event-card result' + (scene.isThread ? ' thread' : ''));
  const body = el('div', 'ec-body');
  body.appendChild(el('p', 'line you', '你选了：「' + esc(fill(scene.result.c.t)) + '」'));
  body.appendChild(el('p', 'line', esc(fill(scene.result.c.note))));
  if (scene.result.aiText) body.appendChild(el('p', 'line ai', '✦ ' + esc(scene.result.aiText)));
  body.appendChild(deltaChips(scene.result.chips));
  if (scene.result.c.flag) body.appendChild(el('p', 'line echo', '这一条已经自动写进你的校园支线档案。'));
  const b = el('button', 'primary', S.day >= TOTAL_DAYS ? '第十四天到了 · 看结局' : '天黑了 · 继续');
  b.addEventListener('click', () => {
    if (S.day >= TOTAL_DAYS) return finish();
    S.phase = 'night'; startNight(); scene = scene; save(); render();
  });
  body.appendChild(b);
  card.appendChild(body);
  box.appendChild(card);
  return box;
}

function startNight() {
  S.nightResult = null;
  const pool = NIGHT.filter(n => !n.needAffAny || AFF_KEYS.some(k => S.aff[k] >= n.needAffAny));
  const bag = pool.slice();
  nightChoices = [];
  while (nightChoices.length < 3 && bag.length) nightChoices.push(bag.splice(Math.floor(rng() * bag.length), 1)[0]);
}

function renderNight() {
  const box = el('div', 'scene');
  box.appendChild(el('div', 'scene-head', `<span class="sh-spot">夜里</span><span class="sh-day">第 ${S.day} 天 · 收工之前</span>`));
  const card = el('div', 'event-card night');
  const body = el('div', 'ec-body');
  body.appendChild(el('h3', 'ec-title', '今天还剩两个小时'));
  body.appendChild(el('p', 'line', '白天那一次你已经用掉了。剩下的这点时间属于你自己，别浪费在后悔上。'));
  if (!S.nightResult) {
    const ch = el('div', 'choices vertical');
    nightChoices.forEach((n, i) => {
      const b = el('button', 'choice', `<span class="c-num">${i + 1}</span><span><b>${esc(n.title)}</b><br><small>${esc(fill(n.lines[0]))}</small></span>`);
      b.addEventListener('click', () => {
        const chips = applyFx(n.fx);
        if (n.flag) S.flags[n.flag] = true;
        S.nightResult = { title: n.title, note: n.note, chips };
        save(); render();
      });
      ch.appendChild(b);
    });
    body.appendChild(ch);
  } else {
    body.appendChild(el('p', 'line you', '你选了：「' + esc(S.nightResult.title) + '」'));
    body.appendChild(el('p', 'line', esc(S.nightResult.note)));
    body.appendChild(deltaChips(S.nightResult.chips));
    const b = el('button', 'primary', S.day >= TOTAL_DAYS ? '看结局' : '睡觉 · 第 ' + (S.day + 1) + ' 天');
    b.addEventListener('click', () => {
      if (S.day >= TOTAL_DAYS) return finish();
      S.day += 1; S.nightResult = null; startDay(); save(); render();
    });
    body.appendChild(b);
  }
  card.appendChild(body);
  box.appendChild(card);
  return box;
}

function render() {
  if (!S) return showCover();
  const root = $('#app');
  root.innerHTML = '';
  root.appendChild(header());
  const main = el('main', 'main');
  const col = el('div', 'col');
  if (S.phase === 'spot') {
    col.appendChild(el('div', 'prompt', '<b>今天去哪儿？</b><span>一天只够去一个地方。去了就回不来了。</span>'));
    if (S.decayNote) col.appendChild(el('div', 'decay-note', esc(S.decayNote)));
    col.appendChild(renderSpotPicker());
  } else if (S.phase === 'event') {
    col.appendChild(renderScene());
  } else if (S.phase === 'result') {
    col.appendChild(renderResult());
  } else if (S.phase === 'night') {
    col.appendChild(renderNight());
  }
  main.appendChild(col);
  main.appendChild(renderSide());
  root.appendChild(main);
  save();
}

/* ---------------- 结局 ---------------- */
function pickEnding() {
  for (const e of ENDINGS) {
    if (e.needFlags && !e.needFlags.every(f => S.flags[f])) continue;
    if (e.if && !e.if(S)) continue;
    return e;
  }
  return ENDINGS[ENDINGS.length - 1];
}

function finish() {
  const ending = pickEnding();
  const school = SCHOOLS[S.school];
  const run = {
    id: Date.now(), schoolKey: S.school, school: school.school, campus: school.campus,
    name: S.name, dept: S.dept, ending: ending.title, tag: ending.tag,
    lines: ending.lines, stats: { ...S.stats }, aff: { ...S.aff },
    threads: AFF_KEYS.filter(k => S.flags[k + '-beat']).length, log: S.log.slice(),
  };
  ARCHIVES.unshift(run);
  if (ARCHIVES.length > 30) ARCHIVES.length = 30;
  saveArchive();
  S.flags.ended = ending.id;
  save();
  const root = $('#app');
  root.innerHTML = '';
  root.appendChild(header());
  const box = el('div', 'ending');
  box.appendChild(el('div', 'end-kicker', '第十四天 · 本学期结束'));
  box.appendChild(el('h2', 'end-title', esc(ending.title)));
  box.appendChild(el('div', 'end-tag', esc(ending.tag)));
  ending.lines.forEach(l => box.appendChild(el('p', 'end-line', esc(l))));
  const sum = el('div', 'end-sum');
  for (const k in STATS) sum.appendChild(el('span', 'end-stat', `${STATS[k].name} <b>${S.stats[k]}</b>`));
  AFF_KEYS.forEach(k => sum.appendChild(el('span', 'end-stat aff', `${CHARS[k].name} <b>${S.aff[k]}</b>`)));
  box.appendChild(sum);
  box.appendChild(el('h4', 'sec-title', '这一趟攒下的校园支线'));
  box.appendChild(archiveTable(S.log));
  const acts = el('div', 'end-acts');
  const b1 = el('button', 'primary big', '再来一局（换一条路走）');
  b1.addEventListener('click', () => { localStorage.removeItem(SAVE_KEY); S = null; showCover(); });
  const b2 = el('button', 'ghost big', '导出这局为 Markdown');
  b2.addEventListener('click', () => exportRun(run));
  acts.appendChild(b1); acts.appendChild(b2);
  box.appendChild(acts);
  root.appendChild(box);
}

function archiveTable(log) {
  const d = el('div', 'arc-list');
  if (!log || !log.length) { d.appendChild(el('p', 'empty', '这一局没有留下记录。')); return d; }
  log.forEach(l => {
    const who = l.who && CHARS[l.who] ? ' · ' + CHARS[l.who].name : '';
    d.appendChild(el('div', 'arc-item' + (l.thread ? ' with-thread' : ''),
      `<span class="ai-day">D${l.day}</span><div class="ai-body"><b>${esc(l.title)}</b>
       <span class="ai-spot">${esc(l.spot)}${who}</span>
       <p>你选了：${esc(l.choice)}</p><p class="ai-note">${esc(l.note)}</p></div>`));
  });
  return d;
}

function exportRun(run) {
  const school = SCHOOLS[run.schoolKey] || SCHOOLS[S.school];
  let md = `# ${run.ending}\n\n`;
  md += `- 地图：${school.school} ${school.campus}\n- 玩家：${run.name}（${run.dept}）\n- 标签：${run.tag || ''}\n`;
  md += `- 收工时：体力 ${run.stats.li} · 心情 ${run.stats.mood} · 学业 ${run.stats.gpa} · 灵感 ${run.stats.spark}\n`;
  md += `- 好感：周砚 ${run.aff.zhou} · 林朝 ${run.aff.lin} · 老陈 ${run.aff.chen}\n\n## 校园支线\n\n`;
  run.log.forEach(l => { md += `### 第 ${l.day} 天 · ${l.title}（${l.spot}）\n\n**选择：** ${l.choice}\n\n${l.note}\n\n`; });
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '校园支线-' + run.ending + '-' + run.id + '.md';
  a.click();
}

/* ---------------- 封面 ---------------- */
function showCover() {
  const root = $('#app');
  root.innerHTML = '';
  const cover = el('div', 'cover');
  cover.appendChild(el('div', 'cover-kicker', 'AI 文字冒险 · 以你的学校为地图'));
  cover.appendChild(el('h1', 'cover-title', '十四天'));
  cover.appendChild(el('p', 'cover-sub',
    '宿舍、食堂、操场、图书馆是四张地点卡。每天选一个地方出发，触发一次随机事件，撞见三个固定的人——延毕的师兄、夜跑的医学生、东门炒粉摊的老陈。十四天后，你选过的每一件事自动变成你的校园支线档案。'));
  const form = el('div', 'cover-form');
  const sel = el('div', 'school-pick');
  sel.dataset.id = 'sjtu';
  ['sjtu', 'xjtu', 'mine'].forEach(id => {
    const s = SCHOOLS[id];
    const b = el('button', 'sch' + (id === 'sjtu' ? ' on' : ''), `<b>${esc(s.school)}</b><span>${esc(s.campus)}</span>`);
    b.addEventListener('click', () => {
      sel.querySelectorAll('.sch').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); sel.dataset.id = id;
    });
    sel.appendChild(b);
  });
  form.appendChild(sel);
  const n = el('input', 'inp'); n.placeholder = '怎么称呼你'; n.value = '阿松';
  const d = el('input', 'inp'); d.placeholder = '专业（会出现在剧情里）'; d.value = '材料科学与工程';
  const ins = el('div', 'inputs'); ins.appendChild(n); ins.appendChild(d);
  form.appendChild(ins);
  cover.appendChild(form);
  const acts = el('div', 'cover-acts');
  const go = el('button', 'primary big', '出发 · 第 1 天');
  go.addEventListener('click', () => newRun(sel.dataset.id, n.value.trim(), d.value.trim(), (Date.now() % 99991) + 7));
  acts.appendChild(go);
  const saved = loadRun();
  if (saved && !saved.flags.ended) {
    const cont = el('button', 'ghost big', `继续上一局 · 第 ${saved.day} 天 · ${esc(SCHOOLS[saved.school].school)}`);
    cont.addEventListener('click', () => {
      S = saved; rng = makeRng(saved.seed || 1);
      scene = null;
      if (S.phase === 'night') startNight();
      render();
    });
    acts.appendChild(cont);
  }
  if (ARCHIVES.length) {
    const a = el('button', 'link-btn big', `查看历史档案（${ARCHIVES.length} 局）`);
    a.addEventListener('click', () => openModal('arch'));
    acts.appendChild(a);
  }
  cover.appendChild(acts);
  cover.appendChild(el('p', 'cover-note',
    '双击本文件夹里的 index.html 就能玩，不需要联网。想让 AI 当场写剧情：进「设置」填一个 API Key，或者点事件卡右下角「复制这段给 AI 续写」，粘给任意对话助手。'));
  root.appendChild(cover);
}

/* ---------------- 弹窗 ---------------- */
function openModal(kind) {
  const mask = el('div', 'mask');
  const box = el('div', 'modal');
  const close = () => mask.remove();
  mask.addEventListener('click', e => { if (e.target === mask) close(); });
  const title = { map: '地图 · 地点卡', arch: '校园支线档案', cast: '三个固定角色', set: '设置' }[kind];
  box.appendChild(el('div', 'modal-head', `<b>${title}</b><button class="x" type="button">×</button>`));
  box.querySelector('.x').addEventListener('click', close);
  const body = el('div', 'modal-body');

  if (kind === 'map') {
    body.appendChild(el('p', 'modal-tip', '地点名是我按交大常见场景写的占位名。改成你学校真实的地名，剧情里的称呼应会自动跟着换。改完立刻生效并记住。'));
    const names = mapNames();
    SPOT_ORDER.forEach(k => {
      const row = el('div', 'map-row');
      row.appendChild(el('span', 'mr-type', SPOT_TYPE[k]));
      const ni = el('input', 'map-name'); ni.value = names[k].name;
      const ti = el('input', 'map-tag'); ti.value = names[k].tag;
      const put = () => setMapName(k, ni.value, ti.value);
      ni.addEventListener('change', put); ti.addEventListener('change', put);
      row.appendChild(ni); row.appendChild(ti);
      body.appendChild(row);
    });
    body.appendChild(el('p', 'modal-tip', '想加新的地点卡？在 data.js 的 EVENTS 里给某个 spot 写事件，或在 SCHOOLS 里加一所学校。'));
  }

  if (kind === 'arch') {
    if (!ARCHIVES.length) body.appendChild(el('p', 'empty', '还没有打完的一局。打满十四天，结局和支线会自动存进这里，跨浏览器不清档就一直留着。'));
    ARCHIVES.forEach(r => {
      const card = el('div', 'arch-run');
      card.appendChild(el('b', null, esc(r.ending)));
      card.appendChild(el('span', 'ar-meta', `${esc(r.school)} · ${esc(r.name)} / ${esc(r.dept)} · 走完支线 ${r.threads}/3 · 记录 ${r.log.length} 条`));
      card.appendChild(el('span', 'ar-stats', `体力 ${r.stats.li} · 心情 ${r.stats.mood} · 学业 ${r.stats.gpa} · 灵感 ${r.stats.spark} ‖ 周砚 ${r.aff.zhou} · 林朝 ${r.aff.lin} · 老陈 ${r.aff.chen}`));
      const list = archiveTable(r.log);
      list.style.display = 'none';
      const acts = el('div', 'ar-acts');
      const show = el('button', 'link-btn', '展开这一局');
      show.addEventListener('click', () => { list.style.display = list.style.display === 'none' ? '' : 'none'; });
      const exp = el('button', 'link-btn', '导出 Markdown');
      exp.addEventListener('click', () => exportRun(r));
      acts.appendChild(show); acts.appendChild(exp);
      card.appendChild(acts); card.appendChild(list);
      body.appendChild(card);
    });
  }

  if (kind === 'cast') {
    AFF_KEYS.forEach(k => {
      const c = CHARS[k];
      const done = S ? S.threadIdx[k] : 0;
      body.appendChild(el('div', 'cast-full', `<img src="${c.img}" alt="">
        <div><b>${c.name}</b><span>${esc(c.role)}</span><p>${esc(c.tone)}</p>
        <p class="cf-thread">支线《${c.thread}》 · 已走完 ${done}/3 · 当前好感 ${S ? S.aff[k] : 0}</p></div>`));
    });
    body.appendChild(el('p', 'modal-tip', '三条支线按天数在固定地点触发：周砚在图书馆和食堂，林朝在操场和宿舍，老陈在校门口和食堂。走完任意一条，第十四天的结局就会换一支。'));
  }

  if (kind === 'set') {
    body.appendChild(el('p', 'modal-tip', '关闭时全部剧情由本地事件池生成，完全离线可玩。打开时引擎照旧结算数值与结局，AI 只负责把这次处境写得更像当场编的。'));
    const sw = el('label', 'switch-row');
    sw.appendChild(el('span', null, '开启 AI 当场写剧情'));
    const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!CFG.ai;
    cb.addEventListener('change', () => { CFG.ai = cb.checked; saveCfg(); });
    sw.appendChild(cb);
    body.appendChild(sw);
    const row = (label, val, type, set) => {
      const r = el('div', 'set-row');
      r.appendChild(el('label', null, label));
      const i = el('input'); i.type = type; i.value = val || '';
      i.placeholder = type === 'password' ? 'sk-…' : '';
      i.addEventListener('change', () => { set(i.value); saveCfg(); });
      r.appendChild(i);
      return r;
    };
    body.appendChild(row('接口地址（OpenAI 兼容，默认 api.openai.com）', CFG.base, 'text', v => CFG.base = v));
    body.appendChild(row('模型名', CFG.model, 'text', v => CFG.model = v));
    body.appendChild(row('API Key（只存在这台电脑的浏览器里）', CFG.key, 'password', v => CFG.key = v));
    body.appendChild(el('p', 'modal-tip', '没有 Key 也能拿到 AI 剧情：事件卡右下角「复制这段给 AI 续写」会把当前状态和这次选择打包成提示词，粘给 Qoder 之类的对话助手即可。'));
    const del = el('button', 'ghost big', '清空本局存档（不影响历史档案）');
    del.addEventListener('click', () => { localStorage.removeItem(SAVE_KEY); close(); showCover(); });
    body.appendChild(del);
  }

  box.appendChild(body);
  mask.appendChild(box);
  document.body.appendChild(mask);
}

function setMapName(k, name, tag) {
  let all = {};
  try { all = JSON.parse(localStorage.getItem(MAP_KEY) || '{}'); } catch (e) { all = {}; }
  const sid = S ? S.school : 'sjtu';
  all[sid] = all[sid] || {};
  all[sid][k] = { name, tag };
  localStorage.setItem(MAP_KEY, JSON.stringify(all));
  if (S) render();
}

/* ---------------- 可选 AI ---------------- */
function promptFor(kind, a) {
  const c = ctx(), names = mapNames();
  const here = S.spotToday ? names[S.spotToday].name : '';
  return [
    `你是一款中文校园文字冒险游戏的叙述者。地图：${c.school} ${c.campus}。玩家：${c.name}（专业：${c.dept}）。`,
    `第 ${S.day}/${TOTAL_DAYS} 天，天气「${S.weather}」，地点「${here}」。`,
    `状态：体力 ${S.stats.li}、心情 ${S.stats.mood}、学业 ${S.stats.gpa}、灵感 ${S.stats.spark}；好感：周砚 ${S.aff.zhou}、林朝 ${S.aff.lin}、老陈 ${S.aff.chen}。`,
    `上一次发生的事：${S.log.length ? S.log[S.log.length - 1].note : '（还没有）'}`,
    kind === 'intro'
      ? `下面是本次场景原文。请写 1-2 句（不超过 60 字）作为开场，把玩家此刻的状态织进去，不要复述原文，不要堆形容词：\n${scene.lines.join('\n')}`
      : `玩家的选择是「${a.choice}」。引擎给的结果是：${a.note}。请改写成 2-3 句中文，保留事实与情绪方向，不新增道具、人物、地点，语气克制具体有画面。`,
    '只输出正文，不要标题、不要引号、不要解释。',
  ].filter(Boolean).join('\n');
}

async function aiCall(text) {
  const base = (CFG.base || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(base + '/chat/completions', {
      method: 'POST', signal: ctl.signal,
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + CFG.key },
      body: JSON.stringify({
        model: CFG.model || 'gpt-4o-mini', temperature: 0.95, max_tokens: 500,
        messages: [{ role: 'user', content: text }],
      }),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const t = j && j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '';
    return String(t || '').trim().slice(0, 600);
  } finally { clearTimeout(to); }
}

async function aiIntro() {
  if (!CFG.ai || !CFG.key || !scene) return;
  scene.aiBusy = true;
  try {
    const t = await aiCall(promptFor('intro'));
    if (t && scene && !scene.result) { scene.aiIntro = t; if (S.phase === 'event') render(); }
  } catch (e) { scene.aiIntro = null; }
  if (scene) scene.aiBusy = false;
}

async function aiOutcome() {
  if (!CFG.ai || !CFG.key || !scene || !scene.result) return;
  try {
    const t = await aiCall(promptFor('out', { choice: scene.result.c.t, note: scene.result.c.note }));
    if (t && scene && scene.result) { scene.result.aiText = t; if (S.phase === 'result') render(); }
  } catch (e) {}
}

function copyScene() {
  if (!scene || !S) return;
  const names = mapNames();
  const parts = [
    `【校园文字冒险 · 请当场续写】`,
    `第 ${S.day}/${TOTAL_DAYS} 天，${S.weather}，我在「${names[scene.spot].name}」（${SPOT_TYPE[scene.spot]}）。玩家：${S.name}，专业：${S.dept}。`,
    `属性：体力 ${S.stats.li} / 心情 ${S.stats.mood} / 学业 ${S.stats.gpa} / 灵感 ${S.stats.spark}。好感：周砚 ${S.aff.zhou} / 林朝 ${S.aff.lin} / 老陈 ${S.aff.chen}。`,
    `场景：\n${scene.lines.join('\n')}`,
  ];
  if (!scene.result) {
    parts.push('请写 3 个选项，每个标注对体力/心情/学业/灵感以及三位角色好感的影响（范围 -10 到 +10），并写出每个选项的 2-3 句结果。风格：克制、具体、有幽默感，不煽情。');
  } else {
    parts.push(`我的选择：${scene.result.c.t}`);
    parts.push(`引擎给的结果：${scene.result.c.note}`);
    parts.push('请把结果改写成 2-3 句，不要改变数值方向；再给一个只有你会注意到的细节，作为明天可以接上的伏笔。');
  }
  const txt = parts.join('\n\n');
  const done = () => {
    const tag = $('.engine-tag');
    if (tag) tag.textContent = '已复制 · 粘给任意 AI 助手即可';
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done, () => promptCopy(txt));
  } else promptCopy(txt);
}
function promptCopy(txt) {
  const ta = el('textarea', 'clip'); ta.value = txt;
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  ta.remove();
  const tag = $('.engine-tag');
  if (tag) tag.textContent = '已复制到剪贴板';
}

/* ---------------- 快捷键 ---------------- */
document.addEventListener('keydown', e => {
  if (!S || $('.mask')) return;
  const i = parseInt(e.key, 10);
  if (!i) return;
  if (S.phase === 'event') {
    const live = (scene.ev.choices || []).filter(choiceAvailable);
    if (live[i - 1]) commitChoice(live[i - 1]);
  } else if (S.phase === 'night' && !S.nightResult && nightChoices[i - 1]) {
    const n = nightChoices[i - 1];
    const chips = applyFx(n.fx);
    if (n.flag) S.flags[n.flag] = true;
    S.nightResult = { title: n.title, note: n.note, chips };
    save(); render();
  }
});

/* ---------------- 启动 ---------------- */
loadCfg();
ARCHIVES = loadArchives();
const boot = loadRun();
if (boot && !boot.flags.ended) {
  S = boot;
  rng = makeRng(boot.seed || 1);
  if (S.phase === 'night') startNight();
  render();
} else {
  showCover();
}
