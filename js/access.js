/* ============================================================
   access.js — 借一把钥匙：额度提示、借钥帖、回信、放大权限
   ------------------------------------------------------------
   画册与故事共用。页面只要放一个：
     <div id="accessMount" data-access-mount="photos|stories"></div>
   access.js 会把「今天还可换 N 组 / 今天还可读 N 篇」+ 钥匙按钮画进去。

   对外 API（window.AccessKit）：
     ready                → Promise（第一次拿到额度后 resolve）
     refresh()            → 重新问网关要状态
     status()             → 最近一次状态（离线时是本地记账合成）
     remaining('photos'|'stories') → 数字 / Infinity
     canZoom()            → 现在能不能放大看照片
     use(kind, detail)    → Promise<{allowed, already?, error?, status}>；服务端兜底 + 本地兜底
     openRequest({gate})  → 打开借钥帖（gate: 'zoom'|'photos'|'stories'）
     openGate('zoom'|'photos'|'stories') → 同上
     onChange(fn)         → 状态变化时回调
     close()              → 合上帖子

   网关不可达时：用 localStorage 里缓存的当天额度与上次拿到的钥匙，
   继续按本地记账放行 / 拦截，页面不会因为后端掉线而打不开。
   数据从不多存：只在本机留匿名编号、当天用度与上次的钥匙状态。
   ============================================================ */
(function () {
  'use strict';

  var FALLBACK_GATEWAY = 'https://qzfsga-ip-58-247-22-35.tunnelmole.net';
  var DEFAULT_LIMITS = { photos: 5, stories: 5 };
  var LOCAL_KEY = 'nova-access-local';
  var LAST_KEY = 'nova-access-last';
  var WANT_ORDER = ['zoom', 'extra_photos', 'extra_stories', 'unlimited'];
  var WANT_META = {
    zoom: { label: '放大看照片', desc: '点开一张，能看大图' },
    extra_photos: { label: '多看几组照片', desc: '三张一组，今天想再多翻几组' },
    extra_stories: { label: '多看几篇故事', desc: '星图还在，想再多读几篇旧事' },
    unlimited: { label: '无限制访问', desc: '这间屋子，想慢慢看完' }
  };

  var state = {
    status: null,
    offline: false,
    loading: true,
    modalOpen: false,
    view: 'form',
    gate: null,
    mode: 'photos',
    submitting: false,
    trigger: null,
    form: null,
    lastRequest: null,
    error: '',
    errorField: ''
  };
  var listeners = [];
  var overlayEl = null, sheetEl = null, bodyEl = null, scrollEl = null, closeBtn = null;
  var readyResolve = null;
  var ready = new Promise(function (resolve) { readyResolve = resolve; });

  /* ---------------- 小工具 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function shDay() {
    try { return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); }
    catch (e) { return ''; }
  }
  function fmtDate(ts) {
    if (!ts) return '';
    var d = new Date(ts * 1000);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fmtTime(ts) {
    if (!ts) return '';
    var d = new Date(ts * 1000);
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function strip(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent || ''; }

  var KEY_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<circle cx="8.1" cy="8.1" r="4.35" stroke="currentColor" stroke-width="1.45"/>' +
    '<circle cx="8.1" cy="8.1" r="1.25" fill="currentColor"/>' +
    '<path d="M11.3 11.3 20.2 20.2M16.6 16.6l2.1-2.1M19.1 19.1l1.8-1.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
    '</svg>';
  var LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10.4" width="14" height="9.6" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M8.2 10.2V7.8a3.8 3.8 0 0 1 7.6 0v2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="12" cy="15" r="1.15" fill="currentColor"/></svg>';

  /* ---------------- 本地记账（离线兜底） ---------------- */
  function readLocal(today) {
    today = today || shDay();
    var loc = null;
    try { loc = JSON.parse(lsGet(LOCAL_KEY) || 'null'); } catch (e) { loc = null; }
    if (!loc || loc.day !== today || typeof loc !== 'object') {
      loc = { day: today, used: { photos: 0, stories: 0, zoom: 0 }, photoGroups: [], stories: [] };
    }
    loc.used = loc.used || {};
    ['photos', 'stories', 'zoom'].forEach(function (k) { if (typeof loc.used[k] !== 'number') loc.used[k] = 0; });
    if (!Array.isArray(loc.photoGroups)) loc.photoGroups = [];
    if (!Array.isArray(loc.stories)) loc.stories = [];
    return loc;
  }
  function writeLocal(loc) { lsSet(LOCAL_KEY, JSON.stringify(loc)); }
  function readLast() {
    try {
      var x = JSON.parse(lsGet(LAST_KEY) || 'null');
      return x && typeof x === 'object' ? x : null;
    } catch (e) { return null; }
  }
  function saveLast(st) {
    if (!st || st.admin) return;
    try {
      lsSet(LAST_KEY, JSON.stringify({
        today: st.today, limits: st.limits, grants: st.grants || [],
        requests: st.requests || [], pending: !!st.pending, savedAt: Date.now()
      }));
    } catch (e) { }
  }
  function syncLocal(st) {
    if (!st || st.admin) return;
    var loc = readLocal(st.today || shDay());
    loc.day = st.today || loc.day;
    loc.used = {
      photos: (st.used && st.used.photos) || 0,
      stories: (st.used && st.used.stories) || 0,
      zoom: (st.used && st.used.zoom) || 0
    };
    loc.photoGroups = (st.seen && st.seen.photoGroups) || [];
    loc.stories = (st.seen && st.seen.stories) || [];
    writeLocal(loc);
  }
  function activeGrant(g) {
    if (!g) return false;
    if (g.permanent) return true;
    return !g.expiresAt || g.expiresAt * 1000 > Date.now();
  }
  function computeOffline(today) {
    today = today || shDay();
    var loc = readLocal(today);
    var last = readLast();
    var limits = (last && last.limits && last.limits.photos) ? last.limits : DEFAULT_LIMITS;
    var grants = [];
    if (last && Array.isArray(last.grants)) grants = last.grants.filter(activeGrant);
    var extraP = 0, extraS = 0, zoom = false, unl = false;
    grants.forEach(function (g) {
      extraP += (g.extraPhotos || 0);
      extraS += (g.extraStories || 0);
      if (g.zoom) zoom = true;
      if (g.unlimited) { unl = true; zoom = true; }
    });
    extraP = Math.min(500, extraP); extraS = Math.min(500, extraS);
    var allow = { photos: limits.photos + extraP, stories: limits.stories + extraS };
    var used = { photos: loc.used.photos || 0, stories: loc.used.stories || 0, zoom: loc.used.zoom || 0 };
    /* 网关不可达时也按「权限门停用」放行，页面不因为后端掉线而看不了。 */
    var remaining = { photos: null, stories: null };
    var requests = (last && Array.isArray(last.requests)) ? last.requests : [];
    return {
      ok: true, offline: true, enabled: false, visitorId: (window.Visits ? window.Visits.id() : ''),
      today: today, now: Math.floor(Date.now() / 1000),
      limits: { photos: limits.photos, stories: limits.stories },
      used: used, allowance: allow, remaining: remaining,
      granted: { extraPhotos: extraP, extraStories: extraS, zoom: zoom, unlimited: true },
      unlimited: true, admin: false, canZoom: true, grants: grants, requests: [],
      pending: false,
      seen: { photoGroups: loc.photoGroups || [], stories: loc.stories || [] }
    };
  }

  /* ---------------- 网关请求（优先走 visits.js 的封装） ---------------- */
  function gateway() {
    if (window.Visits && window.Visits.gateway) return window.Visits.gateway();
    return String(window.SITE_GATEWAY || FALLBACK_GATEWAY).replace(/\/+$/, '');
  }
  function rawApi(path, opts) {
    opts = opts || {};
    var headers = { 'Accept': 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    var vid = '';
    try { vid = localStorage.getItem('nova-visitor-id') || ''; } catch (e) { }
    if (vid) headers['X-Visitor-Id'] = vid;
    if (opts.admin) {
      var k = '';
      try { k = sessionStorage.getItem('nova-admin-key') || localStorage.getItem('nova-admin-key') || ''; } catch (e) { }
      if (k) headers['X-Admin-Key'] = k;
    }
    var init = { method: opts.method || 'GET', headers: headers, cache: 'no-store' };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    return fetch(gateway() + path, init).then(function (res) {
      return res.text().then(function (t) {
        var data = null; try { data = JSON.parse(t); } catch (e) { data = { error: 'bad_response', message: '服务器回了一句听不懂的话。' }; }
        return { ok: !!res.ok, status: res.status, data: data || {} };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: { error: 'network', message: '门那边暂时没有回应。' }, network: true };
    });
  }
  function api(path, opts) {
    if (window.Visits && window.Visits.api) {
      var o = opts || {};
      if (typeof o.timeout !== 'number') o.timeout = 6500;
      return window.Visits.api(path, o);
    }
    return rawApi(path, opts);
  }

  function emit() {
    var snapshot = state.status;
    listeners.slice().forEach(function (fn) { try { fn(snapshot); } catch (e) { } });
    try { document.dispatchEvent(new CustomEvent('access:change', { detail: snapshot })); } catch (e) { }
  }
  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
    return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
  }

  function remaining(kind) {
    var st = state.status;
    if (!st) return null;
    if (st.unlimited || st.admin) return Infinity;
    var r = st.remaining ? st.remaining[kind] : null;
    return typeof r === 'number' ? r : 0;
  }
  function canZoom() {
    var st = state.status;
    return !!(st && (st.canZoom || st.unlimited || st.admin));
  }
  function isUnlimited() {
    var st = state.status;
    return !!(st && (st.unlimited || st.admin));
  }
  /* 权限门总开关（服务端 access.enabled）：False 时额度、借钥帖、放大锁全关，
     照片/故事直接看；界面上也不显示额度条与借钥匙按钮。 */
  function isOff() {
    return !!(state.status && state.status.enabled === false);
  }

  /* ---------------- 刷新状态 ---------------- */
  function refresh() {
    return api('/access/status', { method: 'GET', admin: true, timeout: 6000 }).then(function (res) {
      state.loading = false;
      if (res && res.ok && res.data && res.data.ok) {
        state.status = res.data;
        state.offline = false;
        if (!res.data.admin && res.data.enabled !== false) { saveLast(res.data); syncLocal(res.data); }
      } else {
        state.offline = true;
        state.status = computeOffline(shDay());
      }
      emit(); renderMounts();
      return state.status;
    }).catch(function () {
      state.loading = false; state.offline = true; state.status = computeOffline(shDay());
      emit(); renderMounts();
      return state.status;
    });
  }

  /* ---------------- 用一次额度 ---------------- */
  function photoKey(detail) {
    if (!detail) return '';
    var photos = detail.photos;
    if (photos && photos.length) {
      var seen = {};
      var vals = [];
      for (var i = 0; i < Math.min(photos.length, 12); i++) {
        var s = String(photos[i]).slice(0, 30);
        if (!seen[s]) { seen[s] = 1; vals.push(s); }
      }
      vals.sort();
      return ('p:' + vals.join(',')).slice(0, 180);
    }
    return detail.groupKey ? String(detail.groupKey).slice(0, 180) : '';
  }

  function fallbackUse(kind, detail) {
    var today = shDay();
    if (isOff()) {
      return { allowed: true, already: false, disabled: true, offline: true, status: state.status };
    }
    var loc = readLocal(today);
    var st = computeOffline(today);
    var out = { offline: true, already: false, allowed: false };
    if (kind === 'zoom') {
      if (st.unlimited || st.canZoom) {
        loc.used.zoom = (loc.used.zoom || 0) + 1; out.allowed = true;
      } else {
        out.error = 'zoom_locked'; out.message = '放大看照片，得先向主人借一把钥匙。';
      }
    } else if (kind === 'photos') {
      var gk = photoKey(detail);
      var seen = gk && ((st.seen.photoGroups || []).indexOf(gk) >= 0 || loc.photoGroups.indexOf(gk) >= 0);
      if (seen) { out.allowed = true; out.already = true; }
      else if (st.unlimited || (st.remaining && st.remaining.photos > 0)) {
        loc.used.photos = (loc.used.photos || 0) + 1;
        if (gk) loc.photoGroups.push(gk);
        out.allowed = true;
      } else {
        out.error = 'limit'; out.message = '今天的 ' + (st.limits.photos || 5) + ' 组照片已经看完了。';
      }
    } else if (kind === 'stories') {
      var sid = (detail && (detail.storyId || detail.id)) || '';
      var seenS = sid && ((st.seen.stories || []).indexOf(sid) >= 0 || loc.stories.indexOf(sid) >= 0);
      if (seenS) { out.allowed = true; out.already = true; }
      else if (st.unlimited || (st.remaining && st.remaining.stories > 0)) {
        loc.used.stories = (loc.used.stories || 0) + 1;
        if (sid) loc.stories.push(sid);
        out.allowed = true;
      } else {
        out.error = 'limit'; out.message = '今天的 ' + (st.limits.stories || 5) + ' 篇故事已经读完了。';
      }
    } else {
      out.error = 'bad_kind';
    }
    writeLocal(loc);
    state.offline = true;
    state.status = computeOffline(today);
    emit(); renderMounts();
    out.status = state.status;
    return out;
  }

  function use(kind, detail) {
    detail = detail || {};
    if (!detail.path) detail.path = location.pathname || '/';
    return ready.then(function () {
      if (isOff()) return { allowed: true, already: false, disabled: true, status: state.status, offline: state.offline };
      return api('/access/use', { method: 'POST', admin: true, body: { kind: kind, detail: detail }, timeout: 7000 })
        .then(function (res) {
          if (res && res.data && res.data.status) {
            state.status = res.data.status;
            state.offline = false;
            if (!res.data.status.admin) { saveLast(res.data.status); syncLocal(res.data.status); }
            emit(); renderMounts();
          }
          if (res && res.ok && res.data && res.data.allowed) {
            return { allowed: true, already: !!res.data.already, status: state.status, offline: false };
          }
          if (res && res.status === 403) {
            return {
              allowed: false, error: res.data.error || 'limit', message: res.data.message || '',
              kind: res.data.kind || kind, status: state.status, offline: false
            };
          }
          if (res && res.status === 429) {
            return { allowed: false, error: 'rate_limited', message: res.data.message || '翻得有点快，歇一会儿再继续。', status: state.status, offline: false };
          }
          /* 5xx / 网络错误 / 网关异常：退回本地记账，页面照常翻 */
          return fallbackUse(kind, detail);
        })
        .catch(function () { return fallbackUse(kind, detail); });
    });
  }

  /* 本地已知「这一下会被门拦住」时，直接记一笔被拦的足迹并开借钥帖，
     不在正常流程里故意打一发 403（服务端仍会独立强制额度；
     只有多标签并发这种抢跑情况才会真的收到 403，那份也由服务端记下）。 */
  function reportDenied(action, detail) {
    detail = detail || {};
    if (isOff()) return Promise.resolve(null);
    return api('/trace/action', {
      method: 'POST',
      body: {
        action: action, detail: detail, allowed: false,
        path: location.pathname || '/', title: (document.title || '').slice(0, 140)
      },
      timeout: 5000
    }).catch(function () { return null; });
  }

  /* ---------------- 额度条（mount） ---------------- */
  function wantsText(wants) {
    wants = wants || [];
    return WANT_ORDER.filter(function (w) { return wants.indexOf(w) >= 0; }).map(function (w) { return WANT_META[w] ? WANT_META[w].label : w; }).join('、');
  }
  function grantText(g) {
    if (!g) return '';
    var parts = [];
    if (g.unlimited) parts.push('无限制访问');
    else if (g.zoom) parts.push('放大看照片');
    if (g.extraPhotos) parts.push('多看 ' + g.extraPhotos + ' 组照片');
    if (g.extraStories) parts.push('多看 ' + g.extraStories + ' 篇故事');
    if (!parts.length) parts.push('（未附权限）');
    parts.push(g.permanent || g.days === 0 || !g.expiresAt ? '永久' : ('到 ' + fmtDate(g.expiresAt)));
    return parts.join(' · ');
  }
  function mountCopy(mode, st) {
    if (!st) return { main: '正在翻今天的钥匙…', perm: '借钥帖马上就好。', zero: false };
    if (st.admin) return { main: '主人 · 无限制访问', perm: '钥匙孔认得你。', zero: false };
    if (st.unlimited) return { main: '无限制访问 · 随便看', perm: '主人已经为你留了一把不设限的钥匙。', zero: false };
    var lim = (st.limits && st.limits[mode]) || (mode === 'photos' ? 5 : 5);
    var rem = st.remaining ? st.remaining[mode] : 0;
    rem = (typeof rem === 'number') ? rem : 0;
    var allow = st.allowance ? st.allowance[mode] : lim;
    var extra = st.granted ? (mode === 'photos' ? st.granted.extraPhotos : st.granted.extraStories) : 0;
    var off = st.offline ? '（离线记账）' : '';
    var main, perm;
    if (mode === 'photos') {
      main = rem > 0 ? ('今天还可换 <b>' + rem + '</b> 组照片' + off) : ('今天的 ' + lim + ' 组看完了' + off);
      var bits = [];
      if (extra > 0 && allow) bits.push('今天共可换 ' + allow + ' 组（含多给的 ' + extra + ' 组）');
      if (st.pending) bits.push('借条已递，等主人回信');
      bits.push(st.canZoom ? '放大看照片的钥匙已开' : '放大看照片要另借一把钥匙');
      perm = bits.join(' · ');
    } else {
      main = rem > 0 ? ('今天还可读 <b>' + rem + '</b> 篇故事' + off) : ('今天的 ' + lim + ' 篇读完了' + off);
      if (st.pending) perm = '借条已递，等主人回信';
      else if (extra > 0 && allow) perm = '今天共可读 ' + allow + ' 篇（含多给的 ' + extra + ' 篇）';
      else if (st.canZoom) perm = '放大看照片的钥匙已开；故事每天 ' + lim + ' 篇';
      else perm = '故事每天 ' + lim + ' 篇；想多读，可以借一把钥匙';
    }
    return { main: main, perm: perm, zero: rem <= 0 };
  }
  function renderMount(el) {
    if (!el) return;
    var mode = el.getAttribute('data-access-mount') === 'stories' ? 'stories' : 'photos';
    var st = state.status;
    if (!st || st.enabled === false) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    var c = mountCopy(mode, st);
    el.innerHTML = '<div class="ax-mount-in" data-no-i18n>' +
      '<div class="ax-mount-text">' +
        '<span class="ax-remain' + (c.zero ? ' is-zero' : '') + '">' + c.main + '</span>' +
        '<span class="ax-perm">' + esc(c.perm) + '</span>' +
      '</div>' +
      '<button type="button" class="ax-keybtn" data-ax-open aria-haspopup="dialog" aria-controls="axSheet">' +
        KEY_SVG + '<span>' + (st && st.admin ? '主人 · 访册' : (st && st.pending ? '看看借条' : '借一把钥匙')) + '</span>' +
      '</button>' +
    '</div>';
    var btn = el.querySelector('[data-ax-open]');
    if (btn) btn.addEventListener('click', function () {
      if (st && st.admin) { location.href = 'visits.html'; return; }
      openRequest({ mode: mode, trigger: btn });
    });
  }
  function renderMounts() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-access-mount]'), renderMount);
  }

  /* ---------------- 借钥帖：内容 ---------------- */
  function headCopy(gate) {
    if (gate === 'zoom') return {
      kicker: 'A LARGER VIEW', seal: '借钥帖',
      title: '想看清楚一点，<em>得先问一问主人。</em>',
      intro: '放大看照片要一把「放大」的钥匙。写几句留给主人，这张借条会直接递进访册；批下来以后，点开照片就能看大图了。'
    };
    if (gate === 'photos') return {
      kicker: 'THE FIVE GROUPS', seal: '借钥帖',
      title: '今天的五组，<em>先翻到这儿。</em>',
      intro: '照片每天可以换五组，三张一组。想再多翻几组、把某张照片放大看，或者要一把不限次数的钥匙，就写一张借条；主人每天会一封一封读。'
    };
    if (gate === 'stories') return {
      kicker: 'FIVE STORIES A DAY', seal: '借钥帖',
      title: '今天的故事，<em>读到第五篇了。</em>',
      intro: '故事每天可以读五篇；星图和三百个题目都还在，只是新的一篇要等明天。想多读几篇，或者把整间屋子都敞开看，可以留一张借条给主人。'
    };
    return {
      kicker: 'KEY REQUEST', seal: '借钥帖',
      title: '向主人借一把钥匙',
      intro: '这间屋子每天能换五组照片、读五篇故事。想多看一点、把某一张照片放大，或者要一把不限次数的钥匙，就写几句留给主人。'
    };
  }
  function headHTML(gate) {
    var h = headCopy(gate);
    return '<div class="ax-head">' +
        '<span class="ax-seal" aria-hidden="true">' + KEY_SVG + '</span>' +
        '<div class="ax-head-txt">' +
          '<p class="ax-kicker">' + esc(h.kicker) + ' <i>· ' + esc(h.seal) + '</i></p>' +
          '<h2 class="ax-title" id="axTitle" tabindex="-1">' + h.title + '</h2>' +
          '<p class="ax-intro" id="axIntro">' + h.intro + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="ax-rule" aria-hidden="true"><span>✦</span></div>';
  }
  function grantsChipsHTML(grants, label) {
    if (!grants || !grants.length) return '';
    return '<div class="ax-grants" aria-label="' + esc(label || '现在的钥匙') + '">' +
      grants.map(function (g) { return '<span class="ax-chip">' + KEY_SVG.replace('<svg ', '<svg style="width:11px;height:11px" ') + esc(grantText(g)) + '</span>'; }).join('') +
    '</div>';
  }
  function replyHTML(r) {
    if (!r) return '';
    var st = r.status;
    var stamp = st === 'approved' ? '<span class="ax-stamp ok">已批准</span>' :
      (st === 'rejected' ? '<span class="ax-stamp no">已婉拒</span>' : '<span class="ax-stamp wait">等回信</span>');
    var html = '<div class="ax-letter' + (st === 'approved' ? '' : (st === 'rejected' ? ' is-no' : ' is-wait')) + '">' +
      '<p class="ax-letter-k">主人的回信 ' + stamp + '<span>' + esc(fmtTime(r.decidedAt || r.createdAt)) + '</span></p>';
    if (r.reply) html += '<p class="ax-reply-text">' + esc(r.reply) + '</p>';
    else if (st === 'approved') html += '<p class="ax-reply-text">主人没多写什么，但把钥匙递过来了。</p>';
    else if (st === 'rejected') html += '<p class="ax-reply-text">这次没有借成。等下次想清楚了，可以再写一张。</p>';
    if (r.grant) html += '<p class="ax-reply-grant">钥匙：' + esc(grantText(r.grant)) + '</p>';
    html += '</div>';
    return html;
  }
  function pastRepliesHTML(st) {
    if (!st || !st.requests) return '';
    var list = st.requests.filter(function (r) { return r.status !== 'pending' && (r.reply || r.grant); }).slice(0, 2);
    if (!list.length) return '';
    return '<div class="ax-letters">' + list.map(replyHTML).join('') + '</div>';
  }
  function requestSlipHTML(r, compact) {
    if (!r) return '';
    var wants = wantsText(r.wants);
    var cnt = r.count ? ('想多看 ' + r.count + ' 组 / 篇') : '';
    var html = '<div class="ax-slip">' +
      '<p class="ax-slip-k">借条 · 留在访册里</p>' +
      '<p class="ax-slip-id">' + esc(r.id || '') + '</p>' +
      '<p class="ax-slip-line"><b>想借：</b>' + esc(wants || '—') + (cnt ? ' · ' + esc(cnt) : '') + '</p>' +
      (compact ? '' : ('<p class="ax-slip-line"><b>递出：</b>' + esc(fmtTime(r.createdAt)) + '</p>')) +
      (r.reason ? ('<p class="ax-slip-reason">「' + esc(r.reason) + '」</p>') : '') +
      '</div>';
    return html;
  }
  function privacyHTML() {
    return '<p class="ax-privacy">' + LOCK_SVG +
      '<span>留在访册里的，只有一个匿名编号、到过的页面和时间、你愿意留下的名字，还有这张借条。不会记密码或你输入的其他内容；网络地址只以加盐哈希保存，用来认人。这些字只用来回信和照看这间屋子。</span></p>';
  }
  function footHTML() {
    return '<div class="ax-foot"><span>访册 · 这间屋子的来客与回信</span><span class="ax-owner">主人入口 → <a href="visits.html">访册</a></span></div>';
  }

  function formHTML(st) {
    var f = state.form || { name: '', contact: '', wants: [], count: '5', reason: '' };
    var activeGrants = (st && st.grants) || [];
    var h = headHTML(state.gate);
    var html = h;
    if (activeGrants.length) {
      html += '<div class="ax-letter" style="border-left-color: var(--a1)">' +
        '<p class="ax-letter-k"><b>你现在的钥匙</b></p>' +
        grantsChipsHTML(activeGrants) +
        '<p class="ax-slip-line" style="margin-top:0">' + (st.unlimited ? '不限次数；放大看照片也开着。' : ('今天还可以换 ' + (st.remaining && st.remaining.photos != null ? st.remaining.photos : '—') + ' 组照片、读 ' + (st.remaining && st.remaining.stories != null ? st.remaining.stories : '—') + ' 篇故事。')) + '</p>' +
      '</div>';
    }
    var replies = pastRepliesHTML(st);
    if (replies) html += '<div style="margin-bottom:12px">' + replies + '</div>';

    html += '<form class="ax-form" id="axForm" novalidate>' +
      '<div class="ax-row">' +
        '<div class="ax-field">' +
          '<label class="ax-label" for="axName">你的名字 <i>可以不填</i></label>' +
          '<input class="ax-input" id="axName" name="name" type="text" maxlength="40" autocomplete="nickname" placeholder="想让主人怎么称呼你" value="' + esc(f.name || '') + '" />' +
        '</div>' +
        '<div class="ax-field">' +
          '<label class="ax-label" for="axContact">怎么找到你 <i>可选</i></label>' +
          '<input class="ax-input" id="axContact" name="contact" type="text" maxlength="80" autocomplete="off" placeholder="邮箱、微信，或别的能找到你的地方" value="' + esc(f.contact || '') + '" />' +
        '</div>' +
      '</div>' +

      '<fieldset class="ax-wants">' +
        '<legend class="ax-label">想借什么 <i>可以多选</i></legend>' +
        '<div class="ax-opt-grid">' +
          WANT_ORDER.map(function (w) {
            var on = (f.wants || []).indexOf(w) >= 0;
            return '<label class="ax-opt' + (on ? ' on' : '') + '" data-opt="' + w + '">' +
              '<input type="checkbox" name="wants" value="' + w + '"' + (on ? ' checked' : '') + ' />' +
              '<span class="ax-opt-mark" aria-hidden="true"></span>' +
              '<span class="ax-opt-txt"><b>' + WANT_META[w].label + '</b><i>' + WANT_META[w].desc + '</i></span>' +
            '</label>';
          }).join('') +
        '</div>' +
      '</fieldset>' +

      '<div class="ax-field" data-count-row' + ((f.wants || []).some(function (w) { return w === 'extra_photos' || w === 'extra_stories'; }) ? '' : ' hidden') + '>' +
        '<label class="ax-label" for="axCount">想多借多少 <i>组照片 / 篇故事，可选</i></label>' +
        '<div class="ax-count-line">' +
          '<input class="ax-input" id="axCount" name="count" type="number" inputmode="numeric" min="1" max="500" step="1" value="' + esc(f.count == null ? '5' : f.count) + '" aria-describedby="axCountHint" />' +
          '<span class="ax-count-unit">组 / 篇</span>' +
        '</div>' +
        '<p class="ax-hint" id="axCountHint">不填的话，主人会按 5 组 / 5 篇来算。</p>' +
      '</div>' +

      '<div class="ax-field">' +
        '<label class="ax-label" for="axReason">想对主人说的话 <i>想借无限制访问时，请多写几句</i></label>' +
        '<textarea class="ax-textarea" id="axReason" name="reason" rows="4" maxlength="1000" placeholder="比如：想放大看看那张海边的照片；或者，为什么想把这里慢慢看完。" aria-describedby="axReasonHint axChar">' + esc(f.reason || '') + '</textarea>' +
        '<p class="ax-hint" id="axReasonHint">至少写 4 个字；想借「无限制访问」的话，请至少写 8 个字。主人会每天一封一封读。 <span class="ax-char" id="axChar">' + (f.reason || '').length + ' / 1000</span></p>' +
      '</div>' +

      '<div class="ax-alert" id="axAlert" role="alert" aria-live="assertive"></div>' +
      privacyHTML() +

      '<div class="ax-actions">' +
        '<button class="ax-submit" id="axSubmit" type="submit">把信递到门缝里 <span aria-hidden="true">→</span></button>' +
        '<button class="ax-ghost" id="axCancel" type="button">先不借了</button>' +
        '<span class="ax-owner">主人入口 → <a href="visits.html">访册</a></span>' +
      '</div>' +
    '</form>';
    return html;
  }

  function adminHTML() {
    return headHTML(null) +
      '<div class="ax-letter"><p class="ax-letter-k"><b>主人身份</b><span>钥匙孔认得你</span></p>' +
      '<p class="ax-reply-text">这间屋子现在随你翻：照片、故事、放大看照片都不设限，也不用再写借条。</p>' +
      '<p class="ax-reply-grant">去访册可以看今天的来客、待回的借条和今日简报。</p></div>' +
      '<div class="ax-actions" style="margin-top:14px">' +
        '<a class="ax-submit" href="visits.html" style="text-decoration:none">去访册 →</a>' +
        '<button class="ax-ghost" type="button" data-ax-close>回去接着看</button>' +
      '</div>' + footHTML();
  }

  function pendingHTML(st) {
    var req = null;
    (st.requests || []).forEach(function (r) { if (r.status === 'pending' && !req) req = r; });
    var h = headHTML(state.gate);
    var html = h;
    html += '<div class="ax-wait-title">借条已经递进去了，<em style="font-style:normal;color:var(--a1-t)">等主人回信。</em></div>' +
      '<p class="ax-intro" style="margin-bottom:14px">主人会每天一封一封读。回信以后，画册和故事页会多一把钥匙；再点开这里的「借一把钥匙」，也能看到主人写了什么。</p>';
    html += requestSlipHTML(req, false);
    var grants = st.grants || [];
    if (grants.length) html += grantsChipsHTML(grants, '你现在已经拿到的钥匙');
    html += pastRepliesHTML(st);
    html += '<div class="ax-actions">' +
      '<button class="ax-submit" type="button" data-ax-close>好，回去等回信</button>' +
      '<button class="ax-ghost" type="button" id="axRefresh">刷新看看有没有回信</button>' +
      '<span class="ax-owner">主人入口 → <a href="visits.html">访册</a></span>' +
      '</div>' + privacyHTML();
    return html;
  }

  function doneHTML(st) {
    var r = state.lastRequest;
    var html = '<div class="ax-done">' +
      '<span class="ax-seal" aria-hidden="true">' + KEY_SVG + '</span>' +
      '<h2 class="ax-done-title" id="axTitle" tabindex="-1">信已经递到门缝里了。</h2>' +
      '<p class="ax-done-sub" id="axIntro">主人会每天一封一封看。批下来以后，这里会多一把钥匙和一行回信；明天的太阳出来了，也别忘了今天还有没翻完的照片。</p>' +
      requestSlipHTML(r, false) +
      '<div class="ax-done-actions">' +
        '<button class="ax-submit" type="button" data-ax-close>好，回去等回信</button>' +
        '<button class="ax-ghost" type="button" data-ax-close>先接着翻今天的</button>' +
      '</div>' +
      '<div class="ax-rule" aria-hidden="true"><span>✦</span></div>' +
      footHTML() +
    '</div>';
    return html;
  }

  function loadingHTML() {
    return '<div class="ax-loading"><span class="ax-spin" aria-hidden="true"></span><span>正在翻访册，看看今天的钥匙…</span></div>';
  }

  /* ---------------- 借钥帖：渲染与交互 ---------------- */
  function ensureModal() {
    if (overlayEl && document.body.contains(overlayEl)) return;
    overlayEl = document.createElement('div');
    overlayEl.className = 'ax-overlay';
    overlayEl.id = 'axOverlay';
    overlayEl.setAttribute('data-no-i18n', '');
    overlayEl.innerHTML =
      '<div class="ax-sheet" id="axSheet" role="dialog" aria-modal="true" aria-labelledby="axTitle" aria-describedby="axIntro" tabindex="-1">' +
        '<button class="ax-close" id="axClose" type="button" aria-label="合上借钥帖">✕</button>' +
        '<div class="ax-scroll" id="axScroll"><div id="axBody"></div></div>' +
      '</div>';
    document.body.appendChild(overlayEl);
    sheetEl = overlayEl.querySelector('#axSheet');
    bodyEl = overlayEl.querySelector('#axBody');
    scrollEl = overlayEl.querySelector('#axScroll');
    closeBtn = overlayEl.querySelector('#axClose');
    overlayEl.addEventListener('click', function (e) {
      if (e.target === overlayEl && !state.submitting) closeSheet();
    });
    closeBtn.addEventListener('click', function () { if (!state.submitting) closeSheet(); });
  }

  function renderSheet() {
    if (!state.modalOpen || !bodyEl) return;
    var activeId = document.activeElement && document.activeElement.id;
    var st = state.status;
    var html;
    if (!st) html = loadingHTML();
    else if (state.view === 'success' && state.lastRequest) html = doneHTML(st);
    else if (st.admin) html = adminHTML();
    else if (st.pending && state.view !== 'form') html = pendingHTML(st);
    else if (st.pending && state.view === 'form' && state.gate) html = pendingHTML(st);
    else if (st.pending) html = pendingHTML(st);
    else html = formHTML(st);
    bodyEl.innerHTML = html;
    bindSheet();
    if (scrollEl) scrollEl.scrollTop = 0;
    var focusEl = null;
    if (activeId) focusEl = document.getElementById(activeId);
    if (!focusEl) focusEl = bodyEl.querySelector('#axTitle');
    if (focusEl && (typeof focusEl.focus === 'function')) {
      try { focusEl.focus({ preventScroll: true }); } catch (e) { try { focusEl.focus(); } catch (e2) { } }
    }
  }

  function setAlert(msg, field) {
    state.error = msg || '';
    state.errorField = field || '';
    var el = document.getElementById('axAlert');
    if (!el) return;
    if (!msg) { el.classList.remove('on'); el.textContent = ''; return; }
    el.textContent = msg;
    el.classList.add('on');
  }

  function showFormError(msg, field) {
    setAlert(msg, field);
    if (field) {
      var el = document.getElementById(field === 'wants' ? 'axWantsLegend' : ('ax' + field.charAt(0).toUpperCase() + field.slice(1)));
      if (!el) el = document.getElementById(field === 'reason' ? 'axReason' : (field === 'count' ? 'axCount' : (field === 'name' ? 'axName' : '')));
      if (!el) el = document.querySelector('input[name="' + field + '"]');
      if (el) {
        el.setAttribute('aria-invalid', 'true');
        try { el.focus({ preventScroll: false }); } catch (e) { }
      }
    }
    var alertEl = document.getElementById('axAlert');
    if (alertEl && alertEl.scrollIntoView) { try { alertEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } }
  }

  function syncOptUI() {
    Array.prototype.forEach.call(document.querySelectorAll('.ax-opt'), function (lab) {
      var input = lab.querySelector('input');
      lab.classList.toggle('on', !!(input && input.checked));
    });
    var hasExtra = false;
    Array.prototype.forEach.call(document.querySelectorAll('.ax-opt input'), function (i) {
      if (i.checked && (i.value === 'extra_photos' || i.value === 'extra_stories')) hasExtra = true;
    });
    var row = document.querySelector('[data-count-row]');
    if (row) row.hidden = !hasExtra;
  }

  function readForm() {
    var f = state.form || {};
    var nameEl = document.getElementById('axName');
    var contactEl = document.getElementById('axContact');
    var reasonEl = document.getElementById('axReason');
    var countEl = document.getElementById('axCount');
    var wants = [];
    Array.prototype.forEach.call(document.querySelectorAll('.ax-opt input'), function (i) { if (i.checked) wants.push(i.value); });
    wants = WANT_ORDER.filter(function (w) { return wants.indexOf(w) >= 0; });
    state.form = {
      name: nameEl ? nameEl.value : (f.name || ''),
      contact: contactEl ? contactEl.value : (f.contact || ''),
      wants: wants,
      count: countEl ? countEl.value : (f.count == null ? '5' : f.count),
      reason: reasonEl ? reasonEl.value : (f.reason || '')
    };
    return state.form;
  }

  function currentRequest(id) {
    var st = state.status;
    if (!st || !st.requests) return null;
    for (var i = 0; i < st.requests.length; i++) if (st.requests[i].id === id) return st.requests[i];
    return null;
  }

  function setSubmitting(on) {
    state.submitting = on;
    var btn = document.getElementById('axSubmit');
    var close = document.getElementById('axClose');
    if (close) close.disabled = on;
    if (btn) {
      btn.disabled = on;
      btn.setAttribute('aria-busy', on ? 'true' : 'false');
      btn.innerHTML = on ? '<span class="ax-spin" aria-hidden="true"></span><span>正在递…</span>' : '把信递到门缝里 <span aria-hidden="true">→</span>';
    }
  }

  function submitForm(e) {
    if (e) e.preventDefault();
    if (state.submitting) return;
    var f = readForm();
    setAlert('', '');
    ['axName', 'axContact', 'axCount', 'axReason'].forEach(function (id) { var el = document.getElementById(id); if (el) el.removeAttribute('aria-invalid'); });
    var wants = f.wants || [];
    if (!wants.length) { showFormError('至少选一样你想借的：放大看照片、多看几组照片、多看几篇故事，或者无限制访问。', 'wants'); return; }
    var hasExtra = wants.indexOf('extra_photos') >= 0 || wants.indexOf('extra_stories') >= 0;
    var count = 0;
    if (hasExtra) {
      var raw = String(f.count == null ? '' : f.count).trim();
      if (raw === '') count = 5;
      else {
        var n = parseInt(raw, 10);
        if (!isFinite(n) || String(n) !== raw.replace(/^0+(?=\d)/, '') || n < 1 || n > 500) {
          showFormError('想多看多少，写一个 1 到 500 的数字吧。', 'count'); return;
        }
        count = n;
      }
    }
    var reason = String(f.reason || '').replace(/\r\n/g, '\n').trim();
    if (reason.length < 4) { showFormError('先写几句想对主人说的话吧（至少 4 个字）。', 'reason'); return; }
    if (wants.indexOf('unlimited') >= 0 && reason.length < 8) {
      showFormError('想借无限制访问，请至少写 8 个字，让主人知道为什么。', 'reason'); return;
    }
    setSubmitting(true);
    var body = {
      name: String(f.name || '').trim().slice(0, 40),
      contact: String(f.contact || '').trim().slice(0, 80),
      wants: wants, count: count, reason: reason.slice(0, 1000)
    };
    api('/access/request', { method: 'POST', admin: true, body: body, timeout: 9000 }).then(function (res) {
      if (res && res.ok && res.data && res.data.ok) {
        if (res.data.status) {
          state.status = res.data.status;
          state.offline = false;
          if (!res.data.status.admin) { saveLast(res.data.status); syncLocal(res.data.status); }
        }
        if (body.name && window.Visits && window.Visits.setName) window.Visits.setName(body.name);
        state.lastRequest = res.data.request || null;
        state.view = res.data.existing ? 'pending' : 'success';
        state.submitting = false;
        setSubmitting(false);
        emit(); renderMounts();
        renderSheet();
        return;
      }
      setSubmitting(false);
      var msg = (res && res.data && res.data.message) || '门那边没接住这张借条，稍后再递一次。';
      if (!res || res.status === 0 || res.network) msg = '门那边暂时没有回应，你写下的字还在。稍后再点一次「把信递到门缝里」；今天的额度先记在这台设备上。';
      if (res && res.data && res.data.field === 'wants') msg = res.data.message || msg;
      showFormError(msg, (res && res.data && res.data.field) || '');
    }).catch(function () {
      setSubmitting(false);
      showFormError('门那边暂时没有回应，你写下的字还在。稍后再点一次「把信递到门缝里」；今天的额度先记在这台设备上。', 'reason');
    });
  }

  function bindSheet() {
    var form = document.getElementById('axForm');
    if (form) {
      form.addEventListener('submit', submitForm);
      Array.prototype.forEach.call(form.querySelectorAll('.ax-opt input'), function (i) {
        i.addEventListener('change', function () {
          syncOptUI(); readForm(); clearFieldErrors();
        });
      });
      ['axName', 'axContact', 'axCount', 'axReason'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('input', function () {
          readForm();
          if (state.error) clearFieldErrors();
          if (id === 'axReason') {
            var c = document.getElementById('axChar');
            if (c) c.textContent = (el.value || '').length + ' / 1000';
          }
        });
      });
      var cancel = document.getElementById('axCancel');
      if (cancel) cancel.addEventListener('click', function () { closeSheet(); });
      syncOptUI();
      var c = document.getElementById('axChar');
      var r = document.getElementById('axReason');
      if (c && r) c.textContent = (r.value || '').length + ' / 1000';
    }
    Array.prototype.forEach.call(bodyEl.querySelectorAll('[data-ax-close]'), function (b) {
      b.addEventListener('click', closeSheet);
    });
    var refreshBtn = document.getElementById('axRefresh');
    if (refreshBtn) refreshBtn.addEventListener('click', function () {
      refreshBtn.disabled = true; refreshBtn.textContent = '正在翻…';
      refresh().then(function () {
        renderMounts();
        if (state.modalOpen) renderSheet();
      });
    });
  }

  function clearFieldErrors() {
    setAlert('', '');
    Array.prototype.forEach.call(document.querySelectorAll('#axForm [aria-invalid]'), function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  function openSheetDom() {
    ensureModal();
    state.modalOpen = true;
    document.documentElement.classList.add('ax-lock');
    overlayEl.classList.add('on');
    overlayEl.style.display = 'flex';
    renderSheet();
  }

  function openRequest(opts) {
    opts = opts || {};
    if (isOff()) return;
    var gate = opts.gate || null;
    var mode = opts.mode || (gate === 'stories' ? 'stories' : 'photos');
    state.gate = gate;
    state.mode = mode;
    state.view = 'form';
    state.lastRequest = null;
    state.submitting = false;
    state.error = '';
    state.errorField = '';
    state.trigger = opts.trigger || document.activeElement;
    var pre = [];
    if (opts.wants && opts.wants.length) pre = opts.wants.slice();
    else if (gate === 'zoom') pre = ['zoom'];
    else if (gate === 'photos') pre = ['extra_photos'];
    else if (gate === 'stories') pre = ['extra_stories'];
    var knownName = (window.Visits && window.Visits.name) ? window.Visits.name() : '';
    state.form = { name: knownName || '', contact: '', wants: pre, count: '5', reason: '' };
    openSheetDom();
    /* 打开时顺手问一下网关有没有新回信；回来时若人还在填表，保留已填的字 */
    refresh().then(function () {
      if (state.modalOpen && !state.submitting && state.view === 'form') {
        renderMounts();
        renderSheet();
      }
    });
  }
  function openGate(kind, opts) {
    opts = opts || {};
    opts.gate = kind;
    return openRequest(opts);
  }

  function closeSheet() {
    if (state.submitting) return;
    if (!overlayEl) { state.modalOpen = false; return; }
    state.modalOpen = false;
    overlayEl.classList.remove('on');
    document.documentElement.classList.remove('ax-lock');
    var trig = state.trigger;
    setTimeout(function () {
      if (overlayEl && overlayEl.parentNode && !state.modalOpen) overlayEl.style.display = 'none';
    }, 300);
    state.view = 'form';
    state.gate = null;
    if (trig && typeof trig.focus === 'function' && document.body.contains(trig)) {
      try { trig.focus({ preventScroll: true }); } catch (e) { }
    } else {
      /* 开着帖子时额度条会重画，原来的触发按钮可能已经不在了；回到现在这颗钥匙按钮上 */
      var cur = document.querySelector('[data-access-mount] [data-ax-open]');
      if (cur) { try { cur.focus({ preventScroll: true }); } catch (e) { } }
    }
  }

  function trapTab(e) {
    if (!sheetEl) return;
    var nodes = Array.prototype.slice.call(sheetEl.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return el.offsetParent !== null || el.getClientRects().length; });
    if (!nodes.length) { e.preventDefault(); return; }
    var first = nodes[0], last = nodes[nodes.length - 1], a = document.activeElement;
    if (e.shiftKey) {
      if (a === first || !sheetEl.contains(a)) { e.preventDefault(); last.focus(); }
    } else {
      if (a === last || !sheetEl.contains(a)) { e.preventDefault(); first.focus(); }
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!state.modalOpen) return;
    var t = e.target || {};
    var tag = (t.tagName || '').toUpperCase();
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!state.submitting) closeSheet();
      return;
    }
    if (e.key === 'Tab') {
      e.stopImmediatePropagation();
      trapTab(e);
      return;
    }
    /* 焦点在表单控件里时，字要正常落进去；其余按键不让底下的页面快捷键抢走 */
    if (!typing) e.stopImmediatePropagation();
  }, true);

  document.addEventListener('langchange', function () {
    if (state.modalOpen) { readForm(); renderSheet(); }
  });

  /* ---------------- 启动 ---------------- */
  function boot() {
    renderMounts();
    refresh().then(function (st) { state.loading = false; readyResolve(st); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.AccessKit = {
    ready: ready,
    refresh: refresh,
    status: function () { return state.status; },
    loading: function () { return state.loading; },
    offline: function () { return state.offline; },
    remaining: remaining,
    canZoom: canZoom,
    unlimited: isUnlimited,
    isOff: isOff,
    use: use,
    reportDenied: reportDenied,
    openRequest: openRequest,
    openGate: openGate,
    close: closeSheet,
    onChange: onChange,
    isOpen: function () { return state.modalOpen; },
    photoKey: photoKey,
    _state: state
  };
})();
