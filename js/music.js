/* ============================================================
   music.js — 背景乐（WebAudio 实时合成，不用音频文件）
   ------------------------------------------------------------
   五首曲子，都是自己写的和声进行：
     卡农   D–A–Bm–F#m–G–D–G–A
     山谷   慢速长音 + 稀疏的钟
     夜曲   小调，低一点
     极光   挂留和弦，宽
     雨     卡农 + 一层雨声（滤波噪声）
   点小喇叭 → 开面板（播放 / 音量 / 换曲 / 随机）
   ============================================================ */
(function () {
  'use strict';

  /* 2026-12-25：右上角的小喇叭现在打开「AI 乐曲 · 现场」大页面（整屏琴房）。
     旧的合成背景乐仍在 MusicKit 里（start/stop/setTrack），但让位给实时生成器。 */
  const SCRIPT_SRC = document.currentScript ? document.currentScript.src : '';
  const SITE_ROOT = SCRIPT_SRC ? new URL('../', SCRIPT_SRC).href : new URL('./', location.href).href;
  const MUSIC_PAGE = new URL('music/index.html', SITE_ROOT).href;

  const SAVE_VOL = 'nova-music-vol';
  const SAVE_TRACK = 'nova-music-track';
  const SAVE_ON = 'nova-music';

  const TRACKS = [
    {
      id: 'canon', name: '卡农', en: 'Canon',
      step: 0.42, wave: 'triangle', gain: 1, pad: 1, sparkle: 1,
      chords: [
        { bass: 73.42, tones: [293.66, 369.99, 440.00] },
        { bass: 55.00, tones: [220.00, 277.18, 329.63] },
        { bass: 61.74, tones: [246.94, 293.66, 369.99] },
        { bass: 46.25, tones: [185.00, 220.00, 277.18] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 73.42, tones: [293.66, 369.99, 440.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 55.00, tones: [220.00, 277.18, 329.63] }
      ],
      arp: [0, 1, 2, 3, 2, 1, 2, 0]
    },
    {
      id: 'valley', name: '山谷', en: 'Valley',
      step: 0.62, wave: 'sine', gain: 1.1, pad: 1.3, sparkle: 0.4,
      chords: [
        { bass: 65.41, tones: [261.63, 329.63, 392.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 58.27, tones: [233.08, 293.66, 349.23] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 65.41, tones: [261.63, 329.63, 392.00] }
      ],
      arp: [0, 2, 1, 2, 3, 2, 1, 0]
    },
    {
      id: 'nocturne', name: '夜曲', en: 'Nocturne',
      step: 0.52, wave: 'sine', gain: .95, pad: 1.1, sparkle: .7,
      chords: [
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 65.41, tones: [261.63, 329.63, 392.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 41.20, tones: [164.81, 196.00, 246.94] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] }
      ],
      arp: [0, 1, 3, 1, 2, 1, 0, 2]
    },
    {
      id: 'aurora', name: '极光', en: 'Aurora',
      step: 0.72, wave: 'triangle', gain: .9, pad: 1.5, sparkle: 1.2,
      chords: [
        { bass: 73.42, tones: [293.66, 440.00, 587.33] },
        { bass: 55.00, tones: [220.00, 329.63, 493.88] },
        { bass: 61.74, tones: [246.94, 369.99, 493.88] },
        { bass: 49.00, tones: [196.00, 293.66, 440.00] },
        { bass: 73.42, tones: [293.66, 440.00, 587.33] },
        { bass: 46.25, tones: [185.00, 277.18, 369.99] },
        { bass: 55.00, tones: [220.00, 329.63, 493.88] },
        { bass: 49.00, tones: [196.00, 293.66, 440.00] }
      ],
      arp: [0, 3, 1, 3, 2, 3, 1, 0]
    },
    {
      id: 'rain', name: '雨', en: 'Rain',
      step: 0.46, wave: 'sine', gain: .95, pad: .9, sparkle: .8, rain: true,
      chords: [
        { bass: 65.41, tones: [261.63, 329.63, 392.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 58.27, tones: [233.08, 293.66, 349.23] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 65.41, tones: [261.63, 329.63, 392.00] }
      ],
      arp: [0, 2, 1, 2, 0, 2, 1, 2]
    },
    {
      id: 'birch', name: '白桦', en: 'Birch',
      step: 0.5, wave: 'sine', gain: 1, pad: 1.2, sparkle: .5,
      chords: [
        { bass: 82.41, tones: [164.81, 196.00, 246.94] },
        { bass: 65.41, tones: [130.81, 164.81, 196.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 73.42, tones: [146.83, 185.00, 220.00] },
        { bass: 82.41, tones: [164.81, 196.00, 246.94] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 61.74, tones: [246.94, 293.66, 369.99] }
      ],
      arp: [0, 2, 1, 2, 1, 2, 0, 1]
    },
    {
      id: 'orbit', name: '星轨', en: 'Orbit',
      step: 0.8, wave: 'triangle', gain: .85, pad: 1.4, sparkle: 1.4,
      chords: [
        { bass: 73.42, tones: [587.33, 739.99, 880.00] },
        { bass: 55.00, tones: [440.00, 554.37, 659.25] },
        { bass: 61.74, tones: [493.88, 587.33, 739.99] },
        { bass: 49.00, tones: [392.00, 493.88, 587.33] },
        { bass: 73.42, tones: [587.33, 739.99, 880.00] },
        { bass: 43.65, tones: [349.23, 440.00, 523.25] },
        { bass: 55.00, tones: [440.00, 554.37, 659.25] },
        { bass: 49.00, tones: [392.00, 493.88, 587.33] }
      ],
      arp: [0, 3, 2, 3, 1, 3, 2, 0]
    },
    {
      id: 'home', name: '归途', en: 'Homecoming',
      step: 0.56, wave: 'sine', gain: 1, pad: 1.1, sparkle: .6,
      chords: [
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 65.41, tones: [261.63, 329.63, 392.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 58.27, tones: [233.08, 293.66, 349.23] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 65.41, tones: [261.63, 329.63, 392.00] }
      ],
      arp: [0, 2, 3, 2, 1, 2, 3, 0]
    },
    {
      id: 'frost', name: '冻土', en: 'Frost',
      step: 0.9, wave: 'sine', gain: .9, pad: 1.6, sparkle: .35,
      chords: [
        { bass: 36.71, tones: [146.83, 174.61, 220.00] },
        { bass: 58.27, tones: [116.54, 174.61, 233.08] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 32.70, tones: [130.81, 164.81, 196.00] },
        { bass: 36.71, tones: [146.83, 174.61, 220.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 43.65, tones: [174.61, 220.00, 261.63] },
        { bass: 58.27, tones: [116.54, 174.61, 233.08] }
      ],
      arp: [0, 1, 2, 1, 0, 1, 2, 1]
    },
    {
      id: 'moscow', name: '莫斯科', en: 'Moscow',
      step: 0.48, wave: 'triangle', gain: .95, pad: 1, sparkle: .9,
      chords: [
        { bass: 41.20, tones: [164.81, 196.00, 246.94] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 36.71, tones: [146.83, 185.00, 220.00] },
        { bass: 49.00, tones: [196.00, 246.94, 293.66] },
        { bass: 41.20, tones: [164.81, 196.00, 246.94] },
        { bass: 61.74, tones: [246.94, 293.66, 369.99] },
        { bass: 55.00, tones: [220.00, 261.63, 329.63] },
        { bass: 36.71, tones: [146.83, 185.00, 220.00] }
      ],
      arp: [0, 2, 1, 3, 1, 2, 0, 2]
    }
  ];

  let ctx = null, master = null, bus = null, wetGain = null, rainNode = null, legacyAn = null;
  let timer = null, nextTime = 0, step = 0, playing = false, built = false;
  let trackId = 'canon', volume = 72;

  function track() {
    for (let i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === trackId) return TRACKS[i];
    return TRACKS[0];
  }

  function impulse(seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function initAudio() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    comp.attack.value = .01;

    master.connect(comp);
    legacyAn = ctx.createAnalyser();
    legacyAn.fftSize = 256;
    legacyAn.smoothingTimeConstant = 0.82;
    comp.connect(legacyAn);
    legacyAn.connect(ctx.destination);

    bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(master);

    const conv = ctx.createConvolver();
    conv.buffer = impulse(3.2, 2.2);
    wetGain = ctx.createGain();
    wetGain.gain.value = .42;
    bus.connect(conv);
    conv.connect(wetGain);
    wetGain.connect(master);

    // 雨：一段循环的滤波噪声
    const len = ctx.sampleRate * 2;
    const noise = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = noise.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const src = ctx.createBufferSource();
    src.buffer = noise; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .6;
    const ng = ctx.createGain(); ng.gain.value = 0;
    src.connect(bp); bp.connect(ng); ng.connect(master);
    src.start();
    rainNode = ng;
  }

  function voice(freq, at, dur, type, level) {
    const t = track();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filt = ctx.createBiquadFilter();

    osc.type = type || t.wave || 'sine';
    osc.frequency.value = freq;
    filt.type = 'lowpass';
    filt.frequency.value = 3000;
    filt.Q.value = .5;

    const lv = level * (t.gain || 1);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, lv), at + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc.connect(filt); filt.connect(gain); gain.connect(bus);
    osc.start(at); osc.stop(at + dur + 0.05);
  }

  function scheduleStep(chordIndex, stepIndex, at) {
    const t = track();
    const chord = t.chords[chordIndex];
    const idx = t.arp[stepIndex];

    if (idx === 3) voice(chord.tones[0] * 2, at, 1.6, 'sine', 0.05);
    else voice(chord.tones[idx], at, 1.3, null, 0.055);

    if (stepIndex === 0) {
      voice(chord.bass, at, t.step * 8 * .95, 'sine', 0.16 * (t.pad || 1));
      voice(chord.tones[2] / 2, at, t.step * 8 * .9, 'sine', 0.05 * (t.pad || 1));
    }
    if (stepIndex === 4 && t.sparkle) {
      voice(chord.tones[2] * 2, at, 2.4, 'sine', 0.03 * t.sparkle);
    }
  }

  function scheduleLoop() {
    if (!playing || !ctx) return;
    const t = track();
    while (nextTime < ctx.currentTime + 0.8) {
      const chordIndex = Math.floor(step / 8) % t.chords.length;
      scheduleStep(chordIndex, step % 8, nextTime);
      nextTime += t.step;
      step++;
    }
  }

  function applyVolume() {
    if (!master || !ctx) return;
    const v = Math.max(0, Math.min(100, volume)) / 100;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(playing ? v * 3.2 : 0, ctx.currentTime, 0.08);
  }

  /* 旧曲的频谱：给首页圆盘 / 电台面板画一圈音浪用；不影响声音。 */
  function legacyBands(n) {
    n = Math.max(8, n | 0 || 32);
    var out = [];
    for (var i = 0; i < n; i++) out.push(0);
    if (!legacyAn || !playing) return out;
    try {
      var d = new Uint8Array(legacyAn.frequencyBinCount);
      legacyAn.getByteFrequencyData(d);
      for (var b = 0; b < n; b++) {
        var lo = Math.floor(b / n * d.length * 0.68);
        var hi = Math.max(lo + 1, Math.floor((b + 1) / n * d.length * 0.68));
        var s = 0, c = 0;
        for (var x = lo; x < hi && x < d.length; x++) { s += d[x]; c++; }
        out[b] = c ? s / c / 255 : 0;
      }
    } catch (e) { }
    return out;
  }

  function start() {
    initAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    playing = true;
    nextTime = ctx.currentTime + 0.12;
    step = 0;
    if (rainNode) rainNode.gain.setTargetAtTime(track().rain ? 0.05 : 0, ctx.currentTime, 0.4);
    applyVolume();
    clearInterval(timer);
    timer = setInterval(scheduleLoop, 240);
    scheduleLoop();
    paint();
    try { localStorage.setItem(SAVE_ON, 'on'); } catch (e) { }
  }

  function stop() {
    if (!ctx) return;
    playing = false;
    clearInterval(timer);
    applyVolume();
    if (rainNode) rainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    paint();
    try { localStorage.setItem(SAVE_ON, 'off'); } catch (e) { }
  }

  function setTrack(id, restart) {
    if (!TRACKS.some(function (t) { return t.id === id; })) return;
    trackId = id;
    try { localStorage.setItem(SAVE_TRACK, id); } catch (e) { }
    if (playing) {
      clearInterval(timer);
      step = 0;
      nextTime = ctx.currentTime + 0.1;
      if (rainNode) rainNode.gain.setTargetAtTime(track().rain ? 0.05 : 0, ctx.currentTime, 0.3);
      scheduleLoop();
      timer = setInterval(scheduleLoop, 240);
    }
    paint();
  }

  function randomTrack() {
    const others = TRACKS.filter(function (t) { return t.id !== trackId; });
    setTrack(others[Math.floor(Math.random() * others.length)].id, true);
    if (!playing) start();
  }

  /* ---------------- UI ---------------- */
  let btn = null;
  let hub = null, hubOpen = false, hubLastFocus = null;
  let stage = null, stageFrame = null, lastFocus = null, stageRevealTimer = null, aiPoll = null;
  let aiPlaying = false, aiStopGuard = 0;
  let orbit = null, orbitWave = null, orbitNow = null, orbitCtx = null, orbitSize = 0;
  let waveVals = [], waveColorAt = 0, waveCols = null;
  let reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }

  function activeSource() { return playing ? 'legacy' : (aiPlaying ? 'ai' : null); }
  function getFrame() {
    try { return stageFrame ? stageFrame.contentDocument : null; } catch (e) { return null; }
  }
  function aiLevel() {
    try {
      const w = stageFrame && stageFrame.contentWindow;
      if (w && typeof w.__fljMusicLevel === 'function') return Number(w.__fljMusicLevel()) || 0;
    } catch (e) { }
    return 0;
  }
  function aiBands(n) {
    try {
      const w = stageFrame && stageFrame.contentWindow;
      if (w && typeof w.__fljMusicBands === 'function') {
        const r = w.__fljMusicBands(n);
        if (r && r.length) return r;
      }
    } catch (e) { }
    return null;
  }
  function readAiPlaying() {
    try {
      const d = getFrame();
      if (!d) return aiPlaying;
      const pb = d.querySelector('.play-btn');
      if (!pb) return aiPlaying;
      const aria = pb.getAttribute('aria-label');
      if (aria === '暂停') return true;
      /* 以 app 的播放键状态为准：停止后残响/分析器衰减不会把「已停」误判成还在放。 */
      if (aria === '播放') return false;
      return aiLevel() > 0.018;
    } catch (e) { }
    return aiPlaying;
  }
  function syncAiState() {
    if (!stage || !stageFrame) return;
    const d = getFrame();
    if (!d || !d.querySelector('.play-btn')) return;
    if (Date.now() < aiStopGuard) return;
    const on = readAiPlaying();
    if (on !== aiPlaying) {
      aiPlaying = on;
      if (on && playing) stop(); /* AI 一开口，旧曲让位（不是替代：旧曲仍可随时点回来） */
      paint();
    }
  }
  function stopAi() {
    aiStopGuard = Date.now() + 1100;
    try {
      const d = getFrame();
      const sb = d && d.querySelector('.stop-btn');
      if (sb && !sb.disabled) sb.click();
    } catch (e) { }
    aiPlaying = false;
    paint();
  }

  /* 旧曲播放 / 停止 / 切曲时，让面板、圆盘、按钮一起醒过来。 */
  function notifyMusicState() {
    if (typeof paint === 'function') paint();
  }

  /* ---------------- 旧曲 + AI 的电台面板 ---------------- */
  function buildHub() {
    if (hub) return;
    hub = document.createElement('div');
    hub.className = 'fr-panel';
    hub.id = 'filmRadio';
    hub.hidden = true;
    hub.setAttribute('role', 'dialog');
    hub.setAttribute('aria-modal', 'false');
    hub.setAttribute('aria-label', '胶片电台 · 旧曲与 AI 乐曲');
    hub.innerHTML =
      '<div class="fr-head">' +
        '<div>' +
          '<p class="fr-kicker">FILM RADIO <i>· 范连璟的胶片电台</i></p>' +
          '<h2 class="fr-title">旧唱片，<em>和一间现算的琴房。</em></h2>' +
        '</div>' +
        '<button class="fr-close" id="frClose" type="button" aria-label="合上电台（正在放的音乐不关）"><span aria-hidden="true">×</span></button>' +
      '</div>' +
      '<p class="fr-lede">十张旧唱片还在；AI 现算的也算。选一张就接着放——<b>合上，声音不停</b>；想停，点上面的「停」。</p>' +
      '<div class="fr-now" id="frNow">' +
        '<span class="fr-onair" id="frOnair"><i></i>STANDBY</span>' +
        '<div class="fr-now-txt"><b id="frNowTitle">还没放歌</b><small id="frNowSub">点一张旧唱片，或去琴房现做一首</small></div>' +
        '<button class="fr-stop" id="frStop" type="button" disabled aria-label="停止正在播放的音乐">停</button>' +
      '</div>' +
      '<section class="fr-sec" aria-labelledby="frOldTitle">' +
        '<div class="fr-sec-head">' +
          '<h3 id="frOldTitle">旧曲 <em>· 十张胶片</em></h3>' +
          '<span class="fr-sec-note">WebAudio 实时合成 · 一直在站上</span>' +
        '</div>' +
        '<div class="fr-tracks" id="frTracks">' +
          TRACKS.map(function (t, i) {
            return '<button class="fr-track" type="button" data-id="' + t.id + '" aria-pressed="false">' +
              '<span class="fr-num">' + (i < 9 ? '0' : '') + (i + 1) + '</span>' +
              '<span class="fr-tname"><b>' + t.name + '</b><i>' + t.en + '</i></span>' +
              '<span class="fr-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="fr-oldacts">' +
          '<button class="fr-btn fr-random" id="frRandom" type="button"><span aria-hidden="true">⤨</span> 随便放一首旧曲</button>' +
          '<label class="fr-vol" for="frVol">音量 <input id="frVol" type="range" min="0" max="100" step="1" value="72" aria-label="旧曲音量" /><b id="frVolNum">72</b></label>' +
        '</div>' +
      '</section>' +
      '<section class="fr-sec fr-ai" aria-labelledby="frAiTitle">' +
        '<div class="fr-ai-top"><h3 id="frAiTitle">AI 乐曲 <em>· 现场</em></h3><span class="fr-ai-tag"><i></i>现算</span></div>' +
        '<p class="fr-ai-p">钢琴曲 · 电音 · 爵士 · 疗愈（口弦 / 呼麦 / 颂钵）—— 每一次生成，都是这台机器刚刚替你算好的。在琴房里点播放后，<b>合上琴房也会继续</b>，它会自动接替旧曲，成为现在的背景音乐；直到你回来按「停」。</p>' +
        '<div class="fr-ai-actions">' +
          '<button class="fr-btn fr-ai-btn" id="frOpenAi" type="button">进琴房生成一首 <span aria-hidden="true">→</span></button>' +
          '<span class="fr-ai-state" id="frAiState">琴房待机</span>' +
        '</div>' +
      '</section>' +
      '<p class="fr-foot">旧曲十首都在 · 合上不关声 · 再点右上角一个小喇叭，或首页「璟」圆盘回来。</p>';
    document.body.appendChild(hub);

    hub.querySelector('#frClose').addEventListener('click', function () { closeHub(); });
    hub.querySelector('#frStop').addEventListener('click', function () {
      if (aiPlaying) stopAi(); else if (playing) stop();
      paint();
    });
    hub.querySelector('#frRandom').addEventListener('click', function () {
      stopAi();
      randomTrack();
      paint();
    });
    hub.querySelector('#frOpenAi').addEventListener('click', function () {
      var from = hubLastFocus || btn || orbit;
      closeHub(true);
      openStage(from);
    });
    Array.prototype.forEach.call(hub.querySelectorAll('.fr-track'), function (el) {
      el.addEventListener('click', function () {
        stopAi();
        setTrack(el.dataset.id, true);
        if (!playing) start();
        paint();
      });
    });
    hub.querySelector('#frVol').addEventListener('input', function (e) {
      volume = parseInt(e.target.value, 10) || 0;
      try { localStorage.setItem(SAVE_VOL, String(volume)); } catch (err) { }
      applyVolume();
      paint();
    });
    document.addEventListener('click', function (e) {
      if (!hubOpen) return;
      if (hub.contains(e.target) || (btn && btn.contains(e.target)) || (orbit && orbit.contains(e.target))) return;
      closeHub(true);
    });
    document.addEventListener('keydown', function (e) {
      if (hubOpen && e.key === 'Escape') { e.preventDefault(); closeHub(); }
    });
  }

  function openHub() {
    if (!hub) buildHub();
    if (!hub || hubOpen) return;
    hubLastFocus = document.activeElement;
    hubOpen = true;
    hub.hidden = false;
    requestAnimationFrame(function () { if (hubOpen) hub.classList.add('open'); });
    if (btn) btn.setAttribute('aria-expanded', 'true');
    if (orbit) orbit.setAttribute('aria-expanded', 'true');
    paint();
    var c = hub.querySelector('.fr-close');
    if (c) { try { c.focus(); } catch (e) { } }
  }
  function closeHub(silent) {
    if (!hub || !hubOpen) return;
    hubOpen = false;
    hub.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (orbit) orbit.setAttribute('aria-expanded', 'false');
    setTimeout(function () { if (!hubOpen && hub) hub.hidden = true; }, 220);
    if (!silent && hubLastFocus && hubLastFocus.focus && document.contains(hubLastFocus)) {
      try { hubLastFocus.focus(); } catch (e) { }
    }
  }
  function toggleHub() { if (hubOpen) closeHub(); else openHub(); }

  /* ---------------- 整屏「AI 乐曲 · 现场」音乐舞台 ---------------- */
  function injectStageCss() {
    if (document.getElementById('musicStageCss')) return;
    const l = document.createElement('link');
    l.id = 'musicStageCss';
    l.rel = 'stylesheet';
    const qs = SCRIPT_SRC && SCRIPT_SRC.indexOf('?') >= 0 ? SCRIPT_SRC.slice(SCRIPT_SRC.indexOf('?')) : '';
    l.href = new URL('css/music-stage.css' + qs, SITE_ROOT).href;
    document.head.appendChild(l);
  }

  function buildStage() {
    if (stage) return;
    injectStageCss();
    stage = document.createElement('div');
    stage.className = 'mstage';
    stage.id = 'musicStage';
    stage.hidden = true;
    stage.setAttribute('role', 'dialog');
    stage.setAttribute('aria-modal', 'true');
    stage.setAttribute('aria-labelledby', 'mstageTitle');
    stage.innerHTML =
      '<div class="mstage-shell">' +
        '<header class="mstage-bar">' +
          '<div class="mstage-title-wrap">' +
            '<span class="mstage-kicker">范连璟 · 听取 / LISTENING ROOM</span>' +
            '<h2 class="mstage-title" id="mstageTitle">AI 乐曲 <em>· 现场</em></h2>' +
            '<p class="mstage-sub">钢琴曲 · 电音 · 爵士 · 疗愈（口弦 / 呼麦 / 颂钵）—— 每一次生成，都是这台机器刚刚替你算好的。<b>合上不关声</b>：合上后它继续当背景音乐。</p>' +
          '</div>' +
          '<div class="mstage-acts">' +
            '<a class="mstage-link" href="' + MUSIC_PAGE + '" target="_blank" rel="noopener">整页打开 <span aria-hidden="true">↗</span></a>' +
            '<button class="mstage-close" type="button" aria-label="合上琴房：正在放的音乐会继续成为背景音乐"><span aria-hidden="true">×</span><i>合上</i></button>' +
          '</div>' +
        '</header>' +
        '<div class="mstage-body">' +
          '<div class="mstage-load" aria-hidden="true"><span></span><span></span><span></span><i>把琴房搬过来…</i></div>' +
          '<iframe class="mstage-frame" title="AI 乐曲生成器 · 现场生成" allow="autoplay; fullscreen"></iframe>' +
        '</div>' +
        '<footer class="mstage-foot">' +
          '<span>实时后端 · 范连璟这台电脑</span><i>·</i>' +
          '<span>合上只是把琴房收到后台，正在放的会继续</span><i>·</i>' +
          '<span>要停：回这里按 ■，或打开胶片电台按「停」</span>' +
        '</footer>' +
      '</div>';
    document.body.appendChild(stage);
    stageFrame = stage.querySelector('.mstage-frame');
    stage.querySelector('.mstage-close').addEventListener('click', function () { closeStage(); });
    stage.addEventListener('click', function (e) { if (e.target === stage) closeStage(); });
    stageFrame.addEventListener('load', function () {
      stage.classList.add('is-ready');
      try {
        const d = stageFrame.contentDocument;
        if (d) {
          const s = d.createElement('style');
          s.id = 'mstage-embed-style';
          s.textContent = '.site-return-pill{display:none!important}';
          d.head.appendChild(s);
        }
      } catch (err) { /* cross-origin never happens; fail quietly */ }
    });
    document.addEventListener('keydown', stageKey);
    if (!aiPoll) aiPoll = setInterval(syncAiState, 480);
  }

  function stageKey(e) {
    if (!stage || stage.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeStage(); return; }
    if (e.key !== 'Tab') return;
    const items = [stage.querySelector('.mstage-link'), stage.querySelector('.mstage-close')];
    const first = items[0], last = items[1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function openStage(from) {
    if (!stage) buildStage();
    /* 不再自动停旧曲：旧曲先放着，等 AI 真正开口（play-btn → 暂停）才让位。 */
    lastFocus = from || document.activeElement;
    if (hubOpen) closeHub(true);
    stage.hidden = false;
    requestAnimationFrame(function () {
      stage.classList.add('open');
      document.body.classList.add('mstage-open');
      const close = stage.querySelector('.mstage-close');
      if (close) close.focus();
    });
    /* 只在第一次打开时加载琴房。之后合上只是把它留在后台（不重载、不丢生成的曲子/输入）。 */
    if (!stageFrame.getAttribute('src') || stageFrame.getAttribute('src') === 'about:blank') {
      stage.classList.remove('is-ready');
      stageFrame.src = MUSIC_PAGE + '?embed=1';
    }
    /* 冷网络下音频/模块可能拖住 iframe 的 load 事件；只要琴房已经画出内容就先揭幕。 */
    clearInterval(stageRevealTimer);
    stageRevealTimer = setInterval(function () {
      if (!stage || stage.hidden || stage.classList.contains('is-ready')) {
        if (stage && stage.classList.contains('is-ready')) clearInterval(stageRevealTimer);
        return;
      }
      try {
        const d = stageFrame && stageFrame.contentDocument;
        const root = d && d.getElementById('root');
        if (root && root.innerText && root.innerText.trim().length > 12) stage.classList.add('is-ready');
      } catch (err) { /* not same-origin yet */ }
    }, 450);
    paint();
  }

  function closeStage() {
    if (!stage || stage.hidden) return;
    stage.classList.remove('open');
    document.body.classList.remove('mstage-open');
    clearInterval(stageRevealTimer);
    /* 合上 ≠ 停：不点 app 的停止按钮，iframe 留在后台继续放；要停去面板/琴房里按「停 / ■」。 */
    setTimeout(function () {
      if (!stage.classList.contains('open')) stage.hidden = true;
    }, 360);
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus(); } catch (err) { } }
    paint();
  }

  /* ---------------- 首页「璟」圆盘 = 小胶片电台（音浪环） ---------------- */
  function initOrbit() {
    orbit = document.getElementById('orbitRadio');
    orbitWave = document.getElementById('orbitWave');
    orbitNow = document.getElementById('orbitNow');
    if (!orbit || !orbitWave) return;
    orbit.addEventListener('click', function () { toggleHub(); });

    function sizeCanvas() {
      const r = orbit.getBoundingClientRect();
      const size = Math.round(r.width) || 168;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      orbitWave.width = Math.round(size * dpr);
      orbitWave.height = Math.round(size * dpr);
      orbitSize = size;
      orbitCtx = orbitWave.getContext('2d');
      if (orbitCtx) orbitCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', sizeCanvas);
    sizeCanvas();

    if (reduceMotion) {
      drawOrbitWave(performance.now());
      setInterval(function () { drawOrbitWave(performance.now()); }, 700);
    } else {
      requestAnimationFrame(function loop(ts) {
        drawOrbitWave(ts);
        requestAnimationFrame(loop);
      });
    }
  }

  function drawOrbitWave(ts) {
    if (!orbitCtx || !orbitSize) return;
    const g = orbitCtx;
    const S = orbitSize, c = S / 2, R = S / 2;
    g.clearRect(0, 0, S, S);
    const now = performance.now();
    if (!waveCols || now - waveColorAt > 600) {
      const cs = getComputedStyle(document.documentElement);
      waveCols = {
        a1: cs.getPropertyValue('--a1-t').trim() || cs.getPropertyValue('--a1').trim() || '#c47a3e',
        a2: cs.getPropertyValue('--a2').trim() || '#e8a86a',
        dim: cs.getPropertyValue('--fg-dim').trim() || '#8a8a8a'
      };
      waveColorAt = now;
    }
    const src = activeSource();
    const on = !!src;
    const N = 56;
    if (waveVals.length !== N) waveVals = new Array(N);
    for (let i = 0; i < N; i++) if (typeof waveVals[i] !== 'number') waveVals[i] = 0;
    const bands = src === 'legacy' ? legacyBands(N) : (src === 'ai' ? aiBands(N) : null);
    const t = (ts || now) / 1000;

    /* 1) 胶片齿孔：外圈慢慢转的一圈小孔（ON AIR 时转一点点） */
    g.save();
    g.globalAlpha = on ? 0.52 : 0.22;
    g.fillStyle = waveCols.dim;
    const M = 32, rr = R * 0.938, spin = on ? t * 0.075 : 0;
    for (let i = 0; i < M; i++) {
      const a = spin + i / M * Math.PI * 2;
      g.save();
      g.translate(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
      g.rotate(a + Math.PI / 2);
      const w = Math.max(1.5, R * 0.021), h = Math.max(2.6, R * 0.036);
      g.beginPath();
      if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, 0.9); else g.rect(-w / 2, -h / 2, w, h);
      g.fill();
      g.restore();
    }
    g.restore();

    /* 2) 一圈音浪：贴着字环外沿，慢慢起伏，随旧曲 / AI 的真实频谱呼吸 */
    const base = R * 0.742;
    for (let i = 0; i < N; i++) {
      let target = 0;
      if (on) {
        const env = 0.52 + 0.48 * Math.sin(i / N * Math.PI * 6 - t * 1.05 + 0.8);
        const bv = bands ? Math.pow(Math.max(0, bands[i] || 0), 0.55) : 0.34;
        target = Math.min(1, (0.10 + bv * 1.15) * (0.42 + env * 0.72));
        if (!bands) target *= 0.62 + 0.28 * Math.sin(i * 1.7 + t * 1.9);
      }
      waveVals[i] += (target - waveVals[i]) * (reduceMotion ? 1 : 0.11);
      const a = -Math.PI / 2 + i / N * Math.PI * 2;
      const len = on ? R * 0.014 + waveVals[i] * R * 0.145 : 1.4;
      const x1 = c + Math.cos(a) * base, y1 = c + Math.sin(a) * base;
      const x2 = c + Math.cos(a) * (base + len), y2 = c + Math.sin(a) * (base + len);
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.lineWidth = on ? Math.max(1.4, R * 0.019) : Math.max(1, R * 0.011);
      g.lineCap = 'round';
      g.strokeStyle = (i % 3 === 0) ? waveCols.a2 : waveCols.a1;
      g.globalAlpha = on ? (0.45 + 0.45 * (waveVals[i] || 0)) : 0.18;
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  /* ---------------- 按钮 / 面板 / 圆盘 状态统一画 ---------------- */
  function paint() {
    const src = activeSource();
    const t = track();
    if (btn) {
      btn.classList.toggle('on', !!src);
      btn.setAttribute('aria-pressed', src ? 'true' : 'false');
      btn.setAttribute('aria-expanded', hubOpen ? 'true' : 'false');
      btn.innerHTML = src
        ? '<span class="mbars" aria-hidden="true"><i></i><i></i><i></i></span>'
        : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M17 9.5a3.5 3.5 0 010 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>';
      const label = src === 'legacy'
        ? '打开胶片电台（正在放：' + t.name + '）'
        : (src === 'ai' ? '打开胶片电台（正在放：AI 乐曲）' : '打开胶片电台：旧曲十首 + AI 乐曲');
      btn.setAttribute('aria-label', label);
      btn.title = src === 'legacy' ? ('胶片电台 · 正在放 ' + t.name) : (src === 'ai' ? '胶片电台 · 正在放 AI 乐曲' : '胶片电台 · 旧曲十首 + AI 乐曲');
    }
    if (orbit) {
      orbit.classList.toggle('is-playing', !!src);
      orbit.setAttribute('aria-expanded', hubOpen ? 'true' : 'false');
      orbit.setAttribute('aria-label', src
        ? ('打开胶片电台 · 正在放：' + (src === 'legacy' ? t.name : 'AI 乐曲'))
        : '打开范连璟的胶片电台（旧曲十首 + AI 乐曲）');
    }
    if (orbitNow) {
      orbitNow.classList.toggle('is-on', !!src);
      orbitNow.innerHTML = '<span class="orbit-dot" aria-hidden="true"></span>' + (src
        ? ('ON AIR · ' + (src === 'legacy' ? ('正在放：' + t.name + ' · ' + t.en) : '正在放：AI 乐曲 · 现场'))
        : '胶片电台 · 点一下，放张旧唱片');
    }
    if (!hub) return;
    const onair = hub.querySelector('#frOnair');
    if (onair) {
      onair.classList.toggle('on', !!src);
      onair.innerHTML = '<i></i>' + (src ? 'ON AIR' : 'STANDBY');
    }
    const nt = hub.querySelector('#frNowTitle');
    if (nt) nt.textContent = src === 'legacy' ? (t.name + ' · ' + t.en) : (src === 'ai' ? 'AI 乐曲 · 现场' : '还没放歌');
    const ns = hub.querySelector('#frNowSub');
    if (ns) ns.textContent = src === 'legacy'
      ? ('旧曲 · 实时合成 · 第 ' + (TRACKS.indexOf(t) + 1) + ' / ' + TRACKS.length + ' 张')
      : (src === 'ai' ? 'AI 琴房 · 正在后台继续 · 合上也在' : '点一张旧唱片，或去琴房现做一首');
    const stop = hub.querySelector('#frStop');
    if (stop) stop.disabled = !src;
    Array.prototype.forEach.call(hub.querySelectorAll('.fr-track'), function (el) {
      const cur = src === 'legacy' && el.dataset.id === t.id;
      el.classList.toggle('is-current', cur);
      el.classList.toggle('is-playing', cur && !!playing);
      el.setAttribute('aria-pressed', cur ? 'true' : 'false');
    });
    const aiState = hub.querySelector('#frAiState');
    if (aiState) aiState.textContent = aiPlaying ? '琴房正在放 · 合上也在' : (src === 'legacy' ? '旧曲在放 · 切到 AI 时自动接替' : '琴房待机');
    const aiBtn = hub.querySelector('#frOpenAi');
    if (aiBtn) aiBtn.innerHTML = (aiPlaying ? '回琴房看看 / 换一首' : '进琴房生成一首') + ' <span aria-hidden="true">→</span>';
    const vol = hub.querySelector('#frVol');
    const vnum = hub.querySelector('#frVolNum');
    if (vol && document.activeElement !== vol) vol.value = volume;
    if (vnum) vnum.textContent = volume;
  }

  function build() {
    if (built) return;
    const right = document.querySelector('.nav-right');
    if (!right) return;
    built = true;

    try {
      const v = parseInt(localStorage.getItem(SAVE_VOL) || '', 10);
      if (!isNaN(v)) volume = Math.max(0, Math.min(100, v));
      const tr = localStorage.getItem(SAVE_TRACK);
      if (tr && TRACKS.some(function (t) { return t.id === tr; })) trackId = tr;
    } catch (e) { }

    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'music-btn';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-controls', 'filmRadio');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', '打开胶片电台：旧曲十首 + AI 乐曲');
    btn.title = '胶片电台 · 旧曲十首 + AI 乐曲';
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleHub();
    });
    right.insertBefore(btn, right.firstChild);

    buildStage();
    buildHub();
    initOrbit();
    paint();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }

  window.MusicKit = {
    start: start, stop: stop, setTrack: setTrack, random: randomTrack,
    isOn: function () { return playing; },
    aiPlaying: function () { return aiPlaying; },
    source: activeSource,
    stopAi: stopAi,
    openHub: openHub, closeHub: closeHub, openStage: openStage, closeStage: closeStage,
    volume: function (v) { if (v !== undefined) { volume = v; applyVolume(); paint(); } return volume; },
    state: function () { return ctx ? ctx.state : 'none'; },
    tracks: TRACKS.map(function (t) { return t.id; }),
    trackList: TRACKS.map(function (t) { return { id: t.id, name: t.name, en: t.en }; }),
    legacyBands: legacyBands,
    aiBands: aiBands,
    aiLevel: aiLevel,
    paint: paint
  };
})();
