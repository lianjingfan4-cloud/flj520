/* ============================================================
   Mini Game Museum · shared/common.js
   统一游戏框架：外壳 UI、生命周期(开始/暂停/重开/说明)、计分与最高分、
   键鼠触摸输入、rAF 主循环、Web Audio 合成音效、主题。
   全局导出：window.MG
   ------------------------------------------------------------
   用法（每个游戏 game.js）：
     const app = MG.mount({ id, title, emoji, help:[...], canvas:{width,height} });
     app.on('start',   () => { reset(); });
     app.on('restart', () => { reset(); });
     app.setStep((dt) => { update(dt); draw(); });
     app.onKey((e) => { ... });
     app.onPointer((p) => { ... });
     app.render();               // 先画一帧
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------------- 安全存储（file:// 下 localStorage 可能被禁用） --------- */
  var MEM = {};
  var store = {
    get: function (k, def) {
      try {
        var v = global.localStorage.getItem(k);
        if (v === null) return (k in MEM) ? MEM[k] : def;
        return JSON.parse(v);
      } catch (e) { return (k in MEM) ? MEM[k] : def; }
    },
    set: function (k, v) {
      MEM[k] = v;
      try { global.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ }
    },
    remove: function (k) {
      delete MEM[k];
      try { global.localStorage.removeItem(k); } catch (e) { /* ignore */ }
    }
  };

  /* ---------------- 主题 ---------------- */
  var theme = {
    KEY: 'mg.theme',
    get: function () { return store.get(this.KEY, 'dark') === 'light' ? 'light' : 'dark'; },
    apply: function (t) {
      document.documentElement.setAttribute('data-theme', t);
      store.set(this.KEY, t);
      document.dispatchEvent(new CustomEvent('mg:theme', { detail: t }));
    },
    set: function (t) { this.apply(t === 'light' ? 'light' : 'dark'); },
    toggle: function () { var t = this.get() === 'dark' ? 'light' : 'dark'; this.apply(t); return t; },
    init: function () { this.apply(this.get()); }
  };
  theme.init();

  /* ---------------- 音效（Web Audio 合成，无版权音频） ---------------- */
  var Sfx = (function () {
    var ctx = null;
    var muted = !!store.get('mg.mute', false);

    function ac() {
      if (!ctx) {
        var Ctor = global.AudioContext || global.webkitAudioContext;
        if (!Ctor) return null;
        try { ctx = new Ctor(); } catch (e) { ctx = null; }
      }
      return ctx;
    }
    function tone(freq, dur, type, vol) {
      if (muted) return;
      var a = ac();
      if (!a) return;
      try {
        if (a.state === 'suspended' && a.resume) a.resume();
        var t = a.currentTime;
        var o = a.createOscillator();
        var g = a.createGain();
        o.type = type || 'square';
        o.frequency.value = freq;
        var v = (vol == null ? 0.06 : vol);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(a.destination);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) { /* ignore */ }
    }
    function seq(notes, type, vol) {
      notes.forEach(function (n, i) {
        setTimeout(function () { tone(n, 0.16, type, vol); }, i * 95);
      });
    }
    return {
      isMuted: function () { return muted; },
      toggle: function () { muted = !muted; store.set('mg.mute', muted); return muted; },
      beep: tone,
      click: function () { tone(520, 0.05, 'square', 0.05); },
      pop: function () { tone(700, 0.07, 'triangle', 0.05); },
      hit: function () { tone(170, 0.13, 'sawtooth', 0.06); },
      jump: function () { tone(430, 0.09, 'square', 0.05); setTimeout(function () { tone(680, 0.08, 'square', 0.045); }, 60); },
      coin: function () { tone(880, 0.06, 'square', 0.05); setTimeout(function () { tone(1320, 0.09, 'square', 0.045); }, 55); },
      win: function () { seq([523, 659, 784, 1047], 'triangle', 0.06); },
      lose: function () { seq([400, 300, 200], 'sawtooth', 0.06); }
    };
  })();

  /* ---------------- 工具 ---------------- */
  var U = {
    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    rand: function (a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); },
    randInt: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    choice: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    shuffle: function (arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },
    el: function (tag, cls, html) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (html != null) e.innerHTML = html;
      return e;
    },
    esc: function (s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    on: function (t, ev, fn, opts) {
      t.addEventListener(ev, fn, opts || false);
      return function () { t.removeEventListener(ev, fn, opts || false); };
    }
  };

  function toast(msg) {
    var t = U.el('div', 'mg-toast', U.esc(msg));
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 1900);
  }

  /* ---------------- 核心：挂载游戏外壳 ---------------- */
  function mount(opts) {
    opts = opts || {};
    var id = opts.id || 'game';
    var canvasOpt = opts.canvas === false ? false : (opts.canvas || null);
    var helpLines = Array.isArray(opts.help) ? opts.help : (opts.help ? [opts.help] : ['暂无说明']);

    var host = document.getElementById('app') || document.body;
    if (opts.title) document.title = opts.title + ' · 迷你游戏博物馆';

    var root = U.el('div', 'mg-app');
    root.innerHTML =
      '<header class="mg-header">' +
        '<a class="mg-back" href="../../index.html" title="返回博物馆">← 博物馆</a>' +
        '<div class="mg-title"><span class="mg-emoji">' + (opts.emoji || '🎮') + '</span><span>' + U.esc(opts.title || id) + '</span></div>' +
        '<button class="mg-iconbtn" data-ref="theme" title="切换深浅色">🌓</button>' +
        '<button class="mg-iconbtn" data-ref="mute" title="音效开关">🔊</button>' +
      '</header>' +
      '<div class="mg-stats">' +
        '<div class="mg-stat">分数 <b data-ref="score">0</b></div>' +
        '<div class="mg-stat">最高 <b data-ref="best">0</b></div>' +
        '<div class="mg-spacer"></div>' +
        '<div class="mg-stat mg-hud" data-ref="hud" hidden></div>' +
        '<div class="mg-stat mg-status" data-ref="status">准备开始</div>' +
      '</div>' +
      '<div class="mg-stage" data-ref="stage"></div>' +
      '<div class="mg-toolbar">' +
        '<button class="mg-btn mg-primary" data-act="start">▶ 开始</button>' +
        '<button class="mg-btn" data-act="pause" disabled>⏸ 暂停</button>' +
        '<button class="mg-btn" data-act="restart">↻ 重开</button>' +
        '<button class="mg-btn mg-ghost" data-act="help">? 说明</button>' +
      '</div>';
    host.appendChild(root);

    function ref(n) { return root.querySelector('[data-ref="' + n + '"]'); }
    var stage = ref('stage');
    var scoreEl = ref('score');
    var bestEl = ref('best');
    var hudEl = ref('hud');
    var statusEl = ref('status');
    var startBtn = root.querySelector('[data-act="start"]');
    var pauseBtn = root.querySelector('[data-act="pause"]');

    /* overlay */
    var overlay = U.el('div', 'mg-overlay');
    var dialog = U.el('div', 'mg-dialog');
    overlay.appendChild(dialog);
    overlay.hidden = true;
    stage.appendChild(overlay);

    /* canvas */
    var canvas = null, ctx = null;
    if (canvasOpt) {
      canvas = U.el('canvas', 'mg-canvas');
      canvas.width = canvasOpt.width || 480;
      canvas.height = canvasOpt.height || 480;
      stage.insertBefore(canvas, overlay);
      ctx = canvas.getContext ? canvas.getContext('2d') : null;
    }

    /* ---- state ---- */
    var phase = 'ready';           // ready | running | paused | over
    var handlers = {};
    var step = null;
    var time = 0;                  // 运行时长(秒)
    var rafId = null;
    var lastT = 0;
    var started = false;
    var errored = false;

    var app = {
      id: id,
      canvas: canvas,
      ctx: ctx,
      stage: stage,
      root: root,
      width: canvas ? canvas.width : 0,
      height: canvas ? canvas.height : 0,
      Sfx: Sfx,
      utils: U,
      clamp: U.clamp, rand: U.rand, randInt: U.randInt, choice: U.choice, shuffle: U.shuffle,
      store: store, toast: toast,

      /* 生命周期 */
      on: function (evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); return app; },
      emit: function (evt, payload) {
        (handlers[evt] || []).forEach(function (fn) {
          try { fn(payload); } catch (e) { crash(e); }
        });
      },
      setStep: function (fn) { step = fn; return app; },
      time: function () { return time; },
      phase: function () { return phase; },
      isRunning: function () { return phase === 'running'; },

      /* 计分 */
      setScore: function (n) { scoreEl.textContent = String(Math.round(n) || 0); return app; },
      addScore: function (d) { app.setScore(parseFloat(scoreEl.textContent || '0') + d); return app; },
      getScore: function () { return parseFloat(scoreEl.textContent || '0') || 0; },
      getBest: function () { return store.get('mg.best.' + id, 0) || 0; },
      commitBest: function () {
        var s = app.getScore(), b = app.getBest();
        if (s > b) { store.set('mg.best.' + id, s); bestEl.textContent = String(s); return true; }
        return false;
      },
      setStatus: function (s) { statusEl.textContent = s; return app; },
      setHUD: function (s) {
        if (s == null || s === '') { hudEl.hidden = true; hudEl.textContent = ''; }
        else { hudEl.hidden = false; hudEl.textContent = String(s); }
        return app;
      },

      /* 渲染 */
      render: function () { if (step) { try { step(0); } catch (e) { crash(e); } } return app; },

      /* 覆盖层 */
      showOverlay: showOverlay,
      hideOverlay: hideOverlay,
      message: function (title, msg) { showOverlay('message', { title: title, msg: msg }); },
      gameOver: function (msg, title) {
        app.commitBest();
        setPhase('over');
        showOverlay('over', { title: title || '游戏结束', msg: msg || '' });
        Sfx.lose();
      },
      win: function (msg, title) {
        app.commitBest();
        setPhase('over');
        showOverlay('over', { title: title || '🎉 通关！', msg: msg || '', win: true });
        Sfx.win();
      },

      /* 控制 */
      start: function () { doStart(); },
      pause: function () { doPause(); },
      resume: function () { doResume(); },
      togglePause: function () { if (phase === 'running') doPause(); else if (phase === 'paused') doResume(); },
      restart: function () { doRestart(); },

      /* 输入 */
      onKey: function (fn) { keyDownHandlers.push(fn); return app; },
      onKeyUp: function (fn) { keyUpHandlers.push(fn); return app; },
      onPointer: function (fn) { pointerHandlers.push(fn); return app; }
    };

    /* 初始最高分 */
    bestEl.textContent = String(app.getBest());

    /* ---------------- 覆盖层 ---------------- */
    function helpHTML() {
      return '<ul>' + helpLines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>';
    }
    function dialogButtons(kind) {
      if (kind === 'intro') {
        return '<button class="mg-btn mg-primary" data-ov="start">▶ 开始游戏</button>' +
               '<button class="mg-btn mg-ghost" data-ov="help">? 说明</button>';
      }
      if (kind === 'paused') {
        return '<button class="mg-btn mg-primary" data-ov="resume">▶ 继续</button>' +
               '<button class="mg-btn" data-ov="restart">↻ 重开</button>';
      }
      if (kind === 'over') {
        return '<button class="mg-btn mg-primary" data-ov="restart">↻ 再玩一次</button>';
      }
      if (kind === 'help') {
        return '<button class="mg-btn mg-primary" data-ov="close">知道了</button>';
      }
      return '<button class="mg-btn mg-primary" data-ov="close">关闭</button>';
    }
    function showOverlay(kind, data) {
      data = data || {};
      var html = '';
      if (kind === 'intro') {
        html = '<h2>' + (opts.emoji || '🎮') + ' ' + U.esc(opts.title || id) + '</h2>' +
               '<p>玩法说明</p>' + helpHTML();
      } else if (kind === 'paused') {
        html = '<h2>⏸ 已暂停</h2><p>点击继续，或重开本局。</p>';
      } else if (kind === 'help') {
        html = '<h2>? 玩法说明</h2>' + helpHTML();
      } else if (kind === 'over') {
        html = '<h2>' + U.esc(data.title) + '</h2>' +
               (data.msg ? '<p>' + U.esc(data.msg) + '</p>' : '') +
               '<p>本局分数</p><div class="mg-big">' + Math.round(app.getScore()) + '</div>' +
               '<p>最高分 ' + app.getBest() + '</p>';
      } else {
        html = '<h2>' + U.esc(data.title || '') + '</h2><p>' + U.esc(data.msg || '') + '</p>';
      }
      dialog.innerHTML = html + '<div class="mg-actions">' + dialogButtons(kind) + '</div>';
      overlay.hidden = false;
      return app;
    }
    function hideOverlay() { overlay.hidden = true; return app; }

    dialog.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ov]');
      if (!b) return;
      var act = b.getAttribute('data-ov');
      Sfx.click();
      if (act === 'start') doStart();
      else if (act === 'resume') doResume();
      else if (act === 'restart') doRestart();
      else if (act === 'help') showOverlay('help');
      else hideOverlay();
    });

    /* ---------------- 生命周期实现 ---------------- */
    function setPhase(p) {
      phase = p;
      var running = (p === 'running');
      pauseBtn.disabled = !running;
      pauseBtn.textContent = (p === 'paused') ? '▶ 继续' : '⏸ 暂停';
      startBtn.textContent = (p === 'ready') ? '▶ 开始' : (p === 'paused' ? '▶ 继续' : '▶ 开始');
      startBtn.disabled = running;
    }
    function doStart() {
      if (phase === 'ready') {
        started = true;
        time = 0;
        app.emit('start');
        setPhase('running');
        app.setStatus('进行中');
        hideOverlay();
        Sfx.click();
      } else if (phase === 'paused') {
        doResume();
      } else if (phase === 'over') {
        doRestart();
      }
    }
    function doPause() {
      if (phase !== 'running') return;
      setPhase('paused');
      app.setStatus('已暂停');
      app.emit('pause');
      showOverlay('paused');
    }
    function doResume() {
      if (phase !== 'paused') return;
      setPhase('running');
      app.setStatus('进行中');
      hideOverlay();
      app.emit('resume');
    }
    function doRestart() {
      if (!started) { doStart(); return; }
      app.emit('restart');
      setPhase('running');
      app.setStatus('进行中');
      time = 0;
      hideOverlay();
      Sfx.click();
    }

    root.querySelector('[data-act="start"]').addEventListener('click', doStart);
    pauseBtn.addEventListener('click', function () { if (phase === 'running') doPause(); else doResume(); });
    root.querySelector('[data-act="restart"]').addEventListener('click', doRestart);
    root.querySelector('[data-act="help"]').addEventListener('click', function () { showOverlay('help'); });

    /* 主题 / 音效按钮 */
    var themeBtn = root.querySelector('[data-ref="theme"]');
    themeBtn.addEventListener('click', function () { theme.toggle(); });
    var muteBtn = root.querySelector('[data-ref="mute"]');
    function syncMute() { muteBtn.textContent = Sfx.isMuted() ? '🔇' : '🔊'; }
    muteBtn.addEventListener('click', function () { Sfx.toggle(); syncMute(); });
    syncMute();

    /* ---------------- 主循环 ---------------- */
    function frame(t) {
      rafId = global.requestAnimationFrame(frame);
      var dt = lastT ? Math.min((t - lastT) / 1000, 0.05) : 0;
      lastT = t;
      if (phase === 'running' && step && !errored) {
        time += dt;
        try { step(dt); } catch (e) { crash(e); }
      }
    }
    function crash(e) {
      errored = true;
      app.setStatus('运行出错');
      try { console.error('[MG:' + id + ']', e); } catch (x) { /* ignore */ }
      showOverlay('message', { title: '⚠ 运行出错', msg: String((e && e.message) || e) });
    }
    if (global.requestAnimationFrame) rafId = global.requestAnimationFrame(frame);

    /* 页面隐藏自动暂停 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && phase === 'running') doPause();
    });

    /* ---------------- 输入 ---------------- */
    var keyDownHandlers = [];
    var keyUpHandlers = [];
    var pointerHandlers = [];
    var BLOCK = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1 };
    var pointer = { x: 0, y: 0, down: false, inside: false };

    document.addEventListener('keydown', function (e) {
      if (e.repeat) { /* 仍然通知，方便长按移动 */ }
      if (phase === 'running' && BLOCK[e.code]) e.preventDefault();
      keyDownHandlers.forEach(function (fn) { try { fn(e); } catch (err) { crash(err); } });
    });
    document.addEventListener('keyup', function (e) {
      keyUpHandlers.forEach(function (fn) { try { fn(e); } catch (err) { crash(err); } });
    });

    var inputEl = canvas || stage;
    function localPoint(e) {
      var r = inputEl.getBoundingClientRect();
      var sx = (canvas ? canvas.width : r.width) / (r.width || 1);
      var sy = (canvas ? canvas.height : r.height) / (r.height || 1);
      return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
    }
    function firePointer(type, e) {
      var p = localPoint(e);
      pointer.x = p.x; pointer.y = p.y;
      if (type === 'down') pointer.down = true;
      if (type === 'up') pointer.down = false;
      var payload = { type: type, x: p.x, y: p.y, down: pointer.down, event: e };
      pointerHandlers.forEach(function (fn) { try { fn(payload); } catch (err) { crash(err); } });
    }
    if (global.PointerEvent) {
      inputEl.addEventListener('pointerdown', function (e) { if (phase !== 'ready') e.preventDefault(); pointer.inside = true; firePointer('down', e); });
      inputEl.addEventListener('pointermove', function (e) { firePointer('move', e); });
      inputEl.addEventListener('pointerup', function (e) { firePointer('up', e); });
      inputEl.addEventListener('pointercancel', function (e) { firePointer('up', e); });
      inputEl.addEventListener('pointerleave', function () { pointer.inside = false; });
    } else {
      inputEl.addEventListener('mousedown', function (e) { firePointer('down', e); });
      inputEl.addEventListener('mousemove', function (e) { firePointer('move', e); });
      inputEl.addEventListener('mouseup', function (e) { firePointer('up', e); });
      inputEl.addEventListener('touchstart', function (e) {
        if (e.touches[0]) { if (phase !== 'ready') e.preventDefault(); firePointer('down', e.touches[0]); }
      }, { passive: false });
      inputEl.addEventListener('touchmove', function (e) { if (e.touches[0]) { e.preventDefault(); firePointer('move', e.touches[0]); } }, { passive: false });
      inputEl.addEventListener('touchend', function (e) {
        var t = (e.changedTouches && e.changedTouches[0]) || pointer;
        firePointer('up', t);
      });
    }

    setPhase('ready');
    showOverlay('intro');

    return app;
  }

  /* ---------------- 导出 ---------------- */
  global.MG = {
    mount: mount,
    store: store,
    theme: theme,
    Sfx: Sfx,
    utils: U,
    toast: toast,
    version: '1.0.0'
  };

  /* 需要 DOM 就绪的回调 */
  MG.ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  };
})(typeof window !== 'undefined' ? window : this);
