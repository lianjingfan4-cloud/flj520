/* ============================================================
   nav.js — 全站同一套导航 + 返回 + 移动端菜单 + 语言切换
   ------------------------------------------------------------
   所有页面共用这份清单，所以不会再出现"进去以后只剩三个模块"。
   ============================================================ */
(function () {
  'use strict';

  const ITEMS = [
    /* 「我」= 回首页的正式门：带 intro=1，粒子聚成名字再散成鸟的开场每次都放。
       履历 / 联系仍带 # 直接落到那一节，不重播。 */
    { zh: '我', en: 'MYSELF', href: 'index.html?intro=1#about' },
    { zh: '履历', en: 'LEDGER', href: 'index.html#record' },
    { zh: '画册', en: 'ATLAS', href: 'atlas.html' },
    { zh: '拾趣', en: 'TRIFLES', href: 'works.html' },
    { zh: '项目', en: 'PROJECTS', href: 'projects.html' },
    { zh: '创意', en: 'IDEAS', href: 'ideas.html' },
    { zh: '写作', en: 'WRITINGS', href: 'writing.html' },
    { zh: '故事', en: 'STORIES', href: 'stories.html' },
    { zh: '图寻', en: 'GEO', href: 'guess.html' },
    { zh: '环游', en: 'VOYAGE', href: 'travel/index.html' },
    { zh: '联系', en: 'PARLEY', href: 'index.html#contact' },
    { zh: '访册', en: 'GUESTBOOK', href: 'visits.html' }
  ];

  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const isIndex = here === '' || here === 'index.html';
  const lang = function () { return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'zh'; };

  function href(it) {
    if (isIndex && it.href.indexOf('index.html') === 0) return it.href.replace('index.html', '');
    return it.href;
  }
  function current(it) {
    const base = it.href.split('#')[0];
    return base === here || (isIndex && it.href.indexOf('index.html#') === 0);
  }

  function putIndexLink() {
    const foot = document.querySelector('.footer .f-c');
    if (!foot || foot.querySelector('.idx-link')) return;
    const a = document.createElement('a');
    a.className = 'idx-link';
    a.href = 'stories.html#index';
    a.textContent = lang() === 'en' ? 'INDEX' : '索引';
    foot.insertBefore(a, foot.firstChild);
  }

  function build() {
    putIndexLink();
    const links = document.querySelector('.nav-links');
    if (!links) return;

    links.innerHTML = ITEMS.map(function (it) {
      const on = (!it.href.split('#')[1] && current(it)) ? ' class="on"' : '';
      return '<a href="' + href(it) + '"' + on + '>' + it[lang()] + '</a>';
    }).join('');

    /* 已经站在首页时，再点「我」= 重新进一次门：即使地址已经是 ?intro=1#about（只变 hash 不会重载），
       也强制刷新把粒子聚名开场重放；带修饰键/中键仍按浏览器默认开新标签。 */
    const meLink = links.querySelector('a');
    if (meLink && isIndex) {
      meLink.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        try { sessionStorage.removeItem('nova-intro-seen'); } catch (err) { }
        if (location.search === '?intro=1') {
          if (location.hash !== '#about') {
            try { history.replaceState(null, '', '?intro=1#about'); } catch (err) { location.hash = '#about'; }
          }
          location.reload();
        } else {
          location.href = 'index.html?intro=1#about';
        }
      });
    }

    // 返回
    if (!document.querySelector('.nav-back')) {
      const back = document.createElement('button');
      back.className = 'nav-back';
      back.type = 'button';
      back.setAttribute('aria-label', '返回');
      back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      back.addEventListener('click', function () {
        if (history.length > 1) history.back();
        else location.href = 'index.html';
      });
      const brand = document.querySelector('.brand');
      if (brand && brand.parentNode) brand.parentNode.insertBefore(back, brand);
    }

    // 移动端菜单
    let toggle = document.querySelector('.nav-toggle');
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.className = 'nav-toggle';
      toggle.type = 'button';
      toggle.setAttribute('aria-label', '菜单');
      toggle.innerHTML = '<span></span><span></span>';
      const brand = document.querySelector('.brand');
      if (brand && brand.parentNode) brand.parentNode.insertBefore(toggle, brand.nextSibling);
      toggle.addEventListener('click', function (e) {
        e.stopPropagation();
        links.classList.toggle('open');
      });
      document.addEventListener('click', function (e) {
        if (!links.classList.contains('open')) return;
        if (links.contains(e.target) || toggle.contains(e.target)) return;
        links.classList.remove('open');
      });
    }

    // 语言按钮
    let langBtn = document.querySelector('.lang-btn');
    if (!langBtn) {
      langBtn = document.createElement('button');
      langBtn.className = 'lang-btn';
      langBtn.type = 'button';
      langBtn.setAttribute('aria-label', '切换语言');
      const right = document.querySelector('.nav-right');
      if (right) right.insertBefore(langBtn, right.firstChild);
      langBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (window.I18n) window.I18n.toggle();
        paintLang();
      });
    }
    paintLang();
  }

  function paintLang() {
    const btn = document.querySelector('.lang-btn');
    if (!btn) return;
    btn.textContent = lang() === 'en' ? '中' : 'EN';
    btn.title = lang() === 'en' ? '切成中文' : 'Switch to English';
    // 重新画导航文字
    const links = document.querySelector('.nav-links');
    if (links) {
      Array.prototype.forEach.call(links.children, function (a, i) {
        if (ITEMS[i]) a.textContent = ITEMS[i][lang()];
      });
    }
    const idx = document.querySelector('.idx-link');
    if (idx) idx.textContent = lang() === 'en' ? 'INDEX' : '索引';
  }

  document.addEventListener('DOMContentLoaded', build);
  if (document.readyState !== 'loading') build();

  window.NavKit = { items: ITEMS, repaint: paintLang };
})();
