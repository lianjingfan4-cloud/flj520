/* ============================================================
   atelier-r3.js — 可选的小搭档（约 3KB，无依赖）
   ------------------------------------------------------------
   做三件小事：
   1) 暖夜：22:00–06:00，若 look.js 按规则自动选了 graphite，
      把这一页换成 60 色里已有的暖暗色「铜 copper」（不写 storage）。
      手选过配色 / ?palette= / data-night="off" / 白天 —— 都不碰。
   2) 入场兜底：1.4s 后给还停在 [data-reveal]:not(.in) 的元素补 .in。
      与 CSS 的 560ms 截止线一起，保证任何一屏都不会一直空着。
   3) 把自动变的提示语从「调暗」改成「灯调暖了一点」（只改这一句）。
   可选：<script src="js/atelier-r3.js?v=…" defer></script>。
   与 atelier-r3.css 一起加载；不加载它，CSS 仍照常工作（只少暖夜）。
   ============================================================ */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('atelier-on');

  var didWarm = false;

  function isNight() {
    var h = new Date().getHours();
    return h >= 22 || h < 6;
  }

  function warmNight() {
    if (didWarm || !isNight()) return;
    if (root.dataset.night === 'off') return;
    if (root.dataset.palette !== 'graphite') return; // 只有自动命中 graphite 才替换
    var qp = null;
    try { qp = new URLSearchParams(location.search).get('palette'); } catch (e) { }
    if (qp) return;
    var stored = null;
    try { stored = localStorage.getItem('nova-palette'); } catch (e) { }
    if (stored) return;
    if (!window.LookKit || typeof window.LookKit.setPalette !== 'function') return;
    try {
      window.LookKit.setPalette('copper', false);
      // setPalette 会顺手写 storage；自动选色不应变成用户的长期偏好
      try { localStorage.removeItem('nova-palette'); } catch (e) { }
      didWarm = true;
      root.classList.add('atelier-night');
      root.dataset.atelierNight = 'copper';
    } catch (e) { /* 失败就保持原样，不影响页面 */ }
  }

  function softToast() {
    if (!didWarm) return;
    var t = document.getElementById('toast');
    if (!t) return;
    if (t.textContent && t.textContent.indexOf('把页面调暗了一点') > -1) {
      t.textContent = '夜深了，我把灯调暖了一点，免得晃眼。';
    }
  }

  function revealDeadline() {
    var pending = document.querySelectorAll('[data-reveal]:not(.in)');
    for (var i = 0; i < pending.length; i++) pending[i].classList.add('in');
  }

  function boot() {
    warmNight();
    // look.js 的提示在 1800ms 才出现；1900ms 与 2300ms 各看一次，防时序抖动
    window.setTimeout(softToast, 1900);
    window.setTimeout(softToast, 2300);
    window.setTimeout(revealDeadline, 1400);
  }

  // 若放在 look.js 之后同步加载：立刻执行动作（避免先闪一下冷灰再变暖）。
  // 若用 defer / 放页尾：等 DOM 就绪再补一遍。
  warmNight();
  window.setTimeout(warmNight, 60);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.AtelierR3 = {
    version: 'r3-1',
    night: didWarm ? 'copper' : null,
    ready: Promise.resolve(true),
    revealDeadline: revealDeadline
  };
})();
