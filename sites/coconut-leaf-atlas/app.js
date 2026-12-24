/* ==========================================================================
   椰叶志 · 交互层
   渲染图谱 / 搜索筛选 / 详情抽屉 / 叶形图鉴
   ========================================================================== */
(function () {
  const SHAPE_CN = {
    ovate: "卵形", elliptic: "椭圆形", lance: "披针形", strap: "条形 / 带形",
    ruffle: "皱边叶", cordate: "心形", arrow: "箭形 / 戟形", orb: "盾形 / 圆形",
    palmate: "掌状", lobed: "羽状深裂", ginkgo: "扇形·二歧脉", fan: "掌状扇叶",
    pinnate: "羽状复叶", trifoliate: "三出复叶", palm: "羽状全裂(棕榈)",
    thread: "丝状裂", scale: "鳞形", needle: "针形", tube: "管状中空",
    succulent: "肉质叶", split: "孔裂叶", pocket: "瓶状 / 囊状", trap: "捕虫夹", dew: "腺毛叶"
  };

  const state = { q: "", group: "all", ed: "all" };
  const $ = s => document.querySelector(s);
  const groupsEl = $("#groups");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function tint(colors, a) {
    const [c1, c2] = colors;
    const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const A = hex(c1), B = hex(c2);
    return `radial-gradient(120% 90% at 80% 0%, rgba(${B.join(",")},${a}), transparent 60%), radial-gradient(90% 120% at 10% 100%, rgba(${A.join(",")},${a}), transparent 62%)`;
  }

  /* ---------------- 卡片 ---------------- */
  function cardHTML(x, i) {
    const ed = EDIBILITY[x.e];
    return `<button class="card reveal" type="button" data-i="${i}" style="--tint:${tint(x.c, .2)}">
      <span class="card-leaf">${LeafArt.render(x, { size: 92 })}</span>
      <h4>${esc(x.n)}</h4>
      <span class="lat">${esc(x.l || "")}</span>
      <p class="use">${esc(x.u)}</p>
      <span class="tags">
        <span class="tag ed" style="background:${ed.tone}">${ed.label}</span>
        <span class="tag">${SHAPE_CN[x.s] || x.s}</span>
        ${x.r ? '<span class="tag risk">需注意</span>' : ""}
      </span>
    </button>`;
  }

  /* ---------------- 分组 ---------------- */
  function groupHTML(key, meta, items) {
    const picked = items.slice(0, 6);
    const media = meta.image
      ? `<figure class="group-media"><img src="${meta.image}" alt="${esc(meta.title)}版头配图" loading="lazy"></figure>`
      : `<div class="group-media collage" style="background:linear-gradient(140deg,${meta.accent[0]}22,${meta.accent[1]}33)">${picked.map(x => LeafArt.render(x, { size: 60 })).join("")}</div>`;

    return `<section class="group reveal" id="g-${key}" data-group="${key}">
      <div class="group-head${meta.image ? "" : " no-img"}">
        ${media}
        <div class="group-meta">
          <span class="kicker">${esc(meta.kicker)} · ${items.length} 条</span>
          <h3>${esc(meta.title)}</h3>
          <span class="group-latin">${esc(meta.latin)}</span>
          <p class="group-intro">${esc(meta.intro)}</p>
        </div>
      </div>
      <div class="cards">${items.map(x => cardHTML(x, LEAVES.indexOf(x))).join("")}</div>
    </section>`;
  }

  function render() {
    const shown = [];
    let html = "";
    const order = Object.keys(GROUPS).sort((a, b) => GROUPS[a].order - GROUPS[b].order);
    for (const key of order) {
      const items = LEAVES.filter(x => x.g === key && (state.group === "all" || state.group === key) &&
        (state.ed === "all" || x.e === state.ed) && matchesQ(x));
      if (!items.length) continue;
      html += groupHTML(key, GROUPS[key], items);
      shown.push(...items);
    }
    groupsEl.innerHTML = html;
    $("#empty").hidden = shown.length > 0;
    $("#result-line").innerHTML = shown.length
      ? `当前显示 <b>${shown.length}</b> / ${LEAVES.length} 条记录`
      : `没有匹配的叶子`;
    observe();
  }

  function matchesQ(x) {
    if (!state.q) return true;
    const hay = [x.n, x.a, x.l, x.u, x.o, x.f, SHAPE_CN[x.s] || ""].join(" ").toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
  }

  /* ---------------- 筛选条 ---------------- */
  function buildChips() {
    const gWrap = $("#group-chips"), eWrap = $("#ed-chips");
    const gOrder = Object.keys(GROUPS).sort((a, b) => GROUPS[a].order - GROUPS[b].order);
    gWrap.innerHTML = `<button class="chip" type="button" data-g="all" aria-pressed="true">全部分组 <span class="num">${LEAVES.length}</span></button>` +
      gOrder.map(k => `<button class="chip" type="button" data-g="${k}" aria-pressed="false">
        <span class="dot" style="--tone:${GROUPS[k].accent[0]}"></span>${esc(GROUPS[k].title)} <span class="num">${LEAVES.filter(x => x.g === k).length}</span></button>`).join("");

    eWrap.innerHTML = `<button class="chip" type="button" data-e="all" aria-pressed="true">全部食用性</button>` +
      Object.entries(EDIBILITY).map(([k, v]) => {
        const n = LEAVES.filter(x => x.e === k).length;
        return n ? `<button class="chip" type="button" data-e="${k}" aria-pressed="false"><span class="dot" style="--tone:${v.tone}"></span>${v.label} <span class="num">${n}</span></button>` : "";
      }).join("");

    gWrap.addEventListener("click", e => {
      const b = e.target.closest(".chip"); if (!b) return;
      state.group = b.dataset.g;
      gWrap.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(c === b)));
      render();
    });
    eWrap.addEventListener("click", e => {
      const b = e.target.closest(".chip"); if (!b) return;
      state.ed = b.dataset.e;
      eWrap.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(c === b)));
      render();
    });
  }

  /* ---------------- 详情抽屉 ---------------- */
  const sheet = $("#sheet");
  let lastFocus = null;

  function openSheet(i) {
    const x = LEAVES[i]; if (!x) return;
    const ed = EDIBILITY[x.e];
    const rel = LEAVES.filter(y => y !== x && (y.s === x.s || y.g === x.g)).slice(0, 8);

    $("#sheet-leaf").innerHTML = LeafArt.render(x, { size: 190 });
    $("#sheet-body").innerHTML = `
      <h3 id="sheet-title">${esc(x.n)}</h3>
      <p class="lat">${esc(x.l || "")}${x.a ? " · " + esc(x.a) : ""}</p>
      <div class="tags">
        <span class="tag ed" style="background:${ed.tone}">${ed.label}</span>
        <span class="tag">${GROUPS[x.g].title}</span>
        <span class="tag">${SHAPE_CN[x.s] || x.s}</span>
      </div>
      <dl>
        <dt>原产地</dt><dd>${esc(x.o || "—")}</dd>
        <dt>用途</dt><dd>${esc(x.u || "—")}</dd>
        <dt>叶形</dt><dd>${esc(SHAPE_CN[x.s] || x.s)}（代码按参数绘制，见<a href="#shapes">叶形图鉴</a>）</dd>
      </dl>
      ${x.f ? `<div class="fact"><b>关于这片叶子</b>${esc(x.f)}</div>` : ""}
      ${x.r ? `<div class="risk-box"><b>风险提示</b>${esc(x.r)}</div>` : ""}
      <div class="sheet-rel">
        <h5>同类可比</h5>
        <div class="rel-row">${rel.map(y => `<button class="rel-btn" type="button" data-i="${LEAVES.indexOf(y)}">${esc(y.n)}</button>`).join("")}</div>
      </div>`;

    sheet.hidden = false;
    document.body.style.overflow = "hidden";
    lastFocus = document.activeElement;
    sheet.querySelector(".sheet-x").focus();
  }

  function closeSheet() {
    sheet.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  groupsEl.addEventListener("click", e => {
    const c = e.target.closest(".card");
    if (c) openSheet(Number(c.dataset.i));
  });
  sheet.addEventListener("click", e => {
    if (e.target.closest("[data-close]")) closeSheet();
    if (e.target.closest('a[href^="#"]')) { closeSheet(); return; }
    const rel = e.target.closest(".rel-btn");
    if (rel) openSheet(Number(rel.dataset.i));
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !sheet.hidden) closeSheet();
    if (e.key === "/" && document.activeElement !== $("#search")) { e.preventDefault(); $("#search").focus(); }
  });

  /* ---------------- 叶形图鉴 ---------------- */
  function buildShapes() {
    const seen = {};
    LEAVES.forEach(x => { (seen[x.s] = seen[x.s] || []).push(x); });
    $("#shape-grid").innerHTML = Object.keys(seen).sort().map(k => {
      const rep = seen[k][0];
      return `<div class="shape-cell reveal">
        ${LeafArt.render(rep, { size: 74 })}
        <b>${SHAPE_CN[k] || k}</b>
        <span>${seen[k].length} 条 · 例：${esc(rep.n)}</span>
      </div>`;
    }).join("");
  }

  /* ---------------- 滚动出现 ---------------- */
  let io;
  function observe() {
    if (!io) io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { rootMargin: "60px" });
    document.querySelectorAll(".reveal:not(.in)").forEach((el, i) => {
      el.style.transitionDelay = Math.min(i, 14) * 28 + "ms";
      io.observe(el);
    });
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    $("#stat-total").textContent = LEAVES.length;
    $("#stat-groups").textContent = Object.keys(GROUPS).length;
    $("#stat-shapes").textContent = new Set(LEAVES.map(x => x.s)).size;
    $("#anatomy-slot").innerHTML = LeafArt.anatomy();
    const coconut = LEAVES.find(x => x.n === "椰子");
    if (coconut) $("#foot-leaf").innerHTML = LeafArt.render(coconut, { size: 76 });
    buildChips();
    buildShapes();
    render();

    let t;
    $("#search").addEventListener("input", e => {
      clearTimeout(t);
      t = setTimeout(() => { state.q = e.target.value.trim(); render(); }, 120);
    });
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
