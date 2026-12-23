/* ============================================================
   eras.js — 年表：2004 → 现在
   ------------------------------------------------------------
   全站一根时间轴。按 Y 打开，← → 走一格，Esc 关。
   每一段只写已经确定的事，没到的年份就空着。
   ============================================================ */
(function () {
  'use strict';

  const ERAS = [
    {
      y: '2004 — 2016',
      k: { zh: '童年 · 高密', en: 'CHILDHOOD · GAOMI' },
      t: { zh: '幼儿园与小学', en: 'Kindergarten and lower school' },
      b: {
        zh: '三百万个白天里挑出来的三百件事。摩托、老屋、钱、学校，都在这一簇里。',
        en: 'Three hundred things chosen out of a million days. Motorbikes, the old house, money, school — all of it in this one cluster.'
      },
      links: [{ t: { zh: '瀚海撷星', en: 'The star sea' }, h: 'stories.html' }]
    },
    {
      y: '2017 — 2021',
      k: { zh: '中学', en: 'MIDDLE YEARS' },
      t: { zh: '这一段还没写', en: 'This stretch is not yet written' },
      b: {
        zh: '高密一中，六年。我知道它在那儿，只是还没到能把它写清楚的时候。',
        en: 'Six years at Gaomi No.1. I know it is there; I am not yet at the hour when I can set it down plainly.'
      },
      links: []
    },
    {
      y: '2022.8 — 2025.2',
      k: { zh: '上海交大 · 航空航天学院', en: 'SJTU · SCHOOL OF AERONAUTICS' },
      t: { zh: '学飞行器设计', en: 'Learning to design flying craft' },
      b: {
        zh: '排名 3/25，PRP 的铝合金棒，二十场活动，两千人次。第一次知道「把复杂的事做干净」有多难。',
        en: 'Third of twenty-five; an aluminium rod for a PRP; twenty events and two thousand souls. The first time I learned how hard it is to make the tangled clean.'
      },
      links: [
        { t: { zh: '履历', en: 'The ledger' }, h: 'index.html#record' },
        { t: { zh: '简历', en: 'Chronicle' }, h: 'resume.html' }
      ]
    },
    {
      y: '2025.3 — 2026.7',
      k: { zh: '莫斯科航空学院', en: 'MOSCOW AVIATION INSTITUTE' },
      t: { zh: '在莫斯科看雪', en: 'Watching snow in Moscow' },
      b: {
        zh: '十八个月。红场、地铁、零下二十度，还有一封没寄出的信。',
        en: 'Eighteen months. Red Square, the metro, twenty below, and a letter never sent.'
      },
      links: [
        { t: { zh: '画册', en: 'Atlas' }, h: 'atlas.html' },
        { t: { zh: '一封信', en: 'A letter' }, h: 'letter.html' },
        { t: { zh: '那趟车', en: 'The train' }, h: 'train.html' }
      ]
    },
    {
      y: '2026.7 — ',
      k: { zh: '回上海 · 研究生', en: 'BACK IN SHANGHAI · GRADUATE' },
      t: { zh: '继续学飞行器设计', en: 'Flying craft, still' },
      b: {
        zh: '回来了。开始把做过的东西一件件搬到网上：年轮、但丁、雾镇、拼图。',
        en: 'Returned. Began to carry what I had made onto these pages: the year-rings, Dante, the fog town, the puzzles.'
      },
      links: [
        { t: { zh: '拾趣', en: 'Trifles' }, h: 'works.html' },
        { t: { zh: '项目', en: 'Projects' }, h: 'projects.html' },
        { t: { zh: '创意', en: 'Ideas' }, h: 'ideas.html' }
      ]
    },
    {
      y: '现在',
      yEn: 'NOW',
      k: { zh: '还在写', en: 'STILL WRITING' },
      t: { zh: '这一页永远没写完', en: 'This page is never finished' },
      b: {
        zh: '十二本书，三百颗星，一堆没考好的试。以后还会往里加。',
        en: 'Twelve books, three hundred stars, a handful of examinations I failed. More shall be added.'
      },
      links: [
        { t: { zh: '写作', en: 'Writings' }, h: 'writing.html' },
        { t: { zh: '故事', en: 'Stories' }, h: 'stories.html' }
      ]
    }
  ];

  let overlay = null, idx = 0, built = false;

  function en() { return document.documentElement.getAttribute('lang') === 'en'; }
  function L(o) { return o ? (en() ? o.en : o.zh) : ''; }
  function page() { return (window.Site && window.Site.page) || ''; }

  function href(h) {
    // 在首页时，index.html#xxx 走本页锚点，别重载
    if (page() === 'index' && h.indexOf('index.html') === 0) return h.replace('index.html', '');
    return h;
  }

  function build() {
    if (built) return;
    built = true;

    overlay = document.createElement('div');
    overlay.className = 'eras';
    overlay.id = 'erasOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML =
      '<div class="eras-in">' +
      '<div class="eras-head"><span class="eras-kicker">' + L({ zh: '年表 · 2004 — 现在', en: 'ERAS · 2004 — NOW' }) + '</span>' +
      '<button class="eras-x" type="button" aria-label="关闭">✕</button></div>' +
      '<div class="eras-stage">' +
      '<p class="eras-years"></p>' +
      '<div class="eras-body"><p class="eras-k"></p><h2 class="eras-t"></h2><p class="eras-b"></p><div class="eras-links"></div></div>' +
      '</div>' +
      '<div class="eras-foot"><div class="eras-dots"></div>' +
      '<div class="eras-nav"><button type="button" class="eras-prev" aria-label="上一年">←</button>' +
      '<button type="button" class="eras-next" aria-label="下一年">→</button></div></div>' +
      '</div>';
    document.body.appendChild(overlay);

    overlay.querySelector('.eras-x').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.querySelector('.eras-prev').addEventListener('click', function () { go(idx - 1); });
    overlay.querySelector('.eras-next').addEventListener('click', function () { go(idx + 1); });
    overlay.querySelector('.eras-dots').addEventListener('click', function (e) {
      const d = e.target.closest('[data-i]');
      if (d) go(parseInt(d.getAttribute('data-i'), 10));
    });

    render();
  }

  function render() {
    if (!overlay) return;
    const e = ERAS[idx];
    overlay.querySelector('.eras-kicker').textContent = L({ zh: '年表 · 2004 — 现在', en: 'ERAS · 2004 — NOW' });
    overlay.querySelector('.eras-years').textContent = en() && e.yEn ? e.yEn : e.y;
    overlay.querySelector('.eras-k').textContent = L(e.k);
    overlay.querySelector('.eras-t').textContent = L(e.t);
    overlay.querySelector('.eras-b').textContent = L(e.b);
    const links = overlay.querySelector('.eras-links');
    links.innerHTML = (e.links || []).map(function (l) {
      return '<a href="' + href(l.h) + '">' + L(l.t) + ' →</a>';
    }).join('');
    overlay.querySelector('.eras-dots').innerHTML = ERAS.map(function (_, i) {
      return '<button type="button" data-i="' + i + '" class="eras-dot' + (i === idx ? ' on' : '') + '" aria-label="第 ' + (i + 1) + ' 段"></button>';
    }).join('');
    overlay.querySelector('.eras-prev').disabled = idx === 0;
    overlay.querySelector('.eras-next').disabled = idx === ERAS.length - 1;
    overlay.querySelector('.eras-t').classList.remove('in');
    void overlay.offsetWidth;
    overlay.querySelector('.eras-t').classList.add('in');
  }

  function go(i) {
    idx = Math.max(0, Math.min(ERAS.length - 1, i));
    render();
  }

  function open(i) {
    build();
    if (typeof i === 'number') idx = Math.max(0, Math.min(ERAS.length - 1, i));
    overlay.classList.add('on');
    overlay.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('eras-open');
    render();
  }

  function close() {
    if (!overlay) return;
    overlay.classList.remove('on');
    overlay.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('eras-open');
  }

  function toggle() {
    if (overlay && overlay.classList.contains('on')) close(); else open();
  }

  document.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const on = overlay && overlay.classList.contains('on');
    if (e.key === 'y' || e.key === 'Y') { e.preventDefault(); toggle(); return; }
    if (!on) return;
    // 年表开着的时候，← → Esc 只归年表（画册那边也在听这几个键）
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { close(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
  }, true);

  document.addEventListener('langchange', function () {
    if (overlay && overlay.classList.contains('on')) render();
    const link = document.querySelector('.eras-link');
    if (link) link.textContent = L({ zh: '年表', en: 'Eras' });
  });

  /* 页脚放一个入口：所有页都有 .f-c */
  function putLink() {
    const foot = document.querySelector('.footer .f-c');
    if (!foot || foot.querySelector('.eras-link')) return;
    const a = document.createElement('a');
    a.className = 'eras-link';
    a.href = '#';
    a.textContent = L({ zh: '年表', en: 'Eras' });
    a.addEventListener('click', function (e) {
      e.preventDefault();
      open();
    });
    foot.insertBefore(a, foot.firstChild);
  }

  function boot() {
    putLink();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.Eras = { open: open, close: close, go: go, count: ERAS.length };
})();
