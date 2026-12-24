/* ============================================================
   lab-science.js — 项目试玩场 · 科学计算五则
   14 超相对论黑洞 · 15 幻昼 · 22 AI 带我畅游科学
   23 Abaqus 经典例题集 · 26 MATLAB 图像批处理
   ------------------------------------------------------------
   纯前端 Canvas/DOM 教学示意；参数与术语取自原仓库，
   不联网、不加载外部库。所有样式以 .lsc- 为前缀，只注入一次。
   ============================================================ */
(function () {
  'use strict';
  if (window.__labScienceReady) return;
  window.__labScienceReady = true;

  /* ---------------- shared style ---------------- */
  function injectCss() {
    if (document.getElementById('lsc-style')) return;
    const style = document.createElement('style');
    style.id = 'lsc-style';
    style.textContent = `
.lsc-shell{display:flex;flex-direction:column;gap:14px;min-width:0}
.lsc-shell *{box-sizing:border-box}
.lsc-shell button{font:inherit}
.lsc-stack{display:flex;flex-direction:column;gap:12px;min-width:0}
.lsc-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;min-width:0}
.lsc-kicker{margin:0;font-family:var(--font-mono);font-size:8.5px;line-height:1.7;letter-spacing:.17em;text-transform:uppercase;color:var(--a1-t)}
.lsc-sub{margin:0;font-family:var(--font-song);font-size:11.5px;line-height:1.9;color:var(--fg-faint)}
.lsc-label{display:block;margin:0 0 8px;font-family:var(--font-mono);font-size:8px;line-height:1.6;letter-spacing:.15em;text-transform:uppercase;color:var(--fg-faint)}
.lsc-panel{border:1px solid var(--line);border-radius:12px;padding:14px 15px;background:color-mix(in srgb,var(--bg) 58%,var(--fg) 3%);min-width:0}
.lsc-panel-title{margin:0 0 8px;font-family:var(--font-song);font-size:14px;font-weight:600;line-height:1.5;color:var(--fg)}
.lsc-chips{display:flex;flex-wrap:wrap;gap:6px;min-width:0}
.lsc-chip{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line-strong);background:transparent;color:var(--fg-dim);font-family:var(--font-song);font-size:11px;line-height:1.35;padding:6px 11px 7px;border-radius:999px;cursor:pointer;text-align:left;transition:border-color .22s,color .22s,background-color .22s,transform .22s}
.lsc-chip:hover{border-color:var(--a1);color:var(--fg);transform:translateY(-1px)}
.lsc-chip[aria-pressed="true"],.lsc-chip.on{border-color:var(--a1);color:var(--a1-t);background:color-mix(in srgb,var(--a1) 12%,transparent)}
.lsc-chip b{font-weight:600}
.lsc-chip i{font-style:normal;font-family:var(--font-mono);font-size:8px;color:var(--fg-faint);letter-spacing:.03em}
.lsc-chip:focus-visible,.lsc-toggle:focus-visible,.lsc-predict-opt:focus-visible,.lsc-next-btn:focus-visible,.lsc-thumb:focus-visible{outline:2px solid var(--a1);outline-offset:2px}
.lsc-chip:disabled{opacity:.5;cursor:not-allowed;transform:none}
.lsc-toggle{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line-strong);background:transparent;color:var(--fg-dim);font-family:var(--font-mono);font-size:9px;line-height:1.4;letter-spacing:.04em;padding:7px 11px;border-radius:999px;cursor:pointer;transition:border-color .2s,color .2s,background-color .2s}
.lsc-toggle::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--line-strong);flex:0 0 auto;transition:background-color .2s,box-shadow .2s}
.lsc-toggle:hover{border-color:var(--a1);color:var(--fg)}
.lsc-toggle[aria-pressed="true"]{border-color:var(--a1);color:var(--a1-t);background:color-mix(in srgb,var(--a1) 10%,transparent)}
.lsc-toggle[aria-pressed="true"]::before{background:var(--a1);box-shadow:0 0 7px var(--a1)}
.lsc-viewport{position:relative;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#05070e;min-width:0;isolation:isolate}
.lsc-viewport>canvas{display:block;width:100%;height:auto;max-width:100%}
.lsc-viewport.lsc-chart-wrap{background:color-mix(in srgb,var(--bg) 64%,var(--fg) 3%);border-radius:10px}
.lsc-overlay{position:absolute;z-index:2;pointer-events:none;display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border:1px solid rgba(255,255,255,.16);border-radius:999px;background:rgba(4,7,14,.55);color:rgba(244,248,255,.82);font-family:var(--font-mono);font-size:8px;line-height:1.5;letter-spacing:.06em;white-space:nowrap;backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
.lsc-ov-tl{top:10px;left:10px}.lsc-ov-tr{top:10px;right:10px}.lsc-ov-bl{bottom:10px;left:10px}.lsc-ov-br{bottom:10px;right:10px}
.lsc-viewport.lsc-light{background:#e9eff4}
.lsc-grid-2{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:14px;align-items:start;min-width:0}
.lsc-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(142px,1fr));gap:12px 16px;align-items:start}
.lsc-controls .lab-control{min-width:0}
.lsc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;min-width:0}
.lsc-stat{display:flex;flex-direction:column;gap:2px;padding:9px 11px 10px;border:1px solid var(--line);border-radius:10px;background:color-mix(in srgb,var(--bg) 46%,var(--fg) 2.5%);min-width:0}
.lsc-stat-k{font-family:var(--font-mono);font-size:7.5px;line-height:1.65;letter-spacing:.11em;text-transform:uppercase;color:var(--fg-faint)}
.lsc-stat-v{font-family:var(--font-serif);font-style:italic;font-size:22px;line-height:1.12;letter-spacing:-.01em;color:var(--fg);overflow-wrap:anywhere}
.lsc-stat-s{font-family:var(--font-song);font-size:10px;line-height:1.65;color:var(--fg-dim);overflow-wrap:anywhere}
.lsc-note{margin:0;font-family:var(--font-song);font-size:11px;line-height:1.9;color:var(--fg-faint)}
.lsc-note b{color:var(--fg-dim);font-weight:600}
.lsc-callout{margin:0;padding:10px 13px;border-left:2px solid var(--a1);border-radius:0 9px 9px 0;background:color-mix(in srgb,var(--a1) 6%,transparent);font-family:var(--font-song);font-size:11.5px;line-height:1.95;color:var(--fg-dim)}
.lsc-callout b{color:var(--fg);font-weight:600}
.lsc-eqblock{margin:0;padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:color-mix(in srgb,var(--bg) 62%,var(--fg) 3%);font-family:var(--font-serif);font-style:italic;font-size:13.5px;line-height:1.9;color:var(--fg);overflow-x:auto;white-space:normal}
.lsc-eq{font-family:var(--font-serif);font-style:italic;color:var(--fg);font-size:1.04em}
.lsc-details{border-top:1px dashed var(--line);padding-top:10px;margin-top:2px;min-width:0}
.lsc-details>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:7px;font-family:var(--font-mono);font-size:8.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--a1-t)}
.lsc-details>summary::-webkit-details-marker{display:none}
.lsc-details>summary::before{content:"＋";font-size:11px;line-height:1}
.lsc-details[open]>summary::before{content:"－"}
.lsc-details>summary:focus-visible{outline:2px solid var(--a1);outline-offset:3px}
.lsc-code{margin:9px 0 0;padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:color-mix(in srgb,var(--bg) 72%,var(--fg) 4%);font-family:var(--font-mono);font-size:9px;line-height:1.78;color:var(--fg-dim);overflow:auto;max-height:190px;white-space:pre;tab-size:2}
.lsc-code b{color:var(--a1-t);font-weight:400}
.lsc-inline-tags{display:flex;flex-wrap:wrap;gap:5px}
.lsc-tag{display:inline-flex;align-items:center;padding:3px 7px;border:1px solid var(--line);border-radius:5px;font-family:var(--font-mono);font-size:8px;line-height:1.55;letter-spacing:.05em;color:var(--fg-faint);white-space:nowrap}
.lsc-tag.hot{color:var(--a1-t);border-color:color-mix(in srgb,var(--a1) 45%,var(--line))}
.lsc-hr{height:1px;border:0;background:var(--line);margin:2px 0}
.lsc-mono{font-family:var(--font-mono)}
.lsc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.lsc-foot-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 14px;align-items:center;min-width:0}
.lsc-mini-stats{display:flex;flex-wrap:wrap;gap:8px 16px;min-width:0}
.lsc-mini-stat{display:flex;flex-direction:column;gap:1px;min-width:86px}
.lsc-mini-stat span{font-family:var(--font-mono);font-size:7.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--fg-faint)}
.lsc-mini-stat b{font-family:var(--font-serif);font-style:italic;font-weight:500;font-size:17px;line-height:1.25;color:var(--fg)}
.lsc-mini-stat small{font-family:var(--font-song);font-size:9.5px;line-height:1.55;color:var(--fg-dim)}

/* --- black hole --- */
.lsc-bh-viewport canvas{cursor:default}
.lsc-bh-presets{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.lsc-bh-presets .lsc-label{margin:0;white-space:nowrap}
.lsc-bh-formula{display:flex;flex-direction:column;gap:7px}
.lsc-bh-formula .lsc-eqblock{font-size:12.5px;padding:8px 10px}
.lsc-bh-toggle-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.lsc-bh-preset-name{color:rgba(255,255,255,.9)}
.lsc-bh-readout .lsc-stat-v{font-size:21px}

/* --- mirage --- */
.lsc-mg-presets{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.lsc-mg-copy{display:flex;flex-direction:column;gap:9px}
.lsc-mg-copy h4{margin:0;font-family:var(--font-song);font-size:15px;font-weight:600;line-height:1.5;color:var(--fg)}
.lsc-mg-copy p{margin:0;font-family:var(--font-song);font-size:11.5px;line-height:1.95;color:var(--fg-dim)}
.lsc-mg-copy .lsc-cond{padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:color-mix(in srgb,var(--a1) 5%,transparent);font-family:var(--font-song);font-size:11px;line-height:1.85;color:var(--fg-dim)}
.lsc-mg-copy .lsc-cond b{color:var(--a1-t);font-weight:600}
.lsc-mg-phen{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px 16px;margin-top:10px}
.lsc-mg-phen-group{min-width:0}
.lsc-mg-phen-group h4{margin:0 0 4px;font-family:var(--font-mono);font-size:8px;letter-spacing:.12em;text-transform:uppercase;color:var(--a1-t);font-weight:400}
.lsc-mg-phen-group p{margin:0 0 3px;font-family:var(--font-song);font-size:10.5px;line-height:1.8;color:var(--fg-dim)}
.lsc-mg-phen-group p b{color:var(--fg);font-weight:600}
.lsc-mg-target-row{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center}

/* --- ai guided science --- */
.lsc-ai-progress-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
.lsc-progress{height:4px;border-radius:999px;background:color-mix(in srgb,var(--fg) 9%,transparent);overflow:hidden;flex:1 1 160px;min-width:110px;max-width:360px}
.lsc-progress i{display:block;height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,var(--a1),var(--a2));transition:width .4s ease}
.lsc-ai-count{font-family:var(--font-mono);font-size:8.5px;letter-spacing:.05em;color:var(--fg-faint);white-space:nowrap}
.lsc-ai-count b{color:var(--a1-t);font-weight:500}
.lsc-ai-map{display:grid;grid-template-columns:repeat(auto-fit,minmax(176px,1fr));gap:8px;min-width:0}
.lsc-route{display:flex;flex-direction:column;gap:6px;padding:8px 9px 9px;border:1px solid var(--line);border-radius:10px;background:color-mix(in srgb,var(--bg) 48%,var(--fg) 2.5%);min-width:0}
.lsc-route-name{font-family:var(--font-mono);font-size:7px;line-height:1.6;letter-spacing:.08em;text-transform:uppercase;color:var(--fg-faint)}
.lsc-route .lsc-chips{gap:4px}
.lsc-route .lsc-chip{padding:4px 8px 5px;font-size:10px;line-height:1.35;border-color:var(--line)}
.lsc-route .lsc-chip.done{color:var(--fg);border-color:color-mix(in srgb,var(--a1) 42%,var(--line))}
.lsc-route .lsc-chip[aria-pressed="true"]{color:var(--a1-t);border-color:var(--a1);background:color-mix(in srgb,var(--a1) 13%,transparent)}
.lsc-route .lsc-chip.done::after{content:"·";margin-left:1px;color:var(--a1-t)}
.lsc-ai-main{display:grid;grid-template-columns:minmax(0,.93fr) minmax(0,1.07fr);gap:14px;align-items:start;min-width:0}
.lsc-guide{display:flex;flex-direction:column;gap:10px;padding:15px 16px;border:1px solid var(--line);border-radius:12px;background:linear-gradient(160deg,color-mix(in srgb,var(--a1) 5%,var(--bg)) 0%,color-mix(in srgb,var(--bg) 60%,var(--fg) 2%) 58%);min-width:0}
.lsc-guide-top{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
.lsc-guide-ch{font-family:var(--font-mono);font-size:8px;letter-spacing:.14em;text-transform:uppercase;color:var(--a1-t)}
.lsc-guide-meta{font-family:var(--font-mono);font-size:8px;letter-spacing:.04em;color:var(--fg-faint)}
.lsc-guide h3{margin:0;font-family:var(--font-song);font-size:clamp(19px,2vw,25px);font-weight:600;line-height:1.4;letter-spacing:.005em;color:var(--fg)}
.lsc-guide-theme{margin:0;font-family:var(--font-mono);font-size:8px;line-height:1.8;letter-spacing:.05em;color:var(--fg-faint)}
.lsc-guide-idea{margin:0;font-family:var(--font-song);font-size:12px;line-height:2;color:var(--fg-dim)}
.lsc-predict{margin-top:2px;padding-top:12px;border-top:1px dashed var(--line)}
.lsc-predict-q{margin:0 0 2px;font-family:var(--font-song);font-size:12px;line-height:1.9;color:var(--fg)}
.lsc-predict-q b{color:var(--a1-t);font-weight:600}
.lsc-predict-opt{display:block;width:100%;margin:6px 0 0;padding:8px 11px;border:1px solid var(--line-strong);border-radius:8px;background:color-mix(in srgb,var(--bg) 58%,var(--fg) 3%);color:var(--fg-dim);font-family:var(--font-song);font-size:11px;line-height:1.75;text-align:left;cursor:pointer;transition:border-color .2s,color .2s,background-color .2s}
.lsc-predict-opt:hover:not(:disabled){border-color:var(--a1);color:var(--fg)}
.lsc-predict-opt:disabled{cursor:default;opacity:.55}
.lsc-predict-opt.is-right{opacity:1;border-color:var(--a1);background:color-mix(in srgb,var(--a1) 12%,transparent);color:var(--fg)}
.lsc-predict-opt.is-wrong{opacity:1;border-color:var(--a2);background:color-mix(in srgb,var(--a2) 10%,transparent);color:var(--fg)}
.lsc-feedback{display:none;margin-top:9px;padding:9px 11px;border-left:2px solid var(--a1);border-radius:0 8px 8px 0;background:color-mix(in srgb,var(--a1) 6%,transparent);font-family:var(--font-song);font-size:11px;line-height:1.9;color:var(--fg-dim)}
.lsc-feedback.is-on{display:block}
.lsc-feedback b{color:var(--fg);font-weight:600}
.lsc-demo{display:flex;flex-direction:column;gap:10px;padding:15px 16px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--bg) 50%,var(--fg) 2.5%);min-width:0}
.lsc-demo-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
.lsc-demo h3{margin:0;font-family:var(--font-song);font-size:15px;font-weight:600;line-height:1.5;color:var(--fg)}
.lsc-demo-desc{margin:0;font-family:var(--font-song);font-size:11px;line-height:1.85;color:var(--fg-dim)}
.lsc-chart-wrap{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:color-mix(in srgb,var(--bg) 64%,var(--fg) 3%);min-width:0}
.lsc-chart-wrap>canvas{display:block;width:100%;height:auto;max-width:100%}
.lsc-demo-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px 14px;align-items:end;min-width:0}
.lsc-demo-controls .lab-control{min-width:0}
.lsc-demo-chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.lsc-demo-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:7px;min-width:0}
.lsc-demo-stats .lsc-stat{padding:8px 10px}
.lsc-demo-stats .lsc-stat-v{font-size:19px}
.lsc-frontier-list{display:flex;flex-direction:column;gap:7px}
.lsc-frontier-chips{display:flex;flex-wrap:wrap;gap:5px}
.lsc-frontier-text{padding:10px 12px;border:1px dashed var(--line-strong);border-radius:9px;font-family:var(--font-song);font-size:11.5px;line-height:1.95;color:var(--fg-dim);min-height:74px}
.lsc-frontier-text b{display:block;color:var(--fg);font-weight:600;margin-bottom:2px}
.lsc-next-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}
.lsc-next-row .lsc-label{margin:0}
.lsc-next-btn{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:baseline;gap:8px;padding:7px 12px;border:1px solid var(--line-strong);border-radius:9px;background:transparent;color:var(--fg-dim);font-family:var(--font-song);font-size:11px;line-height:1.5;cursor:pointer;text-align:left;transition:border-color .2s,color .2s,background-color .2s}
.lsc-next-btn:hover{border-color:var(--a1);color:var(--fg);background:color-mix(in srgb,var(--a1) 6%,transparent)}
.lsc-next-btn i{font-style:normal;font-family:var(--font-mono);font-size:8px;color:var(--a1-t);letter-spacing:.06em}

/* --- abaqus --- */
.lsc-ab-tabs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
.lsc-ab-tabs .lsc-label{margin:0}
.lsc-ab-split{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:14px;align-items:start;min-width:0}
.lsc-ab-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.lsc-ab-formulas{display:flex;flex-direction:column;gap:6px}
.lsc-ab-formulas .lsc-eqblock{font-size:12px;padding:8px 10px}
.lsc-ab-presets{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.lsc-ab-source-tags{display:flex;flex-wrap:wrap;gap:5px}
.lsc-ab-note{margin:0;padding:9px 11px;border:1px solid color-mix(in srgb,var(--a1) 32%,var(--line));border-radius:9px;background:color-mix(in srgb,var(--a1) 5%,transparent);font-family:var(--font-song);font-size:11px;line-height:1.85;color:var(--fg-dim)}
.lsc-ab-note b{color:var(--a1-t);font-weight:600}
.lsc-ab-readouts{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:7px;min-width:0}
.lsc-ab-readouts .lsc-stat-v{font-size:20px}

/* --- matlab image tools --- */
.lsc-mi-toolbar{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-end;min-width:0}
.lsc-mi-toolbar .lsc-panel{flex:1 1 190px;padding:10px 12px}
.lsc-mi-toolbar .lsc-label{margin-bottom:6px}
.lsc-mi-tool{flex:1 1 172px;min-width:0}
.lsc-mi-tool .lab-control{min-width:0}
.lsc-mi-split{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:14px;align-items:start;min-width:0}
.lsc-mi-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.lsc-mi-canvas-wrap{position:relative}
.lsc-mi-canvas-wrap .lsc-overlay{font-size:8px}
.lsc-queue{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;min-width:0}
.lsc-thumb{appearance:none;-webkit-appearance:none;display:flex;flex-direction:column;gap:5px;padding:6px;border:1px solid var(--line);border-radius:9px;background:color-mix(in srgb,var(--bg) 50%,var(--fg) 2%);color:var(--fg-dim);cursor:pointer;text-align:left;min-width:0;transition:border-color .2s,background-color .2s}
.lsc-thumb:hover{border-color:var(--a1)}
.lsc-thumb[aria-pressed="true"]{border-color:var(--a1);background:color-mix(in srgb,var(--a1) 8%,transparent)}
.lsc-thumb canvas{display:block;width:100%;height:auto;border-radius:5px;background:#05070e;aspect-ratio:1/1;object-fit:cover}
.lsc-thumb b{display:block;font-family:var(--font-mono);font-size:8px;font-weight:400;letter-spacing:.03em;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lsc-thumb small{display:block;font-family:var(--font-mono);font-size:7px;line-height:1.5;color:var(--fg-faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lsc-sorter{display:flex;flex-direction:column;gap:8px}
.lsc-sort-samples{display:flex;flex-wrap:wrap;gap:5px}
.lsc-cats{display:flex;flex-wrap:wrap;gap:5px}
.lsc-cats .lsc-chip{padding:4px 8px 5px;font-size:10px;border-color:var(--line)}
.lsc-sort-status{font-family:var(--font-mono);font-size:8px;line-height:1.8;letter-spacing:.03em;color:var(--fg-faint);overflow-wrap:anywhere}
.lsc-sort-status b{color:var(--a1-t);font-weight:500}
.lsc-loading{font-family:var(--font-song);font-size:11.5px;line-height:1.8;color:var(--fg-faint);padding:8px 0}

@media (max-width: 860px){
  .lsc-grid-2,.lsc-ai-main,.lsc-ab-split,.lsc-mi-split{grid-template-columns:minmax(0,1fr)}
  .lsc-ai-guide{padding:13px 12px}
  .lsc-demo,.lsc-guide{padding:12px}
  .lsc-panel{padding:12px}
}
@media (max-width: 640px){
  .lsc-shell{gap:11px}
  .lsc-viewport{border-radius:9px}
  .lsc-overlay{font-size:7px;padding:3px 6px;top:7px;left:7px}
  .lsc-ov-tr{top:7px;right:7px;left:auto}
  .lsc-ov-bl{bottom:7px;left:7px;top:auto}
  .lsc-ov-br{display:none}
  .lsc-ov-tl{top:7px;left:7px}
  .lsc-ai-map{gap:6px}
  .lsc-route{padding:7px 8px}
  .lsc-route .lsc-chip{font-size:9.5px;padding:4px 7px}
  .lsc-stat-v{font-size:20px}
  .lsc-guide h3{font-size:19px}
  .lsc-eqblock{font-size:12px;padding:8px 9px}
  .lsc-predict-opt{font-size:11px;padding:8px 9px}
  .lsc-queue{gap:5px}
  .lsc-thumb{padding:4px;gap:4px}
  .lsc-thumb b{font-size:7px}
  .lsc-thumb small{font-size:6.5px}
  .lsc-next-btn{font-size:10px;padding:6px 9px}
  .lsc-chip{font-size:10.5px;padding:6px 10px 7px}
}
@media (max-width: 420px){
  .lsc-ov-tl{max-width:60%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lsc-route-name{font-size:6.5px}
  .lsc-ai-map{grid-template-columns:repeat(2,minmax(0,1fr))}
  .lsc-cats .lsc-chip{padding:4px 7px}
}
@media (prefers-reduced-motion: reduce){
  .lsc-chip,.lsc-toggle,.lsc-thumb,.lsc-progress i,.lsc-next-btn{transition:none}
  .lsc-chip:hover{transform:none}
}
`;
    document.head.appendChild(style);
  }
  injectCss();

  /* ---------------- shared helpers ---------------- */
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(cls, label, onClick) {
    const b = el('button', cls);
    b.type = 'button';
    if (label != null) b.textContent = label;
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  let probeEl = null;
  function probe() {
    if (!probeEl || !probeEl.isConnected) {
      probeEl = document.createElement('span');
      probeEl.setAttribute('aria-hidden', 'true');
      probeEl.style.cssText = 'position:absolute;left:-9999px;top:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none;';
      document.body.appendChild(probeEl);
    }
    return probeEl;
  }
  function parseCssColor(str, fallback) {
    if (!str) return fallback;
    str = String(str).trim();
    let m = str.match(/^#([0-9a-f]{3,8})$/i);
    if (m) {
      let h = m[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map(function (c) { return c + c; }).join('');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    m = str.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    m = str.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
    if (m) return [Math.round(Number(m[1]) * 255), Math.round(Number(m[2]) * 255), Math.round(Number(m[3]) * 255)];
    return fallback;
  }
  const PAL_FALLBACK = {
    fg: [234, 242, 255], bg: [5, 6, 15], a1: [111, 243, 255], a2: [169, 139, 255],
    a3: [255, 95, 200], a1t: [182, 248, 255], line: [234, 242, 255]
  };
  let palCache = null;
  function readPalette() {
    const p = probe();
    function read(name, key) {
      p.style.color = '';
      p.style.color = 'var(' + name + ')';
      const raw = getComputedStyle(p).color;
      return parseCssColor(raw, PAL_FALLBACK[key] || [220, 230, 245]);
    }
    return {
      fg: read('--fg', 'fg'), bg: read('--bg', 'bg'), a1: read('--a1', 'a1'), a2: read('--a2', 'a2'),
      a3: read('--a3', 'a3'), a1t: read('--a1-t', 'a1t'), line: read('--line', 'line')
    };
  }
  function palette(force) {
    if (!palCache || force) palCache = readPalette();
    return palCache;
  }
  function rgba(c, a) {
    const r = Math.round(c[0]), g = Math.round(c[1]), b = Math.round(c[2]);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + (a == null ? 1 : a) + ')';
  }
  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function fmtNum(v, digits) {
    if (!isFinite(v)) return '—';
    const d = digits == null ? 2 : digits;
    return Number(v).toFixed(d);
  }
  function sci(v, digits) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0';
    const exp = Math.floor(Math.log10(Math.abs(v)));
    const mant = v / Math.pow(10, exp);
    return fmtNum(mant, digits == null ? 2 : digits) + '×10' + supNum(exp);
  }
  function supNum(n) {
    const map = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    return String(n).split('').map(function (c) { return map[c] || c; }).join('');
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function runLoop(fn) {
    const reduce = reducedMotion();
    let start = null;
    return Lab.onFrame(function (t) {
      if (start == null) start = t;
      fn(reduce ? 0 : (t - start) / 1000, reduce);
    });
  }
  function wireLook(onChange) {
    const handler = function () { palette(true); if (onChange) onChange(); };
    window.addEventListener('lookchange', handler);
    window.addEventListener('settingschange', handler);
    return function () {
      window.removeEventListener('lookchange', handler);
      window.removeEventListener('settingschange', handler);
    };
  }
  function h(tag, attrs) {
    const e = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style' && typeof v === 'object') {
        Object.keys(v).forEach(function (s) {
          const name = /[A-Z]/.test(s) ? s.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }) : s;
          e.style.setProperty(name, v[s]);
        });
      } else if (k.indexOf('on') === 0 && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'list' && k !== 'form') { try { e[k] = v; } catch (_) { e.setAttribute(k, v); } }
      else e.setAttribute(k, v);
    });
    for (let i = 2; i < arguments.length; i++) {
      const child = arguments[i];
      if (child == null || child === false) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c != null && c !== false) e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); });
      else e.appendChild(child.nodeType ? child : document.createTextNode(String(child)));
    }
    return e;
  }
  function chips(items, opts) {
    opts = opts || {};
    const wrap = el('div', 'lsc-chips' + (opts.cls ? ' ' + opts.cls : ''));
    wrap.setAttribute('role', 'group');
    if (opts.ariaLabel) wrap.setAttribute('aria-label', opts.ariaLabel);
    const btns = items.map(function (it, i) {
      const b = btn('lsc-chip');
      if (it.html) b.innerHTML = it.html; else b.textContent = it.label;
      if (it.title) b.title = it.title;
      b.setAttribute('aria-pressed', opts.active === i ? 'true' : 'false');
      b.addEventListener('click', function () { if (opts.onPick) opts.onPick(i, it); });
      wrap.appendChild(b);
      return b;
    });
    return {
      el: wrap, btns: btns,
      setActive: function (v) { btns.forEach(function (b, i) { b.setAttribute('aria-pressed', v === i ? 'true' : 'false'); }); }
    };
  }
  function toggle(label, initial, onChange) {
    const b = btn('lsc-toggle', label);
    b.setAttribute('aria-pressed', initial ? 'true' : 'false');
    b.addEventListener('click', function () {
      const next = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', next ? 'true' : 'false');
      if (onChange) onChange(next);
    });
    return b;
  }
  function makeStats(host, items) {
    const grid = el('div', 'lsc-stats');
    const cells = items.map(function (it) {
      const k = el('span', 'lsc-stat-k', it.k || '');
      const v = el('b', 'lsc-stat-v', it.v == null ? '—' : it.v);
      const s = el('span', 'lsc-stat-s', it.s || '');
      const c = el('div', 'lsc-stat');
      c.appendChild(k); c.appendChild(v); c.appendChild(s);
      grid.appendChild(c);
      return { c: c, v: v, s: s };
    });
    host.appendChild(grid);
    return {
      el: grid,
      set: function (i, v, s) {
        if (!cells[i]) return;
        if (v != null) cells[i].v.textContent = v;
        if (s != null) cells[i].s.textContent = s;
      }
    };
  }

  /* Canvas inside a responsive frame. Coordinates passed to draw calls are CSS pixels. */
  function sceneStage(host, opts) {
    opts = opts || {};
    const wrap = el('div', 'lsc-viewport' + (opts.cls ? ' ' + opts.cls : ''));
    const cv = el('canvas', 'lsc-scene');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', opts.label || '互动示意画布');
    wrap.appendChild(cv);
    host.appendChild(wrap);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, DPR = 1, ro = null;
    function measure() {
      const w = Math.round(wrap.clientWidth || wrap.getBoundingClientRect().width || 0);
      if (w < 80) return false;
      const h = Math.max(opts.minH || 120, Math.round(opts.height ? opts.height(w) : clamp(w * 0.56, 240, 560)));
      const dpr = Math.min(opts.maxDpr || 2, window.devicePixelRatio || 1);
      if (w === W && h === H && dpr === DPR) return false;
      W = w; H = h; DPR = dpr;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = '100%';
      cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }
    function onResize() {
      if (measure() && opts.onResize) opts.onResize(W, H);
    }
    measure();
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () { onResize(); });
      ro.observe(wrap);
    }
    window.addEventListener('resize', onResize);
    return {
      wrap: wrap, canvas: cv, ctx: ctx,
      get W() { return W; }, get H() { return H; }, get dpr() { return DPR; },
      measure: measure,
      destroy: function () {
        if (ro) ro.disconnect();
        window.removeEventListener('resize', onResize);
      }
    };
  }
  function hexToRgb(hex) { return parseCssColor(hex, [255, 255, 255]); }
  function kelvinRgb(T) {
    /* Planckian approximation used by the original black-hole renderer. */
    T = clamp(T, 900, 40000);
    const t = T / 100;
    const tt = Math.max(t - 60, 1e-9);
    let R, G, B;
    if (t <= 66) R = 255;
    else R = 329.698727446 * Math.pow(tt, -0.1332047592);
    if (t <= 66) {
      if (t <= 15) G = 0;
      else G = 99.4708025861 * Math.log(t) - 161.1195681661;
    } else G = 288.1221695283 * Math.pow(tt, -0.0755148492);
    if (t >= 66) B = 255;
    else if (t <= 19) B = 0;
    else B = 138.5177312231 * Math.log(Math.max(t - 10, 1)) - 305.0447927307;
    return [clamp(R, 0, 255) / 255, clamp(G, 0, 255) / 255, clamp(B, 0, 255) / 255];
  }

  /* ============================================================
     14 · 超相对论黑洞 · 测地线光追
     ============================================================ */
  Lab.register({
    id: 'blackhole-model', n: 14, name: '超相对论黑洞 · 测地线光追', repo: 'Simulation Lab',
    source: 'https://github.com/lianjingfan4-cloud/simulation-lab/tree/main/blackhole-model',
    sourceLabel: '看原项目 README →',
    short: '拨倾角与盘温，看阴影、光子环和单侧增亮的吸积盘。',
    lede: '原项目用 RK4 数值积分史瓦西度规下的 Binet 方程，逐像素生成黑洞阴影、光子环与 Shakura–Sunyaev 薄盘。这里借用它的五个预设视角、核心参数与物理结论，做成一台 Canvas 示意台——不是原数值引擎。',
    hint: '先点一个「原项目预设」，再拖观测极角或盘温；关掉「光线弯曲」或「吸积盘」看看画面少了什么。',
    mount: function (root) {
      const shell = el('div', 'lsc-shell lsc-bh');
      root.appendChild(shell);
      let pal = palette();
      const PRESETS = [
        { name: '星际穿越式', colat: 84, lon: 0, rcam: 34, fov: 52, temp: 14000, beam: 3.6, r_in: 2.7, r_out: 12 },
        { name: '星际迷航·发现号', colat: 80, lon: 90, rcam: 30, fov: 50, temp: 12000, beam: 4.2, r_in: 2.6, r_out: 10.5 },
        { name: '俯视', colat: 12, lon: 0, rcam: 28, fov: 55, temp: 12000, beam: 3.0, r_in: 2.7, r_out: 12 },
        { name: '侧视', colat: 90, lon: 0, rcam: 40, fov: 45, temp: 13000, beam: 3.5, r_in: 2.7, r_out: 12 },
        { name: '3/4 视角', colat: 55, lon: 0, rcam: 32, fov: 52, temp: 13000, beam: 3.4, r_in: 2.7, r_out: 12 }
      ];
      const st = {
        colat: 84, lon: 0, rcam: 34, fov: 52, temp: 14000, beam: 3.6, r_in: 2.7, r_out: 12,
        lens: true, disk: true, doppler: true, grav: true, preset: 0
      };
      let dirty = true, applyingPreset = false;

      /* header + presets */
      const top = el('div', 'lsc-topbar');
      top.appendChild(el('p', 'lsc-kicker', 'SCHWARZSCHILD · 测地线光追示意'));
      const presetWrap = el('div', 'lsc-bh-presets');
      presetWrap.appendChild(el('span', 'lsc-label', '原项目预设'));
      const presetChips = chips(PRESETS.map(function (p) { return { label: p.name, title: p.name + '（blackhole_app.py PRESETS）' }; }), {
        ariaLabel: '原项目预设视角', active: 0,
        onPick: function (i) { applyPreset(i); }
      });
      presetWrap.appendChild(presetChips.el);
      top.appendChild(presetWrap);
      shell.appendChild(top);

      /* canvas */
      const stage = sceneStage(shell, {
        cls: 'lsc-bh-viewport', label: '黑洞阴影、光子环与吸积盘示意；参数变化时重绘',
        height: function (w) { return clamp(w * 0.55, 248, 560); },
        onResize: function () { dirty = true; }
      });
      const ovTL = el('span', 'lsc-overlay lsc-ov-tl', 'M = 1 · Schwarzschild');
      const ovTR = el('span', 'lsc-overlay lsc-ov-tr', 'CANVAS 示意 · 非原数值模型');
      const ovBL = el('span', 'lsc-overlay lsc-ov-bl');
      const ovBR = el('span', 'lsc-overlay lsc-ov-br');
      stage.wrap.appendChild(ovTL); stage.wrap.appendChild(ovTR); stage.wrap.appendChild(ovBL); stage.wrap.appendChild(ovBR);

      /* controls */
      const lower = el('div', 'lsc-grid-2');
      const left = el('div', 'lsc-stack');
      const ctrlPanel = el('div', 'lsc-panel');
      ctrlPanel.appendChild(el('p', 'lsc-label', '调参台 · 沿用原项目参数范围'));
      const ctrlGrid = el('div', 'lsc-controls');
      const sColat = Lab.slider({
        label: '观测极角', min: 0, max: 180, step: 1, value: st.colat, format: function (v) { return v + '°'; },
        onInput: function (v) { if (applyingPreset) return; st.colat = v; custom(); }
      });
      const sRcam = Lab.slider({
        label: '相机距离', min: 8, max: 60, step: 0.5, value: st.rcam, format: function (v) { return Number(v).toFixed(1) + ' M'; },
        onInput: function (v) { if (applyingPreset) return; st.rcam = v; custom(); }
      });
      const sFov = Lab.slider({
        label: '视场角', min: 30, max: 100, step: 1, value: st.fov, format: function (v) { return v + '°'; },
        onInput: function (v) { if (applyingPreset) return; st.fov = v; custom(); }
      });
      const sTemp = Lab.slider({
        label: '盘温 T_max', min: 4000, max: 22000, step: 250, value: st.temp, format: function (v) { return (v / 1000).toFixed(2) + ' kK'; },
        onInput: function (v) { if (applyingPreset) return; st.temp = v; custom(); }
      });
      const sBeam = Lab.slider({
        label: '增亮强度 p', min: 0, max: 6, step: 0.1, value: st.beam, format: function (v) { return Number(v).toFixed(1); },
        onInput: function (v) { if (applyingPreset) return; st.beam = v; custom(); }
      });
      [sColat, sRcam, sFov, sTemp, sBeam].forEach(function (s) { ctrlGrid.appendChild(s); });
      ctrlPanel.appendChild(ctrlGrid);
      ctrlPanel.appendChild(el('p', 'lsc-label', '相对论效应 / 显示开关'));
      const tRow = el('div', 'lsc-bh-toggle-row');
      const tLens = toggle('光线弯曲', true, function (v) { st.lens = v; dirty = true; updateReadouts(); });
      const tDisk = toggle('吸积盘', true, function (v) { st.disk = v; dirty = true; updateReadouts(); });
      const tDop = toggle('多普勒增亮', true, function (v) { st.doppler = v; dirty = true; updateReadouts(); });
      const tGrav = toggle('引力红移', true, function (v) { st.grav = v; dirty = true; updateReadouts(); });
      [tLens, tDisk, tDop, tGrav].forEach(function (t) { tRow.appendChild(t); });
      ctrlPanel.appendChild(tRow);
      ctrlPanel.appendChild(el('p', 'lsc-note', '原模型取 M=1 的 Schwarzschild 度规（无自旋），所以不设质量/自旋滑杆；画面按 r/M 缩放。'));
      left.appendChild(ctrlPanel);
      lower.appendChild(left);

      /* readouts + formula */
      const right = el('div', 'lsc-stack');
      const readPanel = el('div', 'lsc-panel');
      readPanel.appendChild(el('p', 'lsc-label', '屏幕读数 · 按原项目公式'));
      const stats = makeStats(readPanel, [
        { k: '临界碰撞参数 b_c', v: '5.196 M' },
        { k: '视界 / 光子球 / ISCO', v: '2 · 3 · 6 M' },
        { k: '内缘 T_emit', v: '14.0 kK' },
        { k: 'ISCO 迎侧 g（总）', v: '1.41' }
      ]);
      readPanel.appendChild(el('p', 'lsc-note', 'b_c = 3√3M；视觉阴影半径约 2.6 r_h。T_emit(r)=T_max(r_in/r)^(3/4)；g=g_D·g_g，亮度∝g^p。'));
      right.appendChild(readPanel);

      const formulaPanel = el('div', 'lsc-panel');
      formulaPanel.appendChild(el('p', 'lsc-label', '原项目物理要点 → 本页沿用'));
      const fWrap = el('div', 'lsc-bh-formula');
      fWrap.appendChild(el('div', 'lsc-eqblock', 'ds² = −(1−2M/r)dt² + (1−2M/r)⁻¹dr² + r²dΩ²'));
      fWrap.appendChild(el('div', 'lsc-eqblock', 'd²u/dψ² + u = 3M u² · u=1/r（Binet 方程）'));
      fWrap.appendChild(el('div', 'lsc-eqblock', 'T(r)=T_max(r_in/r)^(3/4) · g_D=1/[γ(1−β cosθ)] · g_g=√(1−2M/r)'));
      formulaPanel.appendChild(fWrap);
      formulaPanel.appendChild(el('p', 'lsc-note', '原引擎逐像素用 RK4 积分 Binet 方程并做 Bloom；本页不积分光线，而是用椭圆盘、透镜弧、光子环与参数化亮度“画”出同一物理图像，色彩与增益公式取自 blackhole_render.py。'));
      right.appendChild(formulaPanel);

      const honest = el('p', 'lsc-callout');
      honest.innerHTML = '<b>先说明：</b>这是交互示意，不是原项目的数值结果。阴影大小、色温、g 因子由上面的公式与参数给出；盘的形状、透镜弧疏密和光子环是 Canvas 艺术化近似。原渲染需 Python + NumPy 逐像素求解。';
      right.appendChild(honest);
      lower.appendChild(right);
      shell.appendChild(lower);

      /* original repo facts */
      const details = el('details', 'lsc-details');
      details.appendChild(el('summary', null, '原项目为什么值得点开'));
      details.appendChild(el('p', 'lsc-note', 'blackhole-model 是一个 Python/Tkinter 实时黑洞渲染器：5 个预设、鼠标拖动换视角、显式 RK4 积分测地线、Shakura–Sunyaev 薄盘、多普勒增亮与引力红移、Bloom 辉光。渲染图在仓库 render/ 下（星际穿越、发现号、俯视、侧视、3/4 视角与总览）。'));
      const tagRow = el('div', 'lsc-inline-tags');
      ['Python + Tkinter', 'RK4 · Binet 方程', 'Schwarzschild · M=1', '5 presets', '黑体色温近似'].forEach(function (t) { tagRow.appendChild(el('span', 'lsc-tag', t)); });
      details.appendChild(tagRow);
      shell.appendChild(details);

      /* ---------- black-hole drawing ---------- */
      const BH_B = 5.196152422706632; /* 3√3 M */
      const stars = (function () {
        const rnd = Lab.rng(20240101);
        const arr = [];
        for (let i = 0; i < 190; i++) {
          arr.push({
            x: rnd(), y: rnd(), r: 0.35 + rnd() * 1.45, a: 0.25 + rnd() * 0.65,
            warm: rnd() < 0.16, bright: rnd() < 0.09
          });
        }
        return arr;
      })();

      function geometry(W, H) {
        const scalePx = (H * 0.5) / Math.tan((st.fov * Math.PI) / 360);
        const cx = W * 0.5, cy = H * 0.49;
        const Rs = (BH_B / st.rcam) * scalePx;
        const tilt = Math.abs(Math.cos((st.colat * Math.PI) / 180));
        const ell = 0.075 + 0.925 * tilt;
        const flipY = Math.cos((st.colat * Math.PI) / 180) >= 0 ? 1 : -1;
        return { scalePx: scalePx, cx: cx, cy: cy, Rs: Rs, ell: ell, flipY: flipY };
      }
      function rPx(r, g) { return (r / st.rcam) * g.scalePx; }
      function dopplerAt(r, phi, g) {
        const beta = clamp(Math.sqrt(1 / Math.max(r - 2, 1e-6)), 0, 0.999);
        const gamma = 1 / Math.sqrt(1 - beta * beta);
        const cos = Math.cos(phi - Math.PI); /* 朝向观察者的一侧（画面左） */
        const gd = 1 / (gamma * (1 - beta * cos));
        return clamp(gd, 0.25, 4);
      }
      function diskColor(r, phi, g) {
        const T_emit = st.temp * Math.pow(st.r_in / r, 0.75);
        const gd = dopplerAt(r, phi, g);
        const gg = st.grav ? Math.sqrt(Math.max(1 - 2 / r, 0)) : 1;
        const gtot = (st.doppler ? gd : 1) * gg;
        const T_obs = clamp(T_emit * gtot, 900, 30000);
        const col = kelvinRgb(T_obs);
        const gForI = st.doppler ? gd : 1;
        const I = Math.min(9, Math.max(0.10, Math.pow(gForI, st.beam) * Math.pow(st.r_in / r, 0.6) * 3));
        return { col: col, I: I, T: T_obs };
      }
      function ellipsePoint(g, a, b, phi) {
        return { x: g.cx + a * Math.cos(phi), y: g.cy + b * Math.sin(phi) * g.flipY };
      }
      /* a smooth left→right Doppler colour ramp for one ring */
      function diskGradient(c, g, r, x0, x1, aScale) {
        const gr = c.createLinearGradient(x0, 0, x1, 0);
        [0, 0.25, 0.5, 0.75, 1].forEach(function (u) {
          const phi = Math.acos(clamp(2 * u - 1, -1, 1));
          const dc = diskColor(r, phi, g);
          const al = Math.min(0.95, (0.10 + dc.I * 0.085) * (aScale == null ? 1 : aScale));
          gr.addColorStop(u, rgba([dc.col[0] * 255, dc.col[1] * 255, dc.col[2] * 255], al));
        });
        return gr;
      }
      function drawDiskPass(c, W, H, g, mode) {
        const small = W < 620;
        const nb = small ? 18 : 24;
        const farStart = g.flipY > 0 ? Math.PI : 0;
        const nearStart = g.flipY > 0 ? 0 : Math.PI;
        for (let i = 0; i < nb; i++) {
          const frac = (i + 0.5) / nb;
          const r = st.r_in * Math.pow(st.r_out / st.r_in, frac);
          const a = rPx(r, g), b = a * g.ell;
          const dr = Math.abs(rPx(r * 1.06, g) - rPx(r * 0.94, g));
          c.lineWidth = Math.max(1.25, dr * 1.12);
          c.lineCap = 'round';
          c.strokeStyle = diskGradient(c, g, r, g.cx - a, g.cx + a, 1);
          if (mode !== 'near') {
            c.beginPath();
            c.ellipse(g.cx, g.cy, a, b, 0, farStart + 0.02, farStart + Math.PI - 0.02);
            c.stroke();
          }
          if (mode !== 'far') {
            c.beginPath();
            c.ellipse(g.cx, g.cy, a, b, 0, nearStart + 0.02, nearStart + Math.PI - 0.02);
            c.stroke();
          }
        }
      }
      function drawLensedArcs(c, W, H, g, time) {
        const small = W < 620;
        const nb = small ? 8 : 11;
        c.lineCap = 'round';
        for (let i = 0; i < nb; i++) {
          const rr = g.Rs * (1.035 + i * 0.033);
          const rEff = 3.15 + i * 0.32;
          c.lineWidth = Math.max(1.2, g.Rs * (small ? 0.038 : 0.044));
          c.strokeStyle = diskGradient(c, g, rEff, g.cx - rr, g.cx + rr, 0.92);
          /* upper and lower lensed images, leaving the equator clear */
          c.beginPath();
          c.arc(g.cx, g.cy, rr, Math.PI + 0.16, Math.PI * 2 - 0.16);
          c.stroke();
          c.beginPath();
          c.arc(g.cx, g.cy, rr, 0.16, Math.PI - 0.16);
          c.stroke();
        }
      }
      function drawStars(c, W, H, g) {
        const lens = st.lens;
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          let x = s.x * W, y = s.y * H;
          let dx = x - g.cx, dy = y - g.cy;
          let r = Math.sqrt(dx * dx + dy * dy);
          if (r < 0.001) r = 0.001;
          let stretch = 1;
          if (lens && r < g.Rs * 5) {
            const f = 1 - r / (g.Rs * 5);
            const nr = r + 1.15 * g.Rs * (g.Rs / Math.max(r, g.Rs * 0.7)) * Math.max(0, f) * 0.9;
            const ux = dx / r, uy = dy / r;
            x = g.cx + ux * nr; y = g.cy + uy * nr;
            dx = x - g.cx; dy = y - g.cy; r = nr;
            stretch = 1 + Math.max(0, 1 - r / (g.Rs * 4.4)) * 2.4;
          }
          if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
          const a = s.a * (0.72 + 0.28 * Math.sin(i * 2.1 + r * 0.02));
          const baseCol = s.warm ? [255, 226, 190] : (i % 7 === 0 ? [190, 225, 255] : [236, 242, 255]);
          if (stretch > 1.15) {
            const ang = Math.atan2(dy, dx) + Math.PI / 2;
            c.save();
            c.translate(x, y); c.rotate(ang);
            c.beginPath();
            c.ellipse(0, 0, Math.max(s.r * 0.7, s.r * stretch * 1.3), Math.max(s.r * 0.68, s.r * 0.82), 0, 0, Math.PI * 2);
            c.fillStyle = rgba(baseCol, Math.min(0.9, a + 0.12));
            c.fill();
            c.restore();
          } else {
            c.beginPath();
            c.arc(x, y, s.r, 0, Math.PI * 2);
            c.fillStyle = rgba(baseCol, a);
            c.fill();
          }
          if (s.bright && (!lens || r > g.Rs * 1.2)) {
            const gg = c.createRadialGradient(x, y, 0, x, y, s.r * 4.2);
            gg.addColorStop(0, rgba(baseCol, 0.34 * a));
            gg.addColorStop(1, rgba(baseCol, 0));
            c.fillStyle = gg;
            c.beginPath(); c.arc(x, y, s.r * 4.2, 0, Math.PI * 2); c.fill();
          }
        }
      }
      function buildScene(c, W, H) {
        const g = geometry(W, H);
        c.clearRect(0, 0, W, H);
        /* deep space */
        let bg = c.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#05070f');
        bg.addColorStop(0.52, '#070b17');
        bg.addColorStop(1, '#03050b');
        c.fillStyle = bg; c.fillRect(0, 0, W, H);
        c.save();
        c.globalCompositeOperation = 'lighter';
        let neb = c.createRadialGradient(W * 0.16, H * 0.24, 0, W * 0.16, H * 0.24, W * 0.38);
        neb.addColorStop(0, rgba(pal.a2, 0.10)); neb.addColorStop(1, rgba(pal.a2, 0));
        c.fillStyle = neb; c.fillRect(0, 0, W, H);
        neb = c.createRadialGradient(W * 0.84, H * 0.74, 0, W * 0.84, H * 0.74, W * 0.42);
        neb.addColorStop(0, rgba(pal.a1, 0.055)); neb.addColorStop(1, rgba(pal.a1, 0));
        c.fillStyle = neb; c.fillRect(0, 0, W, H);
        c.restore();

        drawStars(c, W, H, g);

        if (st.lens) {
          /* faint Einstein ring */
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.beginPath(); c.arc(g.cx, g.cy, g.Rs * 1.72, 0, Math.PI * 2);
          c.strokeStyle = rgba(pal.a1, 0.075); c.lineWidth = 1; c.stroke();
          c.restore();
        }
        if (st.disk && st.lens) {
          c.save();
          c.globalCompositeOperation = 'lighter';
          drawLensedArcs(c, W, H, g);
          c.restore();
        }

        /* shadow */
        const sh = c.createRadialGradient(g.cx, g.cy, g.Rs * 0.80, g.cx, g.cy, g.Rs * 1.10);
        sh.addColorStop(0, 'rgba(0,0,0,1)');
        sh.addColorStop(0.76, 'rgba(1,2,5,1)');
        sh.addColorStop(0.93, 'rgba(2,3,7,0.98)');
        sh.addColorStop(1, 'rgba(2,3,7,0)');
        c.fillStyle = sh;
        c.beginPath(); c.arc(g.cx, g.cy, g.Rs * 1.10, 0, Math.PI * 2); c.fill();
        /* inner cool rim */
        c.save();
        c.globalCompositeOperation = 'lighter';
        let rim = c.createRadialGradient(g.cx, g.cy, g.Rs * 0.94, g.cx, g.cy, g.Rs * 1.11);
        rim.addColorStop(0, rgba(pal.a2, 0)); rim.addColorStop(0.68, rgba(pal.a2, 0.11)); rim.addColorStop(1, rgba(pal.a1, 0));
        c.fillStyle = rim; c.beginPath(); c.arc(g.cx, g.cy, g.Rs * 1.12, 0, Math.PI * 2); c.fill();
        c.restore();

        if (st.disk) {
          c.save();
          c.globalCompositeOperation = 'lighter';
          /* direct disk outside the shadow */
          c.save();
          c.beginPath();
          c.rect(0, 0, W, H);
          c.arc(g.cx, g.cy, g.Rs * 0.985, 0, Math.PI * 2, true);
          c.clip('evenodd');
          drawDiskPass(c, W, H, g, 'both');
          c.restore();
          /* near side passes in front of the shadow */
          c.save();
          c.beginPath(); c.arc(g.cx, g.cy, g.Rs * 0.985, 0, Math.PI * 2); c.clip();
          drawDiskPass(c, W, H, g, 'near');
          c.restore();
          /* soft warm bloom */
          let bloom = c.createRadialGradient(g.cx, g.cy, g.Rs * 0.35, g.cx, g.cy, g.Rs * 2.7);
          bloom.addColorStop(0, 'rgba(255,183,120,0.11)');
          bloom.addColorStop(0.42, 'rgba(255,142,92,0.055)');
          bloom.addColorStop(1, 'rgba(255,120,80,0)');
          c.fillStyle = bloom;
          c.beginPath(); c.arc(g.cx, g.cy, g.Rs * 2.7, 0, Math.PI * 2); c.fill();
          c.restore();
        }
      }

      let cache = null, cacheCtx = null, cacheW = 0, cacheH = 0, cacheDpr = 0;
      function ensureCache() {
        const W = stage.W, H = stage.H;
        if (!W || !H) return false;
        if (!cache) { cache = document.createElement('canvas'); cacheCtx = cache.getContext('2d'); }
        const dpr = stage.dpr;
        if (dirty || W !== cacheW || H !== cacheH || dpr !== cacheDpr) {
          cache.width = Math.round(W * dpr); cache.height = Math.round(H * dpr);
          cacheCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          buildScene(cacheCtx, W, H);
          cacheW = W; cacheH = H; cacheDpr = dpr; dirty = false;
        }
        return true;
      }

      function drawOverlay(c, W, H, time) {
        const g = geometry(W, H);
        c.save();
        c.globalCompositeOperation = 'lighter';
        if (st.disk) {
          /* photon ring shimmer */
          if (st.lens) {
            const pulse = 0.58 + 0.20 * Math.sin(time * 1.7);
            c.beginPath(); c.arc(g.cx, g.cy, g.Rs * 1.008, 0, Math.PI * 2);
            c.strokeStyle = rgba([255, 236, 210], 0.40 * pulse);
            c.lineWidth = Math.max(1.1, g.Rs * 0.022); c.stroke();
            c.beginPath(); c.arc(g.cx, g.cy, g.Rs * 1.055, 0, Math.PI * 2);
            c.strokeStyle = rgba(pal.a1, 0.15 * pulse);
            c.lineWidth = Math.max(0.8, g.Rs * 0.012); c.stroke();
          }
          /* one bright hotspot orbiting within the disk */
          const orbit = 2.0 + 0.35 * Math.sin(time * 0.33);
          const rr = rPx(st.r_in * 1.45 + (st.r_out - st.r_in) * 0.22, g);
          const hx = g.cx + rr * Math.cos(orbit);
          const hy = g.cy + rr * g.ell * Math.sin(orbit) * g.flipY;
          const hg = c.createRadialGradient(hx, hy, 0, hx, hy, g.Rs * 0.52);
          hg.addColorStop(0, 'rgba(255,246,230,0.26)');
          hg.addColorStop(0.35, 'rgba(255,190,130,0.11)');
          hg.addColorStop(1, 'rgba(255,160,100,0)');
          c.fillStyle = hg;
          c.beginPath(); c.arc(hx, hy, g.Rs * 0.52, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }

      function updateReadouts() {
        const tOut = st.temp * Math.pow(st.r_in / st.r_out, 0.75);
        stats.set(0, '5.196 M', 'b_c = 3√3M；阴影视觉半径 ≈ 2.6 r_h');
        stats.set(1, '2 · 3 · 6 M', 'r_h 视界 / 光子球 / ISCO');
        stats.set(2, (st.temp / 1000).toFixed(1) + ' kK', 'r_in=' + fmtNum(st.r_in, 1) + 'M；r_out=' + fmtNum(st.r_out, 1) + 'M，外缘 ≈ ' + (tOut / 1000).toFixed(1) + ' kK');
        /* g at ISCO, approaching side */
        const beta = Math.sqrt(1 / (6 - 2));
        const gamma = 1 / Math.sqrt(1 - beta * beta);
        const gd = st.doppler ? 1 / (gamma * (1 - beta)) : 1;
        const gg = st.grav ? Math.sqrt(1 - 2 / 6) : 1;
        const gtot = gd * gg;
        stats.set(3, fmtNum(gtot, 2), 'r=6M 迎侧；g_D=' + fmtNum(gd, 2) + ' × g_g=' + fmtNum(gg, 2));
        const p = PRESETS[st.preset];
        ovBL.textContent = (p ? p.name : '自定义') + ' · ' + st.colat + '°';
        ovBR.textContent = 'r_cam ' + fmtNum(st.rcam, 1) + 'M · FOV ' + st.fov + '° · ' + (st.temp / 1000).toFixed(1) + ' kK';
      }
      function custom() {
        presetChips.setActive(-1);
        st.preset = -1;
        dirty = true;
        updateReadouts();
      }
      function applyPreset(i) {
        const p = PRESETS[i]; if (!p) return;
        applyingPreset = true;
        st.preset = i;
        st.colat = p.colat; st.lon = p.lon; st.rcam = p.rcam; st.fov = p.fov; st.temp = p.temp;
        st.beam = p.beam; st.r_in = p.r_in; st.r_out = p.r_out;
        st.lens = true; st.disk = true; st.doppler = true; st.grav = true;
        sColat.setValue(p.colat); sRcam.setValue(p.rcam); sFov.setValue(p.fov); sTemp.setValue(p.temp); sBeam.setValue(p.beam);
        tLens.setAttribute('aria-pressed', 'true'); tDisk.setAttribute('aria-pressed', 'true');
        tDop.setAttribute('aria-pressed', 'true'); tGrav.setAttribute('aria-pressed', 'true');
        presetChips.setActive(i);
        applyingPreset = false;
        dirty = true;
        updateReadouts();
      }

      const unwire = wireLook(function () { dirty = true; });
      const loop = runLoop(function (time) {
        if (!stage.W || !stage.H) { stage.measure(); return; }
        if (!ensureCache()) return;
        const c = stage.ctx;
        c.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
        c.clearRect(0, 0, stage.W, stage.H);
        c.drawImage(cache, 0, 0, stage.W, stage.H);
        drawOverlay(c, stage.W, stage.H, time);
      });
      updateReadouts();
      return {
        stop: function () {
          loop.stop(); stage.destroy(); unwire();
        }
      };
    }
  });

  /* ============================================================
     15 · 幻昼 · 大气光学模型
     ============================================================ */
  Lab.register({
    id: 'mirage-daylight', n: 15, name: '幻昼 · 大气光学模型', repo: 'Simulation Lab',
    source: 'https://github.com/lianjingfan4-cloud/simulation-lab/tree/main/mirage-daylight',
    sourceLabel: '看原项目 README →',
    short: '调温差、眼高与距离，看下蜃、上蜃和复杂蜃景怎样变形。',
    lede: '原项目为 22 类大气光学现象建立模型并与实拍比对，海市蜃楼在其中只做定性建模。这个观察台把「温度梯度 → 折射率梯度 → 光线弯曲」画成可调的下蜃、上蜃与复杂蜃景——是教学示意，不求解真实折射率剖面。',
    hint: '先选一种蜃景与目标，再拉温差、观察高度与距离；试试把温差归零，看虚像什么时候消失。',
    mount: function (root) {
      const shell = el('div', 'lsc-shell lsc-mg');
      root.appendChild(shell);

      const MODES = [
        {
          key: 'inferior', name: '下蜃', tag: '热地 · 倒映',
          title: '下蜃 · 热地面上的「水洼」',
          body: '热地表把近地空气烘暖，空气越靠近地面越稀薄。来自天空的光线向上弯曲，观察者看到天空的镜像像一汪亮水铺在实物下方；远处物体的下半截也被倒映在「水面上」。',
          bend: '向上弯 ↑', bendSub: '近地暖而稀 → 光线向上弯；天空镜像落到地平线下',
          cond: '未形成逆温（地表热于空气）',
          condSub: '热力条件：近地空气暖而稀薄，形成下蜃'
        },
        {
          key: 'superior', name: '上蜃', tag: '逆温 · 抬升',
          title: '上蜃 · 逆温层里的「空中楼阁」',
          body: '逆温层里上暖下冷，近地空气更冷更密。光线向下弯曲，绕过地球曲率把远处的船、岛或城市「托」到地平线上方，常被纵向拉伸——这就是常说的上蜃 / looming。',
          bend: '向下弯 ↓', bendSub: '逆温（上暖下冷）→ 光线向下弯；远处物体被抬升拉伸',
          cond: '已形成逆温（空气暖于地表）',
          condSub: '逆温条件：气温随高度升高，光线被压向冷而密的下方'
        },
        {
          key: 'fata', name: '复杂蜃景', tag: '多层 · 拉伸',
          title: '复杂蜃景 · 层层叠叠的 Fata Morgana',
          body: '当逆温层与混合层交替出现，同一个目标会被分成几条纵向拉伸、倒置或压缩的影像，像悬浮的城墙与塔楼。真实成蜃还要看逆温层厚度、湿度与风；这里用多层错位片来示意。',
          bend: '分层弯 ↕', bendSub: '多层逆温 / 强梯度 → 多个拉伸、倒置的虚像叠在一起',
          cond: '多层逆温（示意）',
          condSub: '多层梯度：同一目标被切成数层，交错抬升与倒置'
        }
      ];
      const TARGETS = [
        { key: 'ship', name: '帆船' }, { key: 'lighthouse', name: '灯塔' }, { key: 'city', name: '城市' }
      ];
      const PHEN = [
        { name: '冰晶晕族 · 11', items: [
          ['幻日', '水平平板冰晶的 60° 棱镜透射，太阳两侧 ±22° 亮斑，内红外蓝。'],
          ['幻月', '同上，光源为月亮；更暗、更罕见。'],
          ['22° 日晕', '随机冰晶 60° 棱镜最小偏折 ≈22°，绕日整环，内红外蓝。'],
          ['月晕（22°）', '月光经随机冰晶 60° 棱镜最小偏折形成的整环。'],
          ['日柱', '平板冰晶水平顶/底面近镜面反射，穿过太阳的竖直光柱，太阳低时最明显。'],
          ['光柱', '夜间地面光源被水平冰晶反射，形成路灯上方的竖直条带。'],
          ['环天顶弧', '水平平板冰晶 90° 透射，天顶附近的倒彩虹；太阳 <32° 可见，上红下蓝。'],
          ['环地平弧（火彩虹）', '水平平板冰晶 90° 透射，太阳下方约 46° 的宽弧；太阳需 >58°。'],
          ['幻日环', '光在冰晶竖直面反射，过太阳、与地平线平行的白色大圆弧。'],
          ['三日并现', '幻日 + 幻日环 + 22° 晕共同呈现，太阳两侧各一颗「伪太阳」。'],
          ['46° 大晕', '90° 棱镜最小偏折 ≈46°，较暗的大环，常与 22° 晕相伴。']
        ] },
        { name: '水滴云雾 · 8', items: [
          ['虹（主虹）', '水滴一次内反射，绕反日点 42°；外红内蓝，雨后出现。'],
          ['霓（副虹）', '水滴两次内反射，约 51°，更弱更宽；色序相反，两虹间为亚历山大暗带。'],
          ['雾虹', '雾滴极小、色散重叠 → 42° 附近的宽阔白色弧，常与宝光同在。'],
          ['宝光 / 佛光', '云滴背向散射 + 衍射，绕观察者投在云上的影子形成 1°–5° 同心彩环。'],
          ['宝光 + 雾虹', '同一雾/云场景中，绕影彩环与白色宽弧同时出现。'],
          ['日华 / 月华', '薄云微小水滴衍射，紧贴光源的同心彩环（蓝紫内、红橙外）。'],
          ['虹彩云', '薄云中微小水滴/冰晶衍射，云缘出现珍珠般彩虹色泽。'],
          ['海市蜃楼', '温度梯度 → 折射率梯度 → 光线弯曲：下蜃倒映、上蜃抬升拉伸、复杂蜃景多层错位。']
        ] },
        { name: '神秘自然 · 3', items: [
          ['极光', '太阳带电粒子进入高层大气，激发氧/氮原子发出绿、紫红光带。'],
          ['尘卷风', '强日照下近地空气旋转上升，携带沙尘形成漏斗状尘卷。'],
          ['冰晕复合体', '22° 晕、幻日、幻日环、日柱、46° 晕等多种冰晕同框。']
        ] }
      ];

      const st = { mode: 0, target: 0, dT: 14, h: 2, dist: 3.5 };
      let dirtyInfo = true;
      let pal = palette();

      /* header */
      const top = el('div', 'lsc-topbar');
      top.appendChild(el('p', 'lsc-kicker', 'HALO · MIRAGE · 大气光学观察台'));
      const modeChips = chips(MODES.map(function (m) { return { label: m.name, title: m.tag }; }), {
        ariaLabel: '选择蜃景类型', active: 0,
        onPick: function (i) { st.mode = i; modeChips.setActive(i); dirtyInfo = true; updateInfo(); }
      });
      top.appendChild(modeChips.el);
      shell.appendChild(top);

      /* canvas + overlays */
      const stage = sceneStage(shell, {
        cls: 'lsc-mg-viewport', label: '海市蜃楼示意场景：天空、海面与远处目标随温度梯度变形',
        height: function (w) { return clamp(w * 0.5, 242, 520); },
        onResize: function () {}
      });
      const ovTL = el('span', 'lsc-overlay lsc-ov-tl');
      const ovTR = el('span', 'lsc-overlay lsc-ov-tr', '示意 · 非原模型渲染');
      const ovBL = el('span', 'lsc-overlay lsc-ov-bl');
      const ovBR = el('span', 'lsc-overlay lsc-ov-br');
      [ovTL, ovTR, ovBL, ovBR].forEach(function (o) { stage.wrap.appendChild(o); });

      /* controls + info */
      const lower = el('div', 'lsc-grid-2');
      const leftCol = el('div', 'lsc-stack');
      const ctrlPanel = el('div', 'lsc-panel');
      ctrlPanel.appendChild(el('p', 'lsc-label', '观察台 · 选一个目标，再调热力与几何'));
      const targetRow = el('div', 'lsc-mg-target-row');
      targetRow.appendChild(el('span', 'lsc-label', '远方目标'));
      const targetChips = chips(TARGETS.map(function (t) { return { label: t.name }; }), {
        ariaLabel: '选择远处目标', active: 0,
        onPick: function (i) { st.target = i; targetChips.setActive(i); dirtyInfo = true; updateInfo(); }
      });
      targetRow.appendChild(targetChips.el);
      ctrlPanel.appendChild(targetRow);
      const ctrlGrid = el('div', 'lsc-controls');
      const sDT = Lab.slider({
        label: '冷热温差 |ΔT|', min: 0, max: 25, step: 0.5, value: st.dT, format: function (v) { return Number(v).toFixed(1) + ' °C'; },
        onInput: function (v) { st.dT = v; dirtyInfo = true; updateInfo(); }
      });
      const sH = Lab.slider({
        label: '观察高度 h', min: 0.5, max: 40, step: 0.5, value: st.h, format: function (v) { return Number(v).toFixed(1) + ' m'; },
        onInput: function (v) { st.h = v; dirtyInfo = true; updateInfo(); }
      });
      const sD = Lab.slider({
        label: '目标距离 d', min: 0.3, max: 20, step: 0.1, value: st.dist, format: function (v) { return Number(v).toFixed(1) + ' km'; },
        onInput: function (v) { st.dist = v; dirtyInfo = true; updateInfo(); }
      });
      [sDT, sH, sD].forEach(function (s) { ctrlGrid.appendChild(s); });
      ctrlPanel.appendChild(ctrlGrid);
      const quick = el('div', 'lsc-chips');
      quick.appendChild(btn('lsc-chip', 'ΔT → 0，看蜃景消失', function () { sDT.setValue(0); }));
      quick.appendChild(btn('lsc-chip', '回到默认', function () {
        sDT.setValue(14); sH.setValue(2); sD.setValue(3.5);
      }));
      ctrlPanel.appendChild(quick);
      ctrlPanel.appendChild(el('p', 'lsc-note', '温差按「冷热差」的绝对值给：下蜃＝地表更暖，上蜃 / 复杂＝空气更暖（逆温）。真实成蜃还取决于逆温层厚度、湿度、风与地形；这里的弯曲量、抬升幅度与强度是示意映射。'));
      leftCol.appendChild(ctrlPanel);
      lower.appendChild(leftCol);

      const rightCol = el('div', 'lsc-stack');
      const infoPanel = el('div', 'lsc-panel');
      infoPanel.appendChild(el('p', 'lsc-label', '读数 · 条件 · 为什么'));
      const stats = makeStats(infoPanel, [
        { k: '逆温条件', v: '未形成' },
        { k: '光线弯曲', v: '向上弯 ↑' },
        { k: '蜃景强度（示意）', v: '—' },
        { k: '观察几何', v: '—' }
      ]);
      const copy = el('div', 'lsc-mg-copy');
      const copyTitle = el('h4');
      const copyBody = el('p');
      const copyCond = el('div', 'lsc-cond');
      copy.appendChild(copyTitle); copy.appendChild(copyBody); copy.appendChild(copyCond);
      infoPanel.appendChild(copy);
      rightCol.appendChild(infoPanel);
      const srcNote = el('p', 'lsc-callout');
      srcNote.innerHTML = '<b>与原项目的关系：</b>幻昼（mirage-daylight）有 22 类现象模型与实拍对照，但 validation_report 明确把「海市蜃楼」标为<b>定性</b>（几何 / 组合建模）；仓库里的模型渲染只是地平线附近的一团亮雾。本页把定性说明展开成可调的下蜃 / 上蜃 / 复杂蜃景场景，并非原模型输出。';
      rightCol.appendChild(srcNote);
      lower.appendChild(rightCol);
      shell.appendChild(lower);

      /* 22 phenomena index */
      const phenPanel = el('div', 'lsc-panel');
      const phenDetails = el('details', 'lsc-details');
      phenDetails.style.borderTop = '0';
      phenDetails.style.paddingTop = '0';
      phenDetails.style.marginTop = '0';
      phenDetails.appendChild(el('summary', null, '仓库里的 22 类大气光学现象 · 展开对照'));
      const phenGrid = el('div', 'lsc-mg-phen');
      PHEN.forEach(function (g) {
        const grp = el('div', 'lsc-mg-phen-group');
        grp.appendChild(el('h4', null, g.name));
        g.items.forEach(function (it) {
          const p = el('p');
          const b = el('b', null, it[0] + '：');
          p.appendChild(b); p.appendChild(document.createTextNode(it[1]));
          grp.appendChild(p);
        });
        phenGrid.appendChild(grp);
      });
      phenDetails.appendChild(phenGrid);
      phenDetails.appendChild(el('p', 'lsc-note', '目录取自 huanzhou_viewer.py 的 CAT 注册表（实际为 11 + 8 + 3 = 22 类）；README 的「水滴云雾 9、神秘自然 2、综合 1」是另一种分法。只有海市蜃楼被做成了本页互动，其余仅作索引与成因速查。'));
      phenPanel.appendChild(phenDetails);
      shell.appendChild(phenPanel);

      /* ---------- sprites (draw once) ---------- */
      function makeSprite(kind) {
        const SW = 360, SH = 300, K = 2;
        const cv = document.createElement('canvas');
        cv.width = SW * K; cv.height = SH * K;
        const c = cv.getContext('2d');
        c.scale(K, K);
        c.clearRect(0, 0, SW, SH);
        function lin(x0, y0, x1, y1, stops) {
          const gr = c.createLinearGradient(x0, y0, x1, y1);
          stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
          return gr;
        }
        if (kind === 'ship') {
          /* reflection shadow on water */
          c.save();
          c.globalAlpha = 0.18;
          c.fillStyle = '#17313c';
          c.beginPath(); c.ellipse(180, 279, 148, 9, 0, 0, Math.PI * 2); c.fill();
          c.restore();
          /* masts */
          c.strokeStyle = '#3c2e26'; c.lineWidth = 5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(150, 238); c.lineTo(150, 88); c.stroke();
          c.beginPath(); c.moveTo(224, 236); c.lineTo(224, 118); c.stroke();
          /* main sails */
          c.fillStyle = lin(150, 95, 206, 232, [[0, '#fff4df'], [0.55, '#efd9b7'], [1, '#cfa87e']]);
          c.beginPath(); c.moveTo(156, 96); c.quadraticCurveTo(204, 116, 206, 176); c.quadraticCurveTo(205, 214, 178, 234); c.lineTo(156, 236); c.closePath(); c.fill();
          c.fillStyle = lin(220, 126, 268, 230, [[0, '#f9e8cd'], [0.6, '#e6c79f'], [1, '#bd9068']]);
          c.beginPath(); c.moveTo(230, 126); c.quadraticCurveTo(270, 146, 268, 196); c.quadraticCurveTo(262, 222, 238, 234); c.lineTo(230, 235); c.closePath(); c.fill();
          /* jib */
          c.fillStyle = lin(96, 150, 150, 236, [[0, '#fff8eb'], [1, '#e2c39c']]);
          c.beginPath(); c.moveTo(146, 142); c.quadraticCurveTo(106, 184, 88, 236); c.lineTo(146, 236); c.closePath(); c.fill();
          /* sail stripes */
          c.save();
          c.globalAlpha = 0.22; c.strokeStyle = '#b36a43'; c.lineWidth = 2;
          for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(160, 156 + k * 22); c.lineTo(198, 150 + k * 22); c.stroke(); }
          c.restore();
          /* hull */
          const hull = c.createLinearGradient(0, 242, 0, 286);
          hull.addColorStop(0, '#513a2f'); hull.addColorStop(0.5, '#37251f'); hull.addColorStop(1, '#1f1514');
          c.fillStyle = hull;
          c.beginPath(); c.moveTo(38, 242); c.quadraticCurveTo(120, 256, 198, 250); c.quadraticCurveTo(270, 248, 326, 236); c.lineTo(302, 272); c.quadraticCurveTo(190, 292, 60, 274); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(255,222,176,.4)'; c.lineWidth = 2.4;
          c.beginPath(); c.moveTo(42, 244); c.quadraticCurveTo(140, 258, 220, 250); c.quadraticCurveTo(280, 246, 322, 238); c.stroke();
          /* cabin + windows */
          c.fillStyle = '#e6cfae';
          c.fillRect(238, 226, 48, 24);
          c.fillStyle = '#6b3b2e'; c.fillRect(234, 223, 56, 7);
          c.fillStyle = '#ffd98c';
          c.fillRect(246, 233, 7, 7); c.fillRect(260, 233, 7, 7); c.fillRect(274, 233, 7, 7);
          /* flag */
          c.fillStyle = '#b74732';
          c.beginPath(); c.moveTo(150, 88); c.lineTo(176, 96); c.lineTo(150, 106); c.closePath(); c.fill();
          /* bowsprit */
          c.strokeStyle = '#4a3429'; c.lineWidth = 4;
          c.beginPath(); c.moveTo(322, 238); c.lineTo(344, 230); c.stroke();
        } else if (kind === 'lighthouse') {
          c.save();
          c.globalAlpha = 0.2; c.fillStyle = '#17313c';
          c.beginPath(); c.ellipse(180, 279, 150, 10, 0, 0, Math.PI * 2); c.fill();
          c.restore();
          /* rocks */
          c.fillStyle = '#2a3c43';
          c.beginPath(); c.moveTo(68, 280); c.quadraticCurveTo(104, 256, 150, 264); c.quadraticCurveTo(180, 250, 216, 264); c.quadraticCurveTo(264, 252, 302, 280); c.closePath(); c.fill();
          c.fillStyle = '#3a4f55';
          c.beginPath(); c.moveTo(86, 280); c.quadraticCurveTo(118, 264, 148, 272); c.quadraticCurveTo(130, 280, 126, 286); c.closePath(); c.fill();
          /* tower clipped stripes */
          c.save();
          c.beginPath(); c.moveTo(166, 76); c.lineTo(196, 76); c.lineTo(218, 262); c.lineTo(144, 262); c.closePath(); c.clip();
          c.fillStyle = '#f3e7d1'; c.fillRect(130, 68, 100, 200);
          c.fillStyle = '#b74b36';
          c.fillRect(130, 108, 100, 26); c.fillRect(130, 158, 100, 26); c.fillRect(130, 208, 100, 26);
          c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(160, 70, 13, 200);
          c.restore();
          c.strokeStyle = 'rgba(40,32,28,.45)'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(166, 76); c.lineTo(144, 262); c.moveTo(196, 76); c.lineTo(218, 262); c.stroke();
          /* gallery + lantern */
          c.fillStyle = '#3b302c'; c.fillRect(158, 68, 46, 9);
          c.fillStyle = '#29363c'; c.fillRect(166, 44, 30, 27);
          c.fillStyle = '#ffe1a0'; c.fillRect(171, 48, 20, 18);
          c.fillStyle = '#b74b36';
          c.beginPath(); c.moveTo(160, 44); c.lineTo(181, 26); c.lineTo(202, 44); c.closePath(); c.fill();
          c.fillStyle = '#3b302c'; c.fillRect(179, 20, 4, 10);
          /* light glow */
          const gl = c.createRadialGradient(181, 56, 2, 181, 56, 72);
          gl.addColorStop(0, 'rgba(255,233,176,.9)'); gl.addColorStop(0.25, 'rgba(255,214,140,.38)'); gl.addColorStop(1, 'rgba(255,200,120,0)');
          c.fillStyle = gl; c.beginPath(); c.arc(181, 56, 72, 0, Math.PI * 2); c.fill();
          /* door + windows */
          c.fillStyle = '#3a2b26';
          c.beginPath(); c.moveTo(173, 262); c.lineTo(173, 242); c.quadraticCurveTo(180, 233, 187, 242); c.lineTo(187, 262); c.closePath(); c.fill();
          c.fillStyle = '#3a2b26'; c.fillRect(177, 128, 8, 12); c.fillRect(177, 186, 8, 12);
          c.fillStyle = '#8a3c2e'; c.fillRect(140, 260, 80, 6);
        } else {
          /* city */
          c.save();
          c.globalAlpha = 0.18; c.fillStyle = '#17313c';
          c.beginPath(); c.ellipse(180, 280, 160, 8, 0, 0, Math.PI * 2); c.fill();
          c.restore();
          const base = 280;
          /* distant low band */
          c.fillStyle = 'rgba(42,58,66,.7)'; c.fillRect(14, 246, 332, 30);
          const blocks = [
            [20, 54, 36, 0], [58, 38, 60, 0], [100, 42, 88, 1], [148, 34, 56, 0], [186, 46, 116, 1],
            [238, 34, 72, 0], [276, 40, 94, 1], [320, 28, 48, 0]
          ];
          const shades = ['#274653', '#1f3b48', '#2d4d5a'];
          blocks.forEach(function (b, i) {
            const x = b[0], w = b[1], h = b[2];
            const gr = c.createLinearGradient(0, base - h, 0, base);
            gr.addColorStop(0, shades[i % 3]); gr.addColorStop(1, '#132a34');
            c.fillStyle = gr; c.fillRect(x, base - h, w, h + 5);
            /* roof / crown */
            if (b[3]) {
              c.fillStyle = '#1c3541';
              c.beginPath(); c.moveTo(x + 3, base - h); c.lineTo(x + w / 2, base - h - 18); c.lineTo(x + w - 3, base - h); c.closePath(); c.fill();
              c.fillStyle = '#2e4b56'; c.fillRect(x + w / 2 - 1, base - h - 34, 2, 18);
            }
            /* warm windows */
            c.fillStyle = 'rgba(255,214,146,.72)';
            for (let wy = base - h + 10; wy < base - 6; wy += 12) {
              for (let wx = x + 7; wx < x + w - 5; wx += 11) {
                if ((wx + wy + i) % 5 === 0) continue;
                c.fillRect(wx, wy, 5, 6);
              }
            }
            /* cool side highlight */
            c.fillStyle = 'rgba(255,229,188,.12)'; c.fillRect(x + w - 3, base - h, 3, h);
          });
          /* lit beacon */
          c.fillStyle = '#ffd592';
          c.beginPath(); c.arc(210, 160, 2.6, 0, Math.PI * 2); c.fill();
          const gl = c.createRadialGradient(210, 160, 0, 210, 160, 24);
          gl.addColorStop(0, 'rgba(255,220,160,.55)'); gl.addColorStop(1, 'rgba(255,200,130,0)');
          c.fillStyle = gl; c.beginPath(); c.arc(210, 160, 24, 0, Math.PI * 2); c.fill();
          /* trees / pier hint */
          c.fillStyle = '#1c333c';
          c.beginPath(); c.ellipse(24, base - 10, 22, 15, 0, Math.PI, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(346, base - 8, 20, 12, 0, Math.PI, Math.PI * 2); c.fill();
        }
        return { cv: cv, sw: SW, sh: SH };
      }
      const sprites = {
        ship: makeSprite('ship'), lighthouse: makeSprite('lighthouse'), city: makeSprite('city')
      };

      /* ---------- scene drawing ---------- */
      function strengthNow() {
        if (st.dT < 0.3) return 0;
        const mode = MODES[st.mode].key;
        let hf;
        if (mode === 'inferior') hf = clamp(1.2 - st.h / 45, 0.45, 1.08);
        else if (mode === 'superior') hf = clamp(0.8 + st.h / 50, 0.8, 1.2);
        else hf = clamp(0.8 + st.h / 60, 0.8, 1.15);
        const s = (st.dT / 22) * (0.55 + st.dist / 16) * hf;
        return clamp(s, 0, 1);
      }
      function soft(c, x, y, rx, ry, color, alpha) {
        if (rx <= 0 || ry <= 0 || alpha <= 0) return;
        c.save();
        c.translate(x, y); c.scale(1, ry / rx);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, color.replace('ALPHA', String(alpha)));
        g.addColorStop(0.55, color.replace('ALPHA', String(alpha * 0.55)));
        g.addColorStop(1, color.replace('ALPHA', '0'));
        c.fillStyle = g;
        c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      const CLOUDS = (function () {
        const rnd = Lab.rng(1507);
        const arr = [];
        for (let i = 0; i < 7; i++) {
          arr.push({ x: 0.05 + rnd() * 0.9, y: 0.10 + rnd() * 0.34, rx: 0.08 + rnd() * 0.14, ry: 0.018 + rnd() * 0.032, a: 0.08 + rnd() * 0.14, p: rnd() * 6.28 });
        }
        return arr;
      })();
      const RIPPLES = (function () {
        const rnd = Lab.rng(4402);
        const arr = [];
        for (let i = 0; i < 64; i++) {
          arr.push({ x: rnd(), y: Math.pow(rnd(), 1.5), len: 0.012 + rnd() * 0.05, p: rnd() * 6.28, a: 0.05 + rnd() * 0.16, warm: rnd() < 0.45 });
        }
        return arr;
      })();

      function drawWavy(c, spr, topY, dw, dh, o) {
        o = o || {};
        if (o.alpha <= 0.005 || dh < 2) return;
        const flip = !!o.flip;
        const steps = Math.max(10, Math.ceil(dh / (dw > 300 ? 2.6 : 2.1)));
        const dx = o.cx - dw / 2;
        c.save();
        c.globalAlpha = o.alpha;
        for (let i = 0; i < steps; i++) {
          const u0 = i / steps, u1 = (i + 1) / steps;
          const destY = topY + u0 * dh;
          const srcY = (flip ? (1 - u1) : u0) * spr.sh;
          const srcH = (u1 - u0) * spr.sh;
          const env = o.env ? o.env(u0) : 1;
          const wob = (o.amp || 0) * env * Math.sin(destY * 0.085 + (o.time || 0) * 1.9 + (o.phase || 0) + u0 * 2.1);
          c.drawImage(spr.cv, 0, srcY, spr.sw, srcH, dx + wob, destY, dw, dh / steps + 0.8);
        }
        c.restore();
      }
      function drawUpright(c, spr, cx, anchorY, dw, dh, o) {
        drawWavy(c, spr, anchorY - dh * 0.95, dw, dh, Object.assign({ cx: cx, flip: false }, o));
      }
      function drawInverted(c, spr, cx, anchorY, dw, dh, o) {
        drawWavy(c, spr, anchorY - dh * 0.05, dw, dh, Object.assign({ cx: cx, flip: true }, o));
      }

      function drawScene(c, W, H, time) {
        const mode = MODES[st.mode].key;
        const s = strengthNow();
        const unit = clamp(W / 900, 0.62, 1.2);
        const normH = clamp((st.h - 0.5) / 39.5, 0, 1);
        const horizonY = H * (0.65 - 0.07 * normH);
        const sunX = W * 0.82, sunY = horizonY - H * 0.17;
        const sunR = Math.max(11, H * 0.026);
        const target = TARGETS[st.target].key;
        const spr = sprites[target];

        /* sky */
        const sky = c.createLinearGradient(0, 0, 0, horizonY + 1);
        sky.addColorStop(0, '#142d47');
        sky.addColorStop(0.34, '#315a75');
        sky.addColorStop(0.63, '#7396a6');
        sky.addColorStop(0.84, '#d9c8a8');
        sky.addColorStop(1, '#ffe7c0');
        c.fillStyle = sky; c.fillRect(0, 0, W, horizonY + 1);

        /* high wispy clouds */
        for (let i = 0; i < CLOUDS.length; i++) {
          const cl = CLOUDS[i];
          const cx = ((cl.x + time * 0.0022 * (0.4 + i * 0.12)) % 1.1 - 0.05) * W;
          const cy = cl.y * horizonY;
          soft(c, cx, cy, cl.rx * W, cl.ry * H, 'rgba(255,231,198,ALPHA)', cl.a);
          soft(c, cx + cl.rx * W * 0.38, cy + cl.ry * H * 0.22, cl.rx * W * 0.62, cl.ry * H * 0.58, 'rgba(56,86,105,ALPHA)', cl.a * 0.5);
        }

        /* sun glow */
        soft(c, sunX, sunY, H * 0.44, H * 0.34, 'rgba(255,218,164,ALPHA)', 0.46);
        soft(c, sunX, sunY, H * 0.15, H * 0.13, 'rgba(255,240,207,ALPHA)', 0.62);
        const sg = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
        sg.addColorStop(0, '#fff8e8'); sg.addColorStop(0.72, '#ffe4b0'); sg.addColorStop(1, 'rgba(255,214,150,.0)');
        c.fillStyle = sg; c.beginPath(); c.arc(sunX, sunY, sunR * 1.35, 0, Math.PI * 2); c.fill();

        /* far headland */
        c.save();
        c.globalAlpha = 0.55;
        c.fillStyle = '#355462';
        c.beginPath();
        c.moveTo(0, horizonY + 2);
        c.lineTo(0, horizonY - H * 0.032);
        c.quadraticCurveTo(W * 0.05, horizonY - H * 0.060, W * 0.10, horizonY - H * 0.042);
        c.quadraticCurveTo(W * 0.16, horizonY - H * 0.068, W * 0.22, horizonY - H * 0.034);
        c.quadraticCurveTo(W * 0.27, horizonY - H * 0.022, W * 0.31, horizonY + 2);
        c.closePath(); c.fill();
        c.restore();

        /* sea */
        const sea = c.createLinearGradient(0, horizonY, 0, H);
        sea.addColorStop(0, '#d7b68d');
        sea.addColorStop(0.07, '#9ba798');
        sea.addColorStop(0.2, '#4d7a81');
        sea.addColorStop(0.55, '#1e4d5d');
        sea.addColorStop(1, '#092634');
        c.fillStyle = sea; c.fillRect(0, horizonY, W, H - horizonY);
        /* sun path */
        c.save();
        c.globalCompositeOperation = 'lighter';
        soft(c, sunX, horizonY + H * 0.075, W * 0.075, H * 0.12, 'rgba(255,209,146,ALPHA)', 0.34);
        c.restore();

        /* horizon haze */
        const hz = c.createLinearGradient(0, horizonY - H * 0.035, 0, horizonY + H * 0.055);
        hz.addColorStop(0, 'rgba(255,232,198,0)');
        hz.addColorStop(0.48, 'rgba(255,233,200,.30)');
        hz.addColorStop(1, 'rgba(255,232,198,0)');
        c.fillStyle = hz; c.fillRect(0, horizonY - H * 0.04, W, H * 0.10);

        /* heat mirror / shimmer band for inferior mirage */
        if (mode === 'inferior' && s > 0.025) {
          soft(c, W * 0.46, horizonY + H * 0.045, W * 0.26, H * 0.036, 'rgba(255,240,215,ALPHA)', 0.16 + 0.26 * s);
          c.save();
          c.globalAlpha = 0.20 + 0.30 * s;
          c.strokeStyle = 'rgba(255,243,220,.8)';
          for (let k = 0; k < 6; k++) {
            const yy = horizonY + H * (0.025 + k * 0.012);
            c.lineWidth = 1.1;
            c.beginPath();
            c.moveTo(W * 0.28 + k * 9, yy);
            for (let x = W * 0.28 + k * 9; x < W * 0.68 - k * 4; x += 12) {
              c.lineTo(x, yy + Math.sin(x * 0.045 + time * 1.8 + k) * (1 + 3 * s));
            }
            c.stroke();
          }
          c.restore();
        }

        /* sea ripples */
        for (let i = 0; i < RIPPLES.length; i++) {
          const rp = RIPPLES[i];
          const yy = horizonY + H * (0.06 + rp.y * 0.92);
          const xx = ((rp.x + Math.sin(time * 0.35 + rp.p) * 0.008) % 1) * W;
          const al = rp.a * (0.55 + 0.45 * Math.sin(time * 1.2 + rp.p));
          c.strokeStyle = rp.warm ? 'rgba(255,222,177,' + al + ')' : 'rgba(190,230,238,' + (al * 0.7) + ')';
          c.lineWidth = 1;
          c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + rp.len * W * (0.45 + rp.y), yy); c.stroke();
        }
        /* brighter sun path flecks */
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 16; k++) {
          const yy = horizonY + H * (0.02 + k * 0.023);
          const half = W * (0.022 + k * 0.0045);
          const xx = sunX + Math.sin(time * 0.8 + k * 1.7) * W * 0.012;
          c.strokeStyle = 'rgba(255,226,180,' + (0.18 - k * 0.007) + ')';
          c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(xx - half, yy); c.lineTo(xx + half, yy); c.stroke();
        }
        c.restore();

        /* target geometry */
        const tw = clamp((W * 0.28) / Math.pow(st.dist, 0.35), W * 0.09, W * 0.32);
        const th = tw * (300 / 360);
        const targetX = W * 0.465;
        const baseY = horizonY + 3 + clamp((st.h - 2) * 0.25, 0, 10) * unit;
        const amp = (0.5 + 4.2 * s) * unit;

        /* a faint wake under all targets */
        c.save();
        c.globalAlpha = 0.14;
        c.fillStyle = '#122c37';
        c.beginPath(); c.ellipse(targetX, baseY + th * 0.02, tw * 0.56, Math.max(2.5, th * 0.035), 0, 0, Math.PI * 2); c.fill();
        c.restore();

        /* normal image (for superior / Fata, this is the faint "true position" ghost) */
        const liftModes = (mode === 'superior' || mode === 'fata') && s > 0.025;
        drawUpright(c, spr, targetX, baseY, tw, th, {
          alpha: liftModes ? 0.34 : 1, amp: amp * 0.24, time: time, phase: 0.3,
          env: function (u) { return 0.4 + 0.6 * u; }
        });

        if (s > 0.025) {
          if (mode === 'inferior') {
            drawInverted(c, spr, targetX, baseY - th * 0.02, tw * (0.96 + 0.03 * s), th * (0.68 + 0.12 * s), {
              alpha: 0.28 + 0.46 * s, amp: amp * 1.0, time: time, phase: 1.3,
              env: function (u) { return 0.55 + 0.45 * u; }
            });
          } else if (mode === 'superior') {
            /* lifted, vertically stretched image above the true-position ghost */
            drawUpright(c, spr, targetX, baseY - th * (0.18 + 0.26 * s), tw * (1.0 + 0.04 * s), th * (1.0 + 0.26 * s), {
              alpha: 0.55 + 0.36 * s, amp: amp * 0.85, time: time, phase: 0.8,
              env: function (u) { return 0.55 + 0.45 * u; }
            });
          } else {
            /* Fata Morgana: raised stretched image + an inverted layer laid over its upper half */
            drawUpright(c, spr, targetX, baseY - th * (0.10 + 0.20 * s), tw * (1.0 + 0.03 * s), th * (0.96 + 0.20 * s), {
              alpha: 0.58 + 0.32 * s, amp: amp * 0.9, time: time, phase: 0.7,
              env: function (u) { return 0.5 + 0.5 * u; }
            });
            drawInverted(c, spr, targetX, baseY - th * (1.0 + 0.16 * s), tw * 0.92, th * (0.43 + 0.10 * s), {
              alpha: 0.24 + 0.30 * s, amp: amp * 1.15, time: time, phase: 2.1,
              env: function (u) { return 0.5 + 0.5 * u; }
            });
          }
        }

        /* foreground waves */
        c.save();
        c.lineCap = 'round';
        for (let k = 0; k < 9; k++) {
          const yy = horizonY + (H - horizonY) * (0.18 + k * 0.095);
          c.strokeStyle = 'rgba(190,224,226,' + (0.055 + k * 0.008) + ')';
          c.lineWidth = 1 + k * 0.15;
          c.beginPath();
          for (let x = W * 0.02; x <= W * 0.98; x += 16) {
            const y2 = yy + Math.sin(x * 0.016 + k * 1.4 + time * 0.45) * (1.3 + k * 0.45);
            if (x === W * 0.02) c.moveTo(x, y2); else c.lineTo(x, y2);
          }
          c.stroke();
        }
        c.restore();

        /* edge vignette */
        const vg = c.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        vg.addColorStop(0, 'rgba(3,8,14,0)');
        vg.addColorStop(0.72, 'rgba(3,8,14,0)');
        vg.addColorStop(1, 'rgba(3,8,14,.40)');
        c.fillStyle = vg; c.fillRect(0, 0, W, H);
      }

      function updateInfo() {
        const mode = MODES[st.mode];
        const s = strengthNow();
        const amt = Math.round(s * 100);
        const active = amt > 2;
        let cond, condSub, bend, bendSub;
        if (!active) {
          cond = '无梯度';
          condSub = st.dT < 0.3 ? 'ΔT≈0：空气与地表同温，近地无折射率梯度' : '综合强度过弱：先加大温差或距离';
          bend = '近似直线 →';
          bendSub = '没有明显弯曲，虚像不出现';
        } else {
          cond = mode.cond; condSub = mode.condSub; bend = mode.bend; bendSub = mode.bendSub;
        }
        stats.set(0, cond, condSub);
        stats.set(1, bend, bendSub);
        stats.set(2, amt + '%', '示意强度 = f(ΔT, 距离, 观察高度)；非物理量');
        stats.set(3, Number(st.h).toFixed(1) + ' m · ' + Number(st.dist).toFixed(1) + ' km', '眼高改变地平线高度；目标视大小随距离缩放');

        copyTitle.textContent = !active ? '温差为 0（或太弱）：没有蜃景' : mode.title;
        copyBody.textContent = !active
          ? (st.dT < 0.3
            ? '空气与地表同温，近地空气密度均匀，光线沿直线走，不会出现倒映或抬升。把温差拉回 5 °C 以上再看看。'
            : '当前的温差、距离和观察高度合起来还不足以让虚像显现——再拉大温差或距离试试。')
          : mode.body;
        copyCond.innerHTML = '<b>' + (active ? mode.cond : '条件未满足') + '：</b>' + (active ? mode.condSub : (st.dT < 0.3 ? 'ΔT = 0 °C，无逆温也无热地热浪' : '示意强度 < 3%，画面不画虚像'));

        ovTL.textContent = mode.name + ' · ' + mode.tag;
        ovBL.textContent = TARGETS[st.target].name + ' · h ' + Number(st.h).toFixed(1) + ' m';
        ovBR.textContent = 'ΔT ' + Number(st.dT).toFixed(1) + ' °C · ' + Number(st.dist).toFixed(1) + ' km';
      }

      const loop = runLoop(function (time) {
        if (!stage.W || !stage.H) { stage.measure(); return; }
        const c = stage.ctx;
        c.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
        c.clearRect(0, 0, stage.W, stage.H);
        drawScene(c, stage.W, stage.H, time);
      });
      updateInfo();
      return {
        stop: function () { loop.stop(); stage.destroy(); }
      };
    }
  });

  /* ============================================================
     22 · AI 带我畅游科学
     ============================================================ */
  (function registerAiGuidedScience() {
    const CH = [
      {
        n: 1, title: '旧量子论与量子力学的诞生', short: '旧量子论', chars: 3868, figs: 4,
        theme: '黑体辐射 · 光电效应 · 玻尔模型',
        idea: '普朗克用能量量子解释黑体谱，爱因斯坦用光量子解释光电效应，玻尔用角动量量子化解释氢光谱——三处「不连续」把量子力学推上台。',
        formula: 'E = hν；eU_s = hν − φ；E_n = −13.6 eV / n²',
        predict: {
          q: '把黑体温度升高，辐射峰值波长会怎样？', opts: ['变短（向蓝端移动）', '变长（向红端移动）', '不变，只是更亮'], ans: 0,
          why: '维恩位移定律 λ_max·T ≈ 2.898×10⁻³ m·K：温度越高，峰值越往短波走。太阳表面约 580 nm，白矮星更蓝。'
        },
        next: [2, 4]
      },
      {
        n: 2, title: '波粒二象性与物质波', short: '物质波', chars: 2954, figs: 4,
        theme: '德布罗意假设 · 电子衍射 · 双缝干涉',
        idea: '德布罗意把波粒关系从光子推广到物质：λ = h/p。电子衍射与双缝实验证明，微观粒子的「轨迹」要让位给概率幅。',
        formula: 'λ = h/p = h/√(2mE)；E = hν，p = ħk',
        predict: {
          q: '同样动能的质子与电子，谁的德布罗意波长更长？', opts: ['质子', '电子', '一样长'], ans: 1,
          why: 'λ = h/√(2mE) ∝ 1/√m。质量越小波长越长，所以电子更容易表现出明显的波动性。'
        },
        next: [3, 4]
      },
      {
        n: 3, title: '波函数与薛定谔方程', short: '波函数', chars: 3379, figs: 4,
        theme: '统计诠释 · 连续性方程 · 定态 · 波包色散',
        idea: '波函数本身不可直接观测，玻恩诠释把 |Ψ|² 当作概率密度；薛定谔方程给出时间演化，连续性方程保证概率守恒。定态把空间形态与时间相位分开。',
        formula: 'iħ ∂Ψ/∂t = ĤΨ；P = |Ψ|²；Ĥψ = Eψ',
        predict: {
          q: '测量一个处于 (|1⟩+|2⟩)/√2 的叠加态，单次结果可能是什么？', opts: ['一定是 (E₁+E₂)/2', 'E₁ 或 E₂，各 1/2 概率', '介于 E₁ 与 E₂ 之间的某个值'], ans: 1,
          why: '测量投影到某个本征态上，得到相应本征值；概率是展开系数模平方。期望值 (E₁+E₂)/2 只在大量重复测量的平均中出现。'
        },
        next: [4, 5]
      },
      {
        n: 4, title: '一维定态问题', short: '一维定态', chars: 3012, figs: 4,
        theme: '无限深/有限深势阱 · 势垒隧穿 · 谐振子',
        idea: '一维势阱的边界条件把能量量子化；即使 E<V₀，波函数也能渗入势垒并以指数衰减的尾巴穿过去——隧穿。',
        formula: 'E_n = n²π²ħ²/(2ma²)；T ≈ exp[−2a√(2m(V₀−E))/ħ]',
        predict: {
          q: '把方势垒的厚度 a 加倍，电子透射概率大约会？', opts: ['变成原来一半', '不变', '按指数骤降'], ans: 2,
          why: 'T≈exp(−2κa) 随厚度指数衰减；a 加倍让指数因子整体平方级缩小，而不是减半。'
        },
        next: [5, 8]
      },
      {
        n: 5, title: '算符与可观测量', short: '算符', chars: 2869, figs: 4,
        theme: '厄米算符 · 本征值/本征态 · 测不准原理',
        idea: '厄米算符的本征值是实数，本征态正交；不对易的观测量没有共同本征基，于是 Δx·Δp ≥ ħ/2 的散布不只是仪器误差，而是态本身的性质。',
        formula: 'ΔA·ΔB ≥ ½|⟨[Â,B̂]⟩|；Δx·Δp ≥ ħ/2',
        predict: {
          q: '把粒子位置限制得越窄（Δx 越小），它的动量不确定度 Δp 会？', opts: ['越大', '越小', '不变'], ans: 0,
          why: 'Δp ≥ ħ/(2Δx)：位置越确定，动量越不确定。单缝衍射中缝越窄、动量展宽越大，是同一件事。'
        },
        next: [6, 7]
      },
      {
        n: 6, title: '三维薛定谔方程与氢原子', short: '氢原子', chars: 2994, figs: 4,
        theme: '角动量 · 径向方程 · 氢能级 · 轨道',
        idea: '球对称势中分离变量：能量只由主量子数 n 决定，E_n = −13.6/n² eV；角动量量子数 ℓ 与磁量子数 m 给出轨道与简并。基态玻尔半径 a₀ ≈ 0.529 Å。',
        formula: 'E_n = −13.6 eV/n²；ψ_{nlm}=R_{nl}(r)Y_{lm}(θ,φ)；a₀≈0.529 Å',
        predict: {
          q: '氢原子 n=2 的能级相对基态是？', opts: ['−6.8 eV，绝对值是基态的 1/2', '−13.6 eV，与基态相同', '−3.4 eV，绝对值是基态的 1/4'], ans: 2,
          why: 'E_n ∝ −1/n²；n=2 得 −13.6/4 = −3.4 eV，离核越远束缚越弱。'
        },
        next: [7, 8]
      },
      {
        n: 7, title: '自旋与全同性原理', short: '自旋', chars: 4028, figs: 4,
        theme: '自旋 1/2 · 泡利矩阵 · 费米子/玻色子 · 泡利不相容',
        idea: '电子有内禀自旋 1/2：沿任意轴测 S_z 只能得到 ±ħ/2。全同费米子交换波函数反对称，泡利不相容由此而来；玻色子则对称。',
        formula: 'S_z = ±ħ/2；P(+ħ/2 | ↑, θ) = cos²(θ/2)；[σ_i,σ_j] = 2iε_ijkσ_k',
        predict: {
          q: '对 |↑⟩ 态沿与 z 轴成 60° 的方向测自旋，得到 +ħ/2 的概率是？', opts: ['3/4', '1/2', '1/4'], ans: 0,
          why: 'P(+) = cos²(θ/2) = cos²30° = 3/4。沿 z 轴（θ=0）必得 +ħ/2，沿 x 轴（θ=90°）则各 1/2。'
        },
        next: [10, 11]
      },
      {
        n: 8, title: '近似方法', short: '近似方法', chars: 3318, figs: 4,
        theme: '定态微扰论（一阶）· 变分法',
        idea: '微扰论把 H=H₀+λV 按小参数展开，一阶能移就是微扰在未扰态里的期望；变分法则用任意试探波函数给出基态能量上界，靠调参逼近。',
        formula: 'E_n⁽¹⁾ = ⟨n|Ĥ′|n⟩；E_var[ψ] = ⟨ψ|Ĥ|ψ⟩/⟨ψ|ψ⟩ ≥ E₀',
        predict: {
          q: '变分法用任意试探波函数算出的能量期望，相对真正基态 E₀ 一定？', opts: ['≤ E₀（下界）', '≥ E₀（上界）', '可高可低，取决于试探函数'], ans: 1,
          why: '任何归一化试探态的期望都 ≥ E₀（基态能量最低）；调参把上界压低，就越接近真值。'
        },
        next: [9, 10]
      },
      {
        n: 9, title: '散射理论初步', short: '散射', chars: 2919, figs: 4,
        theme: '分波法 · 玻恩近似 · 散射截面',
        idea: '散射把入射平面波按角动量分波；低能 s 波主导。一阶玻恩近似把散射振幅写成势的傅里叶变换，截面随角度和能量变化；库仑势给出卢瑟福公式。',
        formula: 'dσ/dΩ = |f(θ)|²；dσ/dΩ ∝ 1/(E² sin⁴(θ/2))（库仑）',
        predict: {
          q: '库仑散射（卢瑟福公式）在哪个角度最强？', opts: ['前向小角，越靠近 0° 越强', 'θ=90° 方向最强', '180° 背向最强'], ans: 0,
          why: 'dσ/dΩ ∝ 1/sin⁴(θ/2)：θ→0 时分母趋零，前向散射截面发散（真实原子核的屏蔽会截断它）。'
        },
        next: [10, 12]
      },
      {
        n: 10, title: '量子纠缠与贝尔不等式', short: '纠缠', chars: 4279, figs: 3,
        theme: 'EPR 佯谬 · 贝尔/CHSH 不等式 · 纠缠实验',
        idea: '纠缠态让两个粒子的测量结果呈现强于任何定域隐变量理论的关联；CHSH 组合量在定域实在论下 |S|≤2，而最大纠缠态可达 2√2，已被多个实验检验。',
        formula: 'S = E(a,b) − E(a,b′) + E(a′,b) + E(a′,b′)；|S|≤2（定域），|S|≤2√2（量子）',
        predict: {
          q: '对最大纠缠态做 CHSH 测量，量子力学允许的最大 |S| 是？', opts: ['2', '2√2 ≈ 2.828', '4'], ans: 1,
          why: 'Tsirelson 界 |S| ≤ 2√2；取 a=0°、a′=90°、b=45°、b′=135° 时达到。定域实在论上界只有 2。'
        },
        next: [11, 12]
      },
      {
        n: 11, title: '量子信息与量子计算基础', short: '量子信息', chars: 3483, figs: 3,
        theme: '量子比特 · 量子门 · 算法概念',
        idea: '量子比特是 |0⟩ 与 |1⟩ 的叠加，单比特门是布洛赫球上的旋转，双比特门制造纠缠。Deutsch、Grover、Shor 展示量子并行、干涉与纠缠如何转化为算法优势。',
        formula: '|ψ⟩=α|0⟩+β|1⟩，|α|²+|β|²=1；Grover：k≈(π/4)√N',
        predict: {
          q: '经典无序搜索 N 个条目平均需查 N/2 次；Grover 算法大约需要？', opts: ['O(N)', 'O(log N)', 'O(√N)'], ans: 2,
          why: 'Grover 用振幅放大把成功概率每轮抬高，约 (π/4)√N 次查询即可高概率找到目标；这只是二次加速，不是指数加速。'
        },
        next: [12, 10]
      },
      {
        n: 12, title: '前沿专题选讲', short: '前沿', chars: 3926, figs: 3,
        theme: '量子模拟 · 拓扑物态 · 量子引力 · 量子传感',
        idea: '从量子模拟、拓扑物态到量子引力与量子传感，量子力学仍在不断打开新问题：NISQ 设备、量子纠错、拓扑保护与引力-量子统一，是几条正在推进的前沿。',
        formula: '前沿坐标：量子模拟 · 拓扑物态 · 量子引力 · 量子传感 · NISQ / 纠错',
        predict: {
          q: '以下哪一项是当前含噪中等规模量子（NISQ）设备最核心的瓶颈之一？', opts: ['量子比特数少，噪声/退相干与纠错难度大', 'Shor 算法已经能轻松分解大数', '量子计算不需要纠错'], ans: 0,
          why: 'NISQ 阶段比特数有限、门错误与退相干显著；逻辑比特与量子纠错（表面码等）因此成为关键方向。'
        },
        next: [10, 11]
      }
    ];

    const ROUTES = [
      { label: '01–04 · 从黑体到势阱', items: [1, 2, 3, 4] },
      { label: '05–07 · 算符、原子与自旋', items: [5, 6, 7] },
      { label: '08–10 · 近似、散射与纠缠', items: [8, 9, 10] },
      { label: '11–12 · 量子信息与前沿', items: [11, 12] }
    ];

    const MONO = 'ui-monospace, "Cascadia Code", Consolas, monospace';
    const SANS = '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
    const H_CONST = 6.62607015e-34;
    const HBAR = 1.054571817e-34;
    const EV_J = 1.602176634e-19;
    const ME = 9.1093837e-31;
    const C_LIGHT = 299792458;
    const ATOM_NM = 0.1;

    function txt(c, text, x, y, o) {
      o = o || {};
      c.save();
      c.font = (o.weight || 400) + ' ' + (o.size || 9) + 'px ' + (o.font || MONO);
      c.fillStyle = o.color || rgba(palette().fg, 0.56);
      c.textAlign = o.align || 'left';
      c.textBaseline = o.baseline || 'alphabetic';
      c.fillText(text, x, y);
      c.restore();
    }
    function chartBox(W, H) {
      const l = W < 430 ? 38 : 48, r = W < 430 ? 12 : 16, t = 18, b = H < 210 ? 27 : 31;
      return { x0: l, y0: t, x1: W - r, y1: H - b, w: W - r - l, h: H - b - t };
    }
    function chartFrame(c, b, pal, o) {
      o = o || {};
      const xs = o.xs || [], xl = o.xLabels || [], ys = o.ys || [], yl = o.yLabels || [];
      c.save();
      c.lineWidth = 1;
      xs.forEach(function (x) {
        const xx = b.x0 + b.w * x;
        c.strokeStyle = rgba(pal.fg, 0.06);
        c.beginPath(); c.moveTo(xx, b.y0); c.lineTo(xx, b.y1); c.stroke();
      });
      ys.forEach(function (y, i) {
        const yy = b.y1 - b.h * y;
        c.strokeStyle = rgba(pal.fg, i === 0 ? 0.17 : 0.07);
        c.beginPath(); c.moveTo(b.x0, yy); c.lineTo(b.x1, yy); c.stroke();
      });
      c.strokeStyle = rgba(pal.fg, 0.25);
      c.beginPath(); c.moveTo(b.x0, b.y0); c.lineTo(b.x0, b.y1); c.lineTo(b.x1, b.y1); c.stroke();
      c.font = '9px ' + MONO;
      c.fillStyle = rgba(pal.fg, 0.5);
      c.textAlign = 'center'; c.textBaseline = 'top';
      xs.forEach(function (x, i) { if (xl[i] != null) c.fillText(xl[i], b.x0 + b.w * x, b.y1 + 6); });
      c.textAlign = 'right'; c.textBaseline = 'middle';
      ys.forEach(function (y, i) { if (yl[i] != null) c.fillText(yl[i], b.x0 - 6, b.y1 - b.h * y); });
      c.restore();
    }
    function curve(c, b, pts, color, width, dash) {
      c.save();
      c.strokeStyle = color; c.lineWidth = width || 1.7; c.lineJoin = 'round'; c.lineCap = 'round';
      if (dash) c.setLineDash(dash);
      c.beginPath();
      pts.forEach(function (p, i) { if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); });
      c.stroke();
      c.restore();
    }
    function dot(c, x, y, r, fill) {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
    }
    function dashV(c, x, y0, y1, color, dash) {
      c.save(); c.strokeStyle = color || rgba(palette().fg, 0.4); c.lineWidth = 1; c.setLineDash(dash || [3, 4]);
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.restore();
    }
    function dashH(c, y, x0, x1, color, dash) {
      c.save(); c.strokeStyle = color || rgba(palette().fg, 0.4); c.lineWidth = 1; c.setLineDash(dash || [3, 4]);
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.restore();
    }
    function supportsFont() { return true; }

    /* ---------- 12 mini labs ---------- */
    const DEMOS = {
      1: {
        title: '黑体温度与辐射峰值', desc: '拖温度，看普朗克谱的峰值怎样移向短波。',
        init: function () { return { T: 5500 }; },
        controls: [{ type: 'slider', key: 'T', label: '黑体温度 T', min: 3000, max: 7000, step: 100, format: function (v) { return v + ' K'; } }],
        readouts: [{ k: '峰值波长 λ_max' }, { k: '峰值波段' }, { k: '维恩位移常数' }],
        derive: function (s) {
          const lm = 2897771.955 / s.T;
          return [
            { v: fmtNum(lm, 0) + ' nm', s: 'λ_max·T = 2.898×10⁻³ m·K' },
            { v: lm < 380 ? '紫外' : (lm < 750 ? '可见光' : '近红外'), s: '380–750 nm 为可见光' },
            { v: '2.898×10⁻³', s: 'm·K（维恩位移定律）' }
          ];
        },
        note: '曲线按 B_λ ∝ λ⁻⁵/(e^{hc/λkT}−1) 计算、逐温度归一；紫蓝色带为 380–750 nm 可见光窗口。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H);
          chartFrame(c, b, pal, {
            xs: [0, 0.2222, 0.4444, 0.6667, 0.8889, 1], xLabels: ['200', '600', '1000', '1400', '1800', '2000'],
            ys: [0, 0.5, 1], yLabels: ['0', '0.5', '1']
          });
          /* visible window */
          const vx0 = b.x0 + ((380 - 200) / 1800) * b.w, vx1 = b.x0 + ((750 - 200) / 1800) * b.w;
          c.fillStyle = rgba(pal.a3, 0.06); c.fillRect(vx0, b.y0, vx1 - vx0, b.h);
          txt(c, '可见光', (vx0 + vx1) / 2, b.y0 + 10, { align: 'center', color: rgba(pal.fg, 0.4), size: 8 });
          const T = s.T, pts = [], N = 180, l0 = 200, l1 = 2000;
          let max = 0;
          for (let i = 0; i <= N; i++) {
            const l = l0 + (l1 - l0) * i / N;
            const B = 1 / (Math.pow(l / 1000, 5) * (Math.exp(14387769 / (l * T)) - 1));
            pts.push([l, B]); if (B > max) max = B;
          }
          const xy = pts.map(function (p) { return [b.x0 + ((p[0] - l0) / (l1 - l0)) * b.w, b.y1 - (p[1] / max) * b.h * 0.9]; });
          /* fill */
          c.save(); c.beginPath(); c.moveTo(xy[0][0], b.y1);
          xy.forEach(function (p) { c.lineTo(p[0], p[1]); });
          c.lineTo(xy[xy.length - 1][0], b.y1); c.closePath();
          const gr = c.createLinearGradient(0, b.y0, 0, b.y1);
          gr.addColorStop(0, rgba(pal.a1, 0.20)); gr.addColorStop(1, rgba(pal.a1, 0.01));
          c.fillStyle = gr; c.fill(); c.restore();
          curve(c, b, xy, rgba(pal.a1, 0.95), 2);
          const lm = 2897771.955 / T;
          const mx = b.x0 + clamp((lm - l0) / (l1 - l0), 0, 1) * b.w;
          const peak = xy[Math.round(clamp((lm - l0) / (l1 - l0), 0, 1) * N)];
          dashV(c, mx, b.y0 + 2, b.y1, rgba(pal.a3, 0.55));
          dot(c, mx, peak[1], 3.2, rgba(pal.a3, 1));
          const labelX = mx > b.x0 + b.w * 0.72 ? mx - 8 : mx + 8;
          txt(c, 'λ_max ' + Math.round(lm) + ' nm', labelX, b.y0 + 14, { align: mx > b.x0 + b.w * 0.72 ? 'right' : 'left', color: rgba(pal.a3, 0.95), size: 9, weight: 500 });
          txt(c, 'λ / nm  →', b.x1, b.y1 + 20, { align: 'right', color: rgba(pal.fg, 0.4), size: 8 });
        }
      },
      2: {
        title: '物质波波长尺', desc: '电子、质子、α 粒子：同能量下谁的波长更长？',
        init: function () { return { particle: 'e', E: 100 }; },
        controls: [
          { type: 'chips', key: 'particle', label: '粒子', options: [{ v: 'e', label: '电子' }, { v: 'p', label: '质子' }, { v: 'a', label: 'α 粒子' }] },
          { type: 'slider', key: 'E', label: '动能 E', min: 1, max: 1000, step: 1, format: function (v) { return v + ' eV'; } }
        ],
        readouts: [{ k: '德布罗意波长 λ' }, { k: '动量 p = h/λ' }, { k: '相对 0.1 nm 原子尺度' }],
        derive: function (s) {
          const masses = { e: ME, p: 1.6726219e-27, a: 6.6446573e-27 };
          const m = masses[s.particle], E = s.E * EV_J;
          const p = Math.sqrt(2 * m * E), lam = H_CONST / p;
          return [
            { v: lam >= 1e-9 ? fmtNum(lam * 1e9, 3) + ' nm' : sci(lam, 2) + ' m', s: 'λ = h/p（非相对论）' },
            { v: sci(p, 2) + ' kg·m/s', s: 'p = √(2mE)' },
            { v: sci(lam / (ATOM_NM * 1e-9), 2) + ' ×', s: 'λ / 0.1 nm（原子直径量级）' }
          ];
        },
        note: '取非相对论近似；α 粒子按 ⁴He²⁺ 质量 6.645×10⁻²⁷ kg。作为尺度参照：棒球 100 km/h 的 λ 约 1.6×10⁻³⁴ m。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H); b.y1 = H - 28;
          const lo = -36, hi = -7;
          function X(m) { return b.x0 + clamp((Math.log10(m) - lo) / (hi - lo), 0, 1) * b.w; }
          /* axis */
          c.save();
          c.strokeStyle = rgba(pal.fg, 0.24); c.lineWidth = 1;
          c.beginPath(); c.moveTo(b.x0, b.y1); c.lineTo(b.x1, b.y1); c.stroke();
          const ticks = [-36, -30, -24, -18, -12, -9, -7];
          ticks.forEach(function (e) {
            const xx = X(Math.pow(10, e));
            c.strokeStyle = rgba(pal.fg, 0.18); c.beginPath(); c.moveTo(xx, b.y1); c.lineTo(xx, b.y1 + 4); c.stroke();
            txt(c, '10' + supNum(e), xx, b.y1 + 8, { align: 'center', color: rgba(pal.fg, 0.5), size: 8 });
          });
          c.restore();
          /* landmarks */
          const marks = [[1e-15, '原子核 ~fm'], [1e-10, '原子 0.1 nm'], [1e-6, '细菌 ~μm'], [1e-2, '厘米']];
          marks.forEach(function (mk) {
            const xx = X(mk[0]);
            if (xx < b.x0 - 2 || xx > b.x1 + 2) return;
            c.save(); c.setLineDash([2, 4]); c.strokeStyle = rgba(pal.fg, 0.13); c.lineWidth = 1;
            c.beginPath(); c.moveTo(xx, b.y0 + 18); c.lineTo(xx, b.y1 - 4); c.stroke(); c.restore();
            txt(c, mk[1], clamp(xx, b.x0 + 2, b.x1 - 52), b.y0 + 12, { size: 8, color: rgba(pal.fg, 0.42) });
          });
          /* wavelength */
          const masses = { e: ME, p: 1.6726219e-27, a: 6.6446573e-27 };
          const p = Math.sqrt(2 * masses[s.particle] * s.E * EV_J), lam = H_CONST / p;
          const xm = X(lam);
          const yMid = b.y0 + (b.y1 - b.y0) * 0.58, amp = 13;
          const cycles = clamp(((Math.log10(lam) - lo) / (hi - lo)) * 11 + 1.5, 2.5, 15);
          c.save();
          c.beginPath(); c.rect(b.x0, b.y0 + 20, b.w, b.y1 - b.y0 - 26); c.clip();
          const pts = [];
          for (let i = 0; i <= 260; i++) {
            const u = i / 260;
            const x = b.x0 + u * b.w;
            const env = Math.pow(Math.sin(Math.PI * u), 0.5);
            pts.push([x, yMid + Math.sin(u * Math.PI * 2 * cycles + time * 0.9) * amp * env]);
          }
          curve(c, b, pts, rgba(pal.a1, 0.75), 1.6);
          c.restore();
          dashV(c, xm, b.y0 + 22, b.y1, rgba(pal.a3, 0.7));
          dot(c, xm, yMid, 4, rgba(pal.a3, 1));
          const lab = s.particle === 'e' ? '电子' : (s.particle === 'p' ? '质子' : 'α 粒子');
          txt(c, lab + ' · ' + s.E + ' eV → ' + (lam >= 1e-9 ? fmtNum(lam * 1e9, 2) + ' nm' : sci(lam, 2) + ' m'), clamp(xm + 8, b.x0, b.x1 - 130), b.y0 + 30, { size: 9, color: rgba(pal.a3, 0.95), weight: 500 });
          txt(c, '波长尺（对数）', b.x0, b.y1 + 27, { size: 8, color: rgba(pal.fg, 0.4) });
        }
      },
      3: {
        title: '两能级叠加：概率与期望', desc: 'θ 改变叠加权重；单次测量只看得到其中一个本征值。',
        init: function () { return { theta: 45 }; },
        controls: [{ type: 'slider', key: 'theta', label: '叠加角 θ', min: 0, max: 90, step: 1, format: function (v) { return v + '°'; } }],
        readouts: [{ k: 'P(E₁)' }, { k: 'P(E₂)' }, { k: '能量期望 ⟨E⟩' }],
        derive: function (s) {
          const t = s.theta * Math.PI / 180, p1 = Math.cos(t) ** 2, p2 = Math.sin(t) ** 2;
          return [
            { v: (p1 * 100).toFixed(1) + '%', s: '|⟨1|ψ⟩|² = cos²θ' },
            { v: (p2 * 100).toFixed(1) + '%', s: '|⟨2|ψ⟩|² = sin²θ' },
            { v: (p1 * 1 + p2 * 4).toFixed(2), s: '相对单位；ε₁=1，ε₂=4' }
          ];
        },
        note: '示意：|ψ⟩ = cosθ|1⟩ + sinθ|2⟩，两只能级 ε₁=1、ε₂=4（相对单位）。单次测量只得到 1 或 4，⟨E⟩ 是重复测量的平均。',
        draw: function (c, W, H, s, d, time, pal) {
          const t = s.theta * Math.PI / 180, p1 = Math.cos(t) ** 2, p2 = Math.sin(t) ** 2, avg = p1 + 4 * p2;
          const xL = W * 0.08, xR = W * 0.47;
          const y2 = H * 0.24, y1 = H * 0.74;
          function yE(e) { return y1 - ((e - 1) / 3) * (y1 - y2); }
          /* levels */
          c.save();
          c.strokeStyle = rgba(pal.fg, 0.22); c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(xL, y2); c.lineTo(xR - W * 0.03, y2); c.moveTo(xL, y1); c.lineTo(xR - W * 0.03, y1); c.stroke();
          /* energy axis */
          const ax = xR;
          c.strokeStyle = rgba(pal.fg, 0.18); c.beginPath(); c.moveTo(ax, y2 - 8); c.lineTo(ax, y1 + 8); c.stroke();
          [1, 2, 3, 4].forEach(function (e) {
            const yy = yE(e);
            c.strokeStyle = rgba(pal.fg, 0.18); c.beginPath(); c.moveTo(ax - 4, yy); c.lineTo(ax + 4, yy); c.stroke();
            txt(c, String(e), ax + 8, yy + 3, { size: 8, color: rgba(pal.fg, 0.42) });
          });
          /* occupation circles */
          const cx = W * 0.22;
          c.globalAlpha = 1;
          dot(c, cx, y2, 8 + 15 * p2, rgba(pal.a2, 0.86));
          dot(c, cx, y1, 8 + 15 * p1, rgba(pal.a1, 0.86));
          c.restore();
          txt(c, 'E₂ = 4', xL, y2 - 12, { size: 10, color: rgba(pal.fg, 0.8), weight: 500 });
          txt(c, 'E₁ = 1', xL, y1 + 19, { size: 10, color: rgba(pal.fg, 0.8), weight: 500 });
          txt(c, 'P₂ ' + (p2 * 100).toFixed(0) + '%', cx + 22, y2 + 4, { size: 9, color: rgba(pal.a2, 0.95) });
          txt(c, 'P₁ ' + (p1 * 100).toFixed(0) + '%', cx + 22, y1 + 4, { size: 9, color: rgba(pal.a1, 0.95) });
          /* expectation marker */
          const ya = yE(avg);
          dashH(c, ya, cx + 40, ax, rgba(pal.a3, 0.7));
          dot(c, ax, ya, 4.2, rgba(pal.a3, 1));
          txt(c, '⟨E⟩ = ' + avg.toFixed(2), ax - 6, ya - 8, { align: 'right', size: 9, color: rgba(pal.a3, 0.98), weight: 500 });
          /* bars */
          const base = H * 0.80, maxH = H * 0.48, bw = Math.min(44, W * 0.075);
          const bx1 = W * 0.62, bx2 = W * 0.80;
          [bx1, bx2].forEach(function (bx) {
            c.fillStyle = rgba(pal.fg, 0.06);
            c.fillRect(bx - bw / 2, base - maxH, bw, maxH);
            c.strokeStyle = rgba(pal.fg, 0.12); c.strokeRect(bx - bw / 2 + 0.5, base - maxH + 0.5, bw - 1, maxH - 1);
          });
          c.fillStyle = rgba(pal.a1, 0.72); c.fillRect(bx1 - bw / 2, base - p1 * maxH, bw, p1 * maxH);
          c.fillStyle = rgba(pal.a2, 0.72); c.fillRect(bx2 - bw / 2, base - p2 * maxH, bw, p2 * maxH);
          txt(c, (p1 * 100).toFixed(0) + '%', bx1, base - p1 * maxH - 6, { align: 'center', size: 9, color: rgba(pal.a1, 0.95) });
          txt(c, (p2 * 100).toFixed(0) + '%', bx2, base - p2 * maxH - 6, { align: 'center', size: 9, color: rgba(pal.a2, 0.95) });
          txt(c, 'P(E₁)', bx1, base + 14, { align: 'center', size: 8, color: rgba(pal.fg, 0.5) });
          txt(c, 'P(E₂)', bx2, base + 14, { align: 'center', size: 8, color: rgba(pal.fg, 0.5) });
          txt(c, 'θ=' + s.theta + '° · 等权叠加在 45°', W - 12, H - 8, { align: 'right', size: 8, color: rgba(pal.fg, 0.38) });
        }
      },
      4: {
        title: '势垒厚度与隧穿概率', desc: '固定 E=1 eV 的电子，拖势垒高度与厚度，看 T 在 log 坐标上指数下滑。',
        init: function () { return { V0: 5, a: 0.5 }; },
        controls: [
          { type: 'slider', key: 'V0', label: '势垒高度 V₀', min: 1.2, max: 10, step: 0.1, format: function (v) { return Number(v).toFixed(1) + ' eV'; } },
          { type: 'slider', key: 'a', label: '势垒厚度 a', min: 0.1, max: 1.5, step: 0.05, format: function (v) { return Number(v).toFixed(2) + ' nm'; } }
        ],
        readouts: [{ k: '衰减常数 κ' }, { k: '透射系数 T' }, { k: '高出能量 V₀−E' }],
        derive: function (s) {
          const E = 1.0;
          const kappa = Math.sqrt(2 * ME * (s.V0 - E) * EV_J) / HBAR; /* m^-1 */
          const T = Math.exp(-2 * kappa * s.a * 1e-9);
          return [
            { v: fmtNum(kappa / 1e9, 2) + ' nm⁻¹', s: 'κ = √(2m(V₀−E))/ħ' },
            { v: sci(T, 2), s: 'T ≈ exp(−2κa)（厚势垒近似）' },
            { v: Number(s.V0 - E).toFixed(1) + ' eV', s: '取 E = 1 eV（电子）' }
          ];
        },
        note: 'E=1 eV 电子、方势垒、厚势垒近似 T≈e^(−2κa)；这一近似适合 E 明显低于 V₀ 的情况，越接近势垒顶越应改用完整散射解。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H);
          const lmin = -14, lmax = 0;
          function Y(T) { return b.y1 - clamp((Math.log10(T) - lmin) / (lmax - lmin), 0, 1) * b.h; }
          const axs = [0.1, 0.5, 0.9, 1.3, 1.5];
          chartFrame(c, b, pal, {
            xs: axs.map(function (a) { return (a - 0.1) / 1.4; }), xLabels: axs.map(function (a) { return a.toFixed(1) + ' nm'; }),
            ys: [0, 5 / 14, 10 / 14, 1], yLabels: ['10⁻¹⁴', '', '', '1']
          });
          /* ticks at 1e-9, 1e-4 */
          [1e-9, 1e-4].forEach(function (T) {
            const yy = Y(T);
            txt(c, '10' + supNum(Math.round(Math.log10(T))), b.x0 - 6, yy, { align: 'right', baseline: 'middle', size: 8, color: rgba(pal.fg, 0.5) });
          });
          const E = 1.0, kappa = Math.sqrt(2 * ME * (s.V0 - E) * EV_J) / HBAR;
          const pts = [];
          for (let i = 0; i <= 160; i++) {
            const a = 0.1 + 1.4 * i / 160;
            const T = Math.exp(-2 * kappa * a * 1e-9);
            pts.push([b.x0 + (i / 160) * b.w, Y(T)]);
          }
          c.save();
          /* clip to plot */
          c.beginPath(); c.rect(b.x0, b.y0, b.w, b.h); c.clip();
          c.beginPath(); c.moveTo(b.x0, b.y1); pts.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(b.x1, b.y1); c.closePath();
          const gr = c.createLinearGradient(0, b.y0, 0, b.y1);
          gr.addColorStop(0, rgba(pal.a1, 0.18)); gr.addColorStop(1, rgba(pal.a1, 0.01));
          c.fillStyle = gr; c.fill();
          curve(c, b, pts, rgba(pal.a1, 0.95), 2);
          c.restore();
          const Tcur = Math.exp(-2 * kappa * s.a * 1e-9);
          const mx = b.x0 + ((s.a - 0.1) / 1.4) * b.w, my = Y(Tcur);
          dashV(c, mx, b.y0, b.y1, rgba(pal.a3, 0.55));
          dot(c, mx, my, 4, rgba(pal.a3, 1));
          const lab = 'a=' + Number(s.a).toFixed(2) + ' nm → T=' + sci(Tcur, 2);
          txt(c, lab, mx > b.x0 + b.w * 0.55 ? mx - 8 : mx + 8, b.y0 + 14, { align: mx > b.x0 + b.w * 0.55 ? 'right' : 'left', size: 9, color: rgba(pal.a3, 0.96), weight: 500 });
          txt(c, '势垒厚度 a（nm） →', b.x1, H - 5, { align: 'right', size: 8, color: rgba(pal.fg, 0.4) });
          txt(c, 'log₁₀ T', b.x0 - 4, b.y0 - 4, { align: 'left', size: 8, color: rgba(pal.fg, 0.4) });
        }
      },
      5: {
        title: '最小不确定波包', desc: 'Δx 越窄，动量空间越宽；两者乘积固定为 ħ/2。',
        init: function () { return { dx: 0.5 }; },
        controls: [{ type: 'slider', key: 'dx', label: '位置不确定度 Δx', min: 0.05, max: 2.0, step: 0.01, format: function (v) { return Number(v).toFixed(2) + ' nm'; } }],
        readouts: [{ k: '位置不确定度 Δx' }, { k: '最小动量不确定度 Δp' }, { k: 'Δp（ eV/c 换算）' }],
        derive: function (s) {
          const dxm = s.dx * 1e-9;
          const dp = HBAR / (2 * dxm);
          const evc = dp * C_LIGHT / EV_J;
          return [
            { v: Number(s.dx).toFixed(2) + ' nm', s: '位置高斯包络的 σ_x' },
            { v: sci(dp, 2) + ' kg·m/s', s: 'Δp = ħ/(2Δx)' },
            { v: fmtNum(evc, 0) + ' eV/c', s: '乘以 c 换算成动量能量单位' }
          ];
        },
        note: '最小不确定态：Δx·Δp = ħ/2（ħ=1.0546×10⁻³⁴ J·s）。上图为 |ψ(x)|²，下图为 |φ(p)|² 的归一化包络；位置轴 ±2 nm，动量轴 ±2000 eV/c。',
        draw: function (c, W, H, s, d, time, pal) {
          const dxm = s.dx * 1e-9, dp = HBAR / (2 * dxm), evc = dp * C_LIGHT / EV_J;
          const L = W < 430 ? 42 : 52, R = W < 430 ? 12 : 16;
          const x0 = L, x1 = W - R;
          const top = { y0: 16, y1: H * 0.44 }, bot = { y0: H * 0.56, y1: H - 24 };
          /* top: position */
          c.save();
          c.strokeStyle = rgba(pal.fg, 0.2); c.lineWidth = 1;
          c.beginPath(); c.moveTo(x0, top.y1); c.lineTo(x1, top.y1); c.stroke();
          dashV(c, (x0 + x1) / 2, top.y0, top.y1, rgba(pal.fg, 0.15));
          txt(c, '位置空间  |ψ(x)|²', x0, top.y0 + 8, { size: 9, color: rgba(pal.fg, 0.68), weight: 500, font: SANS });
          const xMax = 2.0, pts1 = [];
          for (let i = 0; i <= 180; i++) {
            const x = -xMax + 2 * xMax * i / 180;
            const yv = Math.exp(-x * x / (2 * s.dx * s.dx));
            pts1.push([x0 + (i / 180) * (x1 - x0), top.y1 - yv * (top.y1 - top.y0 - 24)]);
          }
          c.beginPath(); c.moveTo(x0, top.y1); pts1.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(x1, top.y1); c.closePath();
          let gr = c.createLinearGradient(0, top.y0, 0, top.y1); gr.addColorStop(0, rgba(pal.a1, 0.22)); gr.addColorStop(1, rgba(pal.a1, 0.01));
          c.fillStyle = gr; c.fill();
          curve(c, top, pts1, rgba(pal.a1, 0.95), 1.9);
          txt(c, '−2 nm', x0 + 2, top.y1 + 12, { size: 8, color: rgba(pal.fg, 0.45) });
          txt(c, '0', (x0 + x1) / 2, top.y1 + 12, { align: 'center', size: 8, color: rgba(pal.fg, 0.45) });
          txt(c, '+2 nm', x1 - 2, top.y1 + 12, { align: 'right', size: 8, color: rgba(pal.fg, 0.45) });
          /* bottom: momentum */
          const pMax = 2000;
          c.strokeStyle = rgba(pal.fg, 0.2); c.beginPath(); c.moveTo(x0, bot.y1); c.lineTo(x1, bot.y1); c.stroke();
          dashV(c, (x0 + x1) / 2, bot.y0, bot.y1, rgba(pal.fg, 0.15));
          txt(c, '动量空间  |φ(p)|²', x0, bot.y0 + 8, { size: 9, color: rgba(pal.fg, 0.68), weight: 500, font: SANS });
          const pts2 = [];
          for (let i = 0; i <= 180; i++) {
            const p = -pMax + 2 * pMax * i / 180;
            const yv = Math.exp(-p * p / (2 * evc * evc));
            pts2.push([x0 + (i / 180) * (x1 - x0), bot.y1 - yv * (bot.y1 - bot.y0 - 24)]);
          }
          c.beginPath(); c.moveTo(x0, bot.y1); pts2.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(x1, bot.y1); c.closePath();
          gr = c.createLinearGradient(0, bot.y0, 0, bot.y1); gr.addColorStop(0, rgba(pal.a2, 0.24)); gr.addColorStop(1, rgba(pal.a2, 0.01));
          c.fillStyle = gr; c.fill();
          curve(c, bot, pts2, rgba(pal.a2, 0.95), 1.9);
          txt(c, '−2000 eV/c', x0 + 2, bot.y1 + 12, { size: 8, color: rgba(pal.fg, 0.45) });
          txt(c, '0', (x0 + x1) / 2, bot.y1 + 12, { align: 'center', size: 8, color: rgba(pal.fg, 0.45) });
          txt(c, '+2000 eV/c', x1 - 2, bot.y1 + 12, { align: 'right', size: 8, color: rgba(pal.fg, 0.45) });
          /* reciprocal arrows */
          txt(c, 'Δx = ' + Number(s.dx).toFixed(2) + ' nm', x0 + 8, top.y0 + 26, { size: 8.5, color: rgba(pal.a1, 0.9) });
          txt(c, 'Δp = ' + fmtNum(evc, 0) + ' eV/c', x0 + 8, bot.y0 + 26, { size: 8.5, color: rgba(pal.a2, 0.9) });
          c.restore();
        }
      },
      6: {
        title: '氢原子能级阶梯', desc: '主量子数 n 每加一，能级越来越挤、离 0 越近。',
        init: function () { return { n: 2 }; },
        controls: [{ type: 'slider', key: 'n', label: '主量子数 n', min: 1, max: 6, step: 1, format: function (v) { return 'n = ' + v; } }],
        readouts: [{ k: '能级 E_n' }, { k: '简并度 n²（含自旋 2n²）' }, { k: '玻尔半径 n²a₀' }, { k: 'n→1 光子 λ' }],
        derive: function (s) {
          const E = -13.6 / (s.n * s.n);
          let lam = '—';
          if (s.n > 1) lam = fmtNum(1239.84 / (13.6 * (1 - 1 / (s.n * s.n))), 1) + ' nm';
          return [
            { v: fmtNum(E, 3) + ' eV', s: 'E_n = −13.6 eV/n²' },
            { v: s.n * s.n + ' 重', s: '不计自旋 n²；计自旋 2n² = ' + 2 * s.n * s.n },
            { v: fmtNum(0.529 * s.n * s.n, 2) + ' Å', s: '玻尔模型轨道半径（a₀=0.529 Å）' },
            { v: lam, s: s.n > 1 ? 'ΔE=13.6(1−1/n²) eV，λ=1240/ΔE' : 'n=1 已是基态' }
          ];
        },
        note: '能级取自 E_n=−13.6 eV/n²；n→1 跃迁属于 Lyman 系（示意，λ=1239.84/ΔE eV·nm）；轨道半径按玻尔模型 n²a₀。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H);
          const ys = [0, 0.25, 0.5, 0.75, 1];
          chartFrame(c, b, pal, { xs: [], ys: [0, 0.5, 0.75, 1], yLabels: ['−13.6', '−6.8', '−3.4', '0'] });
          txt(c, 'E / eV', b.x0 - 4, b.y0 - 5, { size: 8, color: rgba(pal.fg, 0.42) });
          function yE(E) { return b.y1 - ((E + 13.6) / 13.6) * b.h; }
          const xL = b.x0 + 26, xR = b.x1 - 6;
          for (let n = 1; n <= 6; n++) {
            const E = -13.6 / (n * n), yy = yE(E);
            const on = n === s.n;
            c.save();
            c.strokeStyle = on ? rgba(pal.a1, 0.95) : rgba(pal.fg, 0.25);
            c.lineWidth = on ? 2 : 1.1;
            c.beginPath(); c.moveTo(xL, yy); c.lineTo(xR, yy); c.stroke();
            if (on) {
              c.shadowColor = rgba(pal.a1, 0.8); c.shadowBlur = 10;
              c.beginPath(); c.moveTo(xL, yy); c.lineTo(xR, yy); c.stroke();
            }
            c.restore();
            txt(c, 'n=' + n, xL - 4, yy - 3, { align: 'right', size: 8, color: on ? rgba(pal.a1, 0.95) : rgba(pal.fg, 0.48) });
            txt(c, fmtNum(E, 2) + ' eV', xR - 2, yy - 3, { align: 'right', size: 8, color: on ? rgba(pal.a1, 0.9) : rgba(pal.fg, 0.36) });
            if (on) dot(c, xL, yy, 3.8, rgba(pal.a1, 1));
          }
          if (s.n > 1) {
            const yTop = yE(-13.6 / (s.n * s.n)), yBot = yE(-13.6);
            const ax = xL + 36;
            c.save();
            c.strokeStyle = rgba(pal.a3, 0.85); c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(ax, yTop + 6); c.lineTo(ax, yBot - 8); c.stroke();
            c.beginPath(); c.moveTo(ax - 4, yBot - 14); c.lineTo(ax, yBot - 6); c.lineTo(ax + 4, yBot - 14); c.stroke();
            c.restore();
            txt(c, 'n→1  ·  ' + fmtNum(1239.84 / (13.6 * (1 - 1 / (s.n * s.n))), 1) + ' nm', ax + 8, (yTop + yBot) / 2, { size: 9, color: rgba(pal.a3, 0.95), weight: 500 });
          } else {
            txt(c, '基态 · 最稳定', xL + 40, yE(-13.6) - 8, { size: 9, color: rgba(pal.a1, 0.9) });
          }
        }
      },
      7: {
        title: '自旋测量方向与概率', desc: '初态 |↑⟩，把测量轴从 z 轴转向 x 轴，看出 ±ħ/2 的概率怎样此消彼长。',
        init: function () { return { theta: 60 }; },
        controls: [{ type: 'slider', key: 'theta', label: '测量轴与 z 轴夹角 θ', min: 0, max: 180, step: 1, format: function (v) { return v + '°'; } }],
        readouts: [{ k: 'P(+ħ/2)' }, { k: 'P(−ħ/2)' }, { k: '测量轴 θ' }],
        derive: function (s) {
          const t = s.theta * Math.PI / 180, pu = Math.cos(t / 2) ** 2, pd = Math.sin(t / 2) ** 2;
          return [
            { v: (pu * 100).toFixed(1) + '%', s: 'cos²(θ/2)' },
            { v: (pd * 100).toFixed(1) + '%', s: 'sin²(θ/2)' },
            { v: s.theta + '°', s: 'θ=0° 沿 +z；θ=90° 沿 +x' }
          ];
        },
        note: '初态 |↑⟩（S_z=+ħ/2）；测量轴在 x–z 平面内与 +z 成 θ。P(±ħ/2)=cos²/sin²(θ/2)。Bloch 箭头指向测量轴。',
        draw: function (c, W, H, s, d, time, pal) {
          const t = s.theta * Math.PI / 180, pu = Math.cos(t / 2) ** 2, pd = Math.sin(t / 2) ** 2;
          const cx = W * 0.27, cy = H * 0.51, R = Math.min(W * 0.17, H * 0.35);
          /* sphere / circle */
          c.save();
          c.strokeStyle = rgba(pal.fg, 0.22); c.lineWidth = 1.2;
          c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = rgba(pal.fg, 0.13); c.setLineDash([3, 4]);
          c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.stroke();
          c.beginPath(); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.stroke();
          c.setLineDash([]);
          /* vector */
          const vx = cx + Math.sin(t) * R, vy = cy - Math.cos(t) * R;
          c.strokeStyle = rgba(pal.a3, 0.96); c.lineWidth = 2.2; c.lineCap = 'round';
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(vx, vy); c.stroke();
          c.fillStyle = rgba(pal.a3, 1);
          c.beginPath(); c.arc(vx, vy, 4.2, 0, Math.PI * 2); c.fill();
          /* angle arc */
          c.strokeStyle = rgba(pal.a1, 0.8); c.lineWidth = 1.4;
          c.beginPath(); c.arc(cx, cy, R * 0.42, -Math.PI / 2, -Math.PI / 2 + t); c.stroke();
          c.restore();
          txt(c, '|↑⟩', cx, cy - R - 7, { align: 'center', size: 10, color: rgba(pal.fg, 0.8), weight: 500, font: SANS });
          txt(c, '|↓⟩', cx, cy + R + 15, { align: 'center', size: 10, color: rgba(pal.fg, 0.6), weight: 500, font: SANS });
          txt(c, 'Bloch 方向', cx, cy + R + 30, { align: 'center', size: 8, color: rgba(pal.fg, 0.4) });
          dashV(c, vx, cy - R - 3, vy, rgba(pal.a3, 0.28));
          txt(c, 'θ=' + s.theta + '°', cx + R + 8, cy - R * 0.78, { size: 8.5, color: rgba(pal.a3, 0.9) });
          /* bars */
          const bx = W * 0.58, bw = W * 0.30;
          const rows = [{ y: H * 0.37, p: pu, col: pal.a1, lab: 'P(+ħ/2)' }, { y: H * 0.63, p: pd, col: pal.a2, lab: 'P(−ħ/2)' }];
          rows.forEach(function (r) {
            c.fillStyle = rgba(pal.fg, 0.07); c.fillRect(bx, r.y, bw, 11);
            c.fillStyle = rgba(r.col, 0.78); c.fillRect(bx, r.y, bw * r.p, 11);
            txt(c, r.lab, bx, r.y - 8, { size: 9, color: rgba(pal.fg, 0.72), weight: 500, font: SANS });
            txt(c, (r.p * 100).toFixed(1) + '%', bx + bw, r.y - 8, { align: 'right', size: 10, color: rgba(r.col, 0.98), weight: 500 });
          });
          txt(c, 'cos²(θ/2) 与 sin²(θ/2) 此消彼长', bx, H - 12, { size: 8, color: rgba(pal.fg, 0.4) });
        }
      },
      8: {
        title: '变分法：永远压不到真值以下', desc: '调高斯试探波函数的宽度 r，E_var 在下界 ½ħω 上方找最低点。',
        init: function () { return { r: 1.4 }; },
        controls: [{ type: 'slider', key: 'r', label: '试探宽度参数 r', min: 0.4, max: 3.0, step: 0.02, format: function (v) { return Number(v).toFixed(2); } }],
        readouts: [{ k: 'E_var / (ħω)' }, { k: '精确基态' }, { k: '高估基态' }],
        derive: function (s) {
          const ev = 0.25 * (s.r + 1 / s.r);
          return [
            { v: ev.toFixed(4), s: '¼(r + 1/r)，试探态能量期望' },
            { v: '0.5000 ħω', s: '谐振子真实基态能量' },
            { v: fmtNum((ev - 0.5) / 0.5 * 100, 1) + '%', s: '恒 ≥ 0，r=1 时取等号' }
          ];
        },
        note: '取试探波函数 ψ∝e^{−r·mωx²/(2ħ)}，对谐振子 H=p²/2m+½mω²x² 得 E_var/(ħω)=¼(r+1/r)≥½，r=1 时等于精确值。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H);
          function Y(v) { return (v - 0.45) / 0.45; }
          chartFrame(c, b, pal, {
            xs: [0, (0.5 - 0.4) / 2.6, (1 - 0.4) / 2.6, (1.5 - 0.4) / 2.6, (2 - 0.4) / 2.6, (2.5 - 0.4) / 2.6, 1],
            xLabels: ['0.4', '0.5', '1', '1.5', '2', '2.5', '3'],
            ys: [0, Y(0.5), Y(0.6), Y(0.7), Y(0.8), Y(0.9)], yLabels: ['0.45', '0.50', '0.60', '0.70', '0.80', '0.90']
          });
          /* forbidden zone below 0.5 */
          c.fillStyle = rgba(pal.a2, 0.07);
          c.fillRect(b.x0, b.y1 - b.h * Y(0.5), b.w, b.h * Y(0.5));
          const pts = [];
          for (let i = 0; i <= 160; i++) {
            const r = 0.4 + 2.6 * i / 160;
            pts.push([b.x0 + (i / 160) * b.w, b.y1 - b.h * Y(0.25 * (r + 1 / r))]);
          }
          curve(c, b, pts, rgba(pal.a1, 0.95), 2);
          const yExact = b.y1 - b.h * Y(0.5);
          dashH(c, yExact, b.x0, b.x1, rgba(pal.a2, 0.75));
          txt(c, '精确基态 ½ħω', b.x1 - 6, yExact - 6, { align: 'right', size: 8.5, color: rgba(pal.a2, 0.95), weight: 500 });
          const r = s.r, ev = 0.25 * (r + 1 / r);
          const mx = b.x0 + ((r - 0.4) / 2.6) * b.w, my = b.y1 - b.h * Y(ev);
          dashV(c, mx, b.y0, b.y1, rgba(pal.a3, 0.55));
          dot(c, mx, my, 4.2, rgba(pal.a3, 1));
          txt(c, 'r=' + Number(r).toFixed(2) + ' → ' + ev.toFixed(3), clamp(mx + 7, b.x0 + 4, b.x1 - 96), my - 8, { size: 9, color: rgba(pal.a3, 0.96), weight: 500 });
          txt(c, '试探宽度 r →', b.x1, H - 5, { align: 'right', size: 8, color: rgba(pal.fg, 0.4) });
          txt(c, 'E_var /(ħω)', b.x0 - 4, b.y0 - 5, { size: 8, color: rgba(pal.fg, 0.42) });
        }
      },
      9: {
        title: '卢瑟福散射：前向增强', desc: '库仑势的一阶玻恩近似；固定能量，截面在极小角急剧上扬。',
        init: function () { return { theta: 60 }; },
        controls: [{ type: 'slider', key: 'theta', label: '散射角 θ', min: 20, max: 170, step: 1, format: function (v) { return v + '°'; } }],
        readouts: [{ k: '相对 dσ/dΩ（θ=90° 归一）' }, { k: '散射角 θ' }, { k: '能量依赖' }],
        derive: function (s) {
          const th = s.theta * Math.PI / 180;
          const rel = Math.pow(Math.sin(Math.PI / 4) / Math.sin(th / 2), 4);
          return [
            { v: sci(rel, 2) + ' ×', s: 'dσ/dΩ ∝ 1/sin⁴(θ/2)（固定 E）' },
            { v: s.theta + '°', s: '前向（小角）显著增强' },
            { v: '∝ 1/E²', s: '固定角度时，能量越高散射越弱' }
          ];
        },
        note: '库仑势一阶玻恩近似给出卢瑟福公式 dσ/dΩ ∝ 1/(E² sin⁴(θ/2))；固定 E、θ=90° 归一为 1。仅示意角度依赖，未计屏蔽与自旋。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H);
          function Y(rel) { return clamp((Math.log10(rel) + 1) / 4, 0, 1); }
          chartFrame(c, b, pal, {
            xs: [0, 0.2, 0.4, 0.6, 0.8, 1], xLabels: ['20°', '50°', '80°', '110°', '140°', '170°'],
            ys: [0, 0.25, 0.5, 0.75, 1], yLabels: ['0.1', '1', '10', '100', '1000']
          });
          const pts = [];
          for (let i = 0; i <= 160; i++) {
            const th = (20 + 150 * i / 160) * Math.PI / 180;
            const rel = Math.pow(Math.sin(Math.PI / 4) / Math.sin(th / 2), 4);
            pts.push([b.x0 + (i / 160) * b.w, b.y1 - b.h * Y(rel)]);
          }
          c.save(); c.beginPath(); c.rect(b.x0, b.y0, b.w, b.h); c.clip();
          c.beginPath(); c.moveTo(pts[0][0], b.y1); pts.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(pts[pts.length - 1][0], b.y1); c.closePath();
          const gr = c.createLinearGradient(0, b.y0, 0, b.y1); gr.addColorStop(0, rgba(pal.a1, 0.20)); gr.addColorStop(1, rgba(pal.a1, 0.01));
          c.fillStyle = gr; c.fill(); curve(c, b, pts, rgba(pal.a1, 0.95), 2);
          c.restore();
          const th = s.theta * Math.PI / 180, rel = Math.pow(Math.sin(Math.PI / 4) / Math.sin(th / 2), 4);
          const mx = b.x0 + ((s.theta - 20) / 150) * b.w, my = b.y1 - b.h * Y(rel);
          dashV(c, mx, b.y0, b.y1, rgba(pal.a3, 0.55));
          dot(c, mx, my, 4.2, rgba(pal.a3, 1));
          txt(c, 'θ=' + s.theta + '° → ' + sci(rel, 2) + '×', mx > b.x0 + b.w * 0.55 ? mx - 8 : mx + 8, b.y0 + 14, { align: mx > b.x0 + b.w * 0.55 ? 'right' : 'left', size: 9, color: rgba(pal.a3, 0.96), weight: 500 });
          txt(c, 'θ（度） →', b.x1, H - 5, { align: 'right', size: 8, color: rgba(pal.fg, 0.4) });
          txt(c, '相对 dσ/dΩ（log）', b.x0 - 4, b.y0 - 5, { size: 8, color: rgba(pal.fg, 0.42) });
        }
      },
      10: {
        title: 'CHSH：跨越 2 的那条曲线', desc: '把 Bob 的测量角 θ 从 0° 拖到 90°，看量子 S 怎样越过定域上界 2。',
        init: function () { return { theta: 45 }; },
        controls: [{ type: 'slider', key: 'theta', label: 'Bob 基角 b = θ', min: 0, max: 90, step: 1, format: function (v) { return v + '°'; } }],
        readouts: [{ k: 'CHSH 组合量 S' }, { k: '定域实在论上界' }, { k: '超出 2 的幅度' }],
        derive: function (s) {
          const t = s.theta * Math.PI / 180, S = 2 * (Math.cos(t) + Math.sin(t));
          return [
            { v: S.toFixed(3), s: 'S=2(cosθ+sinθ)，取 |Φ⁺⟩' },
            { v: '2.000', s: '定域隐变量理论：|S| ≤ 2' },
            { v: '+' + Math.max(0, S - 2).toFixed(3), s: 'θ=45° 时达 2√2 ≈ 2.828' }
          ];
        },
        note: '取 |Φ⁺⟩=(|00⟩+|11⟩)/√2，a=0°、a′=90°、b=θ、b′=θ+90°，E(a,b)=cos(a−b)，得 S=2(cosθ+sinθ)。定域实在论 |S|≤2；量子上限 2√2（Tsirelson 界）。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H);
          function Y(S) { return (S - 1.8) / 1.2; }
          chartFrame(c, b, pal, {
            xs: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1], xLabels: ['0°', '15°', '30°', '45°', '60°', '75°', '90°'],
            ys: [Y(2), Y(2.2), Y(2.4), Y(2.6), Y(2.8), Y(3)], yLabels: ['2.0', '2.2', '2.4', '2.6', '2.8', '3.0']
          });
          /* shade violation region */
          c.save(); c.beginPath(); c.rect(b.x0, b.y0, b.w, b.h); c.clip();
          const pts = [];
          for (let i = 0; i <= 120; i++) {
            const th = (Math.PI / 2) * i / 120;
            const S = 2 * (Math.cos(th) + Math.sin(th));
            pts.push([b.x0 + (i / 120) * b.w, b.y1 - b.h * Y(S)]);
          }
          c.beginPath();
          const y2 = b.y1 - b.h * Y(2);
          c.moveTo(pts[0][0], y2);
          pts.forEach(function (p) { c.lineTo(p[0], p[1]); });
          c.lineTo(pts[pts.length - 1][0], y2); c.closePath();
          c.fillStyle = rgba(pal.a1, 0.11); c.fill();
          c.restore();
          dashH(c, b.y1 - b.h * Y(2), b.x0, b.x1, rgba(pal.a2, 0.85), [5, 4]);
          dashH(c, b.y1 - b.h * Y(2 * Math.SQRT2), b.x0, b.x1, rgba(pal.a3, 0.65), [2, 4]);
          curve(c, b, pts, rgba(pal.a1, 0.97), 2.2);
          txt(c, '定域上界 2', b.x0 + 6, b.y1 - b.h * Y(2) - 6, { size: 8.5, color: rgba(pal.a2, 0.96) });
          txt(c, 'Tsirelson 2√2', b.x1 - 6, b.y1 - b.h * Y(2 * Math.SQRT2) - 6, { align: 'right', size: 8.5, color: rgba(pal.a3, 0.9) });
          const th = s.theta * Math.PI / 180, S = 2 * (Math.cos(th) + Math.sin(th));
          const mx = b.x0 + (s.theta / 90) * b.w, my = b.y1 - b.h * Y(S);
          dashV(c, mx, b.y0, b.y1, rgba(pal.fg, 0.25));
          dot(c, mx, my, 4.4, rgba(pal.a3, 1));
          txt(c, 'S = ' + S.toFixed(3), mx > b.x0 + b.w * 0.68 ? mx - 8 : mx + 8, Math.max(b.y0 + 14, my - 8), { align: mx > b.x0 + b.w * 0.68 ? 'right' : 'left', size: 9.5, color: rgba(pal.a3, 0.98), weight: 500 });
          txt(c, 'Bob 基角 θ →', b.x1, H - 5, { align: 'right', size: 8, color: rgba(pal.fg, 0.4) });
          txt(c, 'CHSH 组合量 S', b.x0 - 4, b.y0 - 5, { size: 8, color: rgba(pal.fg, 0.42) });
        }
      },
      11: {
        title: 'Grover 振幅放大', desc: '拖数据库规模 N 与迭代次数 k；成功概率先升后降，最优 k 约 (π/4)√N。',
        init: function () { return { N: 64, k: 5 }; },
        controls: [
          { type: 'slider', key: 'N', label: '条目数 N', min: 4, max: 256, step: 4, format: function (v) { return 'N = ' + v; } },
          { type: 'slider', key: 'k', label: 'Grover 迭代 k', min: 0, max: 14, step: 1, format: function (v) { return 'k = ' + v; } }
        ],
        readouts: [{ k: '成功概率 P(k)' }, { k: '最优迭代 k_opt' }, { k: '经典平均查询 N/2' }],
        derive: function (s) {
          const ang = Math.asin(1 / Math.sqrt(s.N));
          const P = Math.sin((2 * s.k + 1) * ang) ** 2;
          const kopt = Math.round((Math.PI / (2 * ang) - 1) / 2);
          return [
            { v: (P * 100).toFixed(1) + '%', s: 'sin²[(2k+1)·arcsin(1/√N)]（理想）' },
            { v: 'k = ' + kopt, s: '约 (π/4)√N；此时 P≈' + (Math.sin((2 * kopt + 1) * ang) ** 2 * 100).toFixed(1) + '%' },
            { v: fmtNum(s.N / 2, 1) + ' 次', s: '无序经典搜索的平均查询数' }
          ];
        },
        note: '理想无噪声 Grover 振幅放大；N 为条目数，k 为查询次数。最优 k 取整后随 N 增大而增大；实际设备还受退相干、门错误与 oracle 代价限制。',
        draw: function (c, W, H, s, d, time, pal) {
          const b = chartBox(W, H);
          const ang = Math.asin(1 / Math.sqrt(s.N));
          function Pof(k) { return Math.sin((2 * k + 1) * ang) ** 2; }
          function X(k) { return b.x0 + (k / 14) * b.w; }
          chartFrame(c, b, pal, {
            xs: [0, 2 / 14, 4 / 14, 6 / 14, 8 / 14, 10 / 14, 12 / 14, 1], xLabels: ['0', '2', '4', '6', '8', '10', '12', '14'],
            ys: [0, 0.25, 0.5, 0.75, 1], yLabels: ['0', '.25', '.50', '.75', '1']
          });
          const pts = [];
          for (let i = 0; i <= 140; i++) {
            const k = 14 * i / 140;
            pts.push([X(k), b.y1 - Pof(k) * b.h]);
          }
          c.save(); c.beginPath(); c.rect(b.x0, b.y0, b.w, b.h); c.clip();
          c.beginPath(); c.moveTo(X(0), b.y1); pts.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(X(14), b.y1); c.closePath();
          const gr = c.createLinearGradient(0, b.y0, 0, b.y1); gr.addColorStop(0, rgba(pal.a1, 0.20)); gr.addColorStop(1, rgba(pal.a1, 0.01));
          c.fillStyle = gr; c.fill(); curve(c, b, pts, rgba(pal.a1, 0.95), 2);
          c.restore();
          const kopt = Math.round((Math.PI / (2 * ang) - 1) / 2);
          if (kopt >= 0 && kopt <= 14) {
            dashV(c, X(kopt), b.y0, b.y1, rgba(pal.a2, 0.65));
            txt(c, 'k_opt=' + kopt, clamp(X(kopt) + 5, b.x0 + 2, b.x1 - 44), b.y0 + 12, { size: 8.5, color: rgba(pal.a2, 0.95) });
          }
          const p = Pof(s.k), mx = X(s.k), my = b.y1 - p * b.h;
          dashV(c, mx, b.y0, b.y1, rgba(pal.a3, 0.42));
          dot(c, mx, my, 4.4, rgba(pal.a3, 1));
          txt(c, 'k=' + s.k + ' → ' + (p * 100).toFixed(1) + '%', mx > b.x0 + b.w * 0.62 ? mx - 8 : mx + 8, Math.max(b.y0 + 14, my - 8), { align: mx > b.x0 + b.w * 0.62 ? 'right' : 'left', size: 9, color: rgba(pal.a3, 0.98), weight: 500 });
          txt(c, 'Grover 迭代 k →', b.x1, H - 5, { align: 'right', size: 8, color: rgba(pal.fg, 0.4) });
          txt(c, '成功概率', b.x0 - 4, b.y0 - 5, { size: 8, color: rgba(pal.fg, 0.42) });
        }
      },
      12: {
        title: '五条前沿坐标', desc: '点一个方向，看教程速查表里它现在走到哪、卡在哪。',
        frontier: true,
        topics: [
          { name: '量子模拟', text: '用量子系统模拟难算的多体系统（如材料、分子、自旋模型）；是当前量子计算最被看好的近期应用方向之一。' },
          { name: '拓扑物态', text: '拓扑绝缘体的表面 / 边缘态受拓扑保护，不易被局域扰动破坏；转角石墨烯中出现关联绝缘态与超导，是凝聚态前沿。' },
          { name: '量子引力', text: '圈量子引力、弦论 / 全息对偶（AdS/CFT）都在尝试统一引力与量子；黑洞信息与引力-量子统一仍是开放问题。' },
          { name: '量子传感与计量', text: '利用纠缠、压缩态突破标准量子极限，提升时间、磁场、引力波等测量的灵敏度。' },
          { name: 'NISQ 与量子纠错', text: '含噪中等规模量子（NISQ）之后，逻辑量子比特与表面码量子纠错是关键方向；2019 年谷歌“量子霸权”是里程碑之一。' }
        ],
        note: '整理自教程 summary.md 第 12 节（定性）；前沿进展很快，此处只保留教程中的坐标，不当作最新进展。'
      }
    };

    Lab.register({
      id: 'ai-guided-science', n: 22, name: 'AI 带我畅游科学', repo: 'Science Lab',
      source: 'https://github.com/lianjingfan4-cloud/science-lab/tree/main/ai-guided-science',
      sourceLabel: '看原项目 README →',
      short: '沿 12 章量子力学路线，边猜边玩 12 个小实验。',
      lede: '原项目是一套可复现的量子力学教程（12 章正文、45 张图）与 FEniCS / 气动 / 喷管 MOC 实验合集。这里沿着教程的 12 章路线，把每章做成一张向导卡、一道先猜后看的题和一个小实验；公式与结论取自教程速查表，小实验是教学示意。',
      hint: '先选一章 → 在读向导卡时先猜一个答案 → 再拖小实验的滑块验证；已探索章节会在路线图上点亮。',
      mount: function (root) {
        const shell = el('div', 'lsc-shell lsc-ai');
        root.appendChild(shell);
        let pal = palette();
        let chart = null;
        let state = { ch: 0 };
        const visited = new Set();
        const picks = {};
        const correct = new Set();

        /* head / route map */
        const mapPanel = el('div', 'lsc-panel');
        const headRow = el('div', 'lsc-ai-progress-row');
        const kick = el('p', 'lsc-kicker', '12 章 · 量子力学探索路线');
        kick.style.margin = '0';
        const prog = el('div', 'lsc-progress');
        prog.setAttribute('role', 'progressbar');
        prog.setAttribute('aria-label', '已探索章节');
        prog.setAttribute('aria-valuemin', '0');
        prog.setAttribute('aria-valuemax', '12');
        const progBar = el('i');
        prog.appendChild(progBar);
        const countEl = el('span', 'lsc-ai-count');
        countEl.setAttribute('aria-live', 'polite');
        headRow.appendChild(kick); headRow.appendChild(prog); headRow.appendChild(countEl);
        mapPanel.appendChild(headRow);
        const mapWrap = el('div', 'lsc-ai-map');
        mapWrap.style.marginTop = '10px';
        mapPanel.appendChild(mapWrap);
        mapPanel.appendChild(el('p', 'lsc-note', '路线与章名取自仓库 量子力学/README.md 的目录表；探索记录只保留在本次页面会话。'));
        shell.appendChild(mapPanel);

        const mapBtns = {};
        ROUTES.forEach(function (route) {
          const col = el('div', 'lsc-route');
          col.appendChild(el('span', 'lsc-route-name', route.label));
          const row = el('div', 'lsc-chips');
          route.items.forEach(function (n) {
            const ch = CH[n - 1];
            const b = btn('lsc-chip');
            b.innerHTML = '<i>' + pad2(n) + '</i> ' + ch.short;
            b.title = '第 ' + n + ' 章 · ' + ch.title;
            b.setAttribute('aria-label', '第 ' + n + ' 章 ' + ch.title);
            b.addEventListener('click', function () { selectChapter(n); });
            row.appendChild(b);
            mapBtns[n] = b;
          });
          col.appendChild(row);
          mapWrap.appendChild(col);
        });

        const main = el('div', 'lsc-ai-main');
        const guideHost = el('div');
        const demoHost = el('div');
        main.appendChild(guideHost); main.appendChild(demoHost);
        shell.appendChild(main);
        const nextHost = el('div');
        shell.appendChild(nextHost);

        const details = el('details', 'lsc-details');
        details.appendChild(el('summary', null, '原项目里还有什么 · 以及本页的边界'));
        details.appendChild(el('p', 'lsc-note', 'ai-guided-science（AI 带我畅游科学）实际包含：12 章量子力学教程（约 41,029 汉字、45 张 Python 生成图、逐章 index.md + generate_plots.py）、FEniCS_demo（泊松 / 对流 / 弹性波 / 拓扑优化）、aero / aero2（圆筒截面与翼型气动流场）、DCD_Nozzle_MOC.m（喷管特征线法）、phenomena.json（科学现象索引）与权函数法文献库。本页只摘量子力学 12 章；每章的小实验是依据速查表和目录主题重写的教学示意，不是原图或原数值实验。'));
        const tags = el('div', 'lsc-inline-tags');
        ['12 章 · 41,029 字', '45 张图', 'FEniCS', 'Gmsh + Fluent', 'MATLAB MOC', '权函数文献'].forEach(function (t) { tags.appendChild(el('span', 'lsc-tag', t)); });
        details.appendChild(tags);
        shell.appendChild(details);

        function pad2(n) { return (n < 10 ? '0' : '') + n; }
        function teardownChart() {
          if (chart && chart.stage) { try { chart.stage.destroy(); } catch (_) {} }
          chart = null;
        }
        function updateMap() {
          CH.forEach(function (ch) {
            const b = mapBtns[ch.n]; if (!b) return;
            b.classList.toggle('done', visited.has(ch.n));
            b.setAttribute('aria-pressed', state.ch === ch.n ? 'true' : 'false');
          });
        }
        function updateProgress() {
          progBar.style.width = ((visited.size / 12) * 100).toFixed(1) + '%';
          prog.setAttribute('aria-valuenow', String(visited.size));
          countEl.innerHTML = '已探索 <b>' + visited.size + '</b> / 12 · 答对 <b>' + correct.size + '</b>';
        }
        function renderGuide() {
          const ch = CH[state.ch - 1];
          guideHost.innerHTML = '';
          const g = el('div', 'lsc-guide');
          const top = el('div', 'lsc-guide-top');
          top.appendChild(el('span', 'lsc-guide-ch', 'CHAPTER ' + pad2(ch.n) + ' / 12'));
          top.appendChild(el('span', 'lsc-guide-meta', '≈ ' + ch.chars.toLocaleString('en-US') + ' 字 · ' + ch.figs + ' 图 · 对应 index.md'));
          g.appendChild(top);
          g.appendChild(el('h3', null, ch.title));
          g.appendChild(el('p', 'lsc-guide-theme', ch.theme));
          g.appendChild(el('p', 'lsc-guide-idea', ch.idea));
          const eq = el('div', 'lsc-eqblock', ch.formula);
          g.appendChild(eq);

          const pred = el('div', 'lsc-predict');
          const q = el('p', 'lsc-predict-q');
          q.innerHTML = '<b>先猜一下 · </b>' + ch.predict.q;
          pred.appendChild(q);
          const pick = picks[ch.n];
          ch.predict.opts.forEach(function (opt, i) {
            const b = btn('lsc-predict-opt', String.fromCharCode(65 + i) + '. ' + opt);
            if (pick != null) {
              b.disabled = true;
              if (i === ch.predict.ans) b.classList.add('is-right');
              if (i === pick && i !== ch.predict.ans) b.classList.add('is-wrong');
              if (i === pick) b.setAttribute('aria-pressed', 'true');
            } else {
              b.addEventListener('click', function () {
                picks[ch.n] = i;
                if (i === ch.predict.ans) correct.add(ch.n); else correct.delete(ch.n);
                renderGuide(); updateProgress();
              });
            }
            pred.appendChild(b);
          });
          const fb = el('div', 'lsc-feedback');
          fb.setAttribute('role', 'status');
          fb.setAttribute('aria-live', 'polite');
          if (pick != null) {
            const ok = pick === ch.predict.ans;
            fb.classList.add('is-on');
            fb.innerHTML = (ok ? '<b>答对了。</b>' : '<b>这次没选中，正确答案是 ' + String.fromCharCode(65 + ch.predict.ans) + '。</b>') + ' ' + ch.predict.why;
          }
          pred.appendChild(fb);
          g.appendChild(pred);
          g.appendChild(el('p', 'lsc-note', '小提醒：先猜再看反馈，比直接拖滑块更容易记住。向导卡与公式来自原教程，反馈与例子的数值是教学示意。'));
          guideHost.appendChild(g);
        }
        function renderNext() {
          const ch = CH[state.ch - 1];
          nextHost.innerHTML = '';
          const row = el('div', 'lsc-next-row');
          row.appendChild(el('span', 'lsc-label', '接着探索'));
          ch.next.forEach(function (n) {
            const nx = CH[n - 1];
            const b = btn('lsc-next-btn');
            b.innerHTML = '<i>→ ' + pad2(n) + '</i> ' + nx.title;
            b.addEventListener('click', function () { selectChapter(n); });
            row.appendChild(b);
          });
          nextHost.appendChild(row);
        }
        function buildFrontier(host, d) {
          const wrap = el('div', 'lsc-frontier-list');
          const text = el('div', 'lsc-frontier-text');
          text.setAttribute('aria-live', 'polite');
          let active = 0;
          const chipList = chips(d.topics.map(function (t) { return { label: t.name }; }), {
            active: 0, ariaLabel: '前沿专题',
            onPick: function (i) { active = i; chipList.setActive(i); renderTopic(); }
          });
          wrap.appendChild(chipList.el); wrap.appendChild(text);
          function renderTopic() {
            text.innerHTML = '';
            text.appendChild(el('b', null, d.topics[active].name));
            text.appendChild(document.createTextNode(d.topics[active].text));
          }
          renderTopic();
          host.appendChild(wrap);
        }
        function buildDemo(n) {
          teardownChart();
          demoHost.innerHTML = '';
          const d = DEMOS[n];
          const head = el('div', 'lsc-demo-head');
          const left = el('div');
          left.appendChild(el('p', 'lsc-label', '动手小实验 · MINI LAB'));
          left.appendChild(el('h3', null, d.title));
          head.appendChild(left);
          head.appendChild(el('span', 'lsc-tag', '教学示意'));
          demoHost.appendChild(head);
          demoHost.appendChild(el('p', 'lsc-demo-desc', d.desc));
          if (d.frontier) {
            buildFrontier(demoHost, d);
            demoHost.appendChild(el('p', 'lsc-note', d.note || ''));
            return;
          }
          const stateDemo = d.init();
          const chartHost = el('div');
          demoHost.appendChild(chartHost);
          const stage = sceneStage(chartHost, {
            cls: 'lsc-chart-wrap', label: '第 ' + n + ' 章动手小实验：' + d.title,
            height: function (w) { return clamp(w * 0.44, 190, 250); }, minH: 180
          });
          const ctlHost = el('div', 'lsc-demo-controls');
          demoHost.appendChild(ctlHost);
          const statHost = el('div');
          demoHost.appendChild(statHost);
          const stats = makeStats(statHost, d.readouts);
          demoHost.appendChild(el('p', 'lsc-note', d.note || ''));
          function refresh() {
            const der = d.derive(stateDemo);
            der.forEach(function (r, i) { stats.set(i, r.v, r.s); });
            if (chart) chart.derived = der;
          }
          (d.controls || []).forEach(function (c) {
            if (c.type === 'chips') {
              const wrap = el('div');
              wrap.appendChild(el('p', 'lsc-label', c.label));
              const activeIdx = Math.max(0, c.options.findIndex(function (o) { return o.v === stateDemo[c.key]; }));
              const ch = chips(c.options.map(function (o) { return { label: o.label }; }), {
                active: activeIdx, ariaLabel: c.label,
                onPick: function (i) { stateDemo[c.key] = c.options[i].v; ch.setActive(i); refresh(); }
              });
              wrap.appendChild(ch.el); ctlHost.appendChild(wrap);
            } else {
              const sl = Lab.slider({
                label: c.label, min: c.min, max: c.max, step: c.step, value: stateDemo[c.key], format: c.format,
                onInput: function (v) { stateDemo[c.key] = v; refresh(); }
              });
              ctlHost.appendChild(sl);
            }
          });
          chart = { stage: stage, demo: d, state: stateDemo, derived: d.derive(stateDemo), refresh: refresh };
          refresh();
        }
        function selectChapter(n) {
          if (n === state.ch) return;
          state.ch = n;
          visited.add(n);
          renderGuide(); renderNext(); updateMap(); updateProgress();
          buildDemo(n);
        }

        const unwire = wireLook(function () { pal = palette(); });
        const loop = runLoop(function (time) {
          if (!chart || !chart.stage || !chart.stage.W) return;
          const c = chart.stage.ctx, W = chart.stage.W, H = chart.stage.H;
          c.setTransform(chart.stage.dpr, 0, 0, chart.stage.dpr, 0, 0);
          c.clearRect(0, 0, W, H);
          chart.demo.draw(c, W, H, chart.state, chart.derived, time, pal);
        });

        selectChapter(1);
        return {
          stop: function () { loop.stop(); teardownChart(); unwire(); }
        };
      }
    });
  })();

  /* ============================================================
     23 · Abaqus 经典例题集
     ============================================================ */
  (function registerAbaqusExamples() {
    const E_RISER = 2.068e11, RO_RISER = 0.2025, T_RISER = 0.0158, L_RISER = 463.299988;
    const RI_RISER = RO_RISER - T_RISER;
    const A_RISER = Math.PI * (RO_RISER * RO_RISER - RI_RISER * RI_RISER);
    const E_COVER = 7000e6, NU_COVER = 0.33, RHO_COVER = 1950, H_COVER = 0.0025, B_COVER = 0.098, A_COVER = 0.38144;
    const E_PIPE = 70000e6, SY_PIPE = 131e6, T_PIPE = 0.005;
    const ROT = Math.PI * 2;

    function mix(a, b, t) {
      t = clamp(t, 0, 1);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    function heat(t) {
      t = clamp(t, 0, 1);
      return t < 0.55 ? mix([74, 190, 210], [255, 205, 128], t / 0.55) : mix([255, 205, 128], [255, 98, 82], (t - 0.55) / 0.45);
    }
    function stressCol(sig) {
      if (sig < 0) return mix([96, 132, 222], [62, 88, 164], clamp(-sig / 150, 0, 1));
      return heat(clamp(sig / 220, 0, 1));
    }
    function plateCol(t) {
      t = clamp(t, 0, 1);
      return t < 0.5 ? mix([58, 142, 164], [255, 211, 134], t / 0.5) : mix([255, 211, 134], [255, 104, 86], (t - 0.5) / 0.5);
    }
    function atxt(c, text, x, y, color, size, align, weight, font) {
      c.save();
      c.font = (weight || 400) + ' ' + (size || 9) + 'px ' + (font || 'ui-monospace, "Cascadia Code", Consolas, monospace');
      c.fillStyle = color || 'rgba(232,242,255,.65)';
      c.textAlign = align || 'left';
      c.textBaseline = 'alphabetic';
      c.fillText(text, x, y);
      c.restore();
    }
    function aglow(c, x, y, rx, ry, rgb, a) {
      c.save(); c.translate(x, y); c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, rgba(rgb, a)); g.addColorStop(0.55, rgba(rgb, a * 0.45)); g.addColorStop(1, rgba(rgb, 0));
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
    }
    function arrowDown(c, x, y0, y1, color, lw) {
      c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = lw || 1.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
      c.beginPath(); c.moveTo(x - 4, y1 - 5); c.lineTo(x, y1); c.lineTo(x + 4, y1 - 5); c.closePath(); c.fill();
      c.restore();
    }
    function arrowUp(c, x, y0, y1, color, lw) {
      c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = lw || 1.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
      c.beginPath(); c.moveTo(x - 5, y1 + 6); c.lineTo(x, y1); c.lineTo(x + 5, y1 + 6); c.closePath(); c.fill();
      c.restore();
    }
    function softLine(c, x0, y0, x1, y1, color, lw) {
      c.save(); c.strokeStyle = color; c.lineWidth = lw || 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore();
    }

    /* ---------- three examples ---------- */
    const EX = {
      riser: {
        name: '立管 Riser', file: 'Riser.inp', scene: '轴向拉伸 · 自重',
        desc: '463.3 m 长的立管，用 10 段 B21 梁、PIPE 截面（外半径 202.5 mm、壁厚 15.8 mm）。inp 里顶部张力 2.224 MN、自重线载 −2575 N/m，还有 AQUA 波浪、流载与两步分析。本页只做轴向拉伸手算。',
        tags: ['Riser.inp', 'B21 × 10', 'E=206.8 GPa', 'L=463.3 m', 'T=2.224 MN'],
        controls: [
          { key: 'T', label: '顶部张力 T', min: 0.5, max: 4.0, step: 0.01, format: function (v) { return Number(v).toFixed(3) + ' MN'; } },
          { key: 'q', label: '自重线载 q', min: 0, max: 4000, step: 25, format: function (v) { return String(Math.round(v)) + ' N/m'; } }
        ],
        labels: ['顶端应力 σ_top', '底端应力 σ_bot', '轴向伸长 ΔL', '底端轴力 N_bot'],
        init: function () { return { T: 2.224, q: 2575 }; },
        presets: [
          { label: 'inp 原值', s: { T: 2.224, q: 2575 } },
          { label: '低张力 · 下端受压', s: { T: 0.9, q: 2575 } },
          { label: '高张力', s: { T: 4.0, q: 2575 } }
        ],
        formulas: [
          'A = π(R_o² − R_i²) = π(0.2025² − 0.1867²) ≈ 0.01932 m²',
          'N(z) = T − q(L − z)，σ(z) = N(z)/A',
          'ΔL = ∫₀ᴸ N(z)/(EA) dz = (T·L − qL²/2)/(EA)'
        ],
        excerpt: '*Beam General Section, elset=_PickedSet3, density=11508.7, section=PIPE\n0.2025, 0.0158\n2.068e+11, 1.034e+11\n*Cload\n_PickedSet7, 2, 2.224e+06\n*Dload\npipe, PY, -2575.',
        note: '轴向线弹性手算：取 E=206.8 GPa、L=463.3 m、q=2575 N/m、T=2.224 MN（均读自 Riser.inp）。忽略弯曲、波浪/流载、Step-2 动力与几何非线性；inp 中密度 11508.7 与剪切模量 103.4 GPa 本页未用。',
        eval: function (s) {
          const Tn = s.T * 1e6, q = s.q;
          const nTop = Tn, nBot = Tn - q * L_RISER;
          const sigTop = nTop / A_RISER / 1e6, sigBot = nBot / A_RISER / 1e6;
          const elong = (Tn * L_RISER - q * L_RISER * L_RISER / 2) / (E_RISER * A_RISER); /* m */
          return {
            m: { Tn: Tn, nTop: nTop, nBot: nBot, sigTop: sigTop, sigBot: sigBot, elong: elong },
            vals: [
              { v: fmtNum(sigTop, 1) + ' MPa', s: '顶端 σ = T/A' },
              { v: fmtNum(sigBot, 1) + ' MPa', s: nBot < 0 ? '底端受压（示意）' : '底端 σ = (T−qL)/A' },
              { v: (elong * 1000 >= 0 ? '+' : '') + fmtNum(elong * 1000, 1) + ' mm', s: '轴向伸长 ΔL（线弹性）' },
              { v: fmtNum(nBot / 1e6, 3) + ' MN', s: '底端轴力；A ≈ 0.01932 m²' }
            ],
            bl: 'T ' + Number(s.T).toFixed(3) + ' MN · q ' + Math.round(s.q) + ' N/m',
            br: 'ΔL ×≈100 夸张'
          };
        }
      },
      cover: {
        name: '引擎盖罩壳 SimpleCover', file: 'SimpleCover.inp', scene: '壳板受迫 · 等效静载',
        desc: '汽车引擎盖的壳 + 声学空气模型：壳厚 2.5 mm、Mat1（E=7000 MPa、ν=0.33、ρ=1.95e-9 t/mm³）；在螺栓节点施加 9810 mm/s² 的加速度幅值，做稳态动力 / 声辐射扫频。本页把 9810 mm/s² 当作 1g，用简支板条的等效静载估一个量级。',
        tags: ['SimpleCover.inp', 'h=2.5 mm', 'E=7000 MPa', 'ν=0.33', '9810 mm/s²'],
        controls: [
          { key: 'a', label: '激励加速度 a', min: 1, max: 30, step: 0.5, format: function (v) { return Number(v).toFixed(1) + ' g'; } },
          { key: 'h', label: '壳厚 h', min: 1.5, max: 4.0, step: 0.05, format: function (v) { return Number(v).toFixed(2) + ' mm'; } }
        ],
        labels: ['最大挠度 w_max', '最大弯曲应力 σ_max', '均布面载 q', '弯曲刚度 D'],
        init: function () { return { a: 1, h: 2.5 }; },
        presets: [
          { label: 'inp 1g · 2.5 mm', s: { a: 1, h: 2.5 } },
          { label: '10g', s: { a: 10, h: 2.5 } },
          { label: '30g · 薄板 1.5 mm', s: { a: 30, h: 1.5 } }
        ],
        formulas: [
          'D = E h³ / [12(1 − ν²)]',
          'q = ρ h a（把加速度折算成均布面载）',
          'w_max = 5 q b⁴ / (384 D)，σ_max = 0.75 q b² / h²（b = 98 mm 短边）'
        ],
        excerpt: '*SHELL SECTION, ELSET=shell, ... MATERIAL=Mat1\n 2.5,\n*MATERIAL,NAME=Mat1\n*ELASTIC\n 7000.00, 0.33\n*DENSITY\n 1.95E-9,\n*BOUNDARY, AMPLITUDE=SINE, TYPE=ACCELERATION\n boltnode,3,,9810',
        note: '节点包围盒（SimpleCover-shell-sect.inc）约 381.4 × 98.0 × 56.9 mm；取短边 b=98 mm 作简支板条、按正弦鼓包估算。原算例是带螺栓约束的曲面壳 + 声学空气、稳态动力学频响（到 10159 Hz）；本页不解频响/声场、未计曲面与螺栓，数值仅供量级直觉。',
        eval: function (s) {
          const h = s.h * 1e-3, acc = s.a * 9.80665;
          const D = E_COVER * Math.pow(h, 3) / (12 * (1 - NU_COVER * NU_COVER));
          const q = RHO_COVER * h * acc;
          const w = 5 * q * Math.pow(B_COVER, 4) / (384 * D);
          const sig = 0.75 * q * B_COVER * B_COVER / (h * h);
          return {
            m: { h: h, D: D, q: q, w: w, sig: sig, acc: acc, a: s.a },
            vals: [
              { v: fmtNum(w * 1e6, 1) + ' µm', s: '最大挠度 w_max（等效静载）' },
              { v: fmtNum(sig / 1e6, 3) + ' MPa', s: '最大弯曲应力 σ_max' },
              { v: fmtNum(q, 1) + ' Pa', s: '均布面载 q = ρ h a' },
              { v: fmtNum(D, 2) + ' N·m', s: '单位宽度弯曲刚度 D' }
            ],
            bl: 'a ' + Number(s.a).toFixed(1) + ' g（1g = 9810 mm/s²）',
            br: 'w ×夸张显示'
          };
        }
      },
      pipe: {
        name: '管件滚压 pipe', file: 'pipe.inp', scene: '外纤维弯曲 · 弹性/屈服',
        desc: '铝管 + 芯轴 + 滚轮的显式动力学成形（0.1 s，滚轮转过 1.5 rad，带 0.1 摩擦）。管半径 14.5 mm、长 300 mm、壁厚 5 mm；E=70 GPa、ν=0.33、屈服 131 MPa。本页把「滚压」折成外纤维弯曲：ε=t/(2R)。',
        tags: ['pipe.inp', 'E=70 GPa', 'σ_y=131 MPa', 't=5 mm', 'roll R=150 mm'],
        controls: [
          { key: 'R', label: '假设成形半径 R', min: 150, max: 3000, step: 10, format: function (v) { return v + ' mm'; } },
          { key: 't', label: '管壁厚度 t', min: 3, max: 7, step: 0.1, format: function (v) { return Number(v).toFixed(1) + ' mm'; } }
        ],
        labels: ['外纤维应变 ε', '外纤维弯曲应力 σ', '弹性极限半径 R_y', '外层状态'],
        init: function () { return { R: 2000, t: 5.0 }; },
        presets: [
          { label: '弹性 R=2000', s: { R: 2000, t: 5.0 } },
          { label: '临界 R≈1336', s: { R: 1336, t: 5.0 } },
          { label: '强塑性 R=600', s: { R: 600, t: 5.0 } }
        ],
        formulas: [
          'ε = t / (2R)（外纤维弯曲应变）',
          'σ = E·ε（弹性）；σ = min(E·ε, σ_y)（理想弹塑性）',
          '弹性极限半径 R_y = E·t / (2σ_y)'
        ],
        excerpt: '*SHELL SECTION, ELSET=pipe, MATERIAL=aluminium\n 1., 5\n*Material, name=aluminium\n*Elastic\n 70000., 0.33\n*Plastic\n 131., 0.\n*Boundary, amplitude=Amp-1\nroll-1.roll, 4, 4, 1.5',
        note: 'R 是滑块假设的成形半径（不是 inp 原值；inp 中滚轮半径 150 mm）；纯弯、外纤维、理想弹塑性、无硬化（*Plastic 只给 131,0），忽略接触摩擦、芯轴、三维应力与回弹。t 可调，原值 5 mm。',
        eval: function (s) {
          const t = s.t * 1e-3, R = s.R * 1e-3;
          const eps = t / (2 * R);
          const sigEl = E_PIPE * eps;
          const sig = Math.min(sigEl, SY_PIPE);
          const Ry = E_PIPE * t / (2 * SY_PIPE);
          const yielded = sigEl > SY_PIPE + 1e-6;
          return {
            m: { t: t, R: R, eps: eps, sigEl: sigEl, sig: sig, Ry: Ry, yielded: yielded, Rmm: s.R },
            vals: [
              { v: (eps * 100).toFixed(3) + '%', s: '外纤维应变 ε = t/(2R)' },
              { v: fmtNum(sig / 1e6, 1) + ' MPa', s: yielded ? '已达屈服 131 MPa（理想塑性）' : '弹性 σ = E·ε' },
              { v: fmtNum(Ry * 1000, 1) + ' mm', s: '弹性极限半径 R_y = E t/(2σ_y)' },
              { v: yielded ? '外层屈服' : '弹性', s: yielded ? 'E·ε = ' + fmtNum(sigEl / 1e6, 0) + ' MPa > σ_y' : 'E·ε ≤ 131 MPa' }
            ],
            bl: 'R ' + s.R + ' mm · t ' + Number(s.t).toFixed(1) + ' mm',
            br: 'σ_y 131 MPa'
          };
        }
      }
    };

    Lab.register({
      id: 'abaqus-examples', n: 23, name: 'Abaqus 经典例题集', repo: 'Science Lab',
      source: 'https://github.com/lianjingfan4-cloud/science-lab/tree/main/abaqus-examples',
      sourceLabel: '看原项目 README →',
      short: '拨载荷与厚度，看立管、引擎盖和管件怎样受力变形。',
      lede: '原项目是 9 个 Abaqus .inp 算例（曲柄机构、材料切削、引擎盖声辐射、油箱、立管等）。这里挑出 3 个能从 .inp 直接读到参数、又适合手算的，用梁 / 板 / 管公式做成试算台；公式为教学示意，真实结果需 Abaqus。',
      hint: '切换立管 / 引擎盖 / 管件，拖滑块看变形和应力读数；「inp 原值」一键复位，底部可展开原始 .inp 节选。',
      mount: function (root) {
        const shell = el('div', 'lsc-shell lsc-ab');
        root.appendChild(shell);
        let exKey = 'riser';
        const states = { riser: EX.riser.init(), cover: EX.cover.init(), pipe: EX.pipe.init() };

        const top = el('div', 'lsc-topbar');
        top.appendChild(el('p', 'lsc-kicker', 'ABAQUS 经典例题集 · 3 个 .inp 算例的手算试算台'));
        const tabs = chips([
          { label: '立管 Riser', title: 'Riser.inp' },
          { label: '引擎盖 SimpleCover', title: 'SimpleCover.inp' },
          { label: '管件滚压 pipe', title: 'pipe.inp' }
        ], {
          ariaLabel: '选择 Abaqus 算例', active: 0,
          onPick: function (i) {
            exKey = ['riser', 'cover', 'pipe'][i];
            tabs.setActive(i);
            renderExample();
          }
        });
        top.appendChild(tabs.el);
        shell.appendChild(top);

        const split = el('div', 'lsc-ab-split');
        const leftCol = el('div', 'lsc-stack');
        const stage = sceneStage(leftCol, {
          cls: 'lsc-ab-stage', label: 'Abaqus 算例手算示意：梁、板或管的应力云图与变形',
          height: function (w) { return clamp(w * 0.58, 270, 500); }, maxDpr: 2
        });
        const ovTL = el('span', 'lsc-overlay lsc-ov-tl');
        const ovTR = el('span', 'lsc-overlay lsc-ov-tr', '教学示意 · 非 Abaqus 结果');
        const ovBL = el('span', 'lsc-overlay lsc-ov-bl');
        const ovBR = el('span', 'lsc-overlay lsc-ov-br');
        [ovTL, ovTR, ovBL, ovBR].forEach(function (o) { stage.wrap.appendChild(o); });
        const honest = el('p', 'lsc-ab-note');
        honest.innerHTML = '<b>公式为教学示意，真实结果需 Abaqus。</b> 三个算例的 E、ν、ρ、尺寸、载荷均读自对应 .inp；手算只保留一根梁 / 板条 / 外纤维，边界与物理被大幅简化。';
        leftCol.appendChild(honest);
        const srcPanel = el('div', 'lsc-panel');
        srcPanel.appendChild(el('p', 'lsc-label', '原 .inp 节选 · 只读关键行'));
        const srcHost = el('div');
        srcPanel.appendChild(srcHost);
        leftCol.appendChild(srcPanel);
        split.appendChild(leftCol);

        const rightCol = el('div', 'lsc-ab-side');
        const introPanel = el('div', 'lsc-panel');
        const introHost = el('div');
        introPanel.appendChild(introHost);
        rightCol.appendChild(introPanel);

        const ctrlPanel = el('div', 'lsc-panel');
        ctrlPanel.appendChild(el('p', 'lsc-label', '试算滑块 · 载荷 / 厚度 / 半径'));
        const ctrlHost = el('div', 'lsc-controls');
        ctrlPanel.appendChild(ctrlHost);
        const quickHost = el('div', 'lsc-ab-presets');
        quickHost.style.marginTop = '10px';
        ctrlPanel.appendChild(quickHost);
        rightCol.appendChild(ctrlPanel);

        const readPanel = el('div', 'lsc-panel');
        readPanel.appendChild(el('p', 'lsc-label', '手算读数 · 随滑块实时更新'));
        const readHost = el('div');
        readPanel.appendChild(readHost);
        rightCol.appendChild(readPanel);

        const formulaPanel = el('div', 'lsc-panel');
        formulaPanel.appendChild(el('p', 'lsc-label', '手算公式 · 取自 inp 的读数'));
        const formulaHost = el('div', 'lsc-ab-formulas');
        formulaPanel.appendChild(formulaHost);
        const caveat = el('p', 'lsc-note');
        caveat.style.marginTop = '9px';
        caveat.textContent = '原项目共有 9 个 .inp：MouseDrop、Riser、pipe/pipe1/pipe2、曲柄机构 mechanic2、引擎盖 SimpleCover、油箱 tankdrop/vf_fine。本页只取其中 3 个；其余需要 Abaqus 求解，不做假装。';
        formulaPanel.appendChild(caveat);
        rightCol.appendChild(formulaPanel);
        split.appendChild(rightCol);
        shell.appendChild(split);

        let stats = null, sliders = {}, last = null;

        function currentEx() { return EX[exKey]; }
        function setState(next) {
          const st = states[exKey];
          Object.keys(next).forEach(function (k) {
            st[k] = next[k];
            if (sliders[k] && typeof sliders[k].setValue === 'function') sliders[k].setValue(next[k]);
          });
          updateReadouts();
        }
        function updateReadouts() {
          const ex = currentEx(), st = states[exKey];
          const r = ex.eval(st);
          last = r;
          if (stats) r.vals.forEach(function (v, i) { stats.set(i, v.v, v.s); });
          ovTL.textContent = ex.name;
          ovBL.textContent = r.bl;
          ovBR.textContent = r.br;
        }
        function renderExample() {
          const ex = currentEx(), st = states[exKey];
          /* intro */
          introHost.innerHTML = '';
          introHost.appendChild(el('h3', 'lsc-panel-title', ex.name + '  ·  ' + ex.file));
          introHost.appendChild(el('p', 'lsc-sub', ex.desc));
          const tags = el('div', 'lsc-inline-tags');
          tags.style.marginTop = '8px';
          ex.tags.forEach(function (t) { tags.appendChild(el('span', 'lsc-tag hot', t)); });
          introHost.appendChild(tags);
          /* sliders */
          ctrlHost.innerHTML = ''; quickHost.innerHTML = ''; sliders = {};
          ex.controls.forEach(function (c) {
            const sl = Lab.slider({
              label: c.label, min: c.min, max: c.max, step: c.step, value: st[c.key], format: c.format,
              onInput: function (v) { st[c.key] = v; updateReadouts(); }
            });
            sliders[c.key] = sl;
            ctrlHost.appendChild(sl);
          });
          quickHost.appendChild(el('span', 'lsc-label', '快速设定'));
          ex.presets.forEach(function (p) {
            const b = btn('lsc-chip', p.label);
            b.addEventListener('click', function () { setState(p.s); });
            quickHost.appendChild(b);
          });
          /* stats */
          readHost.innerHTML = '';
          stats = makeStats(readHost, ex.labels.map(function (k) { return { k: k }; }));
          /* formulas */
          formulaHost.innerHTML = '';
          ex.formulas.forEach(function (f) { formulaHost.appendChild(el('div', 'lsc-eqblock', f)); });
          /* source */
          srcHost.innerHTML = '';
          const det = el('details', 'lsc-details');
          det.style.borderTop = '0'; det.style.paddingTop = '0'; det.style.marginTop = '0';
          det.appendChild(el('summary', null, ex.file + ' · 关键行节选'));
          const pre = el('pre', 'lsc-code');
          pre.textContent = ex.excerpt;
          det.appendChild(pre);
          det.appendChild(el('p', 'lsc-note', ex.note));
          srcHost.appendChild(det);
          updateReadouts();
        }

        /* ---------- canvas drawing ---------- */
        function drawRiser(c, W, H, st, time) {
          const r = EX.riser.eval(st), m = r.m;
          /* underwater */
          const bg = c.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#06141f'); bg.addColorStop(0.45, '#092130'); bg.addColorStop(1, '#0b2b39');
          c.fillStyle = bg; c.fillRect(0, 0, W, H);
          aglow(c, W * 0.7, H * 0.1, W * 0.5, H * 0.36, [72, 164, 190], 0.12);
          aglow(c, W * 0.18, H * 0.72, W * 0.42, H * 0.32, [36, 108, 140], 0.14);
          /* light shafts */
          c.save();
          for (let k = 0; k < 4; k++) {
            const sx = W * (0.16 + k * 0.22);
            const g = c.createLinearGradient(sx, 0, sx + W * 0.06, H * 0.8);
            g.addColorStop(0, 'rgba(160,220,235,.07)'); g.addColorStop(1, 'rgba(160,220,235,0)');
            c.fillStyle = g;
            c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx + W * 0.10, 0); c.lineTo(sx + W * 0.20, H * 0.85); c.lineTo(sx + W * 0.05, H * 0.85); c.closePath(); c.fill();
          }
          c.restore();
          /* slow wave lines */
          c.save();
          for (let k = 0; k < 6; k++) {
            const yy = H * (0.18 + k * 0.12);
            c.strokeStyle = 'rgba(155,220,235,' + (0.035 + k * 0.006) + ')';
            c.lineWidth = 1;
            c.beginPath();
            for (let x = 0; x <= W; x += 14) {
              const y2 = yy + Math.sin(x * 0.018 + time * 0.5 + k * 1.3) * 4;
              if (x === 0) c.moveTo(x, y2); else c.lineTo(x, y2);
            }
            c.stroke();
          }
          c.restore();
          /* seabed */
          const floorY = H * 0.875;
          c.fillStyle = '#081820';
          c.beginPath(); c.moveTo(0, H); c.lineTo(0, floorY + 6);
          for (let x = 0; x <= W; x += W / 12) {
            c.lineTo(x, floorY + Math.sin(x * 0.025 + 1.2) * 4);
          }
          c.lineTo(W, H); c.closePath(); c.fill();
          softLine(c, 0, floorY + 1, W, floorY + 1, 'rgba(110,180,195,.16)', 1);

          /* geometry */
          const x = W * 0.45, bw = clamp(W * 0.024, 11, 20);
          const topBase = H * 0.24, botY = H * 0.84;
          const dispPx = clamp(m.elong * 100, -28, 30);
          const topY = topBase - dispPx;
          /* ghost original top */
          c.save(); c.setLineDash([3, 4]);
          softLine(c, x - bw * 1.5, topBase, x + bw * 1.5, topBase, 'rgba(190,225,235,.28)', 1);
          c.restore();
          /* stress-coloured pipe */
          const N = 60;
          for (let i = 0; i < N; i++) {
            const f = (i + 0.5) / N;
            const sig = (m.nTop - st.q * L_RISER * f) / A_RISER / 1e6;
            const col = stressCol(sig);
            const yy = topY + (botY - topY) * (i / N);
            c.fillStyle = rgba(col, 0.97);
            c.fillRect(x - bw / 2, yy, bw, (botY - topY) / N + 1.1);
          }
          /* highlight + outline */
          c.fillStyle = 'rgba(255,255,255,.20)'; c.fillRect(x - bw / 2 + 2.2, topY, Math.max(1.5, bw * 0.14), botY - topY);
          c.strokeStyle = 'rgba(2,8,14,.65)'; c.lineWidth = 1.2; c.strokeRect(x - bw / 2, topY, bw, botY - topY);
          /* top cap, bottom clamp */
          c.fillStyle = '#0d2633'; c.fillRect(x - bw * 0.85, topY - 5, bw * 1.7, 6);
          c.strokeStyle = 'rgba(180,220,230,.35)'; c.strokeRect(x - bw * 0.85, topY - 5, bw * 1.7, 6);
          c.fillStyle = '#0c202a'; c.fillRect(x - bw * 0.9, botY - 1, bw * 1.8, 7);
          c.strokeStyle = 'rgba(180,220,230,.28)'; c.strokeRect(x - bw * 0.9, botY - 1, bw * 1.8, 7);
          c.fillStyle = '#0a1c25';
          c.beginPath(); c.moveTo(x - bw * 1.2, botY + 6); c.lineTo(x + bw * 1.2, botY + 6); c.lineTo(x + bw * 2.1, botY + 22); c.lineTo(x - bw * 2.1, botY + 22); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(130,190,205,.22)'; c.stroke();
          /* top tension arrow */
          const pul = 0.7 + 0.3 * Math.sin(time * 1.6);
          arrowUp(c, x, topY - 9, topY - 34, rgba([255, 218, 150], 0.75 * pul + 0.15), 2);
          atxt(c, 'T = ' + Number(st.T).toFixed(3) + ' MN', x + 11, topY - 26, 'rgba(255,224,170,.95)', 9, 'left', 500);
          /* self-weight arrows */
          for (let k = 0; k < 5; k++) {
            const yy = topY + (botY - topY) * (0.18 + k * 0.16);
            arrowDown(c, x + bw / 2 + 15 + (k % 2) * 9, yy - 6, yy + 13, 'rgba(255,204,150,.6)', 1.2);
          }
          atxt(c, 'q = ' + Math.round(st.q) + ' N/m', x + bw / 2 + 34, topY + (botY - topY) * 0.58, 'rgba(255,210,160,.82)', 8.5);
          /* dimension bracket */
          const bx = W * 0.15;
          c.save(); c.strokeStyle = 'rgba(190,224,235,.28)'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(bx, topBase); c.lineTo(bx, botY); c.stroke();
          c.beginPath(); c.moveTo(bx - 4, topBase); c.lineTo(bx + 4, topBase); c.moveTo(bx - 4, botY); c.lineTo(bx + 4, botY); c.stroke();
          c.restore();
          atxt(c, 'L = 463.3 m', bx + 7, (topBase + botY) / 2, 'rgba(205,232,240,.7)', 8.5);
          atxt(c, '轴力 N(z) 沿管长递减', W - 14, H - 16, 'rgba(200,230,238,.45)', 8, 'right');

          /* section inset */
          if (W > 470) {
            const ix = W - 62, iy = H - 66, ro = 25, ri = 22.2;
            c.save();
            c.fillStyle = 'rgba(4,12,19,.55)'; c.beginPath(); c.arc(ix, iy, 37, 0, Math.PI * 2); c.fill();
            c.strokeStyle = 'rgba(180,220,232,.26)'; c.lineWidth = 1; c.stroke();
            c.fillStyle = 'rgba(100,190,205,.3)'; c.beginPath(); c.arc(ix, iy, ro, 0, Math.PI * 2); c.arc(ix, iy, ri, 0, Math.PI * 2, true); c.fill('evenodd');
            c.strokeStyle = 'rgba(190,235,245,.75)'; c.lineWidth = 1.4;
            c.beginPath(); c.arc(ix, iy, ro, 0, Math.PI * 2); c.stroke();
            c.beginPath(); c.arc(ix, iy, ri, 0, Math.PI * 2); c.stroke();
            c.restore();
            atxt(c, 'D 405 · t 15.8 mm', ix, iy + 50, 'rgba(200,230,238,.52)', 7.5, 'center');
          }
        }

        function drawCover(c, W, H, st, time) {
          const r = EX.cover.eval(st), m = r.m;
          const bg = c.createLinearGradient(0, 0, W, H);
          bg.addColorStop(0, '#08131e'); bg.addColorStop(0.55, '#0a1a27'); bg.addColorStop(1, '#07111a');
          c.fillStyle = bg; c.fillRect(0, 0, W, H);
          aglow(c, W * 0.6, H * 0.42, W * 0.55, H * 0.5, [56, 138, 163], 0.15);
          /* blueprint grid */
          c.save();
          c.strokeStyle = 'rgba(150,205,220,.055)'; c.lineWidth = 1;
          for (let x = 0; x < W; x += 34) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
          for (let y = 0; y < H; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
          c.restore();
          /* plate geometry */
          const pw = Math.min(W * 0.72, 620);
          const ux = 0.78 * pw, uy = -0.08 * pw, vx = 0.25 * pw, vy = -0.30 * pw;
          const cx = W * 0.44, cy = H * 0.62;
          const NU = 14, NV = 6;
          const defPx = clamp(Math.pow(m.w * 1e6 / 468, 0.55), 0.05, 1) * H * 0.12;
          const pts = [];
          for (let i = 0; i <= NU; i++) {
            pts.push([]);
            for (let j = 0; j <= NV; j++) {
              const u = i / NU, v = j / NV;
              const bulge = defPx * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
              pts[i].push([cx + (u - 0.5) * ux + (v - 0.5) * vx, cy + (u - 0.5) * uy + (v - 0.5) * vy + bulge]);
            }
          }
          /* fill cells */
          const sigRef = 2.8e6;
          for (let i = 0; i < NU; i++) {
            for (let j = 0; j < NV; j++) {
              const uc = (i + 0.5) / NU, vc = (j + 0.5) / NV;
              const shape = Math.sin(Math.PI * uc) * Math.sin(Math.PI * vc);
              let t = clamp(m.sig * shape / sigRef, 0, 1);
              const sheen = Math.exp(-Math.pow((uc - (((time * 0.11) % 1.5) - 0.25)) / 0.12, 2) / 2);
              const col = plateCol(t);
              c.fillStyle = rgba(mix(col, [255, 248, 230], 0.10 * sheen), 0.96);
              c.beginPath();
              c.moveTo(pts[i][j][0], pts[i][j][1]);
              c.lineTo(pts[i + 1][j][0], pts[i + 1][j][1]);
              c.lineTo(pts[i + 1][j + 1][0], pts[i + 1][j + 1][1]);
              c.lineTo(pts[i][j + 1][0], pts[i][j + 1][1]);
              c.closePath(); c.fill();
            }
          }
          /* grid lines */
          c.save();
          c.strokeStyle = 'rgba(5,14,22,.28)'; c.lineWidth = 1;
          for (let i = 0; i <= NU; i++) {
            c.beginPath();
            for (let j = 0; j <= NV; j++) { if (j === 0) c.moveTo(pts[i][j][0], pts[i][j][1]); else c.lineTo(pts[i][j][0], pts[i][j][1]); }
            c.stroke();
          }
          for (let j = 0; j <= NV; j++) {
            c.beginPath();
            for (let i = 0; i <= NU; i++) { if (i === 0) c.moveTo(pts[i][j][0], pts[i][j][1]); else c.lineTo(pts[i][j][0], pts[i][j][1]); }
            c.stroke();
          }
          c.restore();
          /* edge + thickness lip */
          c.save();
          c.strokeStyle = 'rgba(235,245,255,.62)'; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(pts[0][0][0], pts[0][0][1]); c.lineTo(pts[NU][0][0], pts[NU][0][1]); c.lineTo(pts[NU][NV][0], pts[NU][NV][1]); c.lineTo(pts[0][NV][0], pts[0][NV][1]); c.closePath(); c.stroke();
          c.strokeStyle = 'rgba(8,18,26,.9)'; c.lineWidth = 4;
          c.beginPath(); c.moveTo(pts[0][NV][0], pts[0][NV][1] + 3); c.lineTo(pts[NU][NV][0], pts[NU][NV][1] + 3); c.stroke();
          c.restore();
          /* load arrows */
          const pulse = 0.6 + 0.35 * Math.sin(time * 2.2);
          for (let k = 0; k < 5; k++) {
            const u = 0.15 + k * 0.175, v = 0.5;
            const px = cx + (u - 0.5) * ux + (v - 0.5) * vx;
            const py = cy + (u - 0.5) * uy + (v - 0.5) * vy + defPx * Math.sin(Math.PI * u);
            arrowDown(c, px, py - 30, py - 8, rgba([255, 214, 154], 0.35 + 0.5 * pulse), 1.4);
          }
          atxt(c, 'q = ρ h a', W * 0.05, H * 0.16, 'rgba(255,220,170,.86)', 9, 'left', 500);
          atxt(c, '向下惯性载荷（等效静载）', W * 0.05, H * 0.16 + 13, 'rgba(215,235,240,.5)', 8);
          atxt(c, 'w_max = ' + fmtNum(m.w * 1e6, 1) + ' µm  （×夸张显示）', W * 0.05, H * 0.09, 'rgba(190,230,238,.72)', 8.5);
          /* color legend */
          const lx = W - 28, ly0 = H * 0.24, ly1 = H * 0.66, lw = 6;
          for (let i = 0; i < 24; i++) {
            const t = i / 23;
            c.fillStyle = rgba(plateCol(t), 0.92);
            c.fillRect(lx, ly1 - (ly1 - ly0) * t - (ly1 - ly0) / 23, lw, (ly1 - ly0) / 23 + 1);
          }
          c.strokeStyle = 'rgba(220,240,245,.28)'; c.lineWidth = 1; c.strokeRect(lx, ly0, lw, ly1 - ly0);
          atxt(c, 'σ / MPa', lx + lw / 2, ly0 - 8, 'rgba(215,235,242,.6)', 7.5, 'center');
          atxt(c, '2.8', lx - 4, ly0 + 4, 'rgba(225,240,245,.72)', 7.5, 'right');
          atxt(c, '1.4', lx - 4, (ly0 + ly1) / 2 + 3, 'rgba(225,240,245,.72)', 7.5, 'right');
          atxt(c, '0', lx - 4, ly1, 'rgba(225,240,245,.72)', 7.5, 'right');
          atxt(c, 'A–A 等效板条 · b=98 mm', W - 12, H - 12, 'rgba(195,225,235,.42)', 7.5, 'right');
        }

        function drawPipe(c, W, H, st, time) {
          const r = EX.pipe.eval(st), m = r.m;
          const bg = c.createLinearGradient(0, 0, W, H);
          bg.addColorStop(0, '#07131d'); bg.addColorStop(0.5, '#0a1a27'); bg.addColorStop(1, '#06111a');
          c.fillStyle = bg; c.fillRect(0, 0, W, H);
          aglow(c, W * 0.5, H * 0.32, W * 0.46, H * 0.42, [62, 148, 176], 0.16);
          /* blueprint grid */
          c.save(); c.strokeStyle = 'rgba(150,205,220,.05)'; c.lineWidth = 1;
          for (let x = 0; x < W; x += 36) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
          for (let y = 0; y < H; y += 36) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
          c.restore();
          /* arc geometry */
          const norm = clamp((st.R - 150) / 2850, 0, 1);
          const cx = W * 0.5, cy = H * 1.12;
          const rpx = H * (0.46 + 0.40 * norm);
          const span = 0.58 + 0.20 * norm;
          const a0 = -Math.PI / 2 - span, a1 = -Math.PI / 2 + span;
          const tr = clamp(H * 0.058, 9, 22);
          /* support / ends */
          [a0, a1].forEach(function (ang) {
            const ex = cx + rpx * Math.cos(ang), ey = cy + rpx * Math.sin(ang);
            c.save(); c.fillStyle = '#0d222e'; c.strokeStyle = 'rgba(160,210,222,.28)'; c.lineWidth = 1;
            c.beginPath(); c.arc(ex, ey, tr + 3.5, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
          });
          /* tube strips across the wall */
          const K = 16;
          c.save();
          c.lineCap = 'butt';
          for (let k = 0; k < K; k++) {
            const q = (k + 0.5) / K * 2 - 1; /* -1 inner .. +1 outer */
            const rad = rpx + q * tr;
            const ratio = clamp(Math.abs(q) * m.sigEl / SY_PIPE, 0, 1);
            let col;
            if (q >= 0) col = mix([255, 217, 150], [255, 92, 74], ratio);
            else col = mix([87, 132, 178], [86, 213, 226], ratio);
            c.strokeStyle = rgba(col, 0.95);
            c.lineWidth = (2 * tr) / K + 0.9;
            c.beginPath(); c.arc(cx, cy, rad, a0, a1); c.stroke();
          }
          c.restore();
          /* edges + centerline */
          c.save();
          c.strokeStyle = 'rgba(6,15,23,.85)'; c.lineWidth = 1.4;
          c.beginPath(); c.arc(cx, cy, rpx - tr, a0, a1); c.stroke();
          c.beginPath(); c.arc(cx, cy, rpx + tr, a0, a1); c.stroke();
          c.setLineDash([4, 5]); c.strokeStyle = 'rgba(230,245,250,.28)'; c.lineWidth = 1;
          c.beginPath(); c.arc(cx, cy, rpx, a0, a1); c.stroke();
          c.restore();
          /* highlight */
          c.save(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.4;
          c.beginPath(); c.arc(cx, cy, rpx + tr * 0.55, a0 + 0.05, a1 - 0.05); c.stroke(); c.restore();
          /* roll wheel */
          const angC = -Math.PI / 2 + span * 0.56;
          const wr = clamp(W * 0.046, 14, 28);
          const cpx = cx + (rpx + tr + wr) * Math.cos(angC);
          const cpy = cy + (rpx + tr + wr) * Math.sin(angC);
          c.save();
          c.translate(cpx, cpy);
          c.fillStyle = 'rgba(8,18,26,.94)'; c.strokeStyle = 'rgba(190,225,235,.55)'; c.lineWidth = 1.6;
          c.beginPath(); c.arc(0, 0, wr, 0, Math.PI * 2); c.fill(); c.stroke();
          c.strokeStyle = 'rgba(190,225,235,.32)'; c.lineWidth = 1;
          c.beginPath(); c.arc(0, 0, wr * 0.73, 0, Math.PI * 2); c.stroke();
          c.rotate(time * 0.85);
          c.strokeStyle = 'rgba(255,214,155,.62)'; c.lineWidth = 1.3;
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3;
            c.beginPath(); c.moveTo(Math.cos(a) * wr * 0.2, Math.sin(a) * wr * 0.2); c.lineTo(Math.cos(a) * wr * 0.72, Math.sin(a) * wr * 0.72); c.stroke();
          }
          c.fillStyle = 'rgba(255,214,155,.82)'; c.beginPath(); c.arc(0, 0, wr * 0.13, 0, Math.PI * 2); c.fill();
          c.restore();
          /* contact glow */
          const contactX = cx + (rpx + tr) * Math.cos(angC), contactY = cy + (rpx + tr) * Math.sin(angC);
          aglow(c, contactX, contactY, wr * 0.9, wr * 0.6, [255, 207, 140], 0.25 + 0.12 * Math.sin(time * 2.2));
          atxt(c, '滚轮', cpx + wr + 6, cpy - 4, 'rgba(225,235,242,.58)', 8);
          atxt(c, 'R = ' + st.R + ' mm', W * 0.06, H * 0.12, 'rgba(200,232,240,.68)', 9, 'left', 500);
          /* state chip on canvas */
          const yielded = m.yielded;
          const tagTxt = yielded ? '外层纤维屈服' : '外层纤维弹性';
          const tagCol = yielded ? [255, 164, 118] : [122, 226, 235];
          c.save();
          c.fillStyle = rgba(tagCol, 0.12); c.strokeStyle = rgba(tagCol, 0.55); c.lineWidth = 1;
          const tw = 92, tx = W * 0.06, ty = H * 0.12 + 15;
          c.beginPath(); c.roundRect ? c.roundRect(tx, ty, tw, 21, 10.5) : c.rect(tx, ty, tw, 21); c.fill(); c.stroke();
          c.restore();
          atxt(c, tagTxt, tx + tw / 2, ty + 14, rgba(tagCol, 0.95), 8, 'center');
          atxt(c, '外纤维 ε = t/(2R)', W * 0.06, H - 14, 'rgba(205,232,240,.5)', 8);
          atxt(c, 'σ_y = 131 MPa', W - 14, H - 14, 'rgba(255,214,160,.58)', 8, 'right');
        }

        const loop = runLoop(function (time) {
          if (!stage.W || !stage.H) { stage.measure(); return; }
          const c = stage.ctx, W = stage.W, H = stage.H;
          c.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
          c.clearRect(0, 0, W, H);
          const st = states[exKey];
          if (exKey === 'riser') drawRiser(c, W, H, st, time);
          else if (exKey === 'cover') drawCover(c, W, H, st, time);
          else drawPipe(c, W, H, st, time);
        });

        renderExample();
        return {
          stop: function () { loop.stop(); stage.destroy(); }
        };
      }
    });
  })();

  /* ============================================================
     26 · MATLAB 图像批处理
     ============================================================ */
  (function registerMatlabImageTools() {
    const SAMPLES = [
      { id: 'a0020', file: 'a0020.jpg', label: '插画 a0020', short: '插画' },
      { id: 'a0001', file: 'a0001.jpg', label: '海边 a0001', short: '海边' },
      { id: 'a0002', file: 'a0002.jpg', label: '街口 a0002', short: '街口' }
    ];
    const METHODS = [
      { key: 'bicubic+sharpen', label: '双三次 + 锐化', short: '双三次 + 锐化', full: '双三次插值 + 反锐化' },
      { key: 'bicubic', label: '双三次', short: '双三次', full: '双三次插值（平滑）' },
      { key: 'bilinear', label: '双线性', short: '双线性', full: '双线性插值（柔和）' }
    ];
    const CATS = ['上衣', '下衣', '鞋子', '头饰', '面饰', '左手持', '右手持', '脚底踩', '背饰', '套装'];
    const MONO = 'ui-monospace, "Cascadia Code", Consolas, monospace';
    const SANS = '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif';

    function cubicW(t) {
      t = Math.abs(t);
      const a = -0.5;
      if (t <= 1) return (a + 2) * t * t * t - (a + 3) * t * t + 1;
      if (t < 2) return a * t * t * t - 5 * a * t * t + 8 * a * t - 4 * a;
      return 0;
    }
    function resample(src, sw, sh, scale, method) {
      const dw = sw * scale, dh = sh * scale;
      const out = new Float32Array(dw * dh * 3);
      const cubic = method !== 'bilinear';
      if (!cubic) {
        for (let y = 0; y < dh; y++) {
          const fy = (y + 0.5) / scale - 0.5;
          const y0 = Math.floor(fy), ty = fy - y0;
          const ya = y0 < 0 ? 0 : (y0 >= sh ? sh - 1 : y0);
          const yb = y0 + 1 < 0 ? 0 : (y0 + 1 >= sh ? sh - 1 : y0 + 1);
          for (let x = 0; x < dw; x++) {
            const fx = (x + 0.5) / scale - 0.5;
            const x0 = Math.floor(fx), tx = fx - x0;
            const xa = x0 < 0 ? 0 : (x0 >= sw ? sw - 1 : x0);
            const xb = x0 + 1 < 0 ? 0 : (x0 + 1 >= sw ? sw - 1 : x0 + 1);
            const ia = (ya * sw + xa) * 3, ib = (ya * sw + xb) * 3, ic = (yb * sw + xa) * 3, id = (yb * sw + xb) * 3;
            const o = (y * dw + x) * 3;
            for (let c = 0; c < 3; c++) {
              const top = src[ia + c] + (src[ib + c] - src[ia + c]) * tx;
              const bot = src[ic + c] + (src[id + c] - src[ic + c]) * tx;
              out[o + c] = top + (bot - top) * ty;
            }
          }
        }
        return out;
      }
      /* Catmull-Rom / Keys cubic (a=-0.5), close to MATLAB interp2 'cubic' */
      const wxs = new Float32Array(dw * 4);
      const xi0 = new Int32Array(dw), xi1 = new Int32Array(dw), xi2 = new Int32Array(dw), xi3 = new Int32Array(dw);
      for (let x = 0; x < dw; x++) {
        const fx = (x + 0.5) / scale - 0.5;
        const x0 = Math.floor(fx), tx = fx - x0;
        for (let k = 0; k < 4; k++) wxs[x * 4 + k] = cubicW((k - 1) - tx);
        xi0[x] = x0 - 1 < 0 ? 0 : (x0 - 1 >= sw ? sw - 1 : x0 - 1);
        xi1[x] = x0 < 0 ? 0 : (x0 >= sw ? sw - 1 : x0);
        xi2[x] = x0 + 1 < 0 ? 0 : (x0 + 1 >= sw ? sw - 1 : x0 + 1);
        xi3[x] = x0 + 2 < 0 ? 0 : (x0 + 2 >= sw ? sw - 1 : x0 + 2);
      }
      for (let y = 0; y < dh; y++) {
        const fy = (y + 0.5) / scale - 0.5;
        const y0 = Math.floor(fy), ty = fy - y0;
        const wy0 = cubicW(-1 - ty), wy1 = cubicW(-ty), wy2 = cubicW(1 - ty), wy3 = cubicW(2 - ty);
        const rows = [y0 - 1, y0, y0 + 1, y0 + 2].map(function (v) { return v < 0 ? 0 : (v >= sh ? sh - 1 : v); });
        const r0 = rows[0] * sw * 3, r1 = rows[1] * sw * 3, r2 = rows[2] * sw * 3, r3 = rows[3] * sw * 3;
        for (let x = 0; x < dw; x++) {
          const o = (y * dw + x) * 3, wb = x * 4;
          const a0 = xi0[x] * 3, a1 = xi1[x] * 3, a2 = xi2[x] * 3, a3 = xi3[x] * 3;
          const w0 = wxs[wb], w1 = wxs[wb + 1], w2 = wxs[wb + 2], w3 = wxs[wb + 3];
          for (let c = 0; c < 3; c++) {
            const a = src[r0 + a0 + c] * w0 + src[r0 + a1 + c] * w1 + src[r0 + a2 + c] * w2 + src[r0 + a3 + c] * w3;
            const b = src[r1 + a0 + c] * w0 + src[r1 + a1 + c] * w1 + src[r1 + a2 + c] * w2 + src[r1 + a3 + c] * w3;
            const d = src[r2 + a0 + c] * w0 + src[r2 + a1 + c] * w1 + src[r2 + a2 + c] * w2 + src[r2 + a3 + c] * w3;
            const e = src[r3 + a0 + c] * w0 + src[r3 + a1 + c] * w1 + src[r3 + a2 + c] * w2 + src[r3 + a3 + c] * w3;
            out[o + c] = a * wy0 + b * wy1 + d * wy2 + e * wy3;
          }
        }
      }
      return out;
    }
    /* Repo: sharpenImage(imBig, 0.6, 1.0) — I + amount*(I − GaussianBlur(I)) (separable sigma=1). */
    function sharpenFloat(src, w, h) {
      const amount = 0.6, sigma = 1.0, rad = Math.ceil(2 * sigma);
      const ker = new Float32Array(rad * 2 + 1);
      let ksum = 0;
      for (let i = -rad; i <= rad; i++) { ker[i + rad] = Math.exp(-(i * i) / (2 * sigma * sigma)); ksum += ker[i + rad]; }
      for (let i = 0; i < ker.length; i++) ker[i] /= ksum;
      const tmp = new Float32Array(w * h * 3), blur = new Float32Array(w * h * 3), out = new Float32Array(w * h * 3);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let r = 0, g = 0, b = 0;
          for (let k = -rad; k <= rad; k++) {
            let xx = x + k; if (xx < 0) xx = 0; else if (xx >= w) xx = w - 1;
            const idx = (y * w + xx) * 3, kv = ker[k + rad];
            r += src[idx] * kv; g += src[idx + 1] * kv; b += src[idx + 2] * kv;
          }
          const t = (y * w + x) * 3; tmp[t] = r; tmp[t + 1] = g; tmp[t + 2] = b;
        }
      }
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let r = 0, g = 0, b = 0;
          for (let k = -rad; k <= rad; k++) {
            let yy = y + k; if (yy < 0) yy = 0; else if (yy >= h) yy = h - 1;
            const idx = (yy * w + x) * 3, kv = ker[k + rad];
            r += tmp[idx] * kv; g += tmp[idx + 1] * kv; b += tmp[idx + 2] * kv;
          }
          const t = (y * w + x) * 3; blur[t] = r; blur[t + 1] = g; blur[t + 2] = b;
        }
      }
      for (let i = 0; i < src.length; i++) {
        const v = src[i] + amount * (src[i] - blur[i]);
        out[i] = v < 0 ? 0 : (v > 255 ? 255 : v);
      }
      return out;
    }
    function toRGBA(rgb, w, h) {
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
        rgba[j] = rgb[i] + 0.5; rgba[j + 1] = rgb[i + 1] + 0.5; rgba[j + 2] = rgb[i + 2] + 0.5; rgba[j + 3] = 255;
      }
      return rgba;
    }
    function fallbackData(index) {
      const cv = document.createElement('canvas'); cv.width = 60; cv.height = 60;
      const c = cv.getContext('2d');
      const skies = [['#1a546f', '#efc17b', '#0d3d4c'], ['#306b8e', '#f4ddb4', '#196072'], ['#35506f', '#ffd39a', '#183d4e']];
      const cols = skies[index % 3];
      const g = c.createLinearGradient(0, 0, 0, 60);
      g.addColorStop(0, cols[0]); g.addColorStop(0.58, cols[1]); g.addColorStop(0.59, cols[2]); g.addColorStop(1, '#071f2b');
      c.fillStyle = g; c.fillRect(0, 0, 60, 60);
      c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(42, 23, 6, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.32)';
      c.beginPath(); c.ellipse(18, 15, 12, 3, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#163a47';
      c.beginPath(); c.moveTo(0, 37); c.lineTo(12, 31); c.lineTo(24, 36); c.lineTo(37, 30); c.lineTo(60, 36); c.lineTo(60, 60); c.lineTo(0, 60); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,232,190,.5)';
      for (let k = 0; k < 8; k++) c.fillRect(34 + k * 2, 39 + k * 2, 8 - k * 0.5, 1);
      return c.getImageData(0, 0, 60, 60);
    }
    function roundRect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    function pill(c, text, x, y, align) {
      c.save();
      c.font = '8.5px ' + MONO;
      const w = c.measureText(text).width + 14;
      const px = align === 'right' ? x - w : x;
      roundRect(c, px, y, w, 21, 10.5);
      c.fillStyle = 'rgba(4,8,14,.66)'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = 'rgba(246,250,255,.92)'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(text, px + 7, y + 11.5);
      c.restore();
    }

    Lab.register({
      id: 'matlab-image-tools', n: 26, name: 'MATLAB 图像批处理', repo: 'MATLAB Audio',
      source: 'https://github.com/lianjingfan4-cloud/matlab-audio/tree/main/matlab-image-tools',
      sourceLabel: '看原项目 README →',
      short: '用站点照片试双三次放大＋锐化，再看三张图的批处理队列。',
      lede: '原项目用 MATLAB 批量放大 60×60 小图并做双三次 / 双线性插值与反差锐化，另有 10 类手动照片分拣与 .mat 断点续跑。这里把放大＋锐化流程搬到浏览器：从站点照片取 60×60 样本，2–8 倍放大，实时前后对比并套到 3 张图上。',
      hint: '选样本与方法，拖倍率；再拖「对比分割线」或直接拖画面中间的圆点；下面批处理队列与 photo_sorter 分拣都是纯前端演示。',
      mount: function (root) {
        const shell = el('div', 'lsc-shell lsc-mi');
        root.appendChild(shell);
        let pal = palette();

        const st = { sample: 0, method: 0, scale: 4, split: 55, sortSel: 0 };
        const cache = new Map();
        const results = [null, null, null];
        let processTimer = 0, totalMs = 0, ready = false;
        let activeSort = {};

        /* samples: fallback immediately, replace with real 60x60 crops when loaded */
        SAMPLES.forEach(function (s, i) {
          s.rev = 0;
          const fb = fallbackData(i);
          s.data = fb;
          s.orig = document.createElement('canvas'); s.orig.width = 60; s.orig.height = 60;
          s.orig.getContext('2d').putImageData(fb, 0, 0);
          s.loaded = false; s.failed = false; s.natural = null;
        });
        function makeProcessed(s) {
          const rgb = new Float32Array(60 * 60 * 3);
          const d = s.data.data;
          for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { rgb[j] = d[i]; rgb[j + 1] = d[i + 1]; rgb[j + 2] = d[i + 2]; }
          const method = METHODS[st.method].key;
          const t0 = performance.now();
          let big = resample(rgb, 60, 60, st.scale, method);
          if (method === 'bicubic+sharpen') big = sharpenFloat(big, 60 * st.scale, 60 * st.scale);
          const w = 60 * st.scale, h = 60 * st.scale;
          const rgba = toRGBA(big, w, h);
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          const cg = cv.getContext('2d');
          const id = cg.createImageData(w, h); id.data.set(rgba); cg.putImageData(id, 0, 0);
          return { canvas: cv, w: w, h: h, ms: performance.now() - t0 };
        }
        function getResult(i) {
          const s = SAMPLES[i];
          const key = s.id + '|' + s.rev + '|' + METHODS[st.method].key + '|' + st.scale;
          if (cache.has(key)) return cache.get(key);
          const r = makeProcessed(s);
          r.key = key;
          cache.set(key, r);
          if (cache.size > 18) cache.delete(cache.keys().next().value);
          return r;
        }

        /* toolbar */
        const tools = el('div', 'lsc-panel lsc-mi-toolbar');
        function toolGroup(label) {
          const g = el('div', 'lsc-mi-tool');
          g.appendChild(el('p', 'lsc-label', label));
          tools.appendChild(g);
          return g;
        }
        const gSample = toolGroup('样本 · 站点照片缩到 60×60');
        const sampleChips = chips(SAMPLES.map(function (s) { return { label: s.label, title: 'assets/photos-web/' + s.file }; }), {
          ariaLabel: '选择样本照片', active: 0,
          onPick: function (i) { pickSample(i); }
        });
        gSample.appendChild(sampleChips.el);
        const gMethod = toolGroup('清晰化方法（原脚本三种）');
        const methodChips = chips(METHODS.map(function (m) { return { label: m.label, title: m.full }; }), {
          ariaLabel: '选择插值/锐化方法', active: 0,
          onPick: function (i) { st.method = i; methodChips.setActive(i); scheduleRecompute(); }
        });
        gMethod.appendChild(methodChips.el);
        const gScale = toolGroup('放大倍率 · 2–8×（原脚本自定义范围）');
        const scaleSlider = Lab.slider({
          label: '输出 = 60 × 倍率', min: 2, max: 8, step: 1, value: st.scale,
          format: function (v) { return '×' + v + ' → ' + (60 * v) + ' px'; },
          onInput: function (v) { st.scale = v; scheduleRecompute(); }
        });
        gScale.appendChild(scaleSlider);
        const gSplit = toolGroup('前后对比分割线 · 左原图 / 右处理后');
        const splitSlider = Lab.slider({
          label: '分割位置', min: 0, max: 100, step: 1, value: st.split,
          format: function (v) { return v + '%'; },
          onInput: function (v) { st.split = v; }
        });
        gSplit.appendChild(splitSlider);
        shell.appendChild(tools);

        /* main split */
        const split = el('div', 'lsc-mi-split');
        const left = el('div', 'lsc-stack');
        const stage = sceneStage(left, {
          cls: 'lsc-mi-stage', label: '图像放大前后对比画布：左侧为 60×60 原图最近邻放大，右侧为处理结果',
          height: function (w) { return clamp(w * 0.8, 268, 470); }, maxDpr: 2
        });
        stage.canvas.style.cursor = 'ew-resize';
        stage.canvas.style.touchAction = 'pan-y';
        const canvasNote = el('p', 'lsc-note', '为贴合原脚本「只处理 60×60 的图片」，三张样本都从站点照片取中心方形区域缩到 60×60 作输入；原图不写回、不上传。画面左半用最近邻放大显示这份 60×60 输入，右半是浏览器按同式流程算出的结果。');
        left.appendChild(canvasNote);
        split.appendChild(left);

        const right = el('div', 'lsc-mi-side');
        const readPanel = el('div', 'lsc-panel');
        readPanel.appendChild(el('p', 'lsc-label', '处理读数 · 纯前端同式复刻'));
        const stats = makeStats(readPanel, [
          { k: '输入' }, { k: '输出' }, { k: '本页算法' }, { k: '批处理队列' }
        ]);
        right.appendChild(readPanel);

        /* batch queue */
        const queuePanel = el('div', 'lsc-panel');
        queuePanel.appendChild(el('p', 'lsc-label', '批处理队列 · 同一设置套用 3 张'));
        const queue = el('div', 'lsc-queue');
        const thumbs = SAMPLES.map(function (s, i) {
          const b = btn('lsc-thumb');
          b.setAttribute('aria-label', '选择 ' + s.label + ' 作为当前样本');
          const cv = el('canvas'); cv.width = 168; cv.height = 168;
          const bb = el('b', null, s.file);
          const sm = el('small');
          b.appendChild(cv); b.appendChild(bb); b.appendChild(sm);
          b.addEventListener('click', function () { pickSample(i); });
          queue.appendChild(b);
          return { btn: b, cv: cv, b: bb, sm: sm };
        });
        queuePanel.appendChild(queue);
        queuePanel.appendChild(el('p', 'lsc-note', '每张缩略图都是同一倍率、同一方法处理后的结果；点缩略图切换当前样本。'));
        right.appendChild(queuePanel);

        /* sorter */
        const sortPanel = el('div', 'lsc-panel');
        sortPanel.appendChild(el('p', 'lsc-label', 'photo_sorter 分拣队列 · 10 个类别'));
        const sorter = el('div', 'lsc-sorter');
        const sortSamples = el('div', 'lsc-sort-samples');
        const sortChips = chips(SAMPLES.map(function (s) { return { label: s.short + ' ' + s.id }; }), {
          ariaLabel: '选择待分拣照片', active: 0,
          onPick: function (i) { st.sortSel = i; sortChips.setActive(i); paintSorter(); }
        });
        sortSamples.appendChild(el('span', 'lsc-label', '当前照片'));
        sortSamples.appendChild(sortChips.el);
        sorter.appendChild(sortSamples);
        const catChips = chips(CATS.map(function (c) { return { label: c }; }), {
          ariaLabel: '照片类别', active: -1,
          onPick: function (i) {
            const sid = SAMPLES[st.sortSel].id;
            activeSort[sid] = CATS[i];
            paintSorter();
          }
        });
        sorter.appendChild(catChips.el);
        const sortStatus = el('div', 'lsc-sort-status');
        sorter.appendChild(sortStatus);
        sortPanel.appendChild(sorter);
        sortPanel.appendChild(el('p', 'lsc-note', '原脚本：手动选 10 类，复制到类别文件夹；换类会删旧副本，进度存 photo_sorter_progress.mat、下次可续。这里是纯前端队列演示，不复制文件；README 写「按拍摄时间/内容规则自动分拣」，但 photo_sorter.m 里实际是人工按键 / 点击分类。'));
        right.appendChild(sortPanel);
        split.appendChild(right);
        shell.appendChild(split);

        const details = el('details', 'lsc-details');
        details.appendChild(el('summary', null, '从源码里读到的边界 · 不把 README 当全部'));
        details.appendChild(el('p', 'lsc-note', 'photo_sharpen.m 只扫描 60×60 像素的 jpg/jpeg/png/bmp/tif/tiff/gif；可选 2/3/4 倍或 2–8 自定义，方法为双三次+锐化（默认/推荐）、双三次、双线性；锐化是 I + 0.6·(I − 高斯模糊 σ=1.0)；结果另存到新文件夹，不改原图。README 称「保留 EXIF」，但源码用 imwrite 直接写像素，未见显式 EXIF 保留代码，本页也不处理 EXIF。'));
        details.appendChild(el('p', 'lsc-note', 'photo_sorter.m 的 10 类：上衣 / 下衣 / 鞋子 / 头饰 / 面饰 / 左手持 / 右手持 / 脚底踩 / 背饰 / 套装；← → 翻图、数字键 1–9 / 0 分类；进度 .mat；未发现「按拍摄时间或内容」的自动排序逻辑。'));
        shell.appendChild(details);

        /* ---------- helper UI logic ---------- */
        function setOverlay() {
          const s = SAMPLES[st.sample], m = METHODS[st.method];
          /* labels are drawn on the canvas itself */
        }
        function pickSample(i) {
          st.sample = i;
          sampleChips.setActive(i);
          thumbs.forEach(function (t, k) { t.btn.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
          if (results[i]) { paintReadouts(); setOverlay(); } else scheduleRecompute();
        }
        function paintQueue() {
          thumbs.forEach(function (t, i) {
            const s = SAMPLES[i], r = results[i];
            t.b.textContent = s.file + (s.loaded ? '' : '（占位）');
            const cg = t.cv.getContext('2d');
            cg.imageSmoothingEnabled = true; cg.imageSmoothingQuality = 'high';
            cg.clearRect(0, 0, 168, 168);
            let src = r ? r.canvas : s.orig;
            if (r) {
              cg.drawImage(src, 0, 0, src.width, src.height, 0, 0, 168, 168);
              t.sm.textContent = r.w + '×' + r.h + ' · ' + METHODS[st.method].short;
            } else {
              cg.imageSmoothingEnabled = false;
              cg.drawImage(src, 0, 0, 60, 60, 0, 0, 168, 168);
              t.sm.textContent = '60×60 · 待处理';
            }
          });
        }
        function paintReadouts() {
          const r = results[st.sample], m = METHODS[st.method];
          if (!r) return;
          stats.set(0, '60 × 60 px', '中心方形区域缩到 60×60；原图不写回');
          stats.set(1, r.w + ' × ' + r.h + ' px', '输出 = 60×' + st.scale + '；' + m.label);
          stats.set(2, m.full, st.method === 0 ? '反锐化 amount 0.6 · σ 1.0' : (st.method === 1 ? '仅双三次插值' : '仅双线性插值'));
          stats.set(3, '3 张 · ' + Math.max(1, Math.round(totalMs)) + ' ms', '同一设置套用；缓存命中会更快');
          setOverlay();
        }
        function recompute() {
          clearTimeout(processTimer); processTimer = 0;
          totalMs = 0;
          for (let i = 0; i < SAMPLES.length; i++) {
            const r = getResult(i);
            results[i] = r;
            totalMs += r.ms;
          }
          paintQueue();
          paintReadouts();
        }
        function scheduleRecompute() {
          clearTimeout(processTimer);
          processTimer = setTimeout(recompute, 55);
        }

        /* sorter paint */
        function paintSorter() {
          const cur = SAMPLES[st.sortSel];
          const cat = activeSort[cur.id];
          let done = 0;
          SAMPLES.forEach(function (s) {
            if (activeSort[s.id]) done++;
            const idx = SAMPLES.indexOf(s);
            sortChips.btns[idx].textContent = (activeSort[s.id] ? '✓ ' : '') + s.short + ' ' + s.id;
          });
          catChips.setActive(cat ? CATS.indexOf(cat) : -1);
          sortStatus.innerHTML = '';
          sortStatus.appendChild(document.createTextNode('已分 '));
          const b1 = el('b', null, done + ' / 3');
          sortStatus.appendChild(b1);
          sortStatus.appendChild(document.createTextNode(' · 当前 ' + cur.file + ' → '));
          const b2 = el('b', null, cat ? cat + '/（演示副本）' : '未分');
          sortStatus.appendChild(b2);
          sortStatus.appendChild(document.createTextNode(' · 进度 photo_sorter_progress.mat（不写盘）'));
        }

        /* ---------- image loading ---------- */
        SAMPLES.forEach(function (s) {
          const img = new Image();
          img.decoding = 'async';
          img.onload = function () {
            try {
              const c = document.createElement('canvas'); c.width = 60; c.height = 60;
              const g = c.getContext('2d', { willReadFrequently: true });
              g.imageSmoothingEnabled = false;
              g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
              const side = Math.min(img.naturalWidth, img.naturalHeight);
              const sx = Math.floor((img.naturalWidth - side) / 2), sy = Math.floor((img.naturalHeight - side) / 2);
              g.drawImage(img, sx, sy, side, side, 0, 0, 60, 60);
              const data = g.getImageData(0, 0, 60, 60);
              s.data = data;
              s.orig = c;
              s.rev++;
              s.loaded = true;
              s.natural = img.naturalWidth + '×' + img.naturalHeight + ' → 60×60';
              cache.clear();
              scheduleRecompute();
            } catch (err) {
              s.failed = true;
            }
          };
          img.onerror = function () { s.failed = true; };
          img.src = 'assets/photos-web/' + s.file;
        });

        /* ---------- draw comparison ---------- */
        function drawCompare(time) {
          if (!stage.W || !stage.H) return;
          const W = stage.W, H = stage.H, c = stage.ctx;
          c.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
          c.clearRect(0, 0, W, H);
          const bg = c.createLinearGradient(0, 0, W, H);
          bg.addColorStop(0, '#070b12'); bg.addColorStop(0.55, '#0a111a'); bg.addColorStop(1, '#060a11');
          c.fillStyle = bg; c.fillRect(0, 0, W, H);
          /* subtle grid */
          c.save(); c.strokeStyle = 'rgba(170,205,230,.045)'; c.lineWidth = 1;
          for (let x = 0; x < W; x += 30) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
          for (let y = 0; y < H; y += 30) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
          c.restore();
          const S = Math.max(90, Math.min(W - 26, H - 26));
          const ix = (W - S) / 2, iy = (H - S) / 2;
          /* shadow plate */
          c.save();
          c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
          c.fillStyle = '#0d1118'; c.fillRect(ix, iy, S, S);
          c.restore();
          const res = results[st.sample];
          const s = SAMPLES[st.sample];
          c.save();
          c.beginPath(); c.rect(ix, iy, S, S); c.clip();
          c.imageSmoothingEnabled = false;
          c.drawImage(s.orig, 0, 0, 60, 60, ix, iy, S, S);
          if (res) {
            const sx = ix + S * st.split / 100;
            c.save();
            c.beginPath(); c.rect(sx, iy, ix + S - sx, S); c.clip();
            c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
            c.drawImage(res.canvas, 0, 0, res.w, res.h, ix, iy, S, S);
            c.restore();
          }
          c.restore();
          /* frame */
          c.strokeStyle = 'rgba(220,240,255,.2)'; c.lineWidth = 1; c.strokeRect(ix + 0.5, iy + 0.5, S - 1, S - 1);
          /* labels */
          pill(c, '原图 60×60 · 最近邻', ix + 8, iy + 8, 'left');
          if (res) pill(c, '处理后 ' + res.w + '×' + res.h, ix + S - 8, iy + 8, 'right');
          /* split divider */
          const sx = ix + S * st.split / 100;
          c.save();
          c.strokeStyle = 'rgba(255,255,255,.88)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(sx, iy); c.lineTo(sx, iy + S); c.stroke();
          c.strokeStyle = 'rgba(5,10,16,.5)'; c.lineWidth = 4.2;
          c.beginPath(); c.moveTo(sx, iy); c.lineTo(sx, iy + S); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.86)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(sx, iy); c.lineTo(sx, iy + S); c.stroke();
          const hy = iy + S / 2, pulse = 0.5 + 0.3 * Math.sin(time * 2.2);
          c.beginPath(); c.arc(sx, hy, 18, 0, Math.PI * 2); c.strokeStyle = rgba(pal.a1, 0.20 + 0.22 * pulse); c.lineWidth = 1.5; c.stroke();
          c.beginPath(); c.arc(sx, hy, 12, 0, Math.PI * 2); c.fillStyle = 'rgba(8,14,22,.9)'; c.fill();
          c.strokeStyle = 'rgba(240,248,255,.9)'; c.lineWidth = 1.6; c.stroke();
          c.strokeStyle = 'rgba(240,248,255,.88)'; c.lineWidth = 1.6; c.lineCap = 'round';
          c.beginPath(); c.moveTo(sx - 5, hy - 3); c.lineTo(sx - 2, hy); c.lineTo(sx - 5, hy + 3); c.stroke();
          c.beginPath(); c.moveTo(sx + 5, hy - 3); c.lineTo(sx + 2, hy); c.lineTo(sx + 5, hy + 3); c.stroke();
          c.restore();
          /* tiny footer */
          c.save();
          c.font = '8px ' + MONO; c.fillStyle = 'rgba(220,235,248,.42)'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
          c.fillText('拖画面中央的圆点，或拖上面的「对比分割线」', ix, iy + S + 14);
          c.restore();
        }

        /* pointer drag to move split */
        let dragging = false;
        function moveSplit(e) {
          const rect = stage.canvas.getBoundingClientRect();
          const W = stage.W, H = stage.H;
          const S = Math.max(90, Math.min(W - 26, H - 26));
          const ix = (W - S) / 2;
          const pct = clamp(((e.clientX - rect.left) - ix) / S * 100, 0, 100);
          splitSlider.setValue(Math.round(pct));
        }
        stage.canvas.addEventListener('pointerdown', function (e) {
          const rect = stage.canvas.getBoundingClientRect();
          const W = stage.W, H = stage.H;
          const S = Math.max(90, Math.min(W - 26, H - 26));
          const ix = (W - S) / 2, iy = (H - S) / 2;
          const x = e.clientX - rect.left, y = e.clientY - rect.top;
          if (x < ix || x > ix + S || y < iy || y > iy + S) return;
          dragging = true;
          try { stage.canvas.setPointerCapture(e.pointerId); } catch (_) {}
          moveSplit(e);
          e.preventDefault();
        });
        stage.canvas.addEventListener('pointermove', function (e) { if (dragging) moveSplit(e); });
        function endDrag() { dragging = false; }
        stage.canvas.addEventListener('pointerup', endDrag);
        stage.canvas.addEventListener('pointercancel', endDrag);

        const unwire = wireLook(function () { pal = palette(); });
        const loop = runLoop(function (time) {
          if (!stage.W || !stage.H) { stage.measure(); return; }
          drawCompare(time);
        });

        /* init */
        pickSample(0);
        recompute();
        paintSorter();
        return {
          stop: function () {
            clearTimeout(processTimer);
            loop.stop(); stage.destroy(); unwire();
          }
        };
      }
    });
  })();

  /* __END__ */
})();
