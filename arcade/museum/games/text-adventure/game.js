/* ============================================================
   文字冒险 text-adventure · 分支剧情（DOM 文字面板 + 选项按钮）
   ============================================================ */
(function () {
  'use strict';

  var app = MG.mount({
    id: 'text-adventure',
    title: '文字冒险',
    emoji: '🗺️',
    canvas: false,
    help: [
      '点击选项按钮推进剧情，也可按 <kbd>1</kbd>~<kbd>4</kbd> 快速选择',
      '收集道具会加分：火把/狼牙/宝石',
      '带着宝石走出洞穴是<b>好结局</b>，坠入深坑或被野狼拖走是<b>坏结局</b>',
      '点工具栏「↻ 重开」回到森林入口重新出发'
    ]
  });

  /* ---------- 场景表（7 个节点 + 2 种结局） ---------- */
  var SCENES = {
    start: {
      name: '🌲 森林入口',
      text: function () {
        return '迷雾笼罩的森林入口。左边是幽暗的洞穴，右边是野兽出没的小径，身后是猎人营地。';
      },
      opts: function () {
        return [
          { t: '🕳️ 走进洞穴', go: 'cave' },
          { t: '🌿 沿小径深入', go: 'path' },
          { t: '⛺ 前往营地', go: 'camp' }
        ];
      }
    },
    camp: {
      name: '⛺ 老猎人营地',
      text: function (s) {
        return s.flags.sword
          ? '篝火噼啪作响，独眼老猎人朝你点了点头，火堆边还堆着没收拾的杂物。'
          : '一位独眼老猎人正在烤火，脚边堆着补给杂物。他抬眼打量你。';
      },
      opts: function (s) {
        var out = [];
        if (!s.flags.looted) {
          out.push({
            t: '🎒 搜刮补给（+10）', go: 'camp', add: 10,
            take: function (st) { st.flags.looted = true; st.flags.torch = true; return '你翻出一支火把 🔥'; }
          });
        }
        if (!s.flags.sword) {
          out.push({
            t: '💬 与猎人交谈（+10）', go: 'camp', add: 10,
            take: function (st) { st.flags.sword = true; return '猎人递来长剑 🗡️：“洞穴里的宝箱，归你了。”'; }
          });
        }
        out.push({ t: '🌿 从小径出发', go: 'path' });
        out.push({ t: '🌲 返回森林入口', go: 'start' });
        return out;
      }
    },
    cave: {
      name: '🕳️ 幽暗洞穴',
      text: function (s) {
        return s.flags.torch
          ? '火把的光照亮湿滑的石壁，洞穴深处隐约透出一点金光。'
          : '洞口一片漆黑，冷风从里面吹出来，伸手不见五指。';
      },
      opts: function (s) {
        var out = [];
        if (s.flags.torch) out.push({ t: '🔥 举着火把深入', go: 'deep' });
        out.push({ t: '🕯️ 摸黑前进', go: 'dark' });
        out.push({ t: '↩️ 退回森林入口', go: 'start' });
        return out;
      }
    },
    dark: {
      name: '🕳️ 黑暗深处',
      text: function () {
        return '你扶着石壁摸索前行，脚下忽然一空——前方是一道深不见底的裂缝。';
      },
      opts: function () {
        return [
          { t: '🫳 抓住石缝往上爬', ending: 'bad', msg: '石壁太滑，你没能抓住，坠入深坑。' },
          { t: '↩️ 慢慢退回洞口', go: 'cave' }
        ];
      }
    },
    path: {
      name: '🌿 林间小径',
      text: function (s) {
        return s.flags.fang
          ? '小径上还留着野狼的血迹，前方隐约传来水声。'
          : '灌木丛沙沙作响，一双绿眼睛在阴影里盯着你。';
      },
      opts: function (s) {
        return [
          { t: s.flags.sword ? '⚔️ 拔剑迎战野狼' : '👊 空手搏斗', go: s.flags.sword ? 'wolf' : 'wolfBad' },
          { t: '🤫 悄悄绕开', go: 'well' },
          { t: '🌲 退回森林入口', go: 'start' }
        ];
      }
    },
    wolfBad: {
      name: '🐺 野狼扑来',
      text: function () {
        return '你赤手空拳地迎上去，野狼的獠牙一口咬住了你的手臂，血腥味散开。';
      },
      opts: function () {
        return [
          { t: '🩸 拼命挣扎', ending: 'bad', msg: '你被野狼拖进了灌木丛深处。' },
          { t: '🏃 转身逃跑', go: 'start', take: function () { return '你狼狈地逃回了森林入口。'; } }
        ];
      }
    },
    wolf: {
      name: '🐺 击退野狼',
      text: function () {
        return '长剑划出一道弧线，野狼呜咽一声逃进树林，地上留下它的一颗獠牙。';
      },
      opts: function (s) {
        var out = [];
        if (!s.flags.fang) {
          out.push({
            t: '🦷 拔下狼牙（+30）', go: 'wolf', add: 30,
            take: function (st) { st.flags.fang = true; return '你得到了狼牙 🦷'; }
          });
        }
        out.push({ t: '🕳️ 前往洞穴', go: 'cave' });
        out.push({ t: '⛺ 回到营地', go: 'camp' });
        return out;
      }
    },
    well: {
      name: '🪙 林间古井',
      text: function () {
        return '一口爬满青苔的古井，井水映着天光，四周安静得只听见水滴声。';
      },
      opts: function (s) {
        var out = [];
        if (!s.flags.wished) {
          out.push({
            t: '🙏 向井中许愿（+25）', go: 'well', add: 25,
            take: function (st) { st.flags.wished = true; return '你投下一枚旧硬币，心里踏实了许多。'; }
          });
        }
        out.push({ t: '🌿 回到小径', go: 'path' });
        out.push({ t: '🌲 返回入口', go: 'start' });
        return out;
      }
    },
    deep: {
      name: '💎 洞穴深处',
      text: function (s) {
        return s.flags.gem
          ? '空宝箱敞开着，火把也快烧完了，该离开了。'
          : '一只镶着宝石的宝箱静静躺在石台上。';
      },
      opts: function (s) {
        var out = [];
        if (!s.flags.gem) {
          out.push({
            t: '💎 打开宝箱（+50）', go: 'deep', add: 50,
            take: function (st) { st.flags.gem = true; return '宝箱里是一颗拳头大的宝石 💎'; }
          });
        }
        if (s.flags.gem) {
          out.push({ t: '🌞 带着宝石走出洞穴（好结局）', ending: 'good', msg: '你抱着宝石回到阳光下，成了传说中的寻宝者。' });
        }
        out.push({ t: '↩️ 退回洞口', go: 'cave' });
        return out;
      }
    }
  };

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'ta-wrap';
  app.stage.appendChild(wrap);

  var state;

  /* ---------- 状态 ---------- */
  function reset() {
    state = { at: 'start', flags: {}, score: 0, log: ['你站在迷雾森林的边缘。'], over: false };
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('道具 0');
    render();
  }

  function items() {
    var out = [];
    if (state.flags.torch) out.push('🔥 火把');
    if (state.flags.sword) out.push('🗡️ 长剑');
    if (state.flags.fang) out.push('🦷 狼牙');
    if (state.flags.gem) out.push('💎 宝石');
    return out;
  }

  function options() {
    if (state.over) return [];
    var scene = SCENES[state.at];
    return scene ? scene.opts(state) : [];
  }

  /* ---------- 交互 ---------- */
  function choose(i) {
    if (!app.isRunning() || state.over) return;
    var scene = SCENES[state.at];
    if (!scene) return;
    var opt = scene.opts(state)[i];
    if (!opt) return;

    app.Sfx.click();

    if (opt.take) {
      var msg = opt.take(state);
      if (opt.add) { state.score += opt.add; app.setScore(state.score); }
      if (msg) { state.log.unshift(msg); app.toast(msg); }
    }
    if (opt.ending) { finish(opt.ending, opt.msg); return; }
    if (opt.go && SCENES[opt.go]) state.at = opt.go;

    app.setHUD('道具 ' + items().length);
    render();
  }

  function finish(kind, msg) {
    state.over = true;
    render();
    var detail = msg + ' 得分 ' + state.score + '（道具：' + (items().join('、') || '无') + '）';
    if (kind === 'good') app.win(detail, '🌟 好结局');
    else app.gameOver(detail, '💀 坏结局');
  }

  /* ---------- 渲染 ---------- */
  function render() {
    var scene = SCENES[state.at] || SCENES.start;
    var list = options();
    var html =
      '<div class="ta-scene">' +
        '<div class="ta-name">' + scene.name + '</div>' +
        '<p class="ta-text">' + scene.text(state) + '</p>' +
      '</div>' +
      '<div class="ta-inv">🎒 ' + (items().join(' · ') || '空空如也') + '</div>' +
      '<div class="ta-opts">' +
        list.map(function (o, i) {
          return '<button class="mg-btn ta-opt" data-i="' + i + '">' +
                   '<span class="ta-key">' + (i + 1) + '</span><span>' + o.t + '</span>' +
                 '</button>';
        }).join('') +
      '</div>' +
      '<div class="ta-log">' +
        state.log.slice(0, 3).map(function (m) { return '<div>· ' + m + '</div>'; }).join('') +
      '</div>';

    wrap.innerHTML = html;

    var btns = wrap.querySelectorAll('.ta-opt');
    for (var k = 0; k < btns.length; k++) {
      (function (b) {
        b.addEventListener('click', function () { choose(parseInt(b.getAttribute('data-i'), 10)); });
      })(btns[k]);
    }
  }

  /* ---------- 输入 ---------- */
  app.onKey(function (e) {
    if (e.code === 'Space') { choose(0); return; }
    var n = parseInt(e.key, 10);
    if (!isNaN(n) && n >= 1 && n <= 9) choose(n - 1);
  });

  /* ---------- 生命周期 ---------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function () { /* 回合制：状态变化时直接 render() */ });

  reset();
  app.render();
})();
