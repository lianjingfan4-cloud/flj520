/* ============================================================
   visits-page.js — 访册（主人专用）
   ------------------------------------------------------------
   · 锁着：把 admin key 放进钥匙孔 → POST 带 X-Admin-Key 验证。
     key 只在 sessionStorage；勾「记住这台设备」才进 localStorage。
   · 推开：今日概况 / 待审批借条 / 已回的信 / 来客搜索 / 来客抽屉 /
     今日简报 / 导出 JSON。
   · 所有访客可写文字（名字、理由、回信、联系方式）都用 textContent / esc 显示。
   ============================================================ */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var WANT_LABEL = { zoom: '放大看照片', extra_photos: '多看几组照片', extra_stories: '多看几篇故事', unlimited: '无限制访问' };
  var KEY = '';
  var state = {
    ov: null, all: [], pending: [], history: [], visitors: [], visitorTotal: 0,
    q: '', digest: null, loading: false, busy: false, lastFocus: null,
    reviewCard: null, reviewMode: 'approve', searchTimer: 0
  };

  var KH = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="9" r="4.6" stroke="currentColor" stroke-width="1.4"/><path d="M9.8 12.8 7.5 21h9l-2.3-8.2" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="9" r="1.3" fill="currentColor"/></svg>';
  var LOCKI = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10.4" width="14" height="9.6" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M8.2 10.2V7.8a3.8 3.8 0 0 1 7.6 0v2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="12" cy="15" r="1.15" fill="currentColor"/></svg>';

  /* ---------------- 工具 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts * 1000);
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtDate(ts) {
    if (!ts) return '—';
    var d = new Date(ts * 1000);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function ago(ts) {
    if (!ts) return '—';
    var d = Math.max(0, Math.floor(Date.now() / 1000 - ts));
    if (d < 60) return '刚刚';
    if (d < 3600) return Math.floor(d / 60) + ' 分钟前';
    if (d < 86400) return Math.floor(d / 3600) + ' 小时前';
    return fmtTime(ts);
  }
  function nowClock() {
    var d = new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  function toast(msg) {
    if (window.Site && window.Site.toast) { try { window.Site.toast(msg); return; } catch (e) { } }
    try { console.log('[访册]', msg); } catch (e) { }
  }
  function wantsText(wants) {
    return (wants || []).filter(function (w) { return WANT_LABEL[w]; }).map(function (w) { return WANT_LABEL[w]; }).join('、');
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
  function wishLine(wants, count) {
    var t = wantsText(wants);
    if (count) t += (t ? ' · ' : '') + '想多看 ' + count + ' 组 / 篇';
    return t;
  }

  /* ---------------- 网关 ---------------- */
  function gateway() {
    if (window.Visits && window.Visits.gateway) return window.Visits.gateway();
    return String(window.SITE_GATEWAY || 'https://qzfsga-ip-58-247-22-35.tunnelmole.net').replace(/\/+$/, '');
  }
  function api(path, opts) {
    opts = opts || {};
    var key = opts.key !== undefined ? opts.key : KEY;
    var headers = { 'Accept': 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (key) headers['X-Admin-Key'] = key;
    var init = { method: opts.method || 'GET', headers: headers, cache: 'no-store', credentials: 'omit' };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    var ctrl = null, timer = null;
    try {
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController(); init.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, opts.timeout || 14000);
      }
    } catch (e) { }
    return fetch(gateway() + path, init).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (t) {
        var d = null;
        try { d = JSON.parse(t); } catch (e) { d = { error: 'bad_response', message: '服务器回了一句听不懂的话。' }; }
        return { ok: !!res.ok, status: res.status, data: d || {} };
      });
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return { ok: false, status: 0, data: { error: 'network', message: '门那边暂时没有回应。' }, network: true };
    });
  }
  function clearStoredKey() {
    try { sessionStorage.removeItem('nova-admin-key'); } catch (e) { }
    try { localStorage.removeItem('nova-admin-key'); } catch (e2) { }
  }

  /* ---------------- 登录 / 锁 ---------------- */
  function setKeyErr(msg) { $('vgKeyErr').textContent = msg || ''; }

  function showApp() {
    $('vgLock').hidden = true;
    $('vgApp').hidden = false;
    try { window.scrollTo(0, 0); } catch (e) { }
  }
  function showLock(msg) {
    $('vgApp').hidden = true;
    $('vgLock').hidden = false;
    setKeyErr(msg || '');
    $('vgKey').value = '';
    setTimeout(function () { try { $('vgKey').focus({ preventScroll: true }); } catch (e) { } }, 80);
  }
  function handleAuthLost() {
    KEY = '';
    clearStoredKey();
    state.ov = null; state.all = []; state.pending = []; state.history = []; state.visitors = [];
    showLock('钥匙好像换了，或者不在这台设备上了。再放一次进来吧。');
  }

  function tryUnlock(key, silent) {
    var btn = $('vgUnlock');
    var txt = btn ? btn.querySelector('.vg-btn-t') : null;
    if (btn) btn.disabled = true;
    if (txt) txt.textContent = '正在推门…';
    setKeyErr('');
    return api('/admin/overview', { key: key }).then(function (res) {
      if (btn) btn.disabled = false;
      if (txt) txt.textContent = '推开访册';
      if (res.ok && res.data && res.data.ok) {
        KEY = key;
        var remember = !!$('vgRemember').checked;
        if (window.Visits && window.Visits.setAdminKey) window.Visits.setAdminKey(key, remember);
        else {
          try { sessionStorage.setItem('nova-admin-key', key); } catch (e) { }
          try { if (remember) localStorage.setItem('nova-admin-key', key); else localStorage.removeItem('nova-admin-key'); } catch (e2) { }
        }
        $('vgKey').value = '';
        showApp();
        loadAll();
        return true;
      }
      if (res.status === 401) {
        if (silent) clearStoredKey();
        setKeyErr('这把钥匙不对。再听一听锁芯的声音，或者回去问问主人。');
        try { $('vgKey').focus({ preventScroll: true }); } catch (e) { }
      } else if (res.status === 429) {
        setKeyErr(res.data.message || '试错的次数有点多，过几分钟再来推门。');
      } else {
        setKeyErr((res.data && res.data.message) || '门那边暂时没有回应，稍后再推一次。');
      }
      return false;
    }).catch(function () {
      if (btn) btn.disabled = false;
      if (txt) txt.textContent = '推开访册';
      setKeyErr('门那边暂时没有回应，稍后再推一次。');
      return false;
    });
  }

  /* ---------------- 数据 ---------------- */
  function loadAll(opts) {
    opts = opts || {};
    state.loading = true;
    if (!state.ov) $('vgUpdated').textContent = '正在翻访册…';
    return Promise.all([
      api('/admin/overview'),
      api('/admin/requests?status=all'),
      api('/admin/visitors?q=' + encodeURIComponent(state.q || '')),
      api('/admin/digest')
    ]).then(function (rs) {
      for (var i = 0; i < rs.length; i++) {
        if (rs[i].status === 401) { handleAuthLost(); return; }
      }
      var ov = rs[0], all = rs[1], vis = rs[2], dg = rs[3];
      if (!ov.ok || !all.ok || !vis.ok) {
        state.loading = false;
        loadError((ov.data && ov.data.message) || (all.data && all.data.message) || (vis.data && vis.data.message) || '访册暂时翻不开。');
        return;
      }
      state.ov = ov.data;
      state.all = all.data.requests || [];
      state.pending = state.all.filter(function (x) { return x.status === 'pending'; }).sort(function (a, b) { return a.createdAt - b.createdAt; });
      state.history = state.all.filter(function (x) { return x.status !== 'pending'; }).sort(function (a, b) { return (b.decidedAt || b.createdAt) - (a.decidedAt || a.createdAt); });
      state.visitors = vis.data.visitors || [];
      state.visitorTotal = typeof vis.data.total === 'number' ? vis.data.total : state.visitors.length;
      if (dg.ok && dg.data && dg.data.markdown) state.digest = dg.data;
      else if (ov.data.brief) state.digest = { date: ov.data.today, markdown: ov.data.brief, path: '' };
      state.loading = false;
      renderAll();
      if (opts.toast) toast(opts.toast);
    }).catch(function () {
      state.loading = false;
      loadError('门轴响了一下，稍后再刷一次。');
    });
  }
  function loadError(msg) {
    $('vgUpdated').textContent = '这次没翻成：' + msg;
    toast(msg);
    if (!state.ov) {
      $('vgPending').innerHTML = '<div class="vg-empty">' + KH + '<p class="vg-empty-t">' + esc(msg) + '</p><p class="vg-empty-p">先别急，访册还在原处。</p><button type="button" class="vg-btn vg-btn-ghost vg-btn-sm" id="vgRetryBtn">再翻一次</button></div>';
      var b = $('vgRetryBtn');
      if (b) b.addEventListener('click', function () { loadAll(); });
    }
  }

  /* ---------------- 渲染：概况 ---------------- */
  function renderAll() {
    renderStats();
    renderAccessToggle();
    renderPending();
    renderHistory();
    renderVisitors();
    renderDigest();
    $('vgUpdated').textContent = '更新于 ' + nowClock() + ' · 今日 ' + ((state.ov && state.ov.today) || '');
  }

  /* 权限门总开关：只改服务端的 access.enabled；看照片/故事的前端会在下一次 /access/status 时自动照做。 */
  function renderAccessToggle() {
    var b = $('vgAccessToggle');
    if (!b) return;
    var enabled = !!(state.ov && state.ov.accessEnabled);
    b.textContent = enabled ? '权限门：已启用 · 点此停用' : '权限门：已停用 · 点此启用';
    b.classList.toggle('is-off', !enabled);
    b.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  }
  function toggleAccessMode() {
    var b = $('vgAccessToggle');
    if (!b || b.disabled) return;
    var next = !(state.ov && state.ov.accessEnabled);
    if (next && !window.confirm('启用权限门后：照片每天 5 组、故事每天 5 篇，放大看照片要另借钥匙，访客足迹也会重新记录。确定启用？')) return;
    b.disabled = true;
    api('/admin/access-mode', { method: 'POST', body: { enabled: next } }).then(function (res) {
      b.disabled = false;
      if (res && res.ok && res.data && res.data.ok) {
        if (state.ov) state.ov.accessEnabled = !!res.data.enabled;
        renderAccessToggle();
        toast(res.data.enabled
          ? '权限门已启用：照片/故事恢复每日额度，借钥帖重新接客。'
          : '权限门已停用：照片、故事、放大都不限次；额度条和借钥帖先收起。');
        loadAll();
      } else {
        toast((res && res.data && res.data.message) || '总开关没拨动，稍后再试。');
      }
    }).catch(function () {
      b.disabled = false;
      toast('总开关没拨动，稍后再试。');
    });
  }
  function renderStats() {
    if (!state.ov) return;
    var s = state.ov.stats || {};
    $('vgStatToday').textContent = s.todayVisitors != null ? s.todayVisitors : '—';
    $('vgStatNew').textContent = s.newToday ? ('新来的 ' + s.newToday + ' 位') : '都是回头客';
    $('vgStatTotal').textContent = s.totalVisitors != null ? s.totalVisitors : '—';
    $('vgStatPv').textContent = s.todayPageviews != null ? s.todayPageviews : '—';
    var bits = [];
    bits.push('翻照片 ' + (s.todayPhotoGroups || 0) + ' 组');
    bits.push('读故事 ' + (s.todayStories || 0) + ' 篇');
    bits.push('放大 ' + (s.todayZooms || 0) + ' 次');
    if (s.todayDenied) bits.push('被门拦住 ' + s.todayDenied + ' 次');
    $('vgStatActs').textContent = bits.join(' · ');
    $('vgStatPending').textContent = s.pendingRequests != null ? s.pendingRequests : '—';
    var handled = (s.todayApproved || 0) + (s.todayRejected || 0);
    $('vgStatPendingSub').textContent = handled
      ? ('今天已回 ' + handled + ' 封（批 ' + (s.todayApproved || 0) + ' / 婉 ' + (s.todayRejected || 0) + '）')
      : (s.pendingRequests ? '等主人一封一封回' : '没有待回的信');
    var cell = $('vgStatPending');
    if (cell && cell.parentNode) cell.parentNode.classList.toggle('has-pending', (s.pendingRequests || 0) > 0);
  }

  /* ---------------- 渲染：借条 ---------------- */
  function wantChips(c) {
    var html = (c.wants || []).map(function (w) { return '<span class="vg-want">' + esc(WANT_LABEL[w] || w) + '</span>'; }).join('');
    if (c.count) html += '<span class="vg-want vg-want-n">想多看 ' + c.count + ' 组 / 篇</span>';
    return html;
  }
  function recentHTML(recent) {
    var list = (recent || []).slice(-3);
    if (!list.length) return '<span class="vg-meta-v">还没有足迹。</span>';
    return '<ul>' + list.map(function (it) {
      return '<li><time>' + esc(it.time || '') + '</time>' + esc(it.label || '') + '</li>';
    }).join('') + '</ul>';
  }
  function pendingCardHTML(c) {
    var v = c.visitor || {};
    var u = c.usage || {};
    var allowP = u.allowancePhotos != null ? u.allowancePhotos : 5;
    var allowS = u.allowanceStories != null ? u.allowanceStories : 5;
    var usageTxt = u.unlimited
      ? '无限制访问（照片已翻 ' + (u.photos || 0) + ' 组 · 故事已读 ' + (u.stories || 0) + ' 篇）'
      : ('照片 ' + (u.photos || 0) + '/' + allowP + ' 组 · 故事 ' + (u.stories || 0) + '/' + allowS + ' 篇');
    var nameTxt = c.displayName || v.displayName || '匿名旅人';
    return '<article class="vg-req" data-req="' + esc(c.id) + '">' +
        '<header class="vg-req-top">' +
          '<div class="vg-who">' +
            '<span class="vg-avatar" aria-hidden="true">' + KH + '</span>' +
            '<div class="vg-who-txt">' +
              '<p class="vg-name">' + esc(nameTxt) + (v.code && !c.name ? '' : '<span class="vg-code">' + esc(v.code || '') + '</span>') + '</p>' +
              '<p class="vg-sub">' + esc(fmtTime(c.createdAt)) + ' 递来 · 借条 ' + esc(c.id) + ' · ' + esc([v.browser, v.device].filter(Boolean).join(' · ') || '未知设备') + '</p>' +
            '</div>' +
          '</div>' +
          '<span class="vg-stamp vg-stamp-wait">等回信</span>' +
        '</header>' +
        '<div class="vg-wants">' + wantChips(c) + '</div>' +
        '<blockquote class="vg-quote">' + esc(c.reason || '（没写理由）') + '</blockquote>' +
        '<div class="vg-req-grid">' +
          '<div><span class="vg-meta-k">怎么找到你</span><span class="vg-meta-v">' + esc(c.contact || '没留下联系方式') + '</span></div>' +
          '<div><span class="vg-meta-k">今天的用度</span><span class="vg-meta-v">' + esc(usageTxt) + '</span></div>' +
        '</div>' +
        '<div class="vg-recent"><span class="vg-meta-k">最近留下的足迹</span>' + recentHTML(c.recent) + '</div>' +
        '<div class="vg-req-actions">' +
          '<button type="button" class="vg-btn vg-btn-primary vg-btn-sm" data-act="approve" data-id="' + esc(c.id) + '">批准 · 给钥匙</button>' +
          '<button type="button" class="vg-btn vg-btn-ghost vg-btn-sm" data-act="reject" data-id="' + esc(c.id) + '">婉拒</button>' +
          '<button type="button" class="vg-linkbtn" data-act="visitor" data-id="' + esc(c.visitorId) + '">看来客的足迹 →</button>' +
        '</div>' +
      '</article>';
  }
  function renderPending() {
    var el = $('vgPending');
    if (!el) return;
    $('vgPendingCount').textContent = state.pending.length + ' 封';
    if (!state.pending.length) {
      el.innerHTML = '<div class="vg-empty">' + KH + '<p class="vg-empty-t">没有待回的信。</p><p class="vg-empty-p">访客在画册或故事页点「借一把钥匙」递来的借条，会先排在这里。批完以后，它会挪到下面「已经回过的信」。</p></div>';
      return;
    }
    el.innerHTML = state.pending.map(pendingCardHTML).join('');
  }
  function historyCardHTML(c) {
    var v = c.visitor || {};
    var ok = c.status === 'approved';
    var name = c.displayName || v.displayName || '匿名旅人';
    return '<article class="vg-hcard">' +
        '<div class="vg-hcard-top">' +
          '<span class="vg-stamp ' + (ok ? 'vg-stamp-ok' : 'vg-stamp-no') + '">' + (ok ? '已批准' : '已婉拒') + '</span>' +
          '<span class="vg-hcard-name">' + esc(name) + '</span>' +
          '<span class="vg-code">' + esc(v.code || '') + '</span>' +
          '<span class="vg-hcard-time">' + esc(fmtTime(c.decidedAt || c.createdAt)) + '</span>' +
        '</div>' +
        '<p class="vg-hcard-line">想借：' + esc(wishLine(c.wants, c.count)) + (c.grant ? (' · 钥匙：' + esc(grantText(c.grant))) : '') + '</p>' +
        (c.reply ? '<p class="vg-hcard-reply">' + esc(c.reply) + '</p>' : '') +
        '<div class="vg-hcard-foot"><button type="button" class="vg-linkbtn" data-act="visitor" data-id="' + esc(c.visitorId) + '">看来客的足迹 →</button></div>' +
      '</article>';
  }
  function renderHistory() {
    var el = $('vgHistory');
    if (!el) return;
    $('vgHistoryCount').textContent = state.history.length + ' 封';
    if (!state.history.length) {
      el.innerHTML = '<div class="vg-empty"><p class="vg-empty-t">还没有回过信。</p><p class="vg-empty-p">批准或婉拒一张借条之后，它会留在这里，回信也会出现在访客的借钥帖里。</p></div>';
      return;
    }
    el.innerHTML = state.history.map(historyCardHTML).join('');
  }

  /* ---------------- 渲染：来客 ---------------- */
  function visitorRowHTML(v) {
    var meta = [v.browser, v.os, v.device].filter(Boolean).join(' · ') || '未知设备';
    return '<button type="button" class="vg-vrow" data-visitor="' + esc(v.id) + '" aria-label="看来客 ' + esc(v.displayName) + ' 的足迹">' +
        '<span class="vg-vrow-main">' +
          '<span class="vg-vname">' + esc(v.displayName || '匿名旅人') + '</span>' +
          (v.name ? '<span class="vg-code">' + esc(v.code || '') + '</span>' : '') +
          (v.pending ? '<span class="vg-mini-badge">待回信</span>' : '') +
          (v.hasActiveGrant ? '<span class="vg-mini-key">钥匙开着</span>' : '') +
        '</span>' +
        '<span class="vg-vrow-meta">' + esc(meta) + ' · ' + esc(ago(v.lastSeen)) + '</span>' +
        '<span class="vg-vrow-nums"><i>足迹</i><b>' + (v.pageviews || 0) + '</b><i>读</i><b>' + (v.storyOpens || 0) + '</b><i>翻</i><b>' + (v.photoGroups || 0) + '</b></span>' +
        '<span class="vg-vrow-arrow" aria-hidden="true">→</span>' +
      '</button>';
  }
  function renderVisitors() {
    var el = $('vgVisitors');
    if (!el) return;
    var q = state.q || '';
    if (q) {
      $('vgVisitorsNote').textContent = '「' + q + '」的搜索结果 · ' + state.visitors.length + ' 位 / 共 ' + state.visitorTotal + ' 位';
    } else {
      $('vgVisitorsNote').textContent = '按最近一次来屋里的时间排 · 共 ' + state.visitorTotal + ' 位';
    }
    if (!state.visitors.length) {
      el.innerHTML = '<div class="vg-empty">' + KH + '<p class="vg-empty-t">' + (q ? '没有找到这位来客。' : '访册还是空的。') + '</p><p class="vg-empty-p">' + (q ? '换一个名字或者编号的片段试试；编号就是「匿名旅人 · XXXX」里的后四位。' : '有人带着匿名编号来屋里翻过照片、读过故事，这里就会记下第一行。') + '</p></div>';
      return;
    }
    el.innerHTML = state.visitors.map(visitorRowHTML).join('');
  }

  /* ---------------- 今日简报（轻量 markdown） ---------------- */
  function mdInline(s) {
    s = esc(s);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    return s;
  }
  function mdToHtml(md) {
    var lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    var out = [], list = null, para = [];
    function flushPara() { if (para.length) { out.push('<p>' + mdInline(para.join(' ')) + '</p>'); para = []; } }
    function closeList() { if (list) { out.push('</' + list + '>'); list = null; } }
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, '');
      if (!line.trim()) { flushPara(); closeList(); return; }
      var m;
      if ((m = line.match(/^###\s+(.*)$/))) { flushPara(); closeList(); out.push('<h4>' + mdInline(m[1]) + '</h4>'); return; }
      if ((m = line.match(/^##\s+(.*)$/))) { flushPara(); closeList(); out.push('<h4>' + mdInline(m[1]) + '</h4>'); return; }
      if ((m = line.match(/^#\s+(.*)$/))) { flushPara(); closeList(); out.push('<h3>' + mdInline(m[1]) + '</h3>'); return; }
      if (/^---+$/.test(line.trim())) { flushPara(); closeList(); out.push('<hr>'); return; }
      if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); closeList(); out.push('<blockquote>' + mdInline(m[1]) + '</blockquote>'); return; }
      if ((m = line.match(/^\s*-\s+(.*)$/))) {
        flushPara();
        if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; }
        out.push('<li>' + mdInline(m[1]) + '</li>'); return;
      }
      if ((m = line.match(/^\s*\d+\.\s+(.*)$/))) {
        flushPara();
        if (list !== 'ol') { closeList(); out.push('<ol>'); list = 'ol'; }
        out.push('<li>' + mdInline(m[1]) + '</li>'); return;
      }
      closeList();
      para.push(line.trim());
    });
    flushPara(); closeList();
    return out.join('\n');
  }
  function renderDigest() {
    var el = $('vgDigest');
    if (!el) return;
    var d = state.digest;
    if (!d || !d.markdown) {
      el.innerHTML = '<p class="vg-empty-p">今天的简报还没写出来。点下面「重写这一封」试一次。</p>';
      $('vgDigestDate').textContent = '—';
      return;
    }
    $('vgDigestDate').textContent = d.date || '';
    el.innerHTML = mdToHtml(d.markdown);
  }

  /* ---------------- 来客抽屉 ---------------- */
  function syncScrollLock() {
    var any = !$('vgDrawerOverlay').hidden || !$('vgReviewOverlay').hidden;
    document.documentElement.classList.toggle('vg-lock-scroll', any);
  }
  function staggerIn(el) {
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('on');
  }
  function openVisitor(id, trigger) {
    if (!id) return;
    state.lastFocus = trigger || document.activeElement;
    var ov = $('vgDrawerOverlay');
    var body = $('vgDrawerBody');
    body.innerHTML = '<div class="vg-modal-loading"><span class="vg-spin" aria-hidden="true"></span><span>正在翻这位来客的足迹…</span></div>';
    staggerIn(ov);
    syncScrollLock();
    $('vgDrawerScroll').scrollTop = 0;
    setTimeout(function () { try { $('vgDrawer').focus({ preventScroll: true }); } catch (e) { } }, 60);
    api('/admin/visitor?id=' + encodeURIComponent(id)).then(function (res) {
      if (res.status === 401) { closeDrawer(true); handleAuthLost(); return; }
      if (!res.ok || !res.data.ok) {
        body.innerHTML = '<div class="vg-empty">' + KH + '<p class="vg-empty-t">' + esc((res.data && res.data.message) || '这位来客的足迹暂时没翻出来。') + '</p></div>';
        return;
      }
      body.innerHTML = drawerHTML(res.data);
    });
  }
  function envItem(k, v) {
    return '<div class="vg-env"><span class="vg-env-k">' + esc(k) + '</span><span class="vg-env-v">' + esc(v == null || v === '' ? '—' : v) + '</span></div>';
  }
  function drawerHTML(det) {
    var v = det.visitor || {};
    var st = det.status || {};
    var grants = det.grants || [];
    var reqs = det.requests || [];
    var tl = det.timeline || [];
    var html = '<div class="vg-dr-head">' +
        '<span class="vg-avatar" aria-hidden="true">' + KH + '</span>' +
        '<div><p class="vg-dr-kicker">GUEST · ' + esc(v.code || '—') + '</p>' +
          '<h2 class="vg-dr-title" id="vgDrawerTitle">' + esc(v.displayName || '匿名旅人') + '</h2>' +
          '<p class="vg-dr-sub">' + esc([v.browser, v.os, v.device].filter(Boolean).join(' · ')) + ' · 最近 ' + esc(fmtTime(v.lastSeen)) + ' · ' + esc(v.id || '') + '</p>' +
        '</div>' +
      '</div>';
    html += '<div class="vg-dr-stats">' +
        '<div class="vg-dr-stat"><b>' + (v.pageviews || 0) + '</b><span>足迹</span></div>' +
        '<div class="vg-dr-stat"><b>' + (v.actions || 0) + '</b><span>动作</span></div>' +
        '<div class="vg-dr-stat"><b>' + (v.storyOpens || 0) + '</b><span>读故事</span></div>' +
        '<div class="vg-dr-stat"><b>' + (v.photoGroups || 0) + '</b><span>翻照片</span></div>' +
        '<div class="vg-dr-stat"><b>' + (v.denied || 0) + '</b><span>被门拦</span></div>' +
      '</div>';

    html += '<div class="vg-dr-sec"><h3>这位来客</h3><div class="vg-envgrid">' +
        envItem('浏览器', v.browser) + envItem('系统', v.os) + envItem('设备', v.device) +
        envItem('时区', v.tz) + envItem('语言', v.lang) + envItem('屏幕', v.screen) +
        envItem('第一次来', fmtTime(v.firstSeen)) + envItem('最近一次', fmtTime(v.lastSeen)) +
        envItem('从哪儿来', v.referrer || '直接进来 / 站内') +
        envItem('地址指纹', v.ipHashShort ? ('加盐哈希 ' + v.ipHashShort + '…') : '—') +
        envItem('最后看的页', (v.lastTitle || '—') + (v.lastPath ? ' · ' + v.lastPath : '')) +
        envItem('名字', v.name || '没留名字') +
      '</div></div>';

    var sTxt;
    if (st.unlimited || st.admin) sTxt = '无限制访问 · 照片已翻 ' + ((st.used && st.used.photos) || 0) + ' 组 · 故事已读 ' + ((st.used && st.used.stories) || 0) + ' 篇';
    else sTxt = '照片 ' + ((st.used && st.used.photos) || 0) + '/' + ((st.allowance && st.allowance.photos) || 5) + ' 组 · 故事 ' + ((st.used && st.used.stories) || 0) + '/' + ((st.allowance && st.allowance.stories) || 5) + ' 篇 · ' + (st.canZoom ? '可放大看照片' : '还没借到放大钥匙');
    html += '<div class="vg-dr-sec"><h3>今天的用度</h3><p class="vg-dr-empty">' + esc(sTxt) + '</p></div>';

    html += '<div class="vg-dr-sec"><h3>给过的钥匙 · ' + grants.length + '</h3>';
    if (!grants.length) html += '<p class="vg-dr-empty">还没有给过钥匙。</p>';
    else html += grants.map(function (g) {
      return '<div class="vg-grantrow' + (g.active ? '' : ' is-expired') + '"><b>' + esc(grantText(g)) + '</b><span>' + (g.active ? '有效' : '已过期') + ' · 借条 ' + esc(g.requestId || '—') + '</span></div>';
    }).join('');
    html += '</div>';

    html += '<div class="vg-dr-sec"><h3>借条与回信 · ' + reqs.length + '</h3>';
    if (!reqs.length) html += '<p class="vg-dr-empty">还没递过借条。</p>';
    else html += reqs.map(function (r) {
      var ok = r.status === 'approved';
      return '<div class="vg-reqmini"><div class="vg-reqmini-top">' +
          '<span class="vg-stamp ' + (r.status === 'pending' ? 'vg-stamp-wait' : (ok ? 'vg-stamp-ok' : 'vg-stamp-no')) + '">' + (r.status === 'pending' ? '等回信' : (ok ? '已批准' : '已婉拒')) + '</span>' +
          '<span class="vg-code">' + esc(r.id) + '</span>' +
          '<span class="vg-reqmini-time">' + esc(fmtTime(r.createdAt)) + '</span></div>' +
          '<p>想借：' + esc(wishLine(r.wants, r.count)) + ' · 「' + esc(r.reason || '') + '」' + (r.contact ? ' · 联系：' + esc(r.contact) : '') + '</p>' +
          (r.reply ? '<p class="ans">回信：' + esc(r.reply) + '</p>' : '') +
          (r.grant ? '<p>钥匙：' + esc(grantText(r.grant)) + '</p>' : '') +
        '</div>';
    }).join('');
    html += '</div>';

    html += '<div class="vg-dr-sec"><h3>一路走来的足迹 · ' + (det.timelineTotal != null ? det.timelineTotal : tl.length) + ' 条</h3>';
    if (!tl.length) html += '<p class="vg-dr-empty">还没有留下足迹。</p>';
    else {
      html += '<ol class="vg-timeline">' + tl.map(function (it) {
        return '<li class="vg-tl" data-tag="' + esc(it.tag || 'other') + '">' +
            '<time class="vg-tl-time">' + esc(it.time || '') + '</time>' +
            '<span class="vg-tl-dot" aria-hidden="true"></span>' +
            '<div><p class="vg-tl-label">' + esc(it.label || '') + '</p>' +
            (it.path ? '<p class="vg-tl-path">' + esc(it.path) + '</p>' : '') +
            '</div></li>';
      }).join('') + '</ol>';
      if (det.timelineTruncated) html += '<p class="vg-tl-more">这里只摆得下最近 800 条，共 ' + det.timelineTotal + ' 条；更早的就不铺开了。</p>';
    }
    html += '</div>';
    return html;
  }
  function closeDrawer(force) {
    var ov = $('vgDrawerOverlay');
    if (!ov || ov.hidden) return;
    ov.classList.remove('on');
    setTimeout(function () {
      ov.hidden = true;
      syncScrollLock();
      if (!force && state.lastFocus && document.body.contains(state.lastFocus)) {
        try { state.lastFocus.focus({ preventScroll: true }); } catch (e) { }
      }
    }, 300);
  }

  /* ---------------- 审批 / 回信弹层 ---------------- */
  function findCard(id) {
    for (var i = 0; i < state.pending.length; i++) if (state.pending[i].id === id) return state.pending[i];
    return null;
  }
  function reviewHTML(c, mode) {
    var wants = c.wants || [];
    var cnt = c.count || 5;
    var dZoom = wants.indexOf('zoom') >= 0 || wants.indexOf('unlimited') >= 0;
    var dUnl = wants.indexOf('unlimited') >= 0;
    var dEP = wants.indexOf('extra_photos') >= 0 ? cnt : 0;
    var dES = wants.indexOf('extra_stories') >= 0 ? cnt : 0;
    var v = c.visitor || {};
    var name = c.displayName || v.displayName || '匿名旅人';
    var html = '<p class="vg-modal-kicker">' + (mode === 'approve' ? 'REPLY · 批准借条' : 'REPLY · 婉拒借条') + '</p>' +
      '<h2 class="vg-modal-title" id="vgReviewTitle">给 ' + esc(name) + ' 回信</h2>' +
      '<p class="vg-modal-sub">' + (mode === 'approve'
        ? '批准以后，钥匙立刻生效；回信会和钥匙一起出现在访客的借钥帖里。'
        : '婉拒不会给钥匙。写一句回信，让访客知道这次为什么没借成；也可以不写。') + '</p>' +
      '<div class="vg-review-sum">' +
        '<div class="vg-wants">' + wantChips(c) + '</div>' +
        '<blockquote class="vg-quote">' + esc(c.reason || '（没写理由）') + '</blockquote>' +
        (c.contact ? '<p class="vg-review-contact">联系：' + esc(c.contact) + '</p>' : '') +
      '</div>' +
      '<label class="vg-label" for="vgReply">回信 <i>可选，最多 500 字；访客会在借钥帖里看到</i></label>' +
      '<textarea class="vg-input vg-textarea" id="vgReply" maxlength="500" placeholder="回信…"></textarea>' +
      '<p class="vg-char" id="vgReplyChar">0 / 500</p>';
    if (mode === 'approve') {
      html += '<fieldset class="vg-grantbox">' +
        '<legend class="vg-label">给哪些钥匙 <i>默认按借条上写的来</i></legend>' +
        '<div class="vg-grant-opts">' +
          '<label class="vg-opt' + (dZoom ? ' on' : '') + '"><input type="checkbox" id="vgGZoom"' + (dZoom ? ' checked' : '') + ' /><span class="vg-check-mark" aria-hidden="true"></span><span class="vg-opt-txt"><b>放大看照片</b><i>点开能看大图</i></span></label>' +
          '<label class="vg-opt' + (dUnl ? ' on' : '') + '"><input type="checkbox" id="vgGUnlimited"' + (dUnl ? ' checked' : '') + ' /><span class="vg-check-mark" aria-hidden="true"></span><span class="vg-opt-txt"><b>无限制访问</b><i>照片、故事、放大都不计数</i></span></label>' +
        '</div>' +
        '<div class="vg-grant-nums">' +
          '<label for="vgGExtraPhotos">多看的照片组数<input class="vg-input" id="vgGExtraPhotos" type="number" min="0" max="500" step="1" value="' + dEP + '" /></label>' +
          '<label for="vgGExtraStories">多读的故事篇数<input class="vg-input" id="vgGExtraStories" type="number" min="0" max="500" step="1" value="' + dES + '" /></label>' +
          '<label for="vgGDays">有效天数<select class="vg-input" id="vgGDays"><option value="1">1 天</option><option value="7" selected>7 天</option><option value="30">30 天</option><option value="0">永久</option></select></label>' +
        '</div>' +
        '<p class="vg-hint">额外给的组数 / 篇数是在每天底数（照片 5 组、故事 5 篇）上再加；无限制访问会盖过其他几项。批准后立刻生效，访客刷新页面或点「借一把钥匙」就能看到回信。</p>' +
      '</fieldset>';
    } else {
      html += '<p class="vg-review-note">如果只是想换一种借法，可以关掉这一页，改点「批准 · 给钥匙」，把权限调小一点再回信。</p>';
    }
    html += '<div class="vg-alert" id="vgReviewErr" role="alert" aria-live="assertive"></div>' +
      '<div class="vg-modal-actions">' +
        '<button type="button" class="vg-btn vg-btn-primary" id="vgReviewConfirm">' + (mode === 'approve' ? '确认批准 · 把钥匙递过去' : '确认婉拒') + '</button>' +
        '<button type="button" class="vg-btn vg-btn-ghost" id="vgReviewCancel">再想想</button>' +
      '</div>';
    return html;
  }
  function openReview(card, mode, trigger) {
    if (!card) return;
    state.reviewCard = card;
    state.reviewMode = mode;
    state.lastFocus = trigger || document.activeElement;
    state.busy = false;
    $('vgReviewBody').innerHTML = reviewHTML(card, mode);
    var ov = $('vgReviewOverlay');
    staggerIn(ov);
    syncScrollLock();
    // 默认 7 天：如果借条里 count 有值、days 默认 7；重新渲染后 select 的 selected 在 HTML 中
    var ta = $('vgReply');
    var ch = $('vgReplyChar');
    if (ta && ch) ta.addEventListener('input', function () { ch.textContent = (ta.value || '').length + ' / 500'; });
    Array.prototype.forEach.call($('vgReviewBody').querySelectorAll('.vg-opt input'), function (i) {
      i.addEventListener('change', function () {
        var lab = i.closest('.vg-opt'); if (lab) lab.classList.toggle('on', i.checked);
      });
    });
    $('vgReviewConfirm').addEventListener('click', confirmReview);
    $('vgReviewCancel').addEventListener('click', closeReview);
    setTimeout(function () { try { $('vgReview').focus({ preventScroll: true }); } catch (e) { } }, 60);
  }
  function reviewErr(msg) {
    var el = $('vgReviewErr');
    if (!el) { toast(msg); return; }
    el.textContent = msg || '';
    el.classList.toggle('on', !!msg);
  }
  function setReviewBusy(on) {
    state.busy = on;
    var btn = $('vgReviewConfirm');
    var cancel = $('vgReviewCancel');
    var x = $('vgReviewClose');
    if (btn) { btn.disabled = on; btn.textContent = on ? '正在回信…' : (state.reviewMode === 'approve' ? '确认批准 · 把钥匙递过去' : '确认婉拒'); }
    if (cancel) cancel.disabled = on;
    if (x) x.disabled = on;
  }
  function confirmReview() {
    if (state.busy || !state.reviewCard) return;
    var body = {
      id: state.reviewCard.id,
      decision: state.reviewMode,
      reply: ($('vgReply') && $('vgReply').value || '').replace(/\r\n/g, '\n').trim()
    };
    if (body.reply.length > 500) body.reply = body.reply.slice(0, 500);
    if (state.reviewMode === 'approve') {
      var ep = parseInt($('vgGExtraPhotos').value, 10);
      var es = parseInt($('vgGExtraStories').value, 10);
      var days = parseInt($('vgGDays').value, 10);
      if (isNaN(ep) || ep < 0 || ep > 500 || isNaN(es) || es < 0 || es > 500) {
        reviewErr('多看多少，写 0 到 500 之间的整数吧。'); return;
      }
      if ([0, 1, 7, 30].indexOf(days) < 0) { reviewErr('有效天数只能是 1 / 7 / 30 天，或者永久。'); return; }
      var grant = { zoom: !!$('vgGZoom').checked, unlimited: !!$('vgGUnlimited').checked, extraPhotos: ep, extraStories: es, days: days };
      if (!(grant.zoom || grant.unlimited || grant.extraPhotos > 0 || grant.extraStories > 0)) {
        reviewErr('至少给一把钥匙：放大看照片、多几组照片、多几篇故事，或者无限制访问。'); return;
      }
      body.grant = grant;
    }
    reviewErr('');
    setReviewBusy(true);
    api('/admin/request', { method: 'POST', body: body }).then(function (res) {
      if (res.ok && res.data && res.data.ok) {
        var wasApprove = state.reviewMode === 'approve';
        closeReview(true);
        toast(wasApprove ? '已经批准，钥匙和回信都放到门缝那边了。' : '已经婉拒，回信放好了。');
        loadAll();
        return;
      }
      if (res.status === 401) { setReviewBusy(false); closeReview(true); handleAuthLost(); return; }
      if (res.status === 409) {
        setReviewBusy(false);
        reviewErr(res.data.message || '这张借条刚刚已经回过了。');
        setTimeout(function () { closeReview(true); loadAll(); }, 900);
        return;
      }
      setReviewBusy(false);
      reviewErr((res.data && res.data.message) || '这次没能回上信，稍后再试。');
    }).catch(function () {
      setReviewBusy(false);
      reviewErr('门那边暂时没有回应，稍后再试。');
    });
  }
  function closeReview(force) {
    var ov = $('vgReviewOverlay');
    if (!ov || ov.hidden) return;
    state.reviewCard = null;
    state.busy = false;
    ov.classList.remove('on');
    setTimeout(function () {
      ov.hidden = true;
      syncScrollLock();
      if (!force && state.lastFocus && document.body.contains(state.lastFocus)) {
        try { state.lastFocus.focus({ preventScroll: true }); } catch (e) { }
      }
    }, 300);
  }

  /* ---------------- 搜索 / 刷新 / 导出 / 登出 ---------------- */
  function runSearch(q) {
    state.q = String(q || '').trim();
    $('vgSearchClear').hidden = !state.q;
    api('/admin/visitors?q=' + encodeURIComponent(state.q)).then(function (res) {
      if (res.status === 401) { handleAuthLost(); return; }
      if (!res.ok) { toast((res.data && res.data.message) || '搜索暂时没结果。'); return; }
      state.visitors = res.data.visitors || [];
      state.visitorTotal = typeof res.data.total === 'number' ? res.data.total : state.visitorTotal;
      renderVisitors();
    });
  }
  function onSearchInput() {
    clearTimeout(state.searchTimer);
    var val = $('vgSearch').value;
    $('vgSearchClear').hidden = !val;
    state.searchTimer = setTimeout(function () { runSearch(val); }, 260);
  }
  function doRefresh() {
    var btn = $('vgRefresh');
    if (btn) { btn.disabled = true; btn.textContent = '刷新中…'; }
    loadAll({ toast: '翻到最新的一页了。' }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = '刷新'; }
    });
  }
  function doDigestRefresh() {
    var btn = $('vgDigestRefresh');
    if (btn) { btn.disabled = true; btn.textContent = '正在写…'; }
    api('/admin/digest').then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = '重写这一封'; }
      if (res.status === 401) { handleAuthLost(); return; }
      if (res.ok && res.data && res.data.ok) {
        state.digest = res.data;
        renderDigest();
        toast('今天的简报重写了一封。');
      } else toast((res.data && res.data.message) || '简报这次没写成，稍后再试。');
    });
  }
  function doExport() {
    var btn = $('vgExport');
    if (btn) { btn.disabled = true; btn.textContent = '正在打包…'; }
    api('/admin/export').then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = '导出 JSON'; }
      if (res.status === 401) { handleAuthLost(); return; }
      if (!res.ok || !res.data || !res.data.ok) { toast((res.data && res.data.message) || '这次导出没成功，稍后再试。'); return; }
      try {
        var blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json;charset=utf-8' });
        var a = document.createElement('a');
        var url = URL.createObjectURL(blob);
        a.href = url;
        a.download = '访册-导出-' + (res.data.today || '') + '.json';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
        toast('已经导出这一册 JSON。');
      } catch (e) {
        toast('浏览器没允许这次下载，换个浏览器再试。');
      }
    });
  }
  function doLogout() {
    KEY = '';
    clearStoredKey();
    state.ov = null; state.all = []; state.pending = []; state.history = []; state.visitors = []; state.digest = null; state.q = '';
    $('vgSearch').value = '';
    showLock('');
    toast('访册合上了。钥匙从这台设备收起来了。');
  }

  /* ---------------- 焦点 / 键盘 ---------------- */
  function activeOverlayRoot() {
    if (!$('vgReviewOverlay').hidden) return $('vgReview');
    if (!$('vgDrawerOverlay').hidden) return $('vgDrawer');
    return null;
  }
  function trapTab(e, root) {
    var nodes = Array.prototype.slice.call(root.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return el.offsetParent !== null || el.getClientRects().length; });
    if (!nodes.length) { e.preventDefault(); return; }
    var first = nodes[0], last = nodes[nodes.length - 1], a = document.activeElement;
    if (e.shiftKey) {
      if (a === first || !root.contains(a)) { e.preventDefault(); last.focus(); }
    } else {
      if (a === last || !root.contains(a)) { e.preventDefault(); first.focus(); }
    }
  }

  function bind() {
    $('vgKeyForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var key = ($('vgKey').value || '').trim();
      if (!key) { setKeyErr('先把钥匙放进来，再推门。'); try { $('vgKey').focus(); } catch (e2) { } return; }
      tryUnlock(key, false);
    });
    $('vgRefresh').addEventListener('click', doRefresh);
    var accessToggle = $('vgAccessToggle');
    if (accessToggle) accessToggle.addEventListener('click', toggleAccessMode);
    $('vgExport').addEventListener('click', doExport);
    $('vgLogout').addEventListener('click', doLogout);
    $('vgDigestRefresh').addEventListener('click', doDigestRefresh);
    $('vgSearch').addEventListener('input', onSearchInput);
    $('vgSearch').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); clearTimeout(state.searchTimer); runSearch($('vgSearch').value); }
      if (e.key === 'Escape') { $('vgSearch').value = ''; runSearch(''); }
    });
    $('vgSearchClear').addEventListener('click', function () {
      $('vgSearch').value = '';
      runSearch('');
      try { $('vgSearch').focus(); } catch (e) { }
    });

    $('vgPending').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-act');
      var id = b.getAttribute('data-id');
      if (act === 'approve' || act === 'reject') {
        var c = findCard(id);
        if (c) openReview(c, act, b);
      } else if (act === 'visitor') {
        openVisitor(id, b);
      }
    });
    $('vgHistory').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act="visitor"]') : null;
      if (b) openVisitor(b.getAttribute('data-id'), b);
    });
    $('vgVisitors').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-visitor]') : null;
      if (b) openVisitor(b.getAttribute('data-visitor'), b);
    });

    $('vgDrawerClose').addEventListener('click', function () { closeDrawer(); });
    $('vgDrawerOverlay').addEventListener('click', function (e) { if (e.target === $('vgDrawerOverlay')) closeDrawer(); });
    $('vgReviewClose').addEventListener('click', function () { if (!state.busy) closeReview(); });
    $('vgReviewOverlay').addEventListener('click', function (e) { if (e.target === $('vgReviewOverlay') && !state.busy) closeReview(); });

    document.addEventListener('keydown', function (e) {
      var root = activeOverlayRoot();
      if (!root) return;
      var t = e.target || {};
      var tag = (t.tagName || '').toUpperCase();
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (!$('vgReviewOverlay').hidden) { if (!state.busy) closeReview(); }
        else closeDrawer();
        return;
      }
      if (e.key === 'Tab') { e.stopImmediatePropagation(); trapTab(e, root); return; }
      if (!typing) e.stopImmediatePropagation();
    }, true);
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    bind();
    var stored = '';
    var fromLocal = false;
    try { fromLocal = !!localStorage.getItem('nova-admin-key'); } catch (e) { }
    try { stored = sessionStorage.getItem('nova-admin-key') || localStorage.getItem('nova-admin-key') || ''; } catch (e2) { }
    if (fromLocal) $('vgRemember').checked = true;
    if (stored) {
      $('vgUpdated').textContent = '正在翻访册…';
      tryUnlock(stored, true);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
