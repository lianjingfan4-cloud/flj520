/* ============================================================
   visits.js — 匿名访客编号 + 足迹（页面 / 动作）
   ------------------------------------------------------------
   · 只在 localStorage 里留两个东西：nova-visitor-id（稳定匿名编号）、
     nova-visitor-name（访客自己愿意留的名字，可以不填）。
   · 每打开一页，向网关 POST /trace/pageview；不阻塞页面，失败就安静地算了。
   · 不记录密码、输入框里的字、URL 查询串；页面地址只留 pathname。
   · 如果这台设备正带着主人的钥匙（访册登录过），就不记迹——主人照看屋子不是来客。
   · 网关地址：window.SITE_GATEWAY（services.js）→ 没有就用当前隧道；
     本地调试可在 URL 后加 ?gw=local，或 localStorage['nova-gateway-override']='http://127.0.0.1:8780'。
   ============================================================ */
(function () {
  'use strict';

  var ID_KEY = 'nova-visitor-id';
  var NAME_KEY = 'nova-visitor-name';
  var ADMIN_KEY = 'nova-admin-key';
  var GW_OVERRIDE_KEY = 'nova-gateway-override';
  var FALLBACK_GATEWAY = 'https://flxdba-ip-58-247-22-35.tunnelmole.net';
  var didPageview = false;

  function lsGet(k) {
    try { return localStorage.getItem(k) || ''; } catch (e) {
      try { return sessionStorage.getItem(k) || ''; } catch (e2) { return ''; }
    }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, v); return; } catch (e) { }
    try { sessionStorage.setItem(k, v); } catch (e2) { }
  }
  function lsDel(k) {
    try { localStorage.removeItem(k); } catch (e) { }
    try { sessionStorage.removeItem(k); } catch (e2) { }
  }

  function randomId() {
    var s = 'v_';
    try {
      var a = new Uint8Array(12);
      (window.crypto || window.msCrypto).getRandomValues(a);
      for (var i = 0; i < a.length; i++) s += (a[i] % 36).toString(36);
    } catch (e) {
      for (var j = 0; j < 20; j++) s += Math.floor(Math.random() * 36).toString(36);
    }
    return s;
  }

  function ensureId() {
    var cur = lsGet(ID_KEY);
    if (cur && /^[A-Za-z0-9_-]{8,64}$/.test(cur)) return cur;
    var nv = randomId();
    lsSet(ID_KEY, nv);
    return nv;
  }

  function getName() {
    try { return (lsGet(NAME_KEY) || '').trim().slice(0, 40); } catch (e) { return ''; }
  }
  function setName(name) {
    var n = String(name == null ? '' : name).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 40);
    try {
      if (n) lsSet(NAME_KEY, n);
      else lsDel(NAME_KEY);
    } catch (e) { }
    return n;
  }

  function adminKey() {
    try {
      var s = sessionStorage.getItem(ADMIN_KEY) || '';
      if (s) return s;
    } catch (e) { }
    try { return localStorage.getItem(ADMIN_KEY) || ''; } catch (e2) { return ''; }
  }

  function setAdminKey(key, remember) {
    var k = String(key || '').trim();
    try {
      if (k) sessionStorage.setItem(ADMIN_KEY, k); else sessionStorage.removeItem(ADMIN_KEY);
    } catch (e) { }
    try {
      if (k && remember) localStorage.setItem(ADMIN_KEY, k); else localStorage.removeItem(ADMIN_KEY);
    } catch (e2) { }
    return k;
  }

  /* 网关地址：SITE_GATEWAY（services.js）→ 覆盖项 → 当前隧道 */
  function resolveGateway() {
    try {
      var q = new URLSearchParams(location.search).get('gw');
      if (q) {
        if (q === 'local' || q === 'localhost') {
          return (location.protocol || 'http:') + '//' + (location.hostname || '127.0.0.1') + ':8780';
        }
        return String(q).replace(/\/+$/, '');
      }
    } catch (e) { }
    var ov = lsGet(GW_OVERRIDE_KEY);
    if (ov) return String(ov).replace(/\/+$/, '');
    var g = window.SITE_GATEWAY || (window.SITE_SERVICES && window.SITE_SERVICES.gateway) || '';
    if (!g) g = FALLBACK_GATEWAY;
    return String(g).replace(/\/+$/, '');
  }

  function onAdminPage() {
    return /(^|\/)visits\.html$/i.test(location.pathname || '');
  }

  /* 小 fetch 包装：返回 {ok,status,data}，永远 resolve（网络错误 → ok:false）。 */
  function api(path, opts) {
    opts = opts || {};
    var headers = { 'Accept': 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    try { headers['X-Visitor-Id'] = ensureId(); } catch (e) { }
    if (opts.admin) {
      var k = adminKey();
      if (k) headers['X-Admin-Key'] = k;
    }
    var init = { method: opts.method || 'GET', headers: headers, cache: 'no-store', credentials: 'omit' };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    var ctrl = null, timer = null;
    var timeout = typeof opts.timeout === 'number' ? opts.timeout : 6000;
    try {
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController();
        init.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, timeout);
      }
    } catch (e) { }
    return fetch(resolveGateway() + path, init).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (t) {
        var data = null;
        try { data = JSON.parse(t); } catch (e) { data = { error: 'bad_response', message: '服务器回了一句听不懂的话。' }; }
        return { ok: !!res.ok, status: res.status, data: data || {} };
      });
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      return { ok: false, status: 0, data: { error: 'network', message: '门那边暂时没有回应。' }, network: true };
    });
  }

  function pageview() {
    if (didPageview) return Promise.resolve(null);
    didPageview = true;
    if (onAdminPage()) return Promise.resolve(null);
    if (adminKey()) return Promise.resolve(null);
    if (/[?&]notrack=1\b/.test(location.search)) return Promise.resolve(null);
    var body = {
      path: location.pathname || '/',
      title: (document.title || '').slice(0, 140),
      referrer: document.referrer || '',
      lang: navigator.language || '',
      tz: '',
      screen: (window.innerWidth || 0) + 'x' + (window.innerHeight || 0),
      name: getName()
    };
    try { body.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { }
    return api('/trace/pageview', { method: 'POST', body: body, timeout: 5000 }).catch(function () { return null; });
  }

  function action(name, detail) {
    if (onAdminPage() || adminKey()) return Promise.resolve(null);
    return api('/trace/action', {
      method: 'POST',
      body: { action: name, detail: detail || {}, path: location.pathname || '/', title: (document.title || '').slice(0, 140) },
      timeout: 5000
    }).catch(function () { return null; });
  }

  function bootPageview() {
    /* 尽早发：让「来到某页」排在这次打开后触发的翻照片 / 读故事之前 */
    setTimeout(pageview, 0);
  }

  window.Visits = {
    id: ensureId,
    name: getName,
    setName: setName,
    adminKey: adminKey,
    setAdminKey: setAdminKey,
    gateway: resolveGateway,
    api: api,
    pageview: pageview,
    action: action
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootPageview);
  else bootPageview();
})();
