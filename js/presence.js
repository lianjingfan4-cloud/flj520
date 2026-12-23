/* ============================================================
   presence.js — 在场证明
   ------------------------------------------------------------
   首页那句小字：莫斯科此刻多少度、和上海差几个钟头、
   你这是第几次来、上次停在哪颗星。
   纯前端：天气走 open-meteo（免费、不要 key），失败就只显示别的。
   ============================================================ */
(function () {
  'use strict';

  const el = document.getElementById('presence');
  if (!el) return;

  const W_KEY = 'nova-weather-v1';
  const V_KEY = 'nova-visits';
  const L_KEY = 'nova-last-visit';
  const S_KEY = 'nova-last-star-no';
  const TTL = 30 * 60 * 1000;

  function en() { return document.documentElement.getAttribute('lang') === 'en'; }
  function T(zh, other) { return en() ? other : zh; }
  function read(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

  /* 第几次来：一次会话算一次 */
  function visits() {
    let n = parseInt(read(V_KEY, '0'), 10) || 0;
    let counted = false;
    try { counted = sessionStorage.getItem('nova-visit-counted') === '1'; } catch (e) { }
    if (!counted || n < 1) {
      n += 1;
      write(V_KEY, String(n));
      write(L_KEY, String(Date.now()));
      try { sessionStorage.setItem('nova-visit-counted', '1'); } catch (e) { }
    }
    return n;
  }

  /* 莫斯科此刻比本地快/慢几小时 */
  function hourDiff() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      const h = parseInt(parts.find(function (p) { return p.type === 'hour'; }).value, 10) % 24;
      const m = parseInt(parts.find(function (p) { return p.type === 'minute'; }).value, 10);
      const now = new Date();
      const local = now.getHours() * 60 + now.getMinutes();
      const remote = h * 60 + m;
      let d = (remote - local) / 60;
      if (d > 12) d -= 24;
      if (d < -12) d += 24;
      return Math.round(d * 2) / 2;
    } catch (e) { return null; }
  }

  function diffText(d) {
    if (d === null) return '';
    if (d === 0) return T('和上海是同一时间', 'the same hour as Shanghai');
    const h = Math.abs(d);
    const hs = h % 1 === 0 ? String(h) : h.toFixed(1);
    if (en()) return h === 1 ? 'one hour ' + (d > 0 ? 'ahead of' : 'behind') + ' Shanghai' : hs + ' hours ' + (d > 0 ? 'ahead of' : 'behind') + ' Shanghai';
    return '比上海' + (d > 0 ? '快' : '慢') + ' ' + hs + ' 小时';
  }

  /* 天气：30 分钟缓存，失败就静默 */
  function weather(cb) {
    let cache = null;
    try { cache = JSON.parse(read(W_KEY, 'null')); } catch (e) { cache = null; }
    if (cache && cache.t && Date.now() - cache.t < TTL) { cb(cache.temp); return; }

    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=55.7558&longitude=37.6173' +
      '&current=temperature_2m&timezone=Europe%2FMoscow';
    fetch(url, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        clearTimeout(timer);
        const t = j && j.current && typeof j.current.temperature_2m === 'number' ? j.current.temperature_2m : null;
        if (t === null) { cb(null); return; }
        write(W_KEY, JSON.stringify({ t: Date.now(), temp: t }));
        cb(t);
      })
      .catch(function () { clearTimeout(timer); cb(null); });
  }

  function deg(t) {
    const v = Math.round(t);
    return (v > 0 ? '+' : '') + v + '°C';
  }

  function paint(temp) {
    const n = visits();
    const d = hourDiff();
    const lastNo = read(S_KEY, '');
    const bits = [];

    bits.push('<span><i class="hp-live"></i>' + T('莫斯科', 'Moscow') +
      (temp === null ? '' : ' <b>' + deg(temp) + '</b>') + '</span>');

    const dt = diffText(d);
    if (dt) bits.push('<span>' + dt + '</span>');

    bits.push('<span>' + T('这是你第 <b>' + n + '</b> 次来', 'visit <b>' + n + '</b>') + '</span>');

    if (lastNo) bits.push('<span>' + T('你上次停在 <b>' + String(lastNo).padStart(3, '0') + '</b> 颗星', 'last star <b>' + String(lastNo).padStart(3, '0') + '</b>') + '</span>');

    el.innerHTML = bits.join('<i>·</i>');
  }

  function boot() {
    paint(null);
    weather(function (t) { if (t !== null) paint(t); });
  }

  document.addEventListener('langchange', boot);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
