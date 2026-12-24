/* 陶艺工坊 · 工艺状态与判定引擎
   所有指标都是"模拟值"，用于呈现工艺因果，不作为真实配方依据。 */
(function () {
  const DB = TY.DB;

  function rng(seed) {
    let s = (seed | 0) || 20261126;
    return function () {
      s = (s * 1664525 + 1013904223) & 0x7fffffff;
      return s / 0x7fffffff;
    };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function round(v, n) { const p = Math.pow(10, n || 0); return Math.round(v * p) / p; }

  const START = new Date(2026, 10, 26); // 2026-11-26
  function dateStr(offset) {
    const d = new Date(START.getTime() + offset * 86400000);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function dateFull(offset) {
    const d = new Date(START.getTime() + offset * 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  const Game = {
    dateStr: dateStr,
    dateFull: dateFull,
    clamp: clamp,
    rng: rng,

    newState: function () {
      return {
        seed: 20261126,
        day: 0,
        step: 1,
        clay: { sourceId: 'gaoling', layerId: 'l3', amount: 20, weather: '晴', tool: '镐' },
        binary: { enabled: true, gaoling: 40 }, // 高岭 : 瓷石 配比（高岭占比）
        refine: { soak: 2, mesh: 100, ironMethod: '磁选', stir: 30 },
        settle: { hours: 24, pressure: 2 },
        age: { days: 30, place: '阴凉窖' },
        knead: { stomp: 25, count: 12, vacuum: 0.7, rest: 12 },
        block: { size: '中', wrap: '塑料布', storeDays: 5 },
        form: { method: 'wheel', shape: 'guan', height: 1, width: 1, wall: 0.09, center: 0.6, pull: 0.55, rhythm: 0.5, coils: 12 },
        trim: { foot: 12, passes: 2, water: true },
        dry: { place: '晾坯房', humidity: 60, airflow: '缓', days: 14 },
        decor: { tech: 'none', pattern: 'chanzhilian', depth: 0.5, line: 0.5, color: 'blue', secondFire: false },
        glaze: { id: 'qingbai', method: '浸釉', coats: 1, thickness: 0.35, slurry: 10, dryHours: 12 },
        kiln: { id: 'gas', position: 1, saggar: true, settle: '垫饼' },
        fire: { preset: 'slow-reduce', segs: TY.CURVES['slow-reduce'].segs.map(function (s) { return Object.assign({}, s); }), cooling: 60 },
        result: null,
        log: [],
        scores: {}
      };
    },

    clay: function (st) { return DB.clays.filter(function (c) { return c.id === st.clay.sourceId; })[0] || DB.clays[0]; },
    layer: function (st) {
      const c = Game.clay(st);
      return c.layers.filter(function (l) { return l.id === st.clay.layerId; })[0] || c.layers[2];
    },
    glaze: function (st) { return DB.glazes.filter(function (g) { return g.id === st.glaze.id; })[0] || DB.glazes[0]; },
    kiln: function (st) { return DB.kilns.filter(function (k) { return k.id === st.kiln.id; })[0] || DB.kilns[4]; },
    shape: function (st) { return DB.shapes.filter(function (s) { return s.id === st.form.shape; })[0] || DB.shapes[1]; },
    decorTech: function (st) { return DB.decorTechs.filter(function (x) { return x.id === st.decor.tech; })[0] || DB.decorTechs[0]; },
    decorPattern: function (st) { return DB.decorPatterns.filter(function (x) { return x.id === st.decor.pattern; })[0] || DB.decorPatterns[0]; },
    palette: function (st) { return DB.palette.filter(function (x) { return x.id === st.decor.color; })[0] || DB.palette[0]; },

    decorNeedsSecondFire: function (st) {
      const g = Game.glaze(st);
      return ['shangcai', 'miaojin'].indexOf(st.decor.tech) > -1 || !!g.secondFire;
    },

    decorQuality: function (st) {
      const d = st.decor;
      if (!d || d.tech === 'none') return 88;
      let s = 58;
      const depth = d.depth == null ? 0.5 : d.depth;
      const line = d.line == null ? 0.5 : d.line;
      // 刀工/线条规整度
      s += line * 22;
      // 刻剔类：深度落在 0.35–0.75 最佳
      if (['kehua', 'huahua', 'yinhua', 'tihua'].indexOf(d.tech) > -1) {
        s += 14 - Math.abs(depth - 0.55) * 26;
        if (depth > 0.85) s -= 18;
        if (depth < 0.22) s -= 12;
      }
      // 贴塑：靠成型匀度
      if (d.tech === 'tiezhu') s += (Game.evenness(st) - 0.5) * 30;
      // 镂空：壁厚与干燥要够
      if (d.tech === 'loukong') {
        s -= 12;
        if (st.form.wall < 0.065) s -= 18;
        if (st.dry.days < 12) s -= 10;
      }
      // 釉下彩：料色与透明釉相配
      if (d.tech === 'xiaocai') {
        const g = Game.glaze(st);
        if (g.texture === 'none' || g.texture === 'crackle' || g.texture === 'crackle-fine' || g.texture === 'crackle-two') s += 10;
        else s -= 10;
      }
      // 釉上彩 / 描金：必须二次烤烧
      if (d.tech === 'shangcai' || d.tech === 'miaojin') {
        if (!d.secondFire) s -= 30;
        else s += 10;
      }
      // 绞胎：练泥干净才出纹
      if (d.tech === 'jiaotai') s += (1 - Game.bubble(st)) * 16;
      return round(clamp(s, 0, 100), 0);
    },

    /* ---------- 派生指标 ---------- */
    usability: function (st) {
      const l = Game.layer(st);
      return st.clay.amount * l.yield;
    },

    moisture: function (st) {
      // 压滤后泥板含水率：压力越大、时间越长，越干
      let m = 30 - st.settle.pressure * 3.2 - Math.min(st.settle.hours, 72) * 0.08;
      m = clamp(m, 14, 30);
      return round(m, 1);
    },

    plasticity: function (st) {
      const c = Game.clay(st);
      let p = c.plasticity;
      // 陈腐：30–90 天提升明显，过久反而微降
      const d = st.age.days;
      p += d < 30 ? d * 0.35 : (d <= 90 ? 10.5 + (d - 30) * 0.12 : 18 - (d - 90) * 0.05);
      // 目数越细，可塑性略升，但过细易开裂
      p += (st.refine.mesh - 100) * 0.12;
      // 高岭配比越高，可塑性越低
      if (st.binary.enabled) p -= (st.binary.gaoling - 40) * 0.18;
      // 含水率过低，塑性下降
      const m = Game.moisture(st);
      if (m < 18) p -= (18 - m) * 3.2;
      return round(clamp(p, 5, 96), 0);
    },

    iron: function (st) {
      const c = Game.clay(st);
      let fe = c.iron;
      const eff = st.refine.ironMethod === '磁选' ? 0.32 : st.refine.ironMethod === '淘洗' ? 0.18 : 0.05;
      fe = fe * (1 - eff);
      // 混入杂质
      const l = Game.layer(st);
      fe += l.imp * 0.9;
      return round(fe, 2);
    },

    bubble: function (st) {
      // 0–1，越高越糟
      let b = 1.0;
      b -= st.knead.count * 0.040;          // 揉泥次数
      b -= st.knead.stomp * 0.0025;          // 踩泥
      b -= st.knead.vacuum * 0.28;          // 真空练泥
      b -= Math.min(st.age.days, 90) * 0.002;
      b += (Game.moisture(st) - 20) * 0.02;
      b += (st.knead.count < 6 ? 0.22 : 0);
      if (st.binary.enabled && st.binary.gaoling > 60) b += 0.06;
      return round(clamp(b, 0, 1), 2);
    },

    evenness: function (st) {
      // 0–1，越高越匀
      let e = 0.06;
      e += st.form.center * 0.34;
      e += st.form.pull * 0.40;
      e += st.trim.passes * 0.04;
      if (st.form.method === 'wheel') e += 0.03;
      if (st.form.method === 'pinch') e += st.form.rhythm * 0.22 - 0.02;
      if (st.form.method === 'coil') e += (st.form.coils >= 8 ? 0.1 : 0.02);
      // 壁越薄越难匀
      e -= Math.max(0, 0.09 - st.form.wall) * 2.2;
      // 泥料塑性不足
      e -= Math.max(0, 55 - Game.plasticity(st)) * 0.004;
      return round(clamp(e, 0, 1), 2);
    },

    dryStress: function (st) {
      // 0–1，越高越易裂
      let s = 0.30;
      s += (st.dry.humidity < 55 ? (55 - st.dry.humidity) * 0.012 : (st.dry.humidity - 70) * 0.006);
      s += (st.dry.airflow === '强' ? 0.24 : st.dry.airflow === '缓' ? 0.06 : 0.14);
      s += (Game.moisture(st) - 18) * 0.022;
      s += (st.form.wall > 0.10 ? (st.form.wall - 0.10) * 2.2 : 0);
      s -= Math.min(st.dry.days, 30) * 0.013;
      s -= (Game.plasticity(st) > 60 ? 0.06 : 0);
      return round(clamp(s, 0, 1), 2);
    },

    glazeUniform: function (st) {
      let u = 0.30;
      u += st.glaze.coats >= 2 ? 0.16 : 0.06;
      u += (st.glaze.method === '吹釉' ? 0.26 : st.glaze.method === '浸釉' ? 0.22 : st.glaze.method === '荡釉' ? 0.14 : 0.10);
      u += (st.glaze.slurry >= 8 && st.glaze.slurry <= 13 ? 0.14 : -0.08);
      u -= Math.abs(st.glaze.thickness - 0.5) * 0.5;
      u += (Game.evenness(st) - 0.4) * 0.3;
      return round(clamp(u, 0, 1), 2);
    },

    /* ---------- 烧成模拟 ---------- */
    fire: function (st) {
      const g = Game.glaze(st);
      const k = Game.kiln(st);
      const R = rng(st.seed + 77 + st.day);
      const segs = st.fire.segs || [];
      const defects = [];
      const events = [];
      const notes = [];
      let sScore = 94;

      const peakSet = segs.reduce(function (m, s) { return Math.max(m, s.to); }, 0);
      const dev = (6 - k.control) * 9 + (5 - k.evenness) * 6; // 窑的控制精度
      const actualPeak = Math.round(peakSet + (R() - 0.5) * dev);

      // 1) 前段升温速率（至 600℃）
      let preRate = 0, preAtmRed = false, redStart = null;
      let tPrev = 20;
      segs.forEach(function (s) {
        if (s.rate > 0 && s.to > tPrev) {
          if (tPrev < 600 && preRate < s.rate) preRate = s.rate;
        }
        if (s.atm === 'red' && redStart === null) redStart = s.to;
        tPrev = s.to;
      });

      // 2) 干燥风险 → 炸坯
      const crackRisk = clamp(Game.dryStress(st) * 0.7 + Math.max(0, (preRate - 70) / 130) * 0.6 + (st.form.wall * 1.4) + (st.glaze.dryHours < 6 ? 0.20 : 0), 0, 1.4);
      if (R() < crackRisk - 0.25) {
        defects.push('crack');
        notes.push('入窑前段升温偏快，坯体残余水分急速汽化，器身炸裂。');
        sScore -= 45;
      }

      // 3) 还原时机
      if (redStart !== null && redStart < 900) {
        defects.push('smoke');
        notes.push('还原始于 ' + redStart + '℃，碳素在釉面沉积，出现烟熏灰斑。');
        sScore -= 18;
      }

      // 4) 温度窗口
      const tmin = g.firing.tmin, tmax = g.firing.tmax;
      if (actualPeak < tmin - 15) {
        defects.push('under');
        notes.push('实际最高温 ' + actualPeak + '℃，低于' + g.name + '所需 ' + tmin + '℃，胎体生烧、敲声发闷。');
        sScore -= 30;
      } else if (actualPeak > tmax + 20) {
        defects.push('over');
        notes.push('实际最高温 ' + actualPeak + '℃，超出' + g.name + '上限，釉面沸腾、器身塌软。');
        sScore -= 28;
      } else {
        sScore -= Math.abs(actualPeak - (tmin + tmax) / 2) * 0.25;
      }

      // 5) 气氛匹配
      const needRed = g.heat.indexOf('red') > -1 || g.heat.indexOf('reduction') > -1;
      const usedRed = redStart !== null;
      if (needRed && !usedRed) {
        defects.push('color');
        notes.push('全程氧化，' + g.name + '该有的还原发色没出来，颜色偏黄偏灰。');
        sScore -= 22;
      }
      if (!needRed && usedRed && g.heat === 'oxidation') {
        defects.push('smoke');
        notes.push(g.name + '本应氧化烧成，强还原反而使釉面发暗。');
        sScore -= 14;
      }

      // 6) 釉层问题
      const bub = Game.bubble(st);
      if (bub > 0.34 && R() < bub) {
        defects.push('bubble');
        notes.push('坯体残留气泡在釉中鼓起，破口成"棕眼"。练泥的账，烧成才算。');
        sScore -= 12;
      }
      if ((st.glaze.thickness > 0.72 || st.glaze.dryHours < 8) && R() < 0.6) {
        defects.push('pinhole');
        notes.push('釉层过厚，气泡难以排出，釉面布满细密针孔。');
        sScore -= 10;
      }
      if (st.glaze.thickness > 0.85 || (actualPeak > tmax + 10 && st.glaze.thickness > 0.7)) {
        defects.push('run');
        notes.push('釉垂流至足部，与垫饼粘连。');
        sScore -= 12;
      }
      if (Game.glazeUniform(st) < 0.35 && R() < 0.5) {
        defects.push('crawl');
        notes.push('局部釉层与胎结合不良，缩釉露胎。');
        sScore -= 12;
      }

      // 6.5) 装饰相关缺陷
      if ((st.decor.tech === 'shangcai' || st.decor.tech === 'miaojin') && !st.decor.secondFire) {
        defects.push('peel');
        notes.push('釉上彩 / 描金没有二次烤烧，彩料浮在釉面，轻触即脱。');
        sScore -= 16;
      }
      if (st.decor.tech === 'loukong' && R() < (st.form.wall < 0.065 ? 0.55 : 0.25)) {
        defects.push('crack');
        notes.push('镂空处壁厚骤变，干燥与升温都跟不上，孔边开裂。');
        sScore -= 20;
      }
      if (['kehua', 'tihua'].indexOf(st.decor.tech) > -1 && st.decor.depth > 0.85 && R() < 0.4) {
        defects.push('crack');
        notes.push('刻纹过深伤了胎骨，烧成沿刻线拱裂。');
        sScore -= 14;
      }

      // 7) 变形
      const warpRisk = clamp((1 - Game.evenness(st)) * 0.9 + (actualPeak > tmax ? 0.25 : 0) + (st.form.wall < 0.06 ? 0.25 : 0) + (st.kiln.position === 0 ? 0.15 : 0), 0, 1);
      if (R() < warpRisk - 0.3) {
        defects.push('warp');
        notes.push('装窑未垫平 / 壁厚不均，高温荷重下器身微歪。');
        sScore -= 12;
      }

      // 8) 落渣
      if (!st.kiln.saggar && R() < 0.45) {
        defects.push('stain');
        notes.push('未装匣钵，窑灰落于釉面，粘成硬渣。');
        sScore -= 8;
      }

      // 9) 冷却与开片
      const cool = st.fire.cooling;
      if (cool > 120 && R() < 0.55) {
        defects.push('crazed');
        notes.push('冷却过快，釉面开片密如蛛网。');
        sScore -= 6;
      }

      // 10) 窑变
      let special = null;
      if (g.random) {
        if (R() < g.random * 0.35) {
          special = '窑变';
          events.push('窑变：' + g.name + '在' + actualPeak + '℃ 的火候里跑出了意外的色相，铜与铁在还原气氛中各自成景。');
          sScore += 8;
        }
      }
      if (g.id === 'yaobian' && R() < 0.06) {
        special = '曜变';
        events.push('曜变：黑釉上浮起蓝紫光晕，这是十年难遇的一窑。');
        sScore += 25;
      }

      // 11) 气氛/位置微调
      if (st.kiln.position === 0 && actualPeak > tmax - 10) { sScore -= 4; notes.push('置于近火位，局部过火。'); }
      if (st.kiln.position === 2 && actualPeak < tmin + 5) { sScore += 2; notes.push('置于远火位，火候反而温和。'); }

      sScore = clamp(sScore, 0, 100);

      const grade = Game.grade(sScore);
      return {
        peakActual: actualPeak, defects: defects, events: events, notes: notes,
        score: Math.round(sScore), grade: grade, special: special,
        reductionStart: redStart, preRate: Math.round(preRate), dev: dev
      };
    },

    grade: function (s) {
      if (s >= 90) return '神品';
      if (s >= 78) return '精品';
      if (s >= 62) return '普品';
      if (s >= 45) return '次品';
      return '废品';
    },

    /* ---------- 总评 ---------- */
    evaluate: function (st) {
      const r = Game.fire(st);
      const w = { clay: 14, knead: 12, form: 20, dry: 10, decor: 8, glaze: 12, fire: 24 };
      const sc = st.scores || {};
      let total = 0, detail = {};
      ['clay', 'knead', 'form', 'dry', 'decor', 'glaze'].forEach(function (k) {
        const v = sc[k] == null ? 70 : sc[k];
        detail[k] = Math.round(v);
        total += v * w[k] / 100;
      });
      detail.fire = r.score;
      total += r.score * w.fire / 100;
      const penalty = (r.defects || []).length * 3;
      total = clamp(total - penalty, 0, 100);

      const grade = Game.grade(total);
      return {
        total: Math.round(total), detail: detail, fire: r, grade: grade,
        defects: r.defects, notes: r.notes, events: r.events, special: r.special
      };
    },

    /* ---------- 单项评分 ---------- */
    scoreClay: function (st) {
      const l = Game.layer(st);
      const need = Game.shape(st).id === 'hu' ? 12 : 8;
      let s = 40 + l.yield * 35 - l.imp * 35;
      if (Game.usability(st) < need) s -= 25;
      if (st.clay.sourceId === 'zisha' && ['hu', 'bei'].indexOf(st.form.shape) > -1) s += 8;
      return clamp(s, 0, 100);
    },
    scoreKnead: function (st) {
      return clamp(100 - Game.bubble(st) * 85, 0, 100);
    },
    scoreForm: function (st) {
      const e = Game.evenness(st);
      let s = 30 + e * 70;
      if (st.form.method === 'wheel' && st.form.center < 0.35) s -= 12;
      return clamp(s, 0, 100);
    },
    scoreDry: function (st) {
      return clamp(100 - Game.dryStress(st) * 90, 0, 100);
    },
    scoreGlaze: function (st) {
      return clamp(Game.glazeUniform(st) * 100, 0, 100);
    },
    scoreDecor: function (st) {
      return clamp(Game.decorQuality(st), 0, 100);
    }
  };

  TY.Game = Game;
})();


