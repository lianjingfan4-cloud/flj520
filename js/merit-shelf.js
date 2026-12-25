/* ============================================================
   merit-shelf.js — 「寸长片善」古风小书柜的翻阅逻辑
   ------------------------------------------------------------
   数据：window.MERIT_PAPERS（me/js/merit-papers-data.js）
   行为：
     · 六格书架渲染 60 本书（书脊短名 + 编号 + 暗红书签）
     · 悬停 / 键盘聚焦 → 一张固定「书签」简读
     · 点书 / 随机抽书 → 抽出羊皮纸借阅卡：全题、作者、摘要、关键词、下载
     · 检索框 + 架别筛选 + 随便取一本 + 继续上次那本
     · 点关键词 → 设为检索词；点模块 → 设为架别筛选
     · 下载即「把这本书带回家」；下载链接为真实静态文件
   无依赖；现代浏览器；尊重 prefers-reduced-motion。
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.MERIT_PAPERS;
  var TONES = [
    ['#5d2d23', '#2c120e'], ['#304437', '#142019'], ['#2a3b52', '#121c2c'],
    ['#70502b', '#38220f'], ['#4f2f4c', '#261524'], ['#51231d', '#270e0b'],
    ['#3b4a4d', '#192123'], ['#705c40', '#372b1c']
  ];
  var EASE_MS = 320;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function $(id, root) { return (root || document).getElementById(id); }
  function escSel(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, '\\$&'); }

  function init() {
    var sec = document.getElementById('cunzhang');
    if (!sec || !DATA || !DATA.papers || !DATA.papers.length) return;

    var papers = DATA.papers.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var byId = {};
    papers.forEach(function (p, i) {
      if (!p.id) p.id = 'cz-' + i;
      if (p.order == null) p.order = i + 1;
      byId[p.id] = p;
    });
    var total = DATA.total || papers.length;

    var shelvesEl = $('czShelves');
    var cabinet = $('czCabinet');
    var toolQ = $('czSearch');
    var toolClear = $('czClear');
    var toolFilter = $('czFilter');
    var toolRandom = $('czRandom');
    var toolLast = $('czLast');
    var countEl = $('czCount');
    var emptyEl = $('czEmpty');
    var emptyText = $('czEmptyText');
    var toolReset = $('czReset');
    var liveEl = $('czLive');
    var tipEl = $('czTip');
    var modal = $('czModal');
    var sheet = $('czSheet');
    var closeBtn = $('czClose');
    var backBtn = $('czBack');
    var modalBody = $('czModalBody');

    /* ---------- 分类 / 架别 ---------- */
    var shelves = (DATA.shelves && DATA.shelves.length) ? DATA.shelves.slice() : [];
    if (!shelves.length) {
      var seen = {};
      papers.forEach(function (p) { var s = p.shelf || 's1'; if (!seen[s]) { seen[s] = true; shelves.push({ id: s, label: '第 ' + shelves.length + ' 格' }); } });
    }
    var shelfIds = shelves.map(function (s) { return s.id; });
    function fallbackFilters() {
      var fs = [
        { id: 'all', label: '全部 ' + total + ' 册' },
        { id: 'degree', label: '学位论文 · 2' },
        { id: 'course', label: '课程论文 · 8' },
        { id: 'fifty', label: 'AI 丰裕时代 · 五十篇' }
      ];
      var n = 1;
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].forEach(function (m) {
        var lo = (n - 1) * 5 + 1, hi = n * 5;
        fs.push({ id: 'm' + m, label: '卷' + ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][n - 1] + ' · ' + ('0' + lo).slice(-2) + '–' + ('0' + hi).slice(-2) });
        n++;
      });
      return fs;
    }
    var filters = (DATA.filters && DATA.filters.length) ? DATA.filters.slice() : fallbackFilters();
    if (!filters.some(function (f) { return f.id === 'all'; })) filters.unshift({ id: 'all', label: '全部 ' + total + ' 册' });

    var state = {
      q: '',
      filter: 'all',
      visible: [],
      lastId: null,
      activeId: null,
      lastFocus: null,
      tipPid: null,
      closeTimer: 0,
      searchTimer: 0
    };
    try { state.lastId = localStorage.getItem('nova-cz-last') || null; } catch (e) { }
    if (state.lastId && !byId[state.lastId]) state.lastId = null;

    /* ---------- 建书架 ---------- */
    function bookHtml(p, shelfIdx, idxInShelf) {
      var tone = TONES[(p.order * 3 + shelfIdx * 5) % TONES.length];
      var bh = (0.915 + ((p.order * 7 + shelfIdx * 3) % 9) * 0.0095).toFixed(3);
      var tlen = Math.max(2, String(p.short || p.title || '').length);
      var label = (p.title || p.short || '未命名') + '，' + (p.kindLabel || '论文') + '。点一下，抽出来看摘要';
      return '<button type="button" class="cz-book" data-pid="' + esc(p.id) + '"' +
        ' style="--l1:' + tone[0] + ';--l2:' + tone[1] + ';--bh:' + bh + ';--tlen:' + tlen + '"' +
        ' aria-label="' + esc(label) + '" aria-haspopup="dialog">' +
        '<span class="cz-spine">' +
        '<i class="cz-ribbon" aria-hidden="true"></i>' +
        '<span class="cz-btitle" aria-hidden="true">' + esc(p.short || p.title || '') + '</span>' +
        '<span class="cz-bno" aria-hidden="true">' + esc(p.no || '') + '</span>' +
        '</span></button>';
    }

    var shelfHtml = '';
    shelves.forEach(function (s, si) {
      var list = papers.filter(function (p) { return (p.shelf || 's1') === s.id; });
      if (!list.length) return;
      shelfHtml += '<div class="cz-shelf" data-shelf="' + esc(s.id) + '">' +
        '<div class="cz-shelf-top"><span class="cz-shelf-tag">' + esc(s.label || ('第 ' + (si + 1) + ' 格')) + '</span>' +
        '<span class="cz-shelf-count" data-cz-shelf-count>10 册</span></div>' +
        '<div class="cz-books" role="group" aria-label="' + esc(s.label || '') + '">' +
        list.map(function (p, i) { return bookHtml(p, si, i); }).join('') +
        '</div></div>';
    });
    shelvesEl.innerHTML = shelfHtml;
    if (!shelfHtml) { shelvesEl.innerHTML = '<p class="cz-sr">书架暂无数据</p>'; }

    /* ---------- 筛选下拉 ---------- */
    var optionsHtml = '';
    filters.forEach(function (f) {
      optionsHtml += '<option value="' + esc(f.id) + '">' + esc(f.label) + '</option>';
    });
    toolFilter.innerHTML = optionsHtml;

    /* ---------- 渲染状态 ---------- */
    function matches(p) {
      var f = state.filter;
      if (f === 'degree' && p.collection !== 'degree') return false;
      if (f === 'course' && p.collection !== 'course') return false;
      if (f === 'fifty' && p.collection !== 'fifty') return false;
      if (f && f.charAt(0) === 'm' && /^m\d+$/.test(f)) {
        if (p.collection !== 'fifty') return false;
        if (String(p.module) !== f.slice(1)) return false;
      }
      if (state.q) {
        var toks = norm(state.q).split(' ').filter(Boolean);
        if (toks.length) {
          var hay = norm([
            p.title, p.titleEn, p.titleZh, p.short, p.abstract, (p.keywords || []).join(' '), p.author,
            p.venue, p.kindLabel, p.moduleLabel, p.year, p.dateLabel, p.no, p.abstractKind
          ].join(' '));
          for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) < 0) return false;
        }
      }
      return true;
    }

    function setRibbon(id) {
      var old = shelvesEl.querySelectorAll('.cz-book.is-last');
      for (var i = 0; i < old.length; i++) old[i].classList.remove('is-last');
      if (id) {
        var b = shelvesEl.querySelector('.cz-book[data-pid="' + escSel(id) + '"]');
        if (b) b.classList.add('is-last');
      }
      if (!toolLast) return;
      if (id && byId[id]) {
        var p = byId[id];
        toolLast.hidden = false;
        toolLast.setAttribute('aria-label', '继续上次抽到的《' + (p.title || p.short) + '》');
        toolLast.innerHTML = '<span>继续上次那本</span>';
      } else {
        toolLast.hidden = true;
      }
    }

    function apply() {
      state.visible = [];
      var box = shelvesEl.querySelectorAll('.cz-shelf');
      for (var i = 0; i < box.length; i++) {
        var shelf = box[i];
        var books = shelf.querySelectorAll('.cz-book');
        var n = 0;
        for (var j = 0; j < books.length; j++) {
          var p = byId[books[j].getAttribute('data-pid')];
          var ok = p && matches(p);
          books[j].hidden = !ok;
          if (ok) { n++; state.visible.push(p.id); }
        }
        shelf.hidden = n === 0;
        var sc = shelf.querySelector('[data-cz-shelf-count]');
        if (sc) sc.textContent = n + ' 册';
      }
      if (countEl) countEl.textContent = '架上 ' + total + ' 册 · 眼前 ' + state.visible.length + ' 册';
      var none = state.visible.length === 0;
      if (cabinet) cabinet.hidden = none;
      if (emptyEl) emptyEl.hidden = !none;
      if (emptyText) emptyText.textContent = none
        ? ('没有找到' + (state.q ? '「' + state.q + '」' : '这一格') + '里的书。换个词，或者把架别放宽一点。')
        : '';
      if (toolRandom) toolRandom.disabled = none;
      if (toolClear) toolClear.hidden = !state.q;
      if (toolReset) toolReset.hidden = !none;
      if (toolFilter && toolFilter.value !== state.filter) toolFilter.value = state.filter;
      if (toolQ && toolQ.value !== state.q) toolQ.value = state.q;
    }

    function announce(msg) {
      if (!liveEl) return;
      liveEl.textContent = '';
      setTimeout(function () { liveEl.textContent = msg; }, 30);
    }

    /* ---------- 悬停书签 ---------- */
    function tipHtml(p) {
      var kicker = '第 ' + p.order + ' 本 · ' + (p.kindLabel || '论文') + (p.moduleLabel ? ' · ' + p.moduleLabel : '');
      return '<div class="cz-tip-k">' + esc(kicker) + '</div>' +
        '<div class="cz-tip-title">' + esc(p.title || p.short || '') + '</div>' +
        '<p class="cz-tip-brief">' + esc(p.brief || (p.abstract || '').slice(0, 72) + (p.abstract && p.abstract.length > 72 ? '…' : '')) + '</p>' +
        '<div class="cz-tip-hint">抽出来读 →</div>';
    }
    function hideTip() {
      state.tipPid = null;
      if (tipEl) { tipEl.classList.remove('is-on'); tipEl.setAttribute('aria-hidden', 'true'); }
    }
    function showTip(btn) {
      if (!tipEl || !btn) return;
      var p = byId[btn.getAttribute('data-pid')];
      if (!p) return;
      state.tipPid = p.id;
      tipEl.innerHTML = tipHtml(p);
      tipEl.setAttribute('aria-hidden', 'false');
      tipEl.classList.add('is-on');
      tipEl.classList.remove('is-above');
      var r = btn.getBoundingClientRect();
      var tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
      var vw = window.innerWidth, vh = window.innerHeight;
      var left = r.left + r.width / 2 - tw / 2;
      left = Math.max(10, Math.min(vw - tw - 10, left));
      var top = r.top - th - 12;
      if (top < 8) {
        top = Math.min(vh - th - 10, r.bottom + 13);
        tipEl.classList.add('is-above');
      } else {
        tipEl.classList.remove('is-above');
      }
      tipEl.style.left = Math.round(left) + 'px';
      tipEl.style.top = Math.round(top) + 'px';
    }

    /* ---------- 抽书：羊皮纸借阅卡 ---------- */
    function metaChip(text, cls) { return text ? '<span' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(text) + '</span>' : ''; }
    function fillModal(p) {
      var tone = TONES[(p.order * 3 + (shelfIds.indexOf(p.shelf) >= 0 ? shelfIds.indexOf(p.shelf) : 0) * 5) % TONES.length];
      var cover = $('czCover');
      if (cover) {
        cover.style.setProperty('--l1', tone[0]);
        cover.style.setProperty('--l2', tone[1]);
      }
      var ct = $('czCoverTitle');
      if (ct) ct.textContent = p.short || p.title || '';
      var sideNo = $('czSideNo');
      if (sideNo) sideNo.textContent = '第 ' + p.order + ' 本 · 共 ' + total + ' 本';
      var kicker = $('czMKicker');
      if (kicker) kicker.textContent = '抽出来读 · 第 ' + p.order + ' 本 / ' + total + ' · ' + (p.no || '');
      var mt = $('czMTitle');
      if (mt) mt.textContent = p.title || p.short || '未命名';
      var msub = $('czMSub');
      if (msub) {
        var subTitle = p.titleZh || p.titleEn;
        if (subTitle && subTitle !== p.title) {
          msub.textContent = subTitle;
          msub.hidden = false;
          msub.setAttribute('lang', p.titleZh ? 'zh-CN' : 'en');
        } else {
          msub.textContent = '';
          msub.hidden = true;
        }
      }
      var ma = $('czMAuthor');
      if (ma) ma.textContent = (p.author || '范连璟') + (p.authorsNote ? ' · ' + p.authorsNote : '') + (p.lang === 'en' ? ' · 英文' : '');
      var mm = $('czMMeta');
      if (mm) {
        var chips = [];
        chips.push(metaChip(p.kindLabel || '论文'));
        if (p.module && p.moduleLabel) chips.push('<button type="button" class="cz-chip-btn" data-cz-module="' + esc(String(p.module)) + '" aria-label="只看' + esc(p.moduleLabel) + '的五篇">' + esc(p.moduleLabel) + '</button>');
        chips.push(metaChip(p.venue));
        if (p.dateLabel) chips.push(metaChip(p.dateLabel));
        if (p.pages) chips.push(metaChip(p.pages + ' 页'));
        if (p.year && !p.dateLabel) chips.push(metaChip(p.year + ' 年'));
        /* 摘要较长时，动作按钮在下方要滚很久；在题名旁再给一个「带回家」小签。 */
        var quickBase = (p.downloadName || ((p.no || p.short || 'paper') + '_' + (p.short || 'paper'))).replace(/\.(pdf|docx)$/i, '');
        var quickPdfName = p.downloadNamePdf || (quickBase + '.pdf');
        var quickDocxName = p.downloadNameDocx || (quickBase + '.docx');
        if (p.pdf) {
          chips.push('<a class="cz-chip-take" href="' + esc(p.pdf) + '" download="' + esc(quickPdfName) + '">↓ 带回家 · PDF</a>');
        } else if (p.docx) {
          chips.push('<a class="cz-chip-take" href="' + esc(p.docx) + '" download="' + esc(quickDocxName) + '">↓ 带回家 · Word</a>');
        }
        mm.innerHTML = chips.join('');
      }
      var al = $('czAbsLabel');
      if (al) {
        var absKind = p.abstractKind || '摘要';
        al.textContent = absKind === '内容提要'
          ? '内容提要 · 原文无摘要，据开卷整理'
          : (absKind + (p.lang === 'en' ? ' · ABSTRACT' : ''));
      }
      var ab = $('czAbstract');
      if (ab) { ab.textContent = p.abstract || '（这份稿子暂无摘要，翻开原稿看看吧。）'; ab.setAttribute('lang', p.lang === 'en' ? 'en' : 'zh-CN'); }
      var kw = $('czKeywords');
      if (kw) {
        var kws = p.keywords || [];
        kw.innerHTML = kws.length ? kws.map(function (k) {
          return '<button type="button" class="cz-kw" data-kw="' + esc(k) + '" aria-label="用关键词「' + esc(k) + '」找书">' + esc(k) + '</button>';
        }).join('') : '<span class="cz-sr">无关键词</span>';
      }

      /* 下载：把这本书带回家 */
      var act = $('czActions');
      if (act) {
        var html = '';
        var baseName = (p.downloadName || ((p.no || p.short || 'paper') + '_' + (p.short || 'paper'))).replace(/\.(pdf|docx)$/i, '');
        var pdfName = p.downloadNamePdf || (baseName + '.pdf');
        var docxName = p.downloadNameDocx || (baseName + '.docx');
        if (p.pdf) {
          html += '<a class="cz-take" href="' + esc(p.pdf) + '" download="' + esc(pdfName) + '" data-cz-take="pdf">' +
            '<span class="cz-take-ico" aria-hidden="true">↓</span><span class="cz-take-txt"><b>把这本书带回家</b><small>' + esc(p.pdfLabel || 'PDF') + '</small></span></a>';
          if (p.docx) {
            var dlabel = String(p.docxLabel || '').replace(/^Word\s*[·•\-]\s*/i, '');
            html += '<a class="cz-alt" href="' + esc(p.docx) + '" download="' + esc(docxName) + '" data-cz-take="docx">也拿 Word 版 <small>' + esc(dlabel || 'DOCX') + '</small></a>';
          }
          html += '<a class="cz-open" href="' + esc(p.pdf) + '" target="_blank" rel="noopener">在浏览器里翻开 ↗</a>';
        } else if (p.docx) {
          html += '<a class="cz-take" href="' + esc(p.docx) + '" download="' + esc(docxName) + '" data-cz-take="docx">' +
            '<span class="cz-take-ico" aria-hidden="true">↓</span><span class="cz-take-txt"><b>把这本书带回家</b><small>' + esc(p.docxLabel || p.docxLabel || 'Word 文稿') + '</small></span></a>';
        } else {
          html += '<span class="cz-open">这份稿子暂未附原文件</span>';
        }
        html += '<p class="cz-take-note">原稿直接下载，不扣次数、不用留名字。引用请以原稿为准；文字版权归作者。</p>';
        act.innerHTML = html;
      }
    }

    function focusables() {
      if (!sheet) return [];
      var sel = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
      var all = Array.prototype.slice.call(sheet.querySelectorAll(sel));
      return all.filter(function (el) { return !el.hidden && el.offsetParent !== null; });
    }

    function onModalKey(e) {
      if (!modal || modal.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeBook(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }

    function openBook(id, trigger) {
      var p = byId[id];
      if (!p) return;
      hideTip();
      state.activeId = id;
      state.lastFocus = trigger || document.activeElement;
      fillModal(p);
      if (modal.hidden) modal.hidden = false;
      document.documentElement.classList.add('cz-lock');
      clearTimeout(state.closeTimer);
      requestAnimationFrame(function () {
        modal.classList.add('open');
        if (sheet) {
          try { sheet.scrollTop = 0; } catch (e) { }
          sheet.focus({ preventScroll: true });
        }
      });
      if (state.lastId !== id) {
        state.lastId = id;
        try { localStorage.setItem('nova-cz-last', id); } catch (e) { }
        setRibbon(id);
      }
      var pkg = byId[id];
      announce('抽出了《' + (pkg.title || pkg.short) + '》，第 ' + pkg.order + ' 本，共 ' + total + ' 本。');
      document.addEventListener('keydown', onModalKey, true);
    }

    function closeBook(restoreFocus) {
      if (!modal || modal.hidden) return;
      modal.classList.remove('open');
      document.documentElement.classList.remove('cz-lock');
      document.removeEventListener('keydown', onModalKey, true);
      clearTimeout(state.closeTimer);
      state.closeTimer = setTimeout(function () {
        if (!modal.classList.contains('open')) {
          modal.hidden = true;
          if (modal.getAttribute('data-return') === '1') {
            modal.removeAttribute('data-return');
          }
        }
      }, EASE_MS + 40);
      if (restoreFocus !== false && state.lastFocus && state.lastFocus.isConnected) {
        var f = state.lastFocus;
        setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { } }, 30);
      }
      state.activeId = null;
    }

    /* ---------- 事件 ---------- */
    shelvesEl.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var b = e.target.closest ? e.target.closest('.cz-book') : null;
      if (!b || b.hidden) return;
      if (state.tipPid === b.getAttribute('data-pid')) return;
      showTip(b);
    });
    shelvesEl.addEventListener('pointerout', function (e) {
      var b = e.target.closest ? e.target.closest('.cz-book') : null;
      if (!b) return;
      var to = e.relatedTarget;
      if (to && b.contains(to)) return;
      hideTip();
    });
    shelvesEl.addEventListener('focusin', function (e) {
      var b = e.target.closest ? e.target.closest('.cz-book') : null;
      if (b) showTip(b);
    });
    shelvesEl.addEventListener('focusout', function (e) {
      var b = e.target.closest ? e.target.closest('.cz-book') : null;
      if (!b) return;
      var to = e.relatedTarget;
      if (to && b.contains(to)) return;
      hideTip();
    });
    shelvesEl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.cz-book') : null;
      if (!b || b.hidden) return;
      openBook(b.getAttribute('data-pid'), b);
    });
    shelvesEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var b = e.target.closest ? e.target.closest('.cz-book') : null;
      if (!b || b.hidden) return;
      e.preventDefault();
      openBook(b.getAttribute('data-pid'), b);
    });

    toolQ.addEventListener('input', function () {
      clearTimeout(state.searchTimer);
      state.searchTimer = setTimeout(function () {
        state.q = toolQ.value || '';
        apply();
      }, 90);
    });
    toolQ.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toolQ.value) {
        e.preventDefault();
        toolQ.value = '';
        state.q = '';
        apply();
        announce('已清空检索。');
      }
    });
    toolClear.addEventListener('click', function () {
      toolQ.value = '';
      state.q = '';
      apply();
      toolQ.focus();
      announce('已清空检索。');
    });
    toolFilter.addEventListener('change', function () {
      state.filter = toolFilter.value || 'all';
      apply();
      var n = state.visible.length;
      announce('已换到「' + (toolFilter.options[toolFilter.selectedIndex] ? toolFilter.options[toolFilter.selectedIndex].text : '') + '」，眼前 ' + n + ' 册。');
    });
    toolRandom.addEventListener('click', function () {
      if (!state.visible.length) return;
      var id = state.visible[Math.floor(Math.random() * state.visible.length)];
      var b = shelvesEl.querySelector('.cz-book[data-pid="' + escSel(id) + '"]');
      if (b) {
        b.classList.remove('is-drawn');
        void b.offsetWidth;
        b.classList.add('is-drawn');
        setTimeout(function () { b.classList.remove('is-drawn'); }, 1000);
      }
      openBook(id, b || toolRandom);
    });
    if (toolLast) {
      toolLast.addEventListener('click', function () {
        if (state.lastId && byId[state.lastId]) openBook(state.lastId, toolLast);
      });
    }
    if (toolReset) {
      toolReset.addEventListener('click', function () {
        state.q = '';
        state.filter = 'all';
        toolQ.value = '';
        toolFilter.value = 'all';
        apply();
        announce('已把筛选放宽到整只书柜。');
        toolQ.focus();
      });
    }

    // 关键词 / 模块（借阅卡里）——用委托，因为内容是动态的
    modal.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest && t.closest('[data-cz-close]')) { closeBook(); return; }
      if (t === closeBtn || (closeBtn && t.closest && t.closest('#czClose'))) { closeBook(); return; }
      if (t === backBtn || (backBtn && t.closest && t.closest('#czBack'))) { closeBook(); return; }
      var kw = t.closest ? t.closest('.cz-kw') : null;
      if (kw) {
        var word = kw.getAttribute('data-kw') || '';
        closeBook(false);
        state.filter = 'all';
        state.q = word;
        if (toolFilter) toolFilter.value = 'all';
        if (toolQ) toolQ.value = word;
        apply();
        setTimeout(function () {
          sec.scrollIntoView({ block: 'start', behavior: 'instant' });
          if (toolQ) toolQ.focus({ preventScroll: true });
        }, 60);
        announce('用关键词「' + word + '」找书，眼前 ' + state.visible.length + ' 册。');
        return;
      }
      var mod = t.closest ? t.closest('[data-cz-module]') : null;
      if (mod) {
        var mid = 'm' + mod.getAttribute('data-cz-module');
        closeBook(false);
        state.q = '';
        state.filter = mid;
        if (toolQ) toolQ.value = '';
        if (toolFilter) toolFilter.value = mid;
        apply();
        setTimeout(function () {
          sec.scrollIntoView({ block: 'start', behavior: 'instant' });
        }, 60);
        announce('已换到模块，眼前 ' + state.visible.length + ' 册。');
      }
    });

    // 点击遮罩 / Esc（Esc 由 onModalKey 捕获；这里兜底）
    modal.addEventListener('mousedown', function (e) {
      if (e.target === modal) closeBook();
    });
    // 点击卡片外部（非链接/按钮）不关；只有 X、合上、遮罩、Esc 关
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && !modal.hidden) { e.preventDefault(); closeBook(); }
      if (e.key === 'Escape' && state.tipPid) hideTip();
    });
    window.addEventListener('scroll', hideTip, { passive: true });
    window.addEventListener('resize', hideTip);

    // 初始
    state.q = '';
    state.filter = 'all';
    toolQ.value = '';
    toolFilter.value = 'all';
    apply();
    setRibbon(state.lastId);
    if (toolLast && !state.lastId) toolLast.hidden = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
})();
