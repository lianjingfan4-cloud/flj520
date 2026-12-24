/* 陶艺工坊 · 十六道工序 */
(function () {
  const DB = TY.DB, G = TY.Game, UI = TY.UI, S = TY.STEPS;
  const esc = UI.esc;
  const ctlR = UI.ctlRange, ctlS = UI.ctlSelect, ctlT = UI.ctlToggle, ctlB = UI.ctlButtons, card = UI.card;

  /* 照片背景场景：key 对应 assets/scene/<key>.jpg */
  function photo(key, inner, capText) {
    return '<div class="sc sc-photo" style="background-image:url(\'assets/scene/' + key + '.jpg\')">' +
      '<div class="sc-shade"></div>' + inner +
      '<div class="sc-cap">' + capText + '</div></div>';
  }
  function chips(rows) {
    return '<div class="chip-row">' + rows.map(function (r) {
      return '<div class="chip"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
    }).join('') + '</div>';
  }
  function potBox(id, opts) {
    return '<div class="stage-pot" id="' + id + '">' + UI.pot(opts) + '</div>';
  }
  /* 成品优先用生成样片，无样片时回退通用样片 */
  function potVisual(st, opts) {
    return '<img class="pot-photo" src="' + UI.potPhoto(st.glaze.id, st.clay.sourceId, st.form.shape) + '" alt="成品器物">';
  }

  /* ================= 1 采泥 ================= */
  S.push({
    n: 1, key: 'clay', title: '上山采泥', short: '采泥',
    sub: '选一处矿脉，决定这件器物的骨相。泥不是土，是石头风化后的骨头。',
    scene: function (st) {
      const c = G.clay(st), l = G.layer(st);
      return photo('clay',
        chips([[c.name, l.name + ' · ' + l.depth], ['出料率', Math.round(l.yield * 100) + '%'], ['杂质', Math.round(l.imp * 100) + '%'], ['可用泥量', G.usability(st).toFixed(1) + ' kg']]),
        '坑口剖面：一层土一层石，好的泥只在中间那一层。');
    },
    panel: function (st) {
      const c = G.clay(st);
      const layers = c.layers.map(function (l) { return { v: l.id, label: l.name + '（' + l.depth + '）' }; });
      return ctlS('矿脉', 'clay.sourceId', st.clay.sourceId, DB.clays.map(function (x) { return { v: x.id, label: x.name + ' · ' + x.place }; }), '八处产地，各有各的脾气。', true) +
        ctlS('取哪一层', 'clay.layerId', st.clay.layerId, layers, '好矿层不是表土，也不是底岩。', true) +
        ctlR('挖取量', 'clay.amount', st.clay.amount, 5, 40, 1, ' kg', '一件中型器约需 8–12 kg 泥料。') +
        ctlB('工具', 'clay.tool', st.clay.tool, [{ v: '镐', label: '铁镐' }, { v: '锄', label: '锄头' }, { v: '水冲', label: '水冲' }]) +
        ctlB('天气', 'clay.weather', st.clay.weather, [{ v: '晴', label: '晴' }, { v: '阴', label: '阴' }, { v: '雨后', label: '雨后' }]) +
        card('成分（参考）', [
          ['SiO₂', c.comp.SiO2 + '%'], ['Al₂O₃', c.comp.Al2O3 + '%'], ['Fe₂O₃', c.comp.Fe2O3 + '%'],
          ['K₂O + Na₂O', (c.comp.K2O + c.comp.Na2O).toFixed(2) + '%'], ['烧失量', c.comp.LOI + '%'],
          ['耐火度', c.refractory + '℃'], ['总收缩', c.shrinkage + '%']
        ]) +
        card('矿层情况', [['可塑性', c.plasticity], ['出料率', Math.round(G.layer(st).yield * 100) + '%'], ['杂质', Math.round(G.layer(st).imp * 100) + '%'], ['可用泥量', G.usability(st).toFixed(1) + ' kg']], 'warn') +
        '<div class="tip">' + esc(c.note) + '</div>';
    },
    commit: function (st) { return G.scoreClay(st); },
    days: function () { return 1; },
    logText: function (st) { return '在' + G.clay(st).place + '挖得' + G.layer(st).name + ' ' + st.clay.amount + ' kg'; }
  });

  /* ================= 2 淘洗 ================= */
  S.push({
    n: 2, key: 'refine', title: '淘洗 · 除铁 · 过筛', short: '淘洗',
    sub: '把泥化在水里，让砂沉下去、泥浮上来。铁是白瓷的天敌，一粒铁屑就是一颗黑点。',
    scene: function (st) {
      const sandRate = Math.min(99, 40 + st.refine.mesh * 0.4);
      const ironRate = st.refine.ironMethod === '磁选' ? 32 : st.refine.ironMethod === '淘洗' ? 18 : 4;
      return photo('refine',
        chips([['过筛', st.refine.mesh + ' 目'], ['除砂率', sandRate.toFixed(0) + '%'], ['除铁率', ironRate + '%'], ['残余含铁', G.iron(st) + '%']]),
        '水簸：粗砂沉底，细泥随水走。过筛越细，胎越白，但收缩越大。');
    },
    panel: function (st) {
      const sandRate = Math.min(99, 40 + st.refine.mesh * 0.4);
      const ironRate = st.refine.ironMethod === '磁选' ? 32 : st.refine.ironMethod === '淘洗' ? 18 : 4;
      return ctlR('浸泡天数', 'refine.soak', st.refine.soak, 0, 7, 1, ' 天', '泡不透，泥团化不开，里面全是硬芯。') +
        ctlB('过筛目数', 'refine.mesh', st.refine.mesh, [{ v: 60, label: '60 目' }, { v: 80, label: '80 目' }, { v: 100, label: '100 目' }, { v: 120, label: '120 目' }]) +
        ctlB('除铁方式', 'refine.ironMethod', st.refine.ironMethod, [{ v: '无', label: '不除铁' }, { v: '淘洗', label: '淘洗' }, { v: '磁选', label: '磁选' }]) +
        ctlR('搅拌时长', 'refine.stir', st.refine.stir, 5, 60, 5, ' 分钟') +
        card('淘洗结果', [['除砂率', sandRate.toFixed(0) + '%'], ['除铁率', ironRate + '%'], ['残余含铁', G.iron(st) + '%'], ['泥浆细度', st.refine.mesh + ' 目']]) +
        '<div class="tip">磁选能吸走游离铁，但吸不走长在矿物晶格里的铁——所以高岭土再洗也洗不白，只能靠配比与气氛。</div>';
    },
    commit: function (st) {
      let s = 45 + Math.min(st.refine.mesh, 120) * 0.22 + st.refine.soak * 3;
      s += st.refine.ironMethod === '磁选' ? 12 : st.refine.ironMethod === '淘洗' ? 6 : -6;
      return G.clamp(s, 0, 100);
    },
    logText: function (st) { return '淘洗 ' + st.refine.soak + ' 天，过 ' + st.refine.mesh + ' 目筛，' + st.refine.ironMethod; }
  });

  /* ================= 3 沉淀压滤 ================= */
  S.push({
    n: 3, key: 'settle', title: '沉淀 · 压滤成泥板', short: '沉淀',
    sub: '让泥浆静下来，把水逼出去。含水率决定后面一切：太湿粘手，太干开裂。',
    scene: function (st) {
      const m = G.moisture(st);
      return photo('settle',
        chips([['含水率', m + '%'], ['目标区间', '18–22%'], ['状态', m > 23 ? '偏湿' : m < 17 ? '偏干' : '合适']]),
        '压滤把泥浆压成一块块泥板，像豆腐；含水率每差 1%，拉坯的手感就差一截。');
    },
    panel: function (st) {
      return ctlR('静置时长', 'settle.hours', st.settle.hours, 4, 72, 2, ' 小时', '时间不够，细泥没沉下去，泥料会分层。') +
        ctlR('压滤压力', 'settle.pressure', st.settle.pressure, 1, 5, 0.5, ' t', '压力越大越干，但压太狠泥会"死"。') +
        card('泥板含水率', [['含水率', G.moisture(st) + '%'], ['目标区间', '18–22%'], ['状态', G.moisture(st) > 23 ? '偏湿' : G.moisture(st) < 17 ? '偏干' : '合适']]) +
        '<div class="tip">含水率每差 1%，拉坯时的手感就差一截。传统师傅用手背贴泥，凭凉意判断。</div>';
    },
    commit: function (st) {
      const m = G.moisture(st);
      return G.clamp(100 - Math.abs(m - 20) * 6, 0, 100);
    },
    days: function () { return 1; },
    logText: function (st) { return '压滤成泥板，含水率 ' + G.moisture(st) + '%'; }
  });

  /* ================= 4 陈腐 ================= */
  S.push({
    n: 4, key: 'age', title: '陈腐 · 窖藏', short: '陈腐',
    sub: '把泥封起来放着，让水在颗粒间走匀，让有机物慢慢烂掉。泥要"养"，像养面。',
    scene: function (st) {
      const d = st.age.days;
      const state = d < 7 ? '太短，泥还生' : d < 30 ? '开始变顺' : d <= 90 ? '最佳期' : d <= 150 ? '略过，边缘发硬' : '过陈，可能发霉';
      return photo('age',
        chips([['封泥日', G.dateFull(st.day)], ['可塑性', G.plasticity(st)], ['状态', state], ['预计开封', G.dateFull(st.day + d)]]),
        '阴凉窖里，泥堆覆着湿布。陈腐越久，泥越"顺"，可塑性越好——但也不是无限久。');
    },
    panel: function (st) {
      const d = st.age.days;
      const state = d < 7 ? '太短，泥还生' : d < 30 ? '开始变顺' : d <= 90 ? '最佳期' : d <= 150 ? '略过，边缘发硬' : '过陈，可能发霉';
      return ctlR('陈腐天数', 'age.days', st.age.days, 0, 730, 1, ' 天', '老泥可陈一年半载；这会把工期一并推后。') +
        ctlB('存放处', 'age.place', st.age.place, [{ v: '阴凉窖', label: '阴凉窖' }, { v: '暖房', label: '暖房' }, { v: '水缸边', label: '水缸边' }]) +
        card('泥性', [['可塑性', G.plasticity(st)], ['状态', state], ['含水率', G.moisture(st) + '%'], ['预计开封', G.dateFull(st.day + st.age.days)]]) +
        '<div class="tip">陈腐是唯一"什么都不做却最有用"的工序。景德镇的老泥房，一存就是几年。</div>';
    },
    commit: function (st) {
      const p = G.plasticity(st);
      return G.clamp(100 - Math.abs(p - 72) * 1.6, 0, 100);
    },
    days: function (st) { return st.age.days; },
    logText: function (st) { return '泥料陈腐 ' + st.age.days + ' 天，' + st.age.place; }
  });

  /* ================= 5 炼泥 ================= */
  S.push({
    n: 5, key: 'knead', title: '踩泥 · 揉泥 · 真空练泥', short: '炼泥',
    sub: '菊花揉、羊头揉，都是为了一件事：把泥里的气泡挤出去。气泡是陶瓷最诚实的敌人。',
    scene: function (st) {
      const b = G.bubble(st);
      return photo('knead',
        chips([['残留气泡', (b * 100).toFixed(0) + '%'], ['判定', b < .2 ? '干净' : b < .35 ? '尚可' : b < .55 ? '偏多' : '危险'], ['可塑性', G.plasticity(st)]]),
        '揉泥的方向要一致，像揉面。真空练泥机把泥条里的空气抽成负压。');
    },
    panel: function (st) {
      const b = G.bubble(st);
      return ctlR('踩泥', 'knead.stomp', st.knead.stomp, 0, 60, 5, ' 分钟', '脚踩让泥整体受力，排出大孔隙。') +
        ctlR('揉泥次数', 'knead.count', st.knead.count, 0, 30, 1, ' 次', '少于 6 次，气泡基本留住了。') +
        ctlR('真空度', 'knead.vacuum', st.knead.vacuum, 0, 1, 0.05, '', '现代工作室的真空练泥机，负压 −0.09 MPa 左右。') +
        ctlR('醒泥', 'knead.rest', st.knead.rest, 0, 24, 1, ' 小时') +
        card('气泡指数', [['残留气泡', (b * 100).toFixed(0) + '%'], ['判定', b < .2 ? '干净' : b < .35 ? '尚可' : b < .55 ? '偏多' : '危险'], ['可塑性', G.plasticity(st)]], b > .35 ? 'warn' : '') +
        '<div class="tip">烧成时，坯里的气泡受热膨胀，会把釉顶起一个包；破了就是棕眼。这一步偷的懒，窑里会还回来。</div>';
    },
    commit: function (st) { return G.scoreKnead(st); },
    days: function () { return 1; },
    logText: function (st) { return '揉泥 ' + st.knead.count + ' 次，真空度 ' + Math.round(st.knead.vacuum * 100) + '%'; }
  });

  /* ================= 6 分块 ================= */
  S.push({
    n: 6, key: 'block', title: '分块 · 包泥 · 存泥', short: '分块',
    sub: '把大泥团切成一块块"馍"，包好、标日期。用的时候取一块，剩下的继续养着。',
    scene: function (st) {
      const pieces = Math.max(1, Math.floor(G.usability(st) / (st.block.size === '小' ? 3 : st.block.size === '中' ? 7 : 13)));
      return photo('block',
        chips([['切块', st.block.size + '块'], ['可分坯块', pieces + ' 块'], ['包泥', st.block.wrap], ['存入', st.block.storeDays + ' 天']]),
        '每块泥都要标日期。老泥房里的泥块，标签比泥还金贵。');
    },
    panel: function (st) {
      const pieces = Math.max(1, Math.floor(G.usability(st) / (st.block.size === '小' ? 3 : st.block.size === '中' ? 7 : 13)));
      return ctlB('切块大小', 'block.size', st.block.size, [{ v: '小', label: '小（3 kg）' }, { v: '中', label: '中（7 kg）' }, { v: '大', label: '大（13 kg）' }]) +
        ctlB('包泥', 'block.wrap', st.block.wrap, [{ v: '塑料布', label: '塑料布' }, { v: '湿布', label: '湿布' }, { v: '陶缸', label: '陶缸' }]) +
        ctlR('存放天数', 'block.storeDays', st.block.storeDays, 0, 30, 1, ' 天') +
        card('分块结果', [['可分坯块', pieces + ' 块'], ['单块重量', (st.block.size === '小' ? 3 : st.block.size === '中' ? 7 : 13) + ' kg'], ['用途', st.block.size === '小' ? '杯、盏' : st.block.size === '中' ? '碗、罐' : '瓶、花器']]) +
        '<div class="tip">塑料布包住的泥，表面不结皮；湿布包的泥会呼吸，但三五天就得补水。陶缸最传统，也最考眼力。</div>';
    },
    commit: function (st) { return G.clamp(60 + (st.block.wrap === '塑料布' ? 15 : 8) - (st.block.storeDays > 20 ? 8 : 0), 0, 100); },
    days: function (st) { return Math.min(st.block.storeDays, 30); },
    logText: function (st) { return '分块 ' + st.block.size + '，' + st.block.wrap + '包好，存 ' + st.block.storeDays + ' 天'; }
  });

  /* ================= 7 成型 ================= */
  S.push({
    n: 7, key: 'form', title: '成型 · 拉坯 / 手捏', short: '成型',
    sub: '轮盘转起来，泥在手里长高。定中、开口、提拉、收口——手稳，器才正。',
    scene: function (st) {
      return photo('form',
        chips([['定中', (st.form.center * 100).toFixed(0) + '%'], ['提拉匀度', (st.form.pull * 100).toFixed(0) + '%'], ['壁厚均匀', (G.evenness(st) * 100).toFixed(0) + '%']]),
        '拉坯机转到 60–120 r/min：太快泥会甩，太慢提不起来。');
    },
    panel: function (st) {
      const shapeOpts = DB.shapes.map(function (s) { return { v: s.id, label: s.name }; });
      let extra = '';
      if (st.form.method === 'wheel') {
        extra = '<div class="mini" id="wheelGame">' +
          '<div class="mg-head"><span id="mgPhase">定中 · 第 1 次</span><em id="mgHint">等光点靠近中线时落手</em></div>' +
          '<div class="mg-gauge"><div class="mg-band" id="mgBand"></div><div class="mg-dot" id="mgDot"></div><div class="mg-mid"></div></div>' +
          '<div class="mg-foot"><button class="primary sm" id="mgHit" type="button">落 手</button><span id="mgResult" class="mut">定中准了，拉坯才不歪。</span></div>' +
          '</div>';
      } else if (st.form.method === 'coil') {
        extra = '<div class="mini"><div class="mg-head"><span>泥条盘筑</span><em>一圈一圈往上垒，接缝要压紧</em></div>' +
          '<button class="primary sm" type="button" data-coil="1">再盘一圈（' + (st.form.coils || 0) + ' / 14）</button>' +
          '<div class="tip">盘筑的缝是未来开裂的地方：压不实，烧成必开。</div></div>';
      } else {
        extra = '<div class="mini"><div class="mg-head"><span>手捏法</span><em>拍片、捏塑、修光</em></div>' +
          '<button class="primary sm" type="button" data-pinch="1">拍打泥片（' + (st.form.pinches || 0) + ' / 10）</button>' +
          '<div class="tip">手捏法不靠轮盘，靠掌心与虎口的力，壁厚全靠手感。</div></div>';
      }
      return ctlB('成型法', 'form.method', st.form.method, [{ v: 'wheel', label: '拉坯' }, { v: 'pinch', label: '手捏' }, { v: 'coil', label: '泥条盘筑' }]) +
        ctlS('器形', 'form.shape', st.form.shape, shapeOpts, G.shape(st).note, true) +
        ctlR('高度', 'form.height', st.form.height, 0.7, 1.6, 0.05, '×') +
        ctlR('腹径', 'form.width', st.form.width, 0.7, 1.4, 0.05, '×') +
        ctlR('壁厚', 'form.wall', st.form.wall, 0.04, 0.16, 0.005, ' cm', '薄胎好看，但 0.05 cm 以下极易变形。') +
        extra +
        card('成型读数', [['定中', (st.form.center * 100).toFixed(0) + '%'], ['提拉匀度', (st.form.pull * 100).toFixed(0) + '%'], ['壁厚均匀度', (G.evenness(st) * 100).toFixed(0) + '%'], ['器形', G.shape(st).name]]);
    },
    live: function (st) {
      const el = document.getElementById('potPreview');
      if (el) el.innerHTML = UI.pot({ glazed: false, fired: false });
    },
    afterPanel: function (st) {
      const gauge = document.getElementById('mgDot');
      if (gauge) {
        let phase = 'center', tries = 0, hits = 0, shots = 0;
        let raf = null, t0 = performance.now(), pos = 50, target = 50;
        const dot = document.getElementById('mgDot');
        const band = document.getElementById('mgBand');
        const ph = document.getElementById('mgPhase');
        const hint = document.getElementById('mgHint');
        const res = document.getElementById('mgResult');
        band.style.top = '44%'; band.style.height = '12%';
        function frame(now) {
          const t = (now - t0) / 1000;
          pos = 50 + Math.sin(t * 2.1) * 42;
          if (phase === 'pull') target = 50 + Math.sin(t * 0.9) * 34;
          dot.style.top = pos + '%';
          if (phase === 'pull') band.style.top = (target - 5) + '%';
          raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
        UI.onCleanup(function () { if (raf) cancelAnimationFrame(raf); });

        document.getElementById('mgHit').addEventListener('click', function () {
          if (phase === 'center') {
            const err = Math.abs(pos - 50);
            const q = Math.max(0, 1 - err / 26);
            st.form.center = ((st.form.center * tries) + q) / (tries + 1);
            tries++;
            if (tries >= 3) {
              phase = 'pull';
              ph.textContent = '提拉 · 第 1 次';
              hint.textContent = '光点进入窄带时提拉，8 次定成败';
              band.style.height = '10%';
            } else {
              ph.textContent = '定中 · 第 ' + (tries + 1) + ' 次';
            }
            res.textContent = '定中偏移 ' + err.toFixed(0) + '，' + (err < 8 ? '很正。' : err < 16 ? '有一点偏心。' : '偏得厉害。');
          } else {
            shots++;
            const ok = Math.abs(pos - target) < 5.5;
            if (ok) hits++;
            st.form.pull = hits / 8;
            if (shots >= 8) {
              phase = 'done';
              ph.textContent = '提拉完成';
              hint.textContent = '收口、定形，交给修坯';
              res.textContent = '命中 ' + hits + ' / 8，匀度 ' + Math.round(hits / 8 * 100) + '%。';
              document.getElementById('mgHit').disabled = true;
            } else {
              ph.textContent = '提拉 · 第 ' + (shots + 1) + ' 次';
              res.textContent = (ok ? '这一下稳。' : '这一下抖了。') + ' 命中 ' + hits + ' / ' + shots;
            }
          }
          UI.updateLive();
          const el = document.getElementById('potPreview');
          if (el) el.innerHTML = UI.pot({ glazed: false, fired: false });
          UI.sound.click();
        });
      }

      document.querySelectorAll('[data-coil]').forEach(function (b) {
        b.addEventListener('click', function () {
          const now = Date.now();
          const gap = now - (st._lastCoil || now);
          st._lastCoil = now;
          st.form.coils = Math.min(14, (st.form.coils || 0) + 1);
          st.form.rhythm = G.clamp(1 - Math.abs(gap - 900) / 2200, 0, 1);
          UI.render();
          if (st.form.coils >= 14) UI.toast('盘筑完成，接缝要压一遍。');
        });
      });
      document.querySelectorAll('[data-pinch]').forEach(function (b) {
        b.addEventListener('click', function () {
          const now = Date.now();
          const gap = now - (st._lastPinch || now);
          st._lastPinch = now;
          st.form.pinches = Math.min(10, (st.form.pinches || 0) + 1);
          st.form.rhythm = G.clamp(1 - Math.abs(gap - 700) / 1800, 0, 1);
          UI.render();
        });
      });
    },
    commit: function (st) { return G.scoreForm(st); },
    days: function () { return 1; },
    logText: function (st) { return '以' + ({ wheel: '拉坯', pinch: '手捏', coil: '盘筑' }[st.form.method]) + '成' + G.shape(st).name; }
  });

  /* ================= 8 修坯 ================= */
  S.push({
    n: 8, key: 'trim', title: '修坯 · 利坯', short: '修坯',
    sub: '半干时上轮盘，刀贴着转，把多余的泥削掉。器物的"精神"，一半在修坯上。',
    scene: function (st) {
      const remain = st.form.wall * (1 - (st.trim.cut || 0.12));
      return photo('trim',
        chips([['剩余壁厚', remain.toFixed(3) + ' cm'], ['削去', ((st.trim.cut || 0.12) * 100).toFixed(0) + '%'], ['风险', (st.trim.cut || 0.12) > 0.36 ? '削穿' : remain < 0.05 ? '过薄易变形' : '正常']]),
        '利坯刀是一根弯钢条，刀口角度决定削多削少。削到听见"沙沙"声就对了。');
    },
    panel: function (st) {
      if (st.trim.cut == null) st.trim.cut = 0.12;
      const remain = st.form.wall * (1 - st.trim.cut);
      return ctlR('足墙高度', 'trim.foot', st.trim.foot, 6, 20, 1, ' mm') +
        ctlR('修坯遍数', 'trim.passes', st.trim.passes, 0, 4, 1, ' 遍') +
        ctlT('补水', 'trim.water', st.trim.water, '湿布擦一遍，刀才不跳。') +
        '<div class="ctl"><div class="ctl-top"><span class="ctl-label">按住削刀</span><span class="ctl-val">削去 ' + (st.trim.cut * 100).toFixed(0) + '%</span></div>' +
        '<button type="button" class="primary sm" id="shaveBtn">按住不放，刀口贴住器壁</button>' +
        '<div class="ctl-hint">目标：削去 15–28%，壁厚剩 0.055–0.075 cm。</div></div>' +
        card('坯体', [['原始壁厚', st.form.wall + ' cm'], ['剩余壁厚', remain.toFixed(3) + ' cm'], ['削去比例', (st.trim.cut * 100).toFixed(0) + '%'], ['风险', st.trim.cut > 0.36 ? '削穿' : remain < 0.05 ? '过薄易变形' : '正常']], st.trim.cut > 0.36 ? 'warn' : '');
    },
    live: function (st) { },
    afterPanel: function (st) {
      const btn = document.getElementById('shaveBtn');
      if (!btn) return;
      let h = null;
      function start(e) {
        e.preventDefault();
        if (h) return;
        h = setInterval(function () {
          st.trim.cut = Math.min(0.45, st.trim.cut + 0.007);
          const el = document.getElementById('potPreview');
          if (el) el.innerHTML = UI.pot({ glazed: false, fired: false });
          const lbl = btn.parentElement.querySelector('.ctl-val');
          if (lbl) lbl.textContent = '削去 ' + (st.trim.cut * 100).toFixed(0) + '%';
          const cards = document.querySelectorAll('.info-card');
          if (cards.length) {
            const rows = cards[cards.length - 1].querySelectorAll('.ic-row em');
            if (rows[1]) rows[1].textContent = (st.form.wall * (1 - st.trim.cut)).toFixed(3) + ' cm';
            if (rows[2]) rows[2].textContent = (st.trim.cut * 100).toFixed(0) + '%';
          }
        }, 90);
      }
      function end() { if (h) { clearInterval(h); h = null; } }
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointerleave', end);
      UI.onCleanup(end);
    },
    commit: function (st) {
      const remain = st.form.wall * (1 - st.trim.cut);
      let s = 90 - Math.abs(remain - 0.065) * 900;
      if (st.trim.cut > 0.36) s -= 30;
      return G.clamp(s, 0, 100);
    },
    days: function () { return 1; },
    logText: function (st) { return '利坯 ' + st.trim.passes + ' 遍，削去 ' + (st.trim.cut * 100).toFixed(0) + '%'; }
  });

  /* ================= 9 阴干 ================= */
  S.push({
    n: 9, key: 'dry', title: '阴干 · 晾坯', short: '阴干',
    sub: '坯里还有水。干得太快，表面收缩、里面不缩，就裂了。阴干是"等"，也是控制。',
    scene: function (st) {
      const risk = G.dryStress(st);
      return photo('dry',
        chips([['入房', G.dateFull(st.day)], ['出房', G.dateFull(st.day + st.dry.days)], ['开裂风险', (risk * 100).toFixed(0) + '%'], ['湿度', st.dry.humidity + '%']]),
        '晾坯房里挂着温湿度计。坯体要"阴"干，不是"晒"干。');
    },
    panel: function (st) {
      const risk = G.dryStress(st);
      return ctlB('晾坯处', 'dry.place', st.dry.place, [{ v: '晾坯房', label: '晾坯房' }, { v: '阴凉处', label: '阴凉处' }, { v: '室外', label: '室外' }]) +
        ctlR('环境湿度', 'dry.humidity', st.dry.humidity, 35, 90, 5, '%') +
        ctlB('通风', 'dry.airflow', st.dry.airflow, [{ v: '缓', label: '缓' }, { v: '中', label: '中' }, { v: '强', label: '强' }]) +
        ctlR('晾坯天数', 'dry.days', st.dry.days, 3, 60, 1, ' 天', '薄胎 7–10 天，厚胎 20 天以上。') +
        card('干燥判定', [['入房日期', G.dateFull(st.day)], ['出房日期', G.dateFull(st.day + st.dry.days)], ['残余水分', Math.max(0, 100 - st.dry.days / 20 * 100).toFixed(0) + '%'], ['开裂风险', (risk * 100).toFixed(0) + '%'], ['判定', risk > .7 ? '高，很可能裂' : risk > .45 ? '偏高' : '安全']], risk > .5 ? 'warn' : '') +
        '<div class="tip">南方梅雨天，坯在房里放一个月也不干；北方冬天暖气房，一夜就裂。所以老窑口都有"晾坯房"这一间屋子。</div>';
    },
    commit: function (st) { return G.scoreDry(st); },
    days: function (st) { return st.dry.days; },
    logText: function (st) { return '阴干 ' + st.dry.days + ' 天，' + G.dateFull(st.day); }
  });

  /* ================= 10 装饰 ================= */
  S.push({
    n: 10, key: 'decor', title: '装饰 · 刻花彩绘', short: '装饰',
    sub: '素坯之上，或刻或画，或贴塑镂空。纹饰是器物的第二张脸，刀工与料色都要交代清楚。',
    scene: function (st) {
      const t = G.decorTech(st), p = G.decorPattern(st);
      return photo('carve',
        chips([['技法', t.name], ['纹样', p.name], ['装饰质量', G.decorQuality(st) + ' 分']]),
        '刻划在半干坯上，彩绘在生坯上；镂空与贴塑最考接缝，釉上彩要二次烤烧。');
    },
    panel: function (st) {
      const t = G.decorTech(st), p = G.decorPattern(st), pal = G.palette(st);
      const colorTechs = ['xiaocai', 'shangcai', 'miaojin'];
      const patTechs = ['kehua', 'huahua', 'yinhua', 'tihua', 'xiaocai', 'shangcai', 'miaojin'];
      const needSecond = ['shangcai', 'miaojin'].indexOf(st.decor.tech) > -1 || G.glaze(st).secondFire;
      return ctlS('装饰技法', 'decor.tech', st.decor.tech, DB.decorTechs.map(function (x) { return { v: x.id, label: x.name, group: x.stage === '—' ? '素面' : x.stage }; }), t.need, true) +
        (patTechs.indexOf(st.decor.tech) > -1 ? ctlS('纹样', 'decor.pattern', st.decor.pattern, DB.decorPatterns.map(function (x) { return { v: x.id, label: x.name }; }), p.note, true) : '') +
        (colorTechs.indexOf(st.decor.tech) > -1 ? ctlS('彩料', 'decor.color', st.decor.color, DB.palette.map(function (x) { return { v: x.id, label: x.name }; }), pal.note, true) : '') +
        (['kehua', 'huahua', 'yinhua', 'tihua', 'tiezhu'].indexOf(st.decor.tech) > -1 ? ctlR('刻纹 / 堆塑深度', 'decor.depth', st.decor.depth, 0.1, 1, 0.05, '', '太深伤胎易裂，太浅纹样不显。') : '') +
        ctlR('线条规整度', 'decor.line', st.decor.line, 0, 1, 0.05, '', '手腕稳不稳，烧成后一目了然。') +
        (needSecond ? ctlT('二次烤烧（低温彩炉）', 'decor.secondFire', st.decor.secondFire, '釉上彩 / 描金必须二次烤烧固定，否则彩料一摸就掉。') : '') +
        card('装饰档案', [['施加工序', t.stage], ['纹样', patTechs.indexOf(st.decor.tech) > -1 ? p.name : '—'], ['彩料', colorTechs.indexOf(st.decor.tech) > -1 ? pal.name : '—'], ['装饰质量', G.decorQuality(st) + ' 分']]) +
        '<div class="tip">' + esc(t.note) + '</div>';
    },
    live: function (st) {
      const el = document.getElementById('potPreview');
      if (el) el.innerHTML = UI.pot({ glazed: false, fired: false });
    },
    commit: function (st) { return G.scoreDecor(st); },
    days: function () { return 1; },
    logText: function (st) { return G.decorTech(st).name + ' · ' + G.decorPattern(st).name; }
  });

  /* ================= 11 施釉 ================= */
  S.push({
    n: 11, key: 'glaze', title: '配釉 · 施釉', short: '施釉',
    sub: '釉是石与灰磨成的浆。浸、荡、吹、刷，一层层挂上去，厚薄差一点，颜色就差一截。',
    scene: function (st) {
      const g = G.glaze(st);
      return photo('glaze',
        chips([['釉种', g.name], ['烧成窗口', g.firing.tmin + '–' + g.firing.tmax + '℃'], ['气氛', g.heat === 'oxidation' ? '氧化' : g.heat === 'reduction-strong' ? '强还原' : '还原']]),
        '浸釉：一手持足，一手扶口，垂直入釉，停两秒，匀速提起。');
    },
    panel: function (st) {
      const g = G.glaze(st);
      const opts = DB.glazes.map(function (x) { return { v: x.id, label: x.name, group: x.cls === 'modern' ? '现代科技釉' : '传统名釉' }; });
      const recipe = '<div class="recipe"><div class="rc-h">釉料 · 来处 · 加工</div>' + g.recipe.map(function (r) {
        return '<div class="rc-row"><b>' + esc(r.name) + '</b><span>' + esc(r.origin) + '</span><em>' + esc(r.process) + '</em></div>';
      }).join('') + '</div>';
      return ctlS('釉种', 'glaze.id', st.glaze.id, opts, DB.glazes.length + ' 种釉，从汝窑天青到结晶釉。', true) +
        ctlB('施釉法', 'glaze.method', st.glaze.method, [{ v: '浸釉', label: '浸釉' }, { v: '荡釉', label: '荡釉' }, { v: '吹釉', label: '吹釉' }, { v: '刷釉', label: '刷釉' }]) +
        ctlR('施釉层数', 'glaze.coats', st.glaze.coats, 1, 3, 1, ' 层') +
        ctlR('釉层厚度', 'glaze.thickness', st.glaze.thickness, 0.1, 1.2, 0.02, ' mm', '青瓷厚釉 1.2 mm，白瓷 0.3 mm。') +
        ctlR('釉浆浓度', 'glaze.slurry', st.glaze.slurry, 4, 16, 0.5, ' °Bé', '波美度 8–12 最稳。') +
        ctlR('釉后晾干', 'glaze.dryHours', st.glaze.dryHours == null ? 12 : st.glaze.dryHours, 1, 72, 1, ' 小时', '釉还湿着入窑，水汽会把釉顶出针孔。') +
        card('釉种档案', [['年代', g.era], ['产地', g.place], ['烧成', g.firing.tmin + '–' + g.firing.tmax + '℃'], ['气氛', g.heat === 'oxidation' ? '氧化' : g.heat === 'reduction-strong' ? '强还原' : '还原'], ['难度', '★'.repeat(Math.min(6, g.difficulty))]]) +
        (g.secondFire ? '<div class="warnbox">此釉需二次低温烤花，装饰步记得勾选"二次烤烧"。</div>' : '') +
        '<div class="tip">' + esc(g.note) + '</div>' + recipe;
    },
    commit: function (st) { return G.scoreGlaze(st); },
    days: function () { return 1; },
    logText: function (st) { return '施' + G.glaze(st).name + '，' + st.glaze.method + ' ' + st.glaze.coats + ' 层'; }
  });

  /* ================= 12 装窑 ================= */
  S.push({
    n: 12, key: 'kiln', title: '装匣 · 入窑', short: '装窑',
    sub: '一件器一个匣钵，垫饼撒粉，摆正、留缝。窑位不同，火候差几十度。',
    scene: function (st) {
      const k = G.kiln(st);
      return photo('kiln',
        chips([['窑炉', k.name], ['燃料', k.fuel], ['上限', k.tmax + '℃'], ['窑位', k.pos[st.kiln.position].split(' · ')[0]]]),
        '窑位：近火处最猛，中段最匀，窑尾最弱。同一窑，不同命。');
    },
    panel: function (st) {
      const k = G.kiln(st);
      const posOpts = k.pos.map(function (p, i) { return { v: i, label: p }; });
      return ctlS('窑炉', 'kiln.id', st.kiln.id, DB.kilns.map(function (x) { return { v: x.id, label: x.name + ' · ' + x.fuel }; }), k.note, true) +
        ctlS('窑位', 'kiln.position', st.kiln.position, posOpts, '近火位出彩，也最容易过火。') +
        ctlT('装匣钵', 'kiln.saggar', st.kiln.saggar, '隔火隔灰，薄胎必装。') +
        ctlB('垫具', 'kiln.settle', st.kiln.settle, [{ v: '垫饼', label: '垫饼' }, { v: '支钉', label: '支钉' }, { v: '撒石英粉', label: '石英粉' }]) +
        card('窑炉参数', [['燃料', k.fuel], ['控温能力', '★'.repeat(k.control) + '☆'.repeat(5 - k.control)], ['温度均匀度', '★'.repeat(Math.round(k.evenness))], ['气氛', k.atm], ['容量', k.capacity], ['温度偏差', '±' + ((6 - k.control) * 9 + (5 - k.evenness) * 6) + '℃']]);
    },
    commit: function (st) {
      let s = 60 + G.kiln(st).control * 5;
      if (!st.kiln.saggar) s -= 12;
      if (st.form.wall < 0.06 && !st.kiln.saggar) s -= 15;
      return G.clamp(s, 0, 100);
    },
    days: function () { return 1; },
    logText: function (st) { return '装入' + G.kiln(st).name + '，' + G.kiln(st).pos[st.kiln.position]; }
  });

  /* ================= 13 烧成 ================= */
  function fireWarnings(st) {
    const g = G.glaze(st), k = G.kiln(st), segs = st.fire.segs || [];
    const w = [];
    const peak = segs.reduce(function (m, s) { return Math.max(m, s.to); }, 0);
    const first = segs[0] || { rate: 0 };
    const red = segs.filter(function (s) { return s.atm === 'red'; })[0];
    if (peak > k.tmax) w.push('目标温度超过' + k.name + '上限 ' + k.tmax + '℃，窑体与匣钵都受不了。');
    if (first.rate > 90) w.push('前段升温 ' + first.rate + '℃/h 偏快，600℃ 以前最易炸坯。');
    if (peak < g.firing.tmin) w.push('目标温度低于' + g.name + '最低烧成温度 ' + g.firing.tmin + '℃。');
    if (peak > g.firing.tmax) w.push('目标温度高于' + g.name + '上限 ' + g.firing.tmax + '℃，釉会流、色会跑。');
    if (g.heat !== 'oxidation' && !red) w.push(g.name + '需要还原气氛，曲线里没有还原段。');
    if (red && red.to < 900) w.push('还原开始得太早（' + red.to + '℃），容易烟熏。');
    if (k.id === 'electric' && red) w.push('电窑无法真正还原，需要放还原盒（碳化硅匣 + 木炭）。');
    if (k.id === 'raku' && peak > 1100) w.push('乐烧桶窑一般只到 1000℃ 左右，过高会烧塌。');
    return w;
  }

  S.push({
    n: 13, key: 'fire', title: '烧成 · 看火', short: '烧成',
    sub: '把火交给曲线。升温、保温、气氛、冷却——每一步都由你定，窑只负责执行。',
    scene: function (st) {
      const peak = (st.fire.segs || []).reduce(function (m, s) { return Math.max(m, s.to); }, 0);
      return photo('fire',
        '<div class="chart-box"><div class="chart-h">升温曲线 · 目标 ' + peak + '℃</div>' + UI.curveSvg(st.fire.segs, 420, 180) + '</div>' +
        chips([['峰值', peak + '℃'], ['窑炉', G.kiln(st).name], ['二次烤烧', G.decorNeedsSecondFire(st) ? '需要' : '不需要']]),
        '火色：暗红 600℃，橘黄 900℃，亮黄 1100℃，白炽 1300℃。老师傅看火色就能报温度。');
    },
    panel: function (st) {
      const g = G.glaze(st), k = G.kiln(st);
      const presets = Object.keys(TY.CURVES).map(function (key) {
        return '<button type="button" class="seg-btn' + (st.fire.preset === key ? ' on' : '') + '" data-preset="' + key + '">' + TY.CURVES[key].name + '</button>';
      }).join('');
      const rows = (st.fire.segs || []).map(function (s, i) {
        return '<div class="seg-row"><b>第' + (i + 1) + '段</b>' +
          '<label>到<input type="number" data-path="fire.segs.' + i + '.to" value="' + s.to + '" step="10" min="100" max="1450">℃</label>' +
          '<label>速率<input type="number" data-path="fire.segs.' + i + '.rate" value="' + s.rate + '" step="5" min="-200" max="300">℃/h</label>' +
          '<label>保温<input type="number" data-path="fire.segs.' + i + '.hold" value="' + s.hold + '" step="5" min="0" max="180">min</label>' +
          '<label>气氛<select data-path="fire.segs.' + i + '.atm"><option value="ox"' + (s.atm === 'ox' ? ' selected' : '') + '>氧化</option><option value="red"' + (s.atm === 'red' ? ' selected' : '') + '>还原</option></select></label></div>';
      }).join('');
      const warns = fireWarnings(st);
      const totalHours = (function () { let t = 0, prev = 20; (st.fire.segs || []).forEach(function (s) { t += (s.rate ? Math.abs((s.to - prev) / s.rate) : 0) + s.hold / 60; prev = s.to; }); return t.toFixed(1); })();
      return '<div class="presets">' + presets + '</div>' +
        '<div class="seg-list">' + rows + '</div>' +
        ctlR('冷却速度', 'fire.cooling', st.fire.cooling, 20, 200, 10, ' ℃/h', '急冷开片密，慢冷釉面稳。') +
        '<div class="ctl"><button type="button" class="primary" id="igniteBtn">点火 · 预演升温</div><div id="igniteTrack"></div></div>' +
        (warns.length ? '<div class="warnbox">' + warns.map(function (w) { return '<div>· ' + w + '</div>'; }).join('') + '</div>' : '<div class="okbox">曲线看起来是通的：温度、气氛、冷却都落在' + g.name + '的窗口里。</div>') +
        card('预期', [['窑炉', k.name], ['釉种', g.name], ['温度窗口', g.firing.tmin + '–' + g.firing.tmax + '℃'], ['峰值', (st.fire.segs || []).reduce(function (m, s) { return Math.max(m, s.to); }, 0) + '℃'], ['预计耗时', totalHours + ' h']]);
    },
    afterPanel: function (st) {
      document.querySelectorAll('[data-preset]').forEach(function (b) {
        b.addEventListener('click', function () {
          const key = b.dataset.preset;
          st.fire.preset = key;
          st.fire.segs = TY.CURVES[key].segs.map(function (s) { return Object.assign({}, s); });
          UI.render();
        });
      });
      const ig = document.getElementById('igniteBtn');
      if (ig) {
        ig.addEventListener('click', function () {
          const peak = (st.fire.segs || []).reduce(function (m, s) { return Math.max(m, s.to); }, 0);
          UI.sound.fire();
          const track = document.getElementById('igniteTrack');
          let t = 0;
          const timer = setInterval(function () {
            t += 4;
            const temp = Math.min(peak, t * peak / 100);
            track.innerHTML = '<div class="ignite-bar"><div class="ignite-fill" style="width:' + t + '%"></div></div><div class="mut">窑温 ' + Math.round(temp) + '℃ · ' + (temp < 600 ? '排湿' : temp < 1000 ? '氧化' : '还原/高火') + '</div>';
            if (t >= 100) {
              clearInterval(timer);
              track.innerHTML = '<div class="mut">烧成结束，等窑冷。下一步：开窑。</div>';
            }
          }, 30);
          UI.onCleanup(function () { clearInterval(timer); });
        });
      }
    },
    commit: function (st) {
      st.result = G.evaluate(st);
      st.opened = false;
      return st.result.fire.score;
    },
    days: function (st) {
      let t = 0, prev = 20;
      (st.fire.segs || []).forEach(function (s) { t += (s.rate ? Math.abs((s.to - prev) / s.rate) : 0) + s.hold / 60; prev = s.to; });
      if (G.decorNeedsSecondFire(st)) t += 6; // 二次低温烤花
      return Math.max(1, Math.round(t / 24));
    },
    logText: function (st) { return '一窑烧完，窑温 ' + (st.result ? st.result.fire.peakActual : '—') + '℃'; }
  });

  /* ================= 14 开窑 ================= */
  S.push({
    n: 14, key: 'open', title: '开窑 · 出匣', short: '开窑',
    sub: '窑门拉开的一刻，所有参数都变成事实。釉面可能"叮"的一声，那是开片在走。',
    scene: function (st) {
      const r = st.result;
      if (!st.opened) {
        return photo('open',
          chips([['状态', '窑门未开'], ['窑温', '等待降温至 80℃ 以下']]),
          '窑门还烫手。等降到 80℃ 以下再开，急冷会让釉面炸开。');
      }
      return photo('open',
        '<div class="stage-pot" id="potPreview">' + potVisual(st, {
          glazed: true, fired: true, defects: (r ? r.defects : []),
          seed: st.seed + 31
        }) + '</div>' +
        chips([['品级', r ? r.grade : '—'], ['总分', r ? r.total + ' 分' : '—'], ['窑变', r && r.special ? r.special : '无']]),
        '出匣时要双手托底，不能捏口沿——刚出窑的釉面还很脆。');
    },
    panel: function (st) {
      const r = st.result || G.evaluate(st);
      if (!st.opened) {
        return '<div class="tip">窑已经冷到可以开门的温度。拉开门之前，先想一件事：你设的每一条曲线，现在都要兑现了。</div>' +
          '<button type="button" class="primary big" id="openBtn">拉开窑门</button>';
      }
      return card('出窑速记', [['品级', r.grade], ['总分', r.total + ' / 100'], ['实际峰值', r.fire.peakActual + '℃'], ['还原起点', (r.fire.reductionStart || '—') + '℃']]) +
        (r.defects.length ? card('缺陷', r.defects.map(function (id) { const d = DB.defects.filter(function (x) { return x.id === id; })[0]; return [d ? d.name : id, '见品评']; }), 'warn') : '<div class="okbox">釉面干净，没有明显缺陷。</div>') +
        '<div class="tip">' + (r.special ? '这一窑出了' + r.special + '。' : '开片声、釉光、器形，都要在自然光下看才准。') + '</div>';
    },
    afterPanel: function (st) {
      const b = document.getElementById('openBtn');
      if (b) {
        b.addEventListener('click', function () {
          st.opened = true;
          UI.sound.ting(8);
          UI.render();
          setTimeout(function () { UI.sound.ting(5); }, 700);
        });
      }
    },
    commit: function () { return 100; },
    days: function () { return 1; },
    logText: function (st) { return '开窑，得' + (st.result ? st.result.grade : '—'); }
  });

  /* ================= 15 品评 ================= */
  S.push({
    n: 15, key: 'eval', title: '品评 · 定价', short: '品评',
    sub: '一件器物的分数，是七道工序的总账。看得见的是釉色，看不见的是泥、手、火。',
    scene: function (st) {
      const r = st.result || G.evaluate(st);
      return photo('eval',
        '<div class="stage-pot" id="potPreview">' + potVisual(st, { glazed: true, fired: true, defects: r.defects, seed: st.seed + 31 }) + '</div>' +
        chips([['品级', esc(r.grade)], ['总分', r.total + ' / 100'], ['器形', esc(G.shape(st).name)], ['釉', esc(G.glaze(st).name)]]),
        '看器：先看形，再看釉，再看底。这三眼过了，才算一件东西。');
    },
    panel: function (st) {
      const r = st.result || G.evaluate(st);
      const det = r.detail || {};
      const names = { clay: '泥料', knead: '练泥', form: '成型', dry: '阴干', decor: '装饰', glaze: '施釉', fire: '烧成' };
      const rows = Object.keys(names).map(function (k) {
        return [names[k], Math.round(det[k] || 0) + ' 分'];
      });
      return card('七项评分', rows) +
        (r.defects.length ? card('缺陷与成因', r.defects.map(function (id) {
          const d = DB.defects.filter(function (x) { return x.id === id; })[0];
          return [d ? d.name : id, d ? d.cause : ''];
        }), 'warn') : '<div class="okbox">无缺陷。</div>') +
        card('这一窑的来路', [
          ['泥料', G.clay(st).name],
          ['矿层', G.layer(st).name],
          ['陈腐', st.age.days + ' 天'],
          ['装饰', G.decorTech(st).name + ' · ' + G.decorPattern(st).name],
          ['窑 / 窑位', G.kiln(st).name + ' · ' + G.kiln(st).pos[st.kiln.position].split(' · ')[0]],
          ['实际峰值', (r.fire.peakActual || '—') + '℃'],
          ['缺陷', r.defects.length + ' 项']
        ]) +
        (r.notes.length ? '<div class="notes">' + r.notes.map(function (n) { return '<p>· ' + esc(n) + '</p>'; }).join('') + '</div>' : '') +
        (r.events.length ? '<div class="events">' + r.events.map(function (n) { return '<p>◆ ' + esc(n) + '</p>'; }).join('') + '</div>' : '') +
        '<div class="tip">同样是"青"，梅子青要 1290℃ 强还原，影青只需 1250℃。温度差 40℃，就是两个朝代的距离。</div>';
    },
    commit: function (st) { return st.result ? st.result.total : 0; },
    days: function () { return 1; },
    logText: function (st) { return '品评：' + (st.result ? st.result.grade + ' ' + st.result.total + ' 分' : '—'); }
  });

  /* ================= 16 陈列 ================= */
  const ROOMS = [
    { id: 'study', name: '书房', note: '一张旧木案，一扇朝北的窗，光从侧面来。' },
    { id: 'tea', name: '茶室', note: '矮几、蒲团、炭炉。器物在这里是要用的。' },
    { id: 'shelf', name: '展架', note: '一排博古架，最好的器放中间。' },
    { id: 'store', name: '库房', note: '木箱与棉纸，避光、避潮。' }
  ];

  function galleryThumb(p) {
    return '<img class="shelf-mini-img" src="' + UI.potPhoto(p.glazeId, p.clayId, p.shape) + '" alt="">';
  }

  S.push({
    n: 16, key: 'display', title: '归位 · 陈列', short: '陈列',
    sub: '器物做完，要有地方放。书房、茶室、博古架，或者收进库房等一个合适的日子。',
    scene: function (st) {
      const room = ROOMS.filter(function (r) { return r.id === st.displayRoom; })[0] || ROOMS[0];
      return photo('home',
        '<div class="stage-pot">' + potVisual(st, { glazed: true, fired: true, defects: (st.result ? st.result.defects : []), seed: st.seed + 31 }) + '</div>' +
        chips([['陈列处', esc(room.name)], ['藏品', UI.collection().length + ' 件'], ['保存', st.displayRoom === 'store' ? '棉纸包裹' : '避直射光']]),
        '器物离开窑之后，才真正开始它的日子。');
    },
    panel: function (st) {
      if (!st.displayRoom) st.displayRoom = 'study';
      const r = st.result || G.evaluate(st);
      return ctlB('陈列处', 'displayRoom', st.displayRoom, ROOMS.map(function (x) { return { v: x.id, label: x.name }; })) +
        card('入库信息', [['器物', G.shape(st).name], ['釉', G.glaze(st).name], ['装饰', G.decorTech(st).name], ['品级', r.grade], ['烧成日', G.dateFull(st.day)], ['保存建议', st.displayRoom === 'store' ? '棉纸包裹，避免叠放' : '避直射光、湿度 40–60%']]) +
        '<div class="tip">薄胎器怕磕，取放要托底；开片器不要用热水急冲，否则裂会走。' +
        (st.displayRoom === 'store' ? '库房是器物的"待客室"，不是冷宫。' : '') + '</div>' +
        '<button type="button" class="ghost wide" id="galleryBtn">看我的作品集（' + UI.collection().length + '）</button>';
    },
    afterPanel: function (st) {
      const b = document.getElementById('galleryBtn');
      if (b) b.addEventListener('click', function () { openGallery(); });
    },
    commit: function (st) {
      const r = st.result || G.evaluate(st);
      if (st.savedPiece) return st.savedPiece.score;
      const piece = {
        id: 'p' + Date.now(),
        name: G.shape(st).name,
        shape: st.form.shape,
        clayId: st.clay.sourceId,
        glazeId: st.glaze.id,
        glazeName: G.glaze(st).name,
        decorTech: st.decor.tech,
        decorPattern: st.decor.pattern,
        grade: r.grade,
        score: r.total,
        defects: r.defects,
        seed: st.seed + 31,
        date: G.dateFull(st.day),
        room: st.displayRoom || 'study'
      };
      UI.addToCollection(piece);
      st.savedPiece = piece;
      return r.total;
    },
    nextLabel: '归入家园',
    logText: function (st) { return '器物归入' + (ROOMS.filter(function (r) { return r.id === st.displayRoom; })[0] || ROOMS[0]).name; }
  });

  function openGallery() {
    const list = UI.collection();
    if (!list.length) { UI.modal('作品集', '<p class="mut">还没有入库的器物。</p>'); return; }
    const html = '<div class="gallery">' + list.map(function (p) {
      return '<div class="gal-item"><div class="gal-pot">' + galleryThumb(p) + '</div>' +
        '<div class="gal-meta"><b>' + esc(p.name) + '</b><span>' + esc(p.glazeName) + '</span><em>' + esc(p.grade) + ' · ' + p.score + ' 分 · ' + esc(p.date) + '</em></div></div>';
    }).join('') + '</div>';
    UI.modal('作品集', html);
  }
  TY.openGallery = openGallery;

  /* 完成时收尾 */
  TY.UI.finishPiece = function () {
    const st = TY.UI.current();
    const p = st.savedPiece;
    const r = st.result;
    UI.modal('这一窑完了', '<p>' + (p ? '《' + p.name + '》已归入' + ({ study: '书房', tea: '茶室', shelf: '展架', store: '库房' }[p.room] || '书房') + '。' : '') + '</p>' +
      '<p class="mut">' + (r ? '品级 ' + r.grade + '，总分 ' + r.total + '。' : '') + '</p>' +
      '<div class="modal-actions"><button class="ghost" onclick="TY.openGallery()">看作品集</button><button class="primary" onclick="TY.UI.restart()">再开一窑</button></div>');
  };
})();
