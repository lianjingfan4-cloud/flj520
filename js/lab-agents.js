/* ============================================================
   lab-agents.js — 项目试玩场 · 4 个「AI 主题」动手小实验
   ------------------------------------------------------------
   1  AI 人聊天          学语气 → 人格档案 → 对话（规则版）
   2  Abaqus 多智能体诊断  demo.msg / demo.sta 四步重演
   5  狼人杀 · 本机房间    6/8 人脚本 AI 对局
   34 AI 桌面相框         相册照片 + 时钟/天气/旁白/留言
   全部纯前端、零外链、零库；样式只读站点 CSS 变量。
   ============================================================ */
(function () {
  'use strict';
  if (!window.Lab) return;
  var STYLE_ID = 'lab-agents-style';
  if (!document.getElementById(STYLE_ID)) {
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = "/* ============================================================\n   lab-agents.css — 4 个 AI 主题小实验的局部样式（.lag- 前缀）\n   Colours only via the site palette vars (--bg --fg --a1 ...).\n   ============================================================ */\n\n/* ---------- shared primitives ---------- */\n.lag-chat, .lag-chat *, .lag-diag, .lag-diag *, .lag-ww, .lag-ww *, .lag-frame, .lag-frame * { box-sizing: border-box; }\n.lag-chat [hidden], .lag-diag [hidden], .lag-ww [hidden], .lag-frame [hidden] { display: none !important; }\n.lag-chat, .lag-diag, .lag-ww, .lag-frame { color: var(--fg); font-family: var(--font-song, \"Songti SC\", \"Noto Serif SC\", serif); min-width: 0; }\n.lag-chat :is(button, input, textarea, summary):focus-visible,\n.lag-diag :is(button, input, textarea, summary):focus-visible,\n.lag-ww :is(button, summary):focus-visible,\n.lag-frame :is(button, input, summary):focus-visible { outline: 2px solid var(--a1); outline-offset: 2px; }\n.lag-chat code, .lag-diag code, .lag-ww code, .lag-frame code { font-family: var(--font-mono, ui-monospace, monospace); font-size: .88em; padding: 1px 4px; border-radius: 3px; background: color-mix(in srgb, var(--fg) 7%, transparent); color: var(--fg-dim); overflow-wrap: anywhere; }\n.lag-chat p, .lag-diag p, .lag-ww p, .lag-frame p { overflow-wrap: anywhere; }\n\n.lag-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding-bottom: 11px; margin-bottom: clamp(14px, 1.8vw, 20px); border-bottom: 1px solid var(--line); }\n.lag-eyebrow { margin: 0; font-family: var(--font-mono, ui-monospace, monospace); font-size: 8.5px; letter-spacing: .18em; text-transform: uppercase; color: var(--a1-t); line-height: 1.7; }\n.lag-bar-tags { display: flex; flex-wrap: wrap; gap: 5px; }\n.lag-tag { display: inline-flex; align-items: center; gap: 3px; padding: 2px 8px 3px; border: 1px solid var(--line-strong); border-radius: 999px; font-family: var(--font-mono, ui-monospace, monospace); font-size: 7.5px; letter-spacing: .04em; line-height: 1.6; color: var(--fg-dim); white-space: nowrap; }\n.lag-tag-on { border-color: color-mix(in srgb, var(--a1) 55%, var(--line)); color: var(--a1-t); background: color-mix(in srgb, var(--a1) 9%, transparent); }\n.lag-card { min-width: 0; padding: clamp(14px, 1.8vw, 20px); border: 1px solid var(--line); border-radius: 13px; background: linear-gradient(180deg, color-mix(in srgb, var(--fg) 3.4%, transparent), color-mix(in srgb, var(--fg) 1.1%, transparent)); }\n.lag-sec-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; margin: 0 0 11px; }\n.lag-sec-head h3 { margin: 0; font-family: var(--font-song, serif); font-weight: 600; font-size: 17px; line-height: 1.4; letter-spacing: .01em; color: var(--fg); }\n.lag-step { font-family: var(--font-mono, monospace); font-size: 7.5px; letter-spacing: .08em; color: var(--a1-t); border: 1px solid color-mix(in srgb, var(--a1) 46%, var(--line)); border-radius: 999px; padding: 1px 6px 2px; line-height: 1.5; }\n.lag-sec-note { margin-left: auto; font-family: var(--font-mono, monospace); font-size: 7.5px; letter-spacing: .18em; color: var(--fg-faint); }\n.lag-lead { margin: 0 0 12px; font-family: var(--font-song, serif); font-size: 12.5px; line-height: 1.9; color: var(--fg-dim); }\n.lag-fine { margin: 10px 0 0; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.85; color: var(--fg-faint); }\n.lag-fine code { font-size: .92em; }\n.lag-footnote { margin-top: 16px; padding-top: 12px; border-top: 1px dashed var(--line); }\n.lag-dim { color: var(--fg-faint); }\n.lag-none { margin: 4px 0; font-family: var(--font-song, serif); font-size: 11.5px; line-height: 1.8; color: var(--fg-faint); }\n.lag-status { font-family: var(--font-mono, monospace); font-size: 8.5px; line-height: 1.7; letter-spacing: .02em; color: var(--a1-t); }\n.lag-status.is-error { color: var(--a2); }\n\n.lag-opt { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; padding: 8px 10px 9px; border: 1px solid var(--line-strong); border-radius: 9px; background: transparent; color: var(--fg); font-family: inherit; text-align: left; cursor: pointer; transition: border-color .22s, background-color .22s, color .22s; }\n.lag-opt b { font-family: var(--font-song, serif); font-size: 12px; font-weight: 600; line-height: 1.55; color: var(--fg); }\n.lag-opt span { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .02em; line-height: 1.65; color: var(--fg-faint); }\n.lag-opt:hover { border-color: color-mix(in srgb, var(--a1) 58%, var(--line)); }\n.lag-opt[aria-pressed=\"true\"], .lag-opt.is-on { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 9%, transparent); }\n.lag-opt[aria-pressed=\"true\"] b { color: var(--a1-t); }\n.lag-opt:disabled { opacity: .5; cursor: not-allowed; }\n.lag-opts { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 6px; margin: 0 0 14px; }\n.lag-opts-col { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 12px; }\n.lag-opts-col .lag-opt { flex-direction: row; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; padding: 7px 10px 8px; }\n.lag-opts-col .lag-opt b { font-size: 12px; }\n.lag-opts-col .lag-opt span { font-size: 7px; }\n.lag-field-label { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin: 0 0 5px; font-family: var(--font-mono, monospace); font-size: 8px; letter-spacing: .1em; text-transform: uppercase; color: var(--fg-dim); }\n.lag-field-label span { text-transform: none; letter-spacing: .02em; font-family: var(--font-song, serif); font-size: 10px; color: var(--fg-faint); }\n.lag-textarea, .lag-input { width: 100%; min-width: 0; background: color-mix(in srgb, var(--bg) 68%, var(--fg) 4%); color: var(--fg); border: 1px solid var(--line-strong); border-radius: 8px; font-family: var(--font-song, serif); font-size: 12px; line-height: 1.85; outline: none; transition: border-color .2s; }\n.lag-textarea { display: block; padding: 9px 11px; resize: vertical; }\n.lag-input { padding: 8px 10px; }\n.lag-textarea::placeholder, .lag-input::placeholder { color: var(--fg-faint); }\n.lag-textarea:focus, .lag-input:focus { border-color: var(--a1); }\n.lag-textarea:disabled, .lag-input:disabled { opacity: .45; cursor: not-allowed; }\n.lag-input { font-family: var(--font-song, serif); }\n.lag-badge { flex: none; padding: 2px 8px 3px; border: 1px solid color-mix(in srgb, var(--a1) 50%, var(--line)); border-radius: 999px; font-family: var(--font-mono, monospace); font-size: 7.5px; letter-spacing: .05em; line-height: 1.6; color: var(--a1-t); white-space: nowrap; }\n.lag-chip-row { display: flex; flex-wrap: wrap; gap: 4px; }\n.lag-details { margin-top: 12px; border: 1px solid var(--line); border-radius: 8px; background: color-mix(in srgb, var(--bg) 48%, transparent); }\n.lag-details > summary { display: flex; align-items: center; gap: 7px; padding: 8px 10px; list-style: none; cursor: pointer; font-family: var(--font-mono, monospace); font-size: 8px; letter-spacing: .06em; line-height: 1.7; color: var(--fg-dim); }\n.lag-details > summary::-webkit-details-marker { display: none; }\n.lag-details > summary::before { content: \"+\"; flex: none; color: var(--a1-t); font-size: 11px; line-height: 1; }\n.lag-details[open] > summary::before { content: \"–\"; }\n.lag-details > summary:hover { color: var(--fg); }\n.lag-details pre { margin: 0; padding: 10px 12px; border-top: 1px solid var(--line); font-family: var(--font-mono, ui-monospace, monospace); font-size: 8.5px; line-height: 1.75; color: var(--fg-dim); white-space: pre; overflow-x: auto; max-width: 100%; }\n.lag-rep-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 16px; }\n.lag-subhead { margin: 12px 0 5px; font-family: var(--font-mono, monospace); font-size: 7.5px; letter-spacing: .12em; text-transform: uppercase; line-height: 1.7; color: var(--fg-faint); }\n.lag-subhead .lag-dim { letter-spacing: .02em; text-transform: none; font-family: var(--font-song, serif); font-size: 10px; }\n.lag-chat .lab-btn, .lag-diag .lab-btn, .lag-ww .lab-btn, .lag-frame .lab-btn { font-family: var(--font-mono, monospace); }\n.lag-chat .lab-btn.small, .lag-diag .lab-btn.small, .lag-frame .lab-btn.small { padding: 5px 10px; font-size: 8.5px; }\n\n/* ============================================================\n   1 · AI 人聊天\n   ============================================================ */\n.lag-chat-grid { display: grid; grid-template-columns: minmax(0, .88fr) minmax(0, 1.12fr); gap: clamp(12px, 1.7vw, 20px); align-items: start; }\n.lag-chat-src, .lag-chat-out { min-width: 0; }\n.lag-chat-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 12px; }\n.lag-chat-actions .lag-status { flex: 1 1 120px; min-width: 0; }\n.lag-profile-host { min-width: 0; }\n.lag-profile-empty { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 5px; min-height: 192px; padding: 22px 18px; border: 1px dashed var(--line-strong); border-radius: 11px; background: color-mix(in srgb, var(--bg) 44%, transparent); }\n.lag-empty-mark { font-family: var(--font-serif, Georgia, serif); font-size: 56px; line-height: .65; color: var(--a1-t); opacity: .6; }\n.lag-profile-empty p { margin: 0; font-family: var(--font-song, serif); font-size: 12px; line-height: 1.85; color: var(--fg-dim); }\n.lag-profile-empty p b { color: var(--fg); font-weight: 600; }\n.lag-profile-empty .lag-fine { max-width: 42ch; font-size: 10.5px; color: var(--fg-faint); }\n.lag-profile-build { min-height: 192px; padding: 18px 18px 16px; border: 1px solid var(--line); border-radius: 11px; background: linear-gradient(155deg, color-mix(in srgb, var(--a1) 9%, transparent), transparent 64%); }\n.lag-build-title { margin: 5px 0 12px; font-family: var(--font-song, serif); font-size: 16px; font-weight: 600; line-height: 1.45; color: var(--fg); }\n.lag-build-bar { height: 2px; border-radius: 99px; background: var(--line); overflow: hidden; margin-bottom: 12px; }\n.lag-build-bar i { display: block; height: 100%; width: 0%; background: linear-gradient(90deg, var(--a1), var(--a2)); }\n.lag-build-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }\n.lag-build-list li { display: flex; align-items: baseline; gap: 8px; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.75; color: var(--fg-faint); transition: color .2s; }\n.lag-build-list li b { font-family: var(--font-mono, monospace); font-size: 7px; font-weight: 500; letter-spacing: .04em; color: var(--line-strong); }\n.lag-build-list li.is-on { color: var(--a1-t); }\n.lag-build-list li.is-on b { color: var(--a1-t); }\n.lag-build-list li.is-done { color: var(--fg-dim); }\n.lag-build-list li.is-done b { color: var(--a1-t); }\n.lag-profile-card { position: relative; overflow: hidden; padding: clamp(13px, 1.6vw, 18px); border: 1px solid var(--line-strong); border-radius: 12px; background: linear-gradient(160deg, color-mix(in srgb, var(--a1) 8%, transparent), transparent 56%), color-mix(in srgb, var(--bg) 46%, transparent); animation: lag-rise .4s var(--ease-out, ease) both; }\n.lag-profile-card.is-stale { opacity: .78; }\n.lag-pc-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap; }\n.lag-pc-kicker { margin: 0 0 4px; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .16em; color: var(--a1-t); line-height: 1.6; }\n.lag-pc-top h4 { margin: 0; font-family: var(--font-song, serif); font-size: clamp(20px, 2vw, 25px); font-weight: 600; line-height: 1.28; letter-spacing: .01em; color: var(--fg); }\n.lag-pc-top h4 small { display: inline-block; margin-left: 7px; font-family: var(--font-mono, monospace); font-size: 7.5px; font-weight: 400; letter-spacing: .04em; color: var(--fg-faint); vertical-align: middle; }\n.lag-pc-quote { margin: 10px 0 12px; padding-left: 11px; border-left: 2px solid var(--a1); font-family: var(--font-song, serif); font-size: 13px; line-height: 1.75; color: var(--fg); }\n.lag-meters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px; margin: 0 0 13px; }\n.lag-meter { min-width: 0; }\n.lag-meter-head { display: flex; justify-content: space-between; gap: 8px; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .04em; line-height: 1.6; color: var(--fg-faint); }\n.lag-meter-head b { font-weight: 500; color: var(--fg-dim); letter-spacing: 0; white-space: nowrap; }\n.lag-meter-bar { height: 2px; margin-top: 4px; border-radius: 99px; background: var(--line); overflow: hidden; }\n.lag-meter-bar i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--a1), var(--a2)); }\n.lag-pc-facts { display: flex; flex-direction: column; gap: 4px; margin: 0 0 10px; }\n.lag-pc-facts > div { display: grid; grid-template-columns: 62px minmax(0, 1fr); gap: 9px; align-items: baseline; }\n.lag-pc-facts dt { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .06em; text-transform: uppercase; line-height: 1.8; color: var(--fg-faint); padding-top: 2px; }\n.lag-pc-facts dd { margin: 0; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.8; color: var(--fg-dim); overflow-wrap: anywhere; }\n.lag-pc-facts dd .lag-dim { font-size: 9.5px; }\n.lag-boundary { margin-top: 9px; padding-top: 9px; border-top: 1px dashed var(--line); }\n.lag-boundary-title { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .12em; color: var(--a1-t); }\n.lag-boundary ul { list-style: none; margin: 5px 0 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }\n.lag-boundary li { position: relative; padding-left: 11px; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.8; color: var(--fg-dim); }\n.lag-boundary li::before { content: \"·\"; position: absolute; left: 2px; color: var(--a1-t); }\n.lag-pc-evidence { margin: 9px 0 0; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.8; color: var(--fg-faint); }\n.lag-pc-evidence > span { display: block; margin-bottom: 2px; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .1em; color: var(--fg-faint); }\n.lag-pc-evidence q { display: block; quotes: none; color: var(--fg-dim); font-family: var(--font-song, serif); font-size: 11px; }\n.lag-pc-evidence q + q { margin-top: 1px; }\n.lag-stale { margin: 10px 0 0; padding: 7px 9px; border: 1px solid color-mix(in srgb, var(--a2) 52%, var(--line)); border-radius: 7px; background: color-mix(in srgb, var(--a2) 7%, transparent); font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.75; color: var(--fg-dim); }\n.lag-chatbox { margin-top: 15px; }\n.lag-sec-head-tight { margin-bottom: 8px; }\n.lag-thread { display: flex; flex-direction: column; gap: 8px; min-height: 136px; max-height: 322px; overflow-y: auto; padding: 11px; border: 1px solid var(--line); border-radius: 11px; background: color-mix(in srgb, var(--bg) 54%, var(--fg) 2%); scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent; }\n.lag-thread-empty { margin: auto; padding: 10px; text-align: center; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.95; color: var(--fg-faint); }\n.lag-msg { display: flex; align-items: flex-start; gap: 7px; min-width: 0; }\n.lag-msg.user { flex-direction: row-reverse; }\n.lag-avatar { flex: none; display: grid; place-items: center; width: 22px; height: 22px; border: 1px solid var(--line-strong); border-radius: 50%; font-family: var(--font-mono, monospace); font-size: 8px; color: var(--fg-dim); background: color-mix(in srgb, var(--bg) 58%, var(--fg) 5%); }\n.lag-msg.ai .lag-avatar { border-color: color-mix(in srgb, var(--a1) 55%, var(--line)); color: var(--a1-t); }\n.lag-bubble { min-width: 0; max-width: min(78%, 420px); padding: 7px 10px 8px; border: 1px solid var(--line); border-radius: 3px 11px 11px 11px; background: color-mix(in srgb, var(--fg) 3.6%, transparent); }\n.lag-msg.user .lag-bubble { border-color: color-mix(in srgb, var(--a1) 46%, var(--line)); border-radius: 11px 3px 11px 11px; background: color-mix(in srgb, var(--a1) 10%, transparent); }\n.lag-bubble p { margin: 0; font-family: var(--font-song, serif); font-size: 12px; line-height: 1.8; color: var(--fg); overflow-wrap: anywhere; }\n.lag-msg-tag { display: block; margin-top: 4px; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .02em; line-height: 1.6; color: var(--fg-faint); }\n.lag-typing { padding: 9px 12px; }\n.lag-dots { display: inline-flex; gap: 3px; align-items: center; }\n.lag-dots i { width: 4px; height: 4px; border-radius: 50%; background: var(--fg-dim); opacity: .45; animation: lag-dot 1.1s infinite ease-in-out; }\n.lag-dots i:nth-child(2) { animation-delay: .15s; }\n.lag-dots i:nth-child(3) { animation-delay: .3s; }\n.lag-quick { display: flex; flex-wrap: wrap; gap: 5px; margin: 9px 0 8px; }\n.lag-quick-btn { padding: 4px 10px 5px; border: 1px solid var(--line-strong); border-radius: 999px; background: transparent; color: var(--fg-dim); font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.55; cursor: pointer; transition: border-color .2s, color .2s, background-color .2s; }\n.lag-quick-btn:hover:not(:disabled) { border-color: var(--a1); color: var(--a1-t); background: color-mix(in srgb, var(--a1) 7%, transparent); }\n.lag-quick-btn:disabled { opacity: .38; cursor: not-allowed; }\n.lag-say { display: flex; gap: 6px; align-items: stretch; }\n.lag-say .lag-input { flex: 1 1 auto; min-width: 0; }\n.lag-say .lab-btn { flex: none; }\n.lag-say .lab-btn:disabled { opacity: .4; }\n\n/* ============================================================\n   2 · Abaqus 多智能体诊断\n   ============================================================ */\n.lag-diag-grid { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: clamp(12px, 1.7vw, 20px); align-items: start; }\n.lag-diag-console { min-width: 0; }\n.lag-diag-console .lag-lead { font-size: 11.5px; line-height: 1.85; }\n.lag-diag-text { margin-top: 7px; font-family: var(--font-mono, ui-monospace, monospace); font-size: 9.5px; line-height: 1.75; resize: vertical; }\n.lag-diag-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 9px; margin-top: 11px; }\n.lag-diag-actions .lag-status { flex: 1 1 110px; min-width: 0; }\n.lag-diag-progress { margin: 14px 0 4px; }\n.lag-progress { height: 2px; border-radius: 99px; background: var(--line); overflow: hidden; }\n.lag-progress i { display: block; height: 100%; width: 0%; background: linear-gradient(90deg, var(--a1), var(--a2)); }\n.lag-progress-meta { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .06em; color: var(--fg-faint); }\n.lag-pipe { list-style: none; margin: 10px 0 0; padding: 0; }\n.lag-pipe-step { display: flex; align-items: flex-start; gap: 9px; padding: 8px 0; border-top: 1px solid var(--line); opacity: .58; transition: opacity .25s; }\n.lag-pipe-step:first-child { border-top: 0; padding-top: 6px; }\n.lag-pipe-step.is-on, .lag-pipe-step.is-done { opacity: 1; }\n.lag-pipe-no { flex: none; width: 19px; padding-top: 2px; font-family: var(--font-mono, monospace); font-size: 7.5px; letter-spacing: .04em; color: var(--fg-faint); }\n.lag-pipe-step.is-on .lag-pipe-no, .lag-pipe-step.is-done .lag-pipe-no { color: var(--a1-t); }\n.lag-pipe-body { flex: 1 1 auto; min-width: 0; }\n.lag-pipe-name { margin: 0; font-family: var(--font-song, serif); font-size: 12px; font-weight: 600; line-height: 1.5; color: var(--fg-dim); }\n.lag-pipe-name em { margin-left: 5px; font-family: var(--font-mono, monospace); font-style: normal; font-weight: 400; font-size: 6.5px; letter-spacing: .04em; color: var(--fg-faint); }\n.lag-pipe-step.is-on .lag-pipe-name, .lag-pipe-step.is-done .lag-pipe-name { color: var(--fg); }\n.lag-pipe-detail { margin: 1px 0 0; font-family: var(--font-song, serif); font-size: 9.5px; line-height: 1.65; color: var(--fg-faint); }\n.lag-pipe-res { margin: 3px 0 0; font-family: var(--font-mono, monospace); font-size: 7px; line-height: 1.65; letter-spacing: .01em; color: var(--a1-t); overflow-wrap: anywhere; }\n.lag-pipe-res:empty { display: none; }\n.lag-pipe-mark { flex: none; display: grid; place-items: center; width: 17px; height: 17px; margin-top: 1px; border: 1px solid var(--line-strong); border-radius: 50%; font-family: var(--font-mono, monospace); font-size: 8px; line-height: 1; color: var(--a1-t); background: color-mix(in srgb, var(--bg) 60%, transparent); }\n.lag-pipe-step.is-on .lag-pipe-mark { border-color: var(--a1); animation: lag-pulse 1.1s infinite ease-in-out; }\n.lag-pipe-step.is-done .lag-pipe-mark { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 14%, transparent); }\n.lag-raw { margin-top: 12px; }\n.lag-raw pre { max-height: 210px; overflow: auto; }\n.lag-diag-out { min-width: 0; min-height: 280px; padding: clamp(15px, 2vw, 24px); }\n.lag-diag-idle { display: flex; flex-direction: column; justify-content: center; min-height: 340px; padding: 4px 2px; }\n.lag-diag-idle > h3 { margin: 9px 0 9px; font-family: var(--font-song, serif); font-weight: 600; font-size: clamp(24px, 2.6vw, 34px); line-height: 1.28; color: var(--fg); }\n.lag-diag-idle > p:not(.lag-eyebrow):not(.lag-fine) { margin: 0 0 14px; max-width: 54ch; font-family: var(--font-song, serif); font-size: 12px; line-height: 1.95; color: var(--fg-dim); }\n.lag-flow { list-style: none; margin: 4px 0 6px; padding: 0; border-top: 1px solid var(--line); }\n.lag-flow li { display: grid; grid-template-columns: 128px minmax(0, 1fr); gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); align-items: baseline; }\n.lag-flow b { font-family: var(--font-song, serif); font-size: 11.5px; font-weight: 600; color: var(--fg); line-height: 1.7; }\n.lag-flow span { font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.8; color: var(--fg-dim); }\n.lag-diag-running { display: flex; flex-direction: column; justify-content: center; min-height: 340px; }\n.lag-run-big { margin: 6px 0 0; font-family: var(--font-serif, Georgia, serif); font-style: italic; font-weight: 400; font-size: clamp(68px, 8.5vw, 108px); line-height: .95; letter-spacing: -.03em; color: var(--a1-t); }\n.lag-run-big small { margin-left: 3px; font-family: var(--font-mono, monospace); font-style: normal; font-size: 11px; letter-spacing: .05em; color: var(--fg-faint); }\n.lag-run-phase { margin: 12px 0 14px; min-height: 24px; font-family: var(--font-song, serif); font-size: 13px; line-height: 1.8; color: var(--fg-dim); }\n.lag-run-ticks { display: flex; gap: 4px; margin-bottom: 12px; }\n.lag-run-ticks i { flex: 1; height: 2px; background: var(--a1); opacity: .25; animation: lag-run 1.3s infinite ease-in-out; }\n.lag-run-ticks i:nth-child(2) { animation-delay: .18s; }\n.lag-run-ticks i:nth-child(3) { animation-delay: .36s; }\n.lag-run-ticks i:nth-child(4) { animation-delay: .54s; }\n.lag-rep { animation: lag-rise .4s var(--ease-out, ease) both; }\n.lag-rep-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px; }\n.lag-rep-head > div:first-child { min-width: 0; flex: 1 1 260px; }\n.lag-rep-head h3 { margin: 6px 0 4px; font-family: var(--font-song, serif); font-weight: 600; font-size: clamp(22px, 2.3vw, 30px); line-height: 1.32; letter-spacing: .01em; color: var(--fg); }\n.lag-rep-sub { margin: 0; font-family: var(--font-mono, monospace); font-size: 8px; letter-spacing: .03em; line-height: 1.75; color: var(--fg-faint); }\n.lag-rep-tags { display: flex; flex-wrap: wrap; gap: 5px; justify-content: flex-end; }\n.lag-conf { display: inline-flex; align-items: center; padding: 2px 9px 3px; border: 1px solid var(--line-strong); border-radius: 999px; font-family: var(--font-mono, monospace); font-size: 7.5px; letter-spacing: .03em; line-height: 1.6; color: var(--fg-dim); white-space: nowrap; }\n.lag-conf-medium { border-color: var(--a1); color: var(--a1-t); background: color-mix(in srgb, var(--a1) 9%, transparent); }\n.lag-conf-low { border-color: var(--line-strong); color: var(--fg-dim); background: color-mix(in srgb, var(--fg) 4%, transparent); }\n.lag-rep-src { margin: 9px 0 0; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.8; color: var(--fg-faint); }\n.lag-rep-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin: 13px 0 2px; }\n.lag-stat { min-width: 0; padding: 8px 9px 7px; border: 1px solid var(--line); border-radius: 9px; background: color-mix(in srgb, var(--bg) 44%, transparent); }\n.lag-stat span { display: block; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .12em; color: var(--fg-faint); line-height: 1.6; }\n.lag-stat b { display: block; margin: 1px 0; font-family: var(--font-serif, Georgia, serif); font-weight: 400; font-size: clamp(24px, 2.5vw, 32px); line-height: 1.15; color: var(--a1-t); }\n.lag-stat small { font-family: var(--font-song, serif); font-size: 9px; color: var(--fg-faint); }\n.lag-rep-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 20px; }\n.lag-rep-cols-tight { gap: 0 16px; }\n.lag-sec { min-width: 0; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); }\n.lag-rep-cols .lag-sec { margin-top: 14px; padding-top: 12px; border-top-style: dashed; }\n.lag-sec-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 8px; margin-bottom: 8px; }\n.lag-sec-title > span:first-child { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .06em; line-height: 1.6; color: var(--a1-t); padding: 1px 5px 2px; border: 1px solid color-mix(in srgb, var(--a1) 42%, var(--line)); border-radius: 999px; }\n.lag-sec-title h4 { margin: 0; font-family: var(--font-song, serif); font-size: 15px; font-weight: 600; line-height: 1.45; color: var(--fg); }\n.lag-sec-side { margin-left: auto; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .03em; line-height: 1.7; color: var(--fg-faint); }\n.lag-dl { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 5px 9px; margin: 0; }\n.lag-dl dt { padding-top: 2px; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .05em; line-height: 1.75; color: var(--fg-faint); }\n.lag-dl dd { margin: 0; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.8; color: var(--fg-dim); overflow-wrap: anywhere; }\n.lag-dl dd code { font-size: 8.5px; }\n.lag-code-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }\n.lag-code-list li { position: relative; padding-left: 9px; font-family: var(--font-mono, ui-monospace, monospace); font-size: 8px; line-height: 1.75; color: var(--fg-dim); overflow-wrap: anywhere; word-break: break-word; }\n.lag-code-list li::before { content: \"·\"; position: absolute; left: 1px; color: var(--a1-t); }\n.lag-code-list code { padding: 0; background: transparent; font-size: 8px; color: var(--fg-dim); }\n.lag-ev-row { display: flex; flex-wrap: wrap; gap: 4px; }\n.lag-ev { display: inline-flex; align-items: baseline; gap: 3px; max-width: 100%; padding: 2px 7px 3px; border: 1px solid var(--line); border-radius: 999px; font-family: var(--font-mono, monospace); font-size: 7px; line-height: 1.65; color: var(--fg-dim); background: color-mix(in srgb, var(--bg) 48%, transparent); overflow-wrap: anywhere; }\n.lag-ev b { color: var(--a1-t); font-weight: 500; }\n.lag-dot-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }\n.lag-dot-list li { position: relative; padding-left: 10px; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.8; color: var(--fg-dim); overflow-wrap: anywhere; }\n.lag-dot-list li::before { content: \"·\"; position: absolute; left: 1px; color: var(--a1-t); }\n.lag-gaps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }\n.lag-gaps li { padding: 2px 0 2px 8px; border-left: 1px solid var(--line-strong); font-family: var(--font-mono, monospace); font-size: 7.5px; line-height: 1.8; color: var(--fg-dim); overflow-wrap: anywhere; word-break: break-word; }\n.lag-table-wrap { max-width: 100%; overflow-x: auto; border: 1px solid var(--line); border-radius: 8px; scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent; }\n.lag-mini-table { width: 100%; border-collapse: collapse; font-family: var(--font-mono, ui-monospace, monospace); font-size: 8px; line-height: 1.7; color: var(--fg-dim); }\n.lag-mini-table th { padding: 5px 8px 6px; border-bottom: 1px solid var(--line); background: color-mix(in srgb, var(--fg) 3%, transparent); font-weight: 500; font-size: 6.5px; letter-spacing: .05em; text-align: left; color: var(--fg-faint); white-space: nowrap; }\n.lag-mini-table td { padding: 5px 8px; border-top: 1px solid color-mix(in srgb, var(--line) 64%, transparent); white-space: nowrap; vertical-align: top; }\n.lag-mini-table tr.is-bad td { color: var(--a1-t); background: color-mix(in srgb, var(--a1) 6%, transparent); }\n.lag-param-table td { white-space: normal; min-width: 76px; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.75; overflow-wrap: anywhere; }\n.lag-param-table td:first-child { min-width: 88px; font-family: var(--font-mono, monospace); font-size: 8px; color: var(--fg); }\n.lag-case { min-width: 0; }\n.lag-case-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 9px; }\n.lag-case-head h5 { margin: 0; font-family: var(--font-song, serif); font-size: 13.5px; font-weight: 600; line-height: 1.55; color: var(--fg); }\n.lag-rel { flex: none; padding: 1px 7px 2px; border: 1px solid var(--line-strong); border-radius: 999px; font-family: var(--font-mono, monospace); font-size: 7px; line-height: 1.65; letter-spacing: .02em; color: var(--fg-dim); white-space: nowrap; }\n.lag-rel-high { border-color: var(--a1); color: var(--a1-t); background: color-mix(in srgb, var(--a1) 8%, transparent); }\n.lag-rel-medium { border-color: var(--line-strong); color: var(--fg-dim); }\n.lag-rel-low, .lag-rel-none { color: var(--fg-faint); }\n.lag-case-meta { margin: 4px 0 8px; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .02em; line-height: 1.7; color: var(--fg-faint); }\n.lag-case-sum { margin: 0 0 9px; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.9; color: var(--fg-dim); }\n.lag-case .lag-details pre { max-height: 260px; white-space: pre-wrap; word-break: break-word; }\n.lag-chains { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }\n.lag-chains > li { min-width: 0; padding: 10px 11px 11px; border: 1px solid var(--line); border-radius: 10px; background: color-mix(in srgb, var(--bg) 46%, transparent); }\n.lag-chain-head { display: flex; align-items: flex-start; gap: 8px; }\n.lag-chain-no { flex: none; padding-top: 2px; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .08em; line-height: 1.7; color: var(--a1-t); }\n.lag-chain-head p { margin: 0; font-family: var(--font-song, serif); font-size: 12px; font-weight: 600; line-height: 1.8; color: var(--fg); }\n.lag-evidence { margin: 7px 0 0; padding: 7px 9px; border-left: 1px solid var(--line-strong); background: color-mix(in srgb, var(--fg) 2.4%, transparent); }\n.lag-evidence-label { display: block; margin-bottom: 2px; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .12em; color: var(--fg-faint); }\n.lag-evidence ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }\n.lag-evidence li { position: relative; padding-left: 9px; font-family: var(--font-mono, ui-monospace, monospace); font-size: 8px; line-height: 1.75; color: var(--fg-dim); overflow-wrap: anywhere; word-break: break-word; }\n.lag-evidence li::before { content: \"›\"; position: absolute; left: 0; color: var(--a1-t); }\n.lag-mech { margin: 7px 0 0; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.85; color: var(--fg-dim); }\n.lag-mech span { margin-right: 5px; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .1em; color: var(--a1-t); }\n.lag-sanity { margin-top: 10px; padding: 8px 10px 9px; border: 1px solid color-mix(in srgb, var(--a1) 40%, var(--line)); border-radius: 9px; background: color-mix(in srgb, var(--a1) 5%, transparent); }\n.lag-sanity-badge { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .07em; color: var(--a1-t); }\n.lag-sanity p { margin: 4px 0 0; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.8; color: var(--fg-dim); }\n.lag-recs { list-style: none; margin: 8px 0 0; padding: 0; counter-reset: lagrec; display: flex; flex-direction: column; gap: 7px; }\n.lag-recs li { position: relative; counter-increment: lagrec; padding-left: 25px; font-family: var(--font-song, serif); font-size: 11.5px; line-height: 1.85; color: var(--fg-dim); }\n.lag-recs li::before { content: counter(lagrec, decimal-leading-zero); position: absolute; left: 0; top: 3px; font-family: var(--font-mono, monospace); font-size: 7px; color: var(--a1-t); letter-spacing: .02em; }\n\n/* ============================================================\n   3 · 狼人杀 · 本机简化桌\n   ============================================================ */\n.lag-ww { position: relative; }\n.lag-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }\n.lag-ww-inner { min-width: 0; }\n.lag-ww-game { display: grid; grid-template-columns: minmax(0, 1.52fr) minmax(240px, .72fr); gap: clamp(13px, 1.8vw, 22px); align-items: start; }\n.lag-ww-main { display: flex; flex-direction: column; gap: 10px; min-width: 0; }\n.lag-ww-side { display: flex; flex-direction: column; gap: 10px; min-width: 0; }\n.lag-ww-idcard { padding: 12px 14px 13px; border: 1px solid color-mix(in srgb, var(--a1) 38%, var(--line)); border-radius: 12px; background: linear-gradient(155deg, color-mix(in srgb, var(--a1) 8%, transparent), transparent 66%), color-mix(in srgb, var(--bg) 46%, transparent); }\n.lag-ww-idcard.is-dead { opacity: .72; }\n.lag-ww-idtop { display: flex; justify-content: space-between; align-items: center; gap: 9px; }\n.lag-ww-idstate { padding: 1px 7px 2px; border: 1px solid var(--line); border-radius: 999px; font-family: var(--font-mono, monospace); font-size: 7.5px; line-height: 1.6; color: var(--fg-dim); }\n.lag-ww-idmain { display: flex; align-items: flex-start; gap: 11px; margin-top: 5px; }\n.lag-ww-idicon { flex: none; font-size: 28px; line-height: 1.15; filter: saturate(.85); }\n.lag-ww-idmain h3 { margin: 0 0 3px; font-family: var(--font-song, serif); font-weight: 600; font-size: 20px; line-height: 1.35; color: var(--fg); }\n.lag-ww-idmain p { margin: 0; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.85; color: var(--fg-dim); }\n.lag-ww-priv { margin: 8px 0 0; padding-top: 7px; border-top: 1px dashed var(--line); font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.8; color: var(--fg-dim); }\n.lag-ww-priv b { display: inline-block; min-width: 50px; margin-right: 3px; font-family: var(--font-mono, monospace); font-size: 7px; font-weight: 500; letter-spacing: .06em; color: var(--a1-t); }\n.lag-ww-priv-note { margin-top: 3px; padding-top: 0; border-top: 0; font-size: 10px; color: var(--fg-faint); }\n.lag-ww-roster { display: grid; grid-template-columns: repeat(var(--ww-cols, 4), minmax(0, 1fr)); gap: 6px; }\n.lag-ww-seat { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; min-height: 83px; padding: 7px 7px 6px; border: 1px solid var(--line); border-radius: 9px; background: color-mix(in srgb, var(--bg) 48%, transparent); transition: border-color .2s, background-color .2s; }\n.lag-ww-seat.is-human { border-color: color-mix(in srgb, var(--a1) 50%, var(--line)); background: linear-gradient(160deg, color-mix(in srgb, var(--a1) 9%, transparent), transparent 80%); }\n.lag-ww-seat.is-dead { opacity: .44; }\n.lag-ww-seat.is-dead .lag-ww-seat-no { text-decoration: line-through; }\n.lag-ww-seat-no { font-family: var(--font-serif, Georgia, serif); font-style: italic; font-size: 21px; line-height: 1.1; color: var(--a1-t); }\n.lag-ww-seat-name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-song, serif); font-size: 10px; line-height: 1.55; color: var(--fg); }\n.lag-ww-seat-role { font-family: var(--font-song, serif); font-size: 9.5px; line-height: 1.55; color: var(--fg); white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }\n.lag-ww-seat-tags { display: flex; flex-wrap: wrap; gap: 2px; }\n.lag-ww-seat-tags em { padding: 0 3px 1px; border: 1px solid color-mix(in srgb, var(--a1) 40%, var(--line)); border-radius: 3px; font-style: normal; font-family: var(--font-mono, monospace); font-size: 6px; line-height: 1.6; letter-spacing: .01em; color: var(--a1-t); white-space: nowrap; }\n.lag-ww-seat-state { margin-top: auto; padding-top: 3px; font-family: var(--font-mono, monospace); font-size: 7px; line-height: 1.6; letter-spacing: .02em; color: var(--fg-faint); }\n.lag-ww-roster.is-revealed .lag-ww-seat { min-height: 78px; }\n.lag-ww-roster.is-revealed .lag-ww-seat.is-dead { opacity: .62; }\n.lag-ww-phase { min-width: 0; padding: clamp(14px, 1.9vw, 20px); border: 1px solid var(--line-strong); border-radius: 12px; background: linear-gradient(180deg, color-mix(in srgb, var(--fg) 3.6%, transparent), transparent 58%), color-mix(in srgb, var(--bg) 44%, transparent); }\n.lag-ww-phase:focus, .lag-ww-phase:focus-visible, .lag-ww-setup:focus, .lag-ww-end:focus { outline: none; }\n.lag-ww-phase-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px; margin-bottom: 6px; }\n.lag-ww-kicker { font-family: var(--font-mono, monospace); font-size: 8px; letter-spacing: .15em; line-height: 1.7; color: var(--a1-t); text-transform: uppercase; }\n.lag-ww-phase h3 { margin: 3px 0 6px; font-family: var(--font-song, serif); font-weight: 600; font-size: clamp(21px, 2.1vw, 27px); line-height: 1.35; letter-spacing: .01em; color: var(--fg); }\n.lag-ww-lead { margin: 0 0 9px; font-family: var(--font-song, serif); font-size: 11.5px; line-height: 1.9; color: var(--fg-dim); }\n.lag-ww-lead b { font-weight: 600; color: var(--fg); }\n.lag-ww-safe { color: var(--a1-t); }\n.lag-ww-subq { margin: 10px 0 5px; font-family: var(--font-song, serif); font-size: 12px; font-weight: 600; line-height: 1.7; color: var(--fg); }\n.lag-ww-targetgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 5px; margin: 8px 0 11px; }\n.lag-ww-target { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; padding: 6px 8px 7px; border: 1px solid var(--line-strong); border-radius: 8px; background: transparent; color: var(--fg); text-align: left; cursor: pointer; transition: border-color .2s, background-color .2s; font-family: inherit; }\n.lag-ww-target b { font-family: var(--font-serif, Georgia, serif); font-style: italic; font-weight: 400; font-size: 16px; line-height: 1.15; color: var(--fg); }\n.lag-ww-target span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-song, serif); font-size: 9.5px; line-height: 1.55; color: var(--fg-faint); }\n.lag-ww-target:hover { border-color: color-mix(in srgb, var(--a1) 62%, var(--line)); }\n.lag-ww-target.is-on { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 11%, transparent); }\n.lag-ww-target.is-on b { color: var(--a1-t); }\n.lag-ww-target.is-on span { color: var(--fg-dim); }\n.lag-ww-choices { display: flex; flex-wrap: wrap; gap: 5px; margin: 6px 0 9px; }\n.lag-ww-choice { padding: 5px 11px 6px; border: 1px solid var(--line-strong); border-radius: 999px; background: transparent; color: var(--fg-dim); font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.5; cursor: pointer; transition: border-color .2s, background-color .2s, color .2s; }\n.lag-ww-choice:hover { border-color: color-mix(in srgb, var(--a1) 62%, var(--line)); }\n.lag-ww-choice.is-on { border-color: var(--a1); color: var(--a1-t); background: color-mix(in srgb, var(--a1) 10%, transparent); }\n.lag-ww-abstain { opacity: .82; }\n.lag-ww-reveal { display: flex; flex-wrap: wrap; align-items: baseline; gap: 5px 9px; margin: 7px 0 9px; padding: 8px 10px 9px; border: 1px solid color-mix(in srgb, var(--a1) 55%, var(--line)); border-radius: 9px; background: color-mix(in srgb, var(--a1) 8%, transparent); }\n.lag-ww-reveal span { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .1em; color: var(--fg-faint); }\n.lag-ww-reveal b { font-family: var(--font-song, serif); font-size: 14px; font-weight: 600; color: var(--fg); }\n.lag-ww-reveal em { font-style: normal; font-family: var(--font-mono, monospace); font-size: 8px; letter-spacing: .04em; color: var(--a1-t); }\n.lag-ww-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 11px; }\n.lag-ww-notice { margin: 7px 0; padding: 6px 9px 7px; border-left: 2px solid var(--a1); background: color-mix(in srgb, var(--a1) 6%, transparent); font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.8; color: var(--fg-dim); }\n.lag-ww-speeches { display: flex; flex-direction: column; margin: 5px 0 12px; border-top: 1px solid var(--line); }\n.lag-ww-speech { display: grid; grid-template-columns: 100px minmax(0, 1fr); gap: 8px; padding: 7px 0; border-bottom: 1px solid color-mix(in srgb, var(--line) 68%, transparent); align-items: start; }\n.lag-ww-speech.is-human { background: color-mix(in srgb, var(--a1) 5%, transparent); }\n.lag-ww-speech-who { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 5px; padding-top: 2px; }\n.lag-ww-speech-who b { font-family: var(--font-mono, monospace); font-size: 7.5px; font-weight: 500; color: var(--a1-t); letter-spacing: .02em; }\n.lag-ww-speech-who small { font-family: var(--font-song, serif); font-size: 10px; line-height: 1.6; color: var(--fg-faint); }\n.lag-ww-speech p { margin: 0; font-family: var(--font-song, serif); font-size: 11px; line-height: 1.85; color: var(--fg-dim); overflow-wrap: anywhere; }\n.lag-ww-vote { margin-top: 6px; padding-top: 9px; border-top: 1px dashed var(--line); }\n.lag-ww-claimbox { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 10px; margin: 8px 0 11px; padding: 9px 10px 10px; border: 1px solid color-mix(in srgb, var(--a1) 42%, var(--line)); border-radius: 9px; background: color-mix(in srgb, var(--a1) 5%, transparent); }\n.lag-ww-claimbox > div { flex: 1 1 190px; min-width: 0; }\n.lag-ww-claimbox b { font-family: var(--font-song, serif); font-size: 11.5px; font-weight: 600; color: var(--fg); }\n.lag-ww-claimbox p { margin: 2px 0 0; font-family: var(--font-song, serif); font-size: 10px; line-height: 1.75; color: var(--fg-dim); }\n.lag-ww-logbox { padding: 11px 12px 12px; border: 1px solid var(--line); border-radius: 11px; background: color-mix(in srgb, var(--bg) 46%, transparent); }\n.lag-ww-side-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 7px; }\n.lag-ww-side-head span { font-family: var(--font-song, serif); font-size: 12px; font-weight: 600; color: var(--fg); }\n.lag-ww-side-head em { font-style: normal; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .12em; color: var(--fg-faint); }\n.lag-ww-log { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }\n.lag-ww-log li { position: relative; padding-left: 9px; font-family: var(--font-song, serif); font-size: 10px; line-height: 1.8; color: var(--fg-dim); overflow-wrap: anywhere; }\n.lag-ww-log li::before { content: \"·\"; position: absolute; left: 1px; color: var(--a1-t); }\n.lag-ww-log li:last-child { color: var(--fg); }\n.lag-ww-rules { margin-top: 0; }\n.lag-ww-rulesbody { padding: 8px 11px 11px; border-top: 1px solid var(--line); }\n.lag-ww-rulesbody p { margin: 0 0 6px; font-family: var(--font-song, serif); font-size: 10px; line-height: 1.85; color: var(--fg-dim); }\n.lag-ww-rulesbody p:last-child { margin-bottom: 0; }\n.lag-ww-tally { display: flex; flex-direction: column; gap: 5px; margin: 8px 0 10px; }\n.lag-ww-tallyrow { display: grid; grid-template-columns: minmax(88px, 1.05fr) minmax(36px, 1.2fr) 42px minmax(0, 1.35fr); align-items: center; gap: 7px; padding: 5px 7px; border: 1px solid transparent; border-radius: 7px; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.6; color: var(--fg-dim); }\n.lag-ww-tallyrow.is-exiled { border-color: color-mix(in srgb, var(--a1) 46%, var(--line)); background: color-mix(in srgb, var(--a1) 7%, transparent); }\n.lag-ww-tallywho { min-width: 0; color: var(--fg); }\n.lag-ww-tallywho small { font-family: var(--font-song, serif); font-size: 9.5px; color: var(--fg-faint); }\n.lag-ww-tallybar { height: 3px; border-radius: 99px; background: var(--line); overflow: hidden; }\n.lag-ww-tallybar i { display: block; height: 100%; border-radius: 99px; background: var(--a1); }\n.lag-ww-tallyrow > b { text-align: right; font-family: var(--font-mono, monospace); font-size: 8.5px; font-weight: 500; color: var(--a1-t); white-space: nowrap; }\n.lag-ww-tallyrow > small { min-width: 0; text-align: right; font-family: var(--font-mono, monospace); font-size: 6.5px; line-height: 1.6; color: var(--fg-faint); overflow-wrap: anywhere; }\n.lag-ww-setup { padding: clamp(16px, 2.8vw, 32px) clamp(14px, 2.8vw, 30px); border: 1px solid var(--line); border-radius: 14px; background: linear-gradient(155deg, color-mix(in srgb, var(--a1) 7%, transparent), transparent 58%), color-mix(in srgb, var(--bg) 46%, transparent); }\n.lag-ww-setuphead h3 { margin: 8px 0 7px; font-family: var(--font-song, serif); font-weight: 600; font-size: clamp(26px, 3.2vw, 40px); line-height: 1.25; letter-spacing: .01em; color: var(--fg); }\n.lag-ww-setuphead .lag-ww-lead { max-width: 56ch; }\n.lag-ww-presets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 15px 0 13px; }\n.lag-ww-preset { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; padding: 11px 12px 10px; border: 1px solid var(--line-strong); border-radius: 11px; background: transparent; color: var(--fg); font-family: inherit; text-align: left; cursor: pointer; transition: border-color .22s, background-color .22s; }\n.lag-ww-preset:hover { border-color: color-mix(in srgb, var(--a1) 60%, var(--line)); }\n.lag-ww-preset.is-on { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 9%, transparent); }\n.lag-ww-preset-no { font-family: var(--font-serif, Georgia, serif); font-style: italic; font-size: 19px; line-height: 1.1; color: var(--a1-t); }\n.lag-ww-preset b { font-family: var(--font-song, serif); font-size: 14.5px; font-weight: 600; line-height: 1.5; color: var(--fg); }\n.lag-ww-preset-tag { font-family: var(--font-song, serif); font-size: 10px; line-height: 1.65; color: var(--fg-dim); }\n.lag-ww-preset small { font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .03em; line-height: 1.6; color: var(--fg-faint); }\n.lag-ww-setuprules { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 18px; margin-top: 15px; padding-top: 11px; border-top: 1px dashed var(--line); }\n.lag-ww-setuprules p { margin: 0; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.85; color: var(--fg-dim); }\n.lag-ww-setuprules b { margin-right: 3px; font-weight: 600; color: var(--a1-t); }\n.lag-ww-end { padding: clamp(15px, 2.6vw, 28px); border: 1px solid var(--line); border-radius: 14px; background: linear-gradient(160deg, color-mix(in srgb, var(--a1) 8%, transparent), transparent 54%), color-mix(in srgb, var(--bg) 46%, transparent); }\n.lag-ww-endhead h3 { margin: 7px 0 3px; font-family: var(--font-song, serif); font-weight: 600; font-size: clamp(30px, 4vw, 48px); line-height: 1.22; letter-spacing: .01em; }\n.lag-ww-endhead h3.is-wolf { color: var(--a2); }\n.lag-ww-endhead h3.is-good { color: var(--a1-t); }\n.lag-ww-reason { margin: 0 0 13px; font-family: var(--font-song, serif); font-size: 12.5px; line-height: 1.8; color: var(--fg-dim); }\n.lag-ww-endroster { margin: 11px 0 14px; }\n.lag-ww-endcols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 22px; }\n.lag-ww-timeline { list-style: none; margin: 5px 0 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }\n.lag-ww-timeline li { position: relative; padding-left: 10px; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.85; color: var(--fg-dim); overflow-wrap: anywhere; }\n.lag-ww-timeline li::before { content: \"·\"; position: absolute; left: 1px; color: var(--a1-t); }\n.lag-ww-endnote { margin-top: 13px; padding-top: 10px; border-top: 1px dashed var(--line); font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.85; color: var(--fg-faint); }\n.lag-ww-endnote p { margin: 0; }\n.lag-ww-endnote b { font-weight: 600; color: var(--fg-dim); }\n\n/* ============================================================\n   4 · AI 桌面相框\n   ============================================================ */\n.lag-pf-grid { display: grid; grid-template-columns: minmax(0, 1.24fr) minmax(292px, .76fr); gap: clamp(13px, 2vw, 24px); align-items: start; }\n.lag-pf-view { min-width: 0; }\n.lag-pf-previewbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px 12px; margin-bottom: 8px; }\n.lag-pf-pbtitle { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }\n.lag-pf-pbmeta { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .04em; line-height: 1.7; color: var(--fg-faint); }\n.lag-pf-pbacts { display: flex; gap: 5px; }\n.lag-pf-stage { position: relative; padding: clamp(9px, 1.7vw, 20px); border: 1px solid var(--line); border-radius: 16px; background: radial-gradient(120% 100% at 12% 0%, color-mix(in srgb, var(--a1) 9%, transparent), transparent 55%), color-mix(in srgb, var(--bg) 48%, var(--fg) 2%); }\n.lag-pf-preview { --pf-bright: 1; --pf-blur: 0px; --pf-dim: .22; position: relative; isolation: isolate; width: 100%; aspect-ratio: 4 / 3; overflow: hidden; border: 1px solid var(--line-strong); border-radius: 12px; background: color-mix(in srgb, var(--bg) 82%, var(--fg) 8%); color: var(--fg); box-shadow: 0 20px 44px -32px color-mix(in srgb, var(--bg) 96%, transparent); }\n.lag-pf-photo { position: absolute; inset: 0; overflow: hidden; background: linear-gradient(135deg, color-mix(in srgb, var(--a1) 20%, var(--bg)), var(--bg) 62%, color-mix(in srgb, var(--a2) 16%, var(--bg))); z-index: 0; }\n.lag-pf-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center; display: block; filter: brightness(var(--pf-bright)) blur(var(--pf-blur)); transform: scale(1.015); }\n.lag-pf-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, color-mix(in srgb, var(--bg) 26%, transparent) 0%, transparent 28%, transparent 44%, color-mix(in srgb, var(--bg) 90%, transparent) 100%); opacity: var(--pf-dim); transition: opacity .25s; pointer-events: none; }\n.lag-pf-fallback { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 18px; text-align: center; background: radial-gradient(80% 80% at 30% 18%, color-mix(in srgb, var(--a1) 30%, var(--bg)), var(--bg) 72%); color: var(--fg); font-family: var(--font-song, serif); }\n.lag-pf-fallback span { font-size: 13px; }\n.lag-pf-fallback small { font-family: var(--font-mono, monospace); font-size: 7px; color: var(--fg-faint); }\n.lag-pf-badge { position: absolute; top: 11px; right: 11px; z-index: 4; padding: 2px 7px 3px; border: 1px solid color-mix(in srgb, var(--fg) 24%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--bg) 46%, transparent); backdrop-filter: blur(6px); font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .05em; line-height: 1.7; color: var(--fg); }\n.lag-pf-hud { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; justify-content: flex-end; gap: 8px; padding: clamp(12px, 2vw, 24px); pointer-events: none; color: var(--fg); text-shadow: 0 1px 14px color-mix(in srgb, var(--bg) 86%, transparent); }\n.lag-pf-hudtop { display: flex; flex-direction: column; gap: 1px; min-width: 0; }\n.lag-pf-hudbottom { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; min-width: 0; max-width: 94%; }\n.lag-pf-time { display: flex; align-items: baseline; gap: 4px; font-family: var(--font-serif, Georgia, serif); font-weight: 400; font-size: clamp(33px, 4.6vw, 58px); line-height: .95; letter-spacing: .005em; font-variant-numeric: tabular-nums; color: var(--fg); }\n.lag-pf-time small { font-family: var(--font-mono, monospace); font-size: 8px; letter-spacing: .03em; color: var(--fg-dim); opacity: .85; }\n.lag-pf-time small.is-manual { font-family: var(--font-song, serif); font-size: 8.5px; letter-spacing: .08em; color: var(--a1-t); opacity: 1; }\n.lag-pf-date { font-family: var(--font-song, serif); font-size: clamp(9px, 1vw, 11px); line-height: 1.7; letter-spacing: .02em; color: var(--fg-dim); }\n.lag-pf-wx { font-family: var(--font-song, serif); font-size: clamp(9px, 1vw, 11px); line-height: 1.7; color: var(--fg-dim); }\n.lag-pf-quote { margin: 0; font-family: var(--font-song, serif); font-size: clamp(10.5px, 1.2vw, 13.5px); line-height: 1.8; letter-spacing: .01em; color: var(--fg); }\n.lag-pf-note { padding: 2px 0 2px 8px; border-left: 2px solid var(--a1); max-width: 100%; }\n.lag-pf-note p { margin: 0; font-family: var(--font-song, serif); font-size: clamp(10.5px, 1.2vw, 13px); line-height: 1.7; color: var(--fg); }\n.lag-pf-note span { display: block; margin-top: 1px; font-family: var(--font-mono, monospace); font-size: 6.5px; line-height: 1.7; letter-spacing: .04em; color: var(--fg-faint); }\n.lag-pf-off { position: absolute; left: 12px; top: 12px; z-index: 5; padding: 3px 8px 4px; border: 1px solid var(--line); border-radius: 999px; background: color-mix(in srgb, var(--bg) 76%, transparent); backdrop-filter: blur(6px); font-family: var(--font-song, serif); font-size: 9.5px; color: var(--fg-dim); }\n.lag-pf-under { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 3px 12px; margin: 8px 2px 0; font-family: var(--font-song, serif); font-size: 10px; line-height: 1.75; color: var(--fg-faint); }\n.lag-pf-controls { display: flex; flex-direction: column; min-width: 0; padding: clamp(13px, 1.5vw, 18px); }\n.lag-pf-group { padding: 11px 0 12px; border-top: 1px solid var(--line); min-width: 0; }\n.lag-sec-head + .lag-pf-group { border-top: 0; padding-top: 2px; }\n.lag-pf-grouphead { display: flex; flex-wrap: wrap; align-items: baseline; gap: 5px 7px; margin-bottom: 7px; }\n.lag-pf-grouphead > span { font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .05em; color: var(--a1-t); }\n.lag-pf-grouphead h4 { margin: 0; font-family: var(--font-song, serif); font-size: 13px; font-weight: 600; line-height: 1.45; color: var(--fg); }\n.lag-pf-grouphead em { margin-left: auto; font-style: normal; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .03em; line-height: 1.7; color: var(--fg-faint); }\n.lag-pf-thumbs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }\n.lag-pf-thumb { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; padding: 4px 4px 5px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--fg-dim); text-align: left; cursor: pointer; transition: border-color .2s, background-color .2s; font-family: inherit; }\n.lag-pf-thumb:hover { border-color: color-mix(in srgb, var(--a1) 58%, var(--line)); }\n.lag-pf-thumb.is-on { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 7%, transparent); }\n.lag-pf-thumbimg { display: block; width: 100%; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 4px; background: color-mix(in srgb, var(--bg) 70%, var(--fg) 6%); }\n.lag-pf-thumbimg img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .35s var(--ease-out, ease); }\n.lag-pf-thumb:hover .lag-pf-thumbimg img { transform: scale(1.06); }\n.lag-pf-thumb b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-song, serif); font-size: 9.5px; font-weight: 500; line-height: 1.6; color: var(--fg-dim); }\n.lag-pf-thumb small { font-family: var(--font-mono, monospace); font-size: 6px; letter-spacing: .02em; line-height: 1.5; color: var(--fg-faint); }\n.lag-pf-thumb.is-on b { color: var(--a1-t); }\n.lag-pf-styles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }\n.lag-pf-style { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; padding: 6px 8px 7px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--fg-dim); text-align: left; cursor: pointer; transition: border-color .2s, background-color .2s; font-family: inherit; }\n.lag-pf-style:hover { border-color: color-mix(in srgb, var(--a1) 58%, var(--line)); }\n.lag-pf-style b { font-family: var(--font-song, serif); font-size: 11.5px; font-weight: 600; line-height: 1.5; color: var(--fg); }\n.lag-pf-style span { font-family: var(--font-song, serif); font-size: 8.5px; line-height: 1.65; color: var(--fg-faint); }\n.lag-pf-style.is-on { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 8%, transparent); }\n.lag-pf-style.is-on b { color: var(--a1-t); }\n.lag-pf-times { display: flex; flex-wrap: wrap; gap: 4px; }\n.lag-pf-timebtn { display: inline-flex; align-items: baseline; gap: 4px; padding: 4px 8px 5px; border: 1px solid var(--line-strong); border-radius: 999px; background: transparent; color: var(--fg-dim); font-family: inherit; cursor: pointer; transition: border-color .2s, background-color .2s, color .2s; }\n.lag-pf-timebtn b { font-family: var(--font-song, serif); font-size: 10px; font-weight: 500; line-height: 1.5; }\n.lag-pf-timebtn span { font-family: var(--font-mono, monospace); font-size: 6px; line-height: 1.5; color: var(--fg-faint); }\n.lag-pf-timebtn.is-on { border-color: var(--a1); background: color-mix(in srgb, var(--a1) 9%, transparent); color: var(--a1-t); }\n.lag-pf-timebtn.is-on span { color: var(--a1-t); }\n.lag-pf-rangelabel { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin: 9px 0 1px; font-family: var(--font-mono, monospace); font-size: 7px; letter-spacing: .05em; color: var(--fg-faint); }\n.lag-pf-rangelabel b { font-family: var(--font-mono, monospace); font-size: 7.5px; font-weight: 500; letter-spacing: 0; color: var(--a1-t); }\n.lag-pf-range { display: block; width: 100%; height: 20px; margin: 0; accent-color: var(--a1); }\n.lag-pf-checks { display: flex; flex-wrap: wrap; gap: 6px 13px; margin: 1px 0 8px; }\n.lag-pf-check { display: inline-flex; align-items: center; gap: 5px; font-family: var(--font-song, serif); font-size: 10.5px; line-height: 1.7; color: var(--fg-dim); cursor: pointer; }\n.lag-pf-check input { width: 12px; height: 12px; margin: 0; accent-color: var(--a1); }\n.lag-pf-sub { margin-top: 8px; }\n.lag-pf-sub > span { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 3px 8px; margin-bottom: 4px; font-family: var(--font-song, serif); font-size: 10px; line-height: 1.7; color: var(--fg-dim); }\n.lag-pf-sub > span em { font-style: normal; font-family: var(--font-mono, monospace); font-size: 6.5px; letter-spacing: .02em; color: var(--fg-faint); }\n.lag-pf-sub > span em b { font-weight: 500; color: var(--a1-t); }\n.lag-pf-wxs { display: flex; flex-wrap: wrap; gap: 4px; }\n.lag-pf-wxbtn { flex-direction: row; align-items: center; padding: 3px 7px 4px; border-color: var(--line); }\n.lag-pf-wxbtn b { font-family: var(--font-song, serif); font-size: 9.5px; font-weight: 500; white-space: nowrap; }\n.lag-pf-quoterow { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; margin-top: 8px; }\n.lag-pf-quoterow > span { margin-bottom: 0; }\n.lag-pf-minibtn { padding: 1px 0 2px; border: 0; border-bottom: 1px solid color-mix(in srgb, var(--a1) 55%, transparent); background: transparent; color: var(--a1-t); font-family: var(--font-song, serif); font-size: 10px; line-height: 1.6; cursor: pointer; }\n.lag-pf-minibtn:hover { color: var(--fg); border-color: var(--a1); }\n.lag-pf-noteinputs { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 7px; margin-top: 9px; }\n.lag-pf-field { min-width: 0; }\n.lag-pf-inputlabel { display: flex; justify-content: space-between; align-items: baseline; gap: 5px; margin-bottom: 3px; font-family: var(--font-song, serif); font-size: 9.5px; line-height: 1.6; color: var(--fg-dim); }\n.lag-pf-inputlabel span { font-family: var(--font-mono, monospace); font-size: 6px; color: var(--fg-faint); white-space: nowrap; }\n.lag-pf-noteinputs .lag-input { width: 100%; padding: 6px 8px; font-size: 10.5px; line-height: 1.7; }\n.lag-pf-sliders { display: flex; flex-wrap: wrap; gap: 6px 12px; }\n.lag-pf-sliders .lab-control { flex: 1 1 125px; min-width: 110px; gap: 4px; }\n.lag-pf-sliders .lab-control-head { font-size: 7px; letter-spacing: .02em; color: var(--fg-faint); }\n.lag-pf-sliders .lab-control-name { letter-spacing: .04em; text-transform: none; }\n.lag-pf-sliders .lab-control-val { font-size: 8px; }\n.lag-pf-sliders .lab-control input[type=range] { height: 16px; margin: 0; }\n.lag-pf-btns { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-top: 3px; padding-top: 10px; border-top: 1px solid var(--line); }\n.lag-pf-btns .lag-fine { flex: 1 1 170px; margin: 0; font-size: 9.5px; line-height: 1.75; }\n\n/* frame-style overrides ------------------------------------------------ */\n.lag-pf-preview[data-frame=\"mat\"] { display: flex; flex-direction: column; gap: 10px; aspect-ratio: auto; padding: clamp(10px, 1.5vw, 16px); background: color-mix(in srgb, var(--bg) 82%, var(--fg) 6%); }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-photo { position: relative; inset: auto; flex: 0 0 auto; width: 100%; aspect-ratio: 4 / 3; min-height: 0; border: 1px solid color-mix(in srgb, var(--fg) 26%, var(--line)); border-radius: 2px; box-shadow: 0 10px 26px -18px color-mix(in srgb, var(--bg) 96%, transparent); }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-scrim { display: none; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-hud { position: relative; inset: auto; z-index: 2; display: grid; grid-template-columns: minmax(88px, .8fr) minmax(0, 1.2fr); align-items: end; gap: 8px 14px; padding: 0 2px; color: var(--fg); text-shadow: none; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-hudtop { gap: 0; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-time { font-size: clamp(20px, 2.4vw, 30px); }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-date, .lag-pf-preview[data-frame=\"mat\"] .lag-pf-wx { font-size: 9px; line-height: 1.6; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-hudbottom { align-items: flex-end; gap: 3px; max-width: 100%; margin: 0; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-quote { font-size: 10px; line-height: 1.65; text-align: right; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-note { padding: 3px 0 0; border-left: 0; border-top: 1px solid var(--line); max-width: 100%; text-align: right; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-note p { font-size: 10px; line-height: 1.6; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-note span { font-size: 6px; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-badge { top: 16px; right: 18px; }\n.lag-pf-preview[data-frame=\"mat\"] .lag-pf-off { top: 18px; left: 18px; }\n.lag-pf-preview[data-frame=\"film\"] { display: flex; flex-direction: column; aspect-ratio: auto; padding: 24px 0 21px; border-radius: 5px; background: color-mix(in srgb, var(--bg) 88%, var(--fg) 5%); }\n.lag-pf-preview[data-frame=\"film\"]::before, .lag-pf-preview[data-frame=\"film\"]::after { content: \"\"; position: absolute; left: 0; right: 0; z-index: 6; height: 13px; background-image: repeating-linear-gradient(90deg, transparent 0 13px, color-mix(in srgb, var(--fg) 38%, transparent) 13px 21px); background-size: 36px 6px; background-repeat: repeat-x; background-position: center; pointer-events: none; }\n.lag-pf-preview[data-frame=\"film\"]::before { top: 5px; }\n.lag-pf-preview[data-frame=\"film\"]::after { bottom: 5px; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-photo { position: relative; inset: auto; flex: 0 0 auto; width: calc(100% - 22px); aspect-ratio: 4 / 3; min-height: 0; margin: 0 11px; box-shadow: 0 0 0 1px color-mix(in srgb, var(--fg) 16%, transparent); }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-scrim { display: none; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-hud { position: relative; inset: auto; z-index: 3; flex-direction: row; align-items: flex-end; justify-content: space-between; gap: 10px; padding: 8px 15px 0; color: var(--fg); text-shadow: none; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-hudtop { flex: 0 0 auto; gap: 0; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-time { font-family: var(--font-serif, Georgia, serif); font-size: clamp(20px, 2.2vw, 27px); color: var(--a1-t); }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-date, .lag-pf-preview[data-frame=\"film\"] .lag-pf-wx { font-size: 8.5px; line-height: 1.6; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-hudbottom { align-items: flex-end; gap: 3px; max-width: 66%; margin: 0; text-align: right; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-quote { font-family: var(--font-song, serif); font-size: 9.5px; line-height: 1.65; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-note { border-left: 0; border-top: 1px solid var(--line); padding: 3px 0 0; text-align: right; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-note p { font-size: 9.5px; line-height: 1.6; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-note span { font-size: 5.5px; }\n.lag-pf-preview[data-frame=\"film\"] .lag-pf-badge { top: 22px; right: 14px; border-radius: 2px; background: color-mix(in srgb, var(--bg) 70%, transparent); }\n.lag-pf-preview[data-frame=\"note\"] .lag-pf-hud { justify-content: space-between; }\n.lag-pf-preview[data-frame=\"note\"] .lag-pf-hudtop .lag-pf-time { font-size: clamp(28px, 3.4vw, 42px); }\n.lag-pf-preview[data-frame=\"note\"] .lag-pf-hudbottom { flex-direction: row; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px 12px; width: 100%; max-width: 100%; }\n.lag-pf-preview[data-frame=\"note\"] .lag-pf-quote { flex: 1 1 40%; max-width: 48%; }\n.lag-pf-preview[data-frame=\"note\"] .lag-pf-note { flex: 0 1 47%; max-width: 47%; padding: 8px 10px 7px; border: 1px solid color-mix(in srgb, var(--fg) 22%, transparent); border-radius: 9px; background: color-mix(in srgb, var(--bg) 84%, transparent); backdrop-filter: blur(10px); text-shadow: none; box-shadow: 0 12px 30px -22px color-mix(in srgb, var(--bg) 96%, transparent); }\n.lag-pf-preview[data-frame=\"note\"] .lag-pf-note p { font-size: clamp(10px, 1.2vw, 12.5px); }\n.lag-pf-preview[data-frame=\"note\"] .lag-pf-note span { color: var(--fg-dim); }\n\n/* ---------- motion ---------- */\n@keyframes lag-rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }\n@keyframes lag-dot { 0%, 80%, 100% { opacity: .28; transform: translateY(0); } 40% { opacity: .9; transform: translateY(-2px); } }\n@keyframes lag-pulse { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--a1) 32%, transparent); } 55% { box-shadow: 0 0 0 4px transparent; } }\n@keyframes lag-run { 0%, 100% { opacity: .18; } 50% { opacity: .9; } }\n\n/* ---------- responsive ---------- */\n@media (max-width: 1080px) {\n  .lag-diag-grid { grid-template-columns: minmax(0, 275px) minmax(0, 1fr); }\n  .lag-ww-game { grid-template-columns: minmax(0, 1.4fr) minmax(220px, .72fr); }\n}\n@media (max-width: 980px) {\n  .lag-chat-grid, .lag-diag-grid, .lag-ww-game, .lag-pf-grid { grid-template-columns: minmax(0, 1fr); }\n  .lag-ww-side { flex-direction: row; flex-wrap: wrap; align-items: flex-start; }\n  .lag-ww-logbox { flex: 1 1 240px; }\n  .lag-ww-side > .lag-details { flex: 1 1 240px; margin-top: 0; }\n  .lag-diag-out { min-height: 220px; }\n  .lag-pf-grid { gap: 16px; }\n  .lag-pf-preview { max-width: 100%; }\n}\n@media (max-width: 720px) {\n  .lag-rep-cols { grid-template-columns: minmax(0, 1fr); gap: 0; }\n  .lag-rep-cols .lag-sec:first-child { border-top-style: solid; }\n  .lag-ww-endcols { grid-template-columns: minmax(0, 1fr); }\n  .lag-ww-setuprules { grid-template-columns: minmax(0, 1fr); }\n  .lag-ww-speech { grid-template-columns: minmax(0, 1fr); gap: 2px; }\n  .lag-flow li { grid-template-columns: minmax(0, 1fr); gap: 2px; }\n}\n@media (max-width: 640px) {\n  .lag-bar { margin-bottom: 12px; padding-bottom: 9px; }\n  .lag-card { padding: 12px; }\n  .lag-sec-head h3 { font-size: 16px; }\n  .lag-chat-src, .lag-chat-out { padding: 13px 12px; }\n  .lag-thread { min-height: 118px; max-height: 280px; padding: 9px; }\n  .lag-bubble { max-width: 82%; }\n  .lag-profile-card { padding: 12px; }\n  .lag-pc-quote { font-size: 12px; }\n  .lag-meters { gap: 7px 12px; }\n  .lag-pc-facts > div { grid-template-columns: 54px minmax(0, 1fr); gap: 7px; }\n  .lag-opts { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }\n  .lag-opt { padding: 7px 8px 8px; }\n  .lag-opt b { font-size: 11px; }\n  .lag-opt span { font-size: 6.5px; }\n  .lag-diag-console { padding: 12px; }\n  .lag-diag-out { padding: 13px 12px; }\n  .lag-pipe-step { padding: 7px 0; }\n  .lag-rep-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n  .lag-stat { padding: 7px 8px 6px; }\n  .lag-sec-title h4 { font-size: 14px; }\n  .lag-code-list li, .lag-code-list code { font-size: 7.5px; }\n  .lag-evidence li { font-size: 7.5px; }\n  .lag-chains > li { padding: 9px 9px 10px; }\n  .lag-sanity { padding: 8px 9px; }\n  .lag-details pre { font-size: 8px; }\n  .lag-ww-idcard { padding: 11px 11px 12px; }\n  .lag-ww-idicon { font-size: 24px; }\n  .lag-ww-idmain h3 { font-size: 18px; }\n  .lag-ww-roster { gap: 5px; }\n  .lag-ww-seat { min-height: 78px; padding: 6px 6px 5px; }\n  .lag-ww-seat-no { font-size: 19px; }\n  .lag-ww-seat-name { font-size: 9.5px; }\n  .lag-ww-seat-state { font-size: 6.5px; }\n  .lag-ww-phase { padding: 13px 12px 14px; }\n  .lag-ww-phase h3 { font-size: 21px; }\n  .lag-ww-targetgrid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }\n  .lag-ww-target { padding: 6px 7px; }\n  .lag-ww-target b { font-size: 15px; }\n  .lag-ww-target span { font-size: 9px; }\n  .lag-ww-speeches { margin-bottom: 10px; }\n  .lag-ww-speech p { font-size: 10.5px; }\n  .lag-ww-tallyrow { grid-template-columns: minmax(76px, 1fr) minmax(30px, .9fr) 38px; gap: 6px; padding: 5px 5px; }\n  .lag-ww-tallyrow > small { grid-column: 1 / -1; text-align: left; padding-left: 0; }\n  .lag-ww-idmain p { font-size: 10.5px; }\n  .lag-ww-priv { font-size: 10px; }\n  .lag-ww-log li { font-size: 9.5px; }\n  .lag-ww-actions .lab-btn { padding: 7px 13px; font-size: 9.5px; }\n  .lag-ww-presets { gap: 5px; }\n  .lag-ww-preset { padding: 9px 9px 8px; }\n  .lag-ww-preset b { font-size: 13px; }\n  .lag-ww-preset-tag { font-size: 9px; }\n  .lag-ww-setuphead h3 { font-size: 25px; }\n  .lag-ww-end { padding: 14px 12px; }\n  .lag-ww-endhead h3 { font-size: 30px; }\n  .lag-pf-stage { padding: 8px; border-radius: 12px; }\n  .lag-pf-previewbar { margin-bottom: 6px; }\n  .lag-pf-preview { border-radius: 9px; }\n  .lag-pf-hud { padding: 12px; gap: 6px; }\n  .lag-pf-time { font-size: 31px; }\n  .lag-pf-quote { font-size: 10px; line-height: 1.7; }\n  .lag-pf-note p { font-size: 10px; }\n  .lag-pf-note span { font-size: 6px; }\n  .lag-pf-preview[data-frame=\"mat\"] { padding: 9px; gap: 7px; }\n  .lag-pf-preview[data-frame=\"mat\"] .lag-pf-hud { gap: 6px; grid-template-columns: minmax(0, 1fr); align-items: start; }\n  .lag-pf-preview[data-frame=\"mat\"] .lag-pf-hudbottom { align-items: flex-start; gap: 4px; }\n  .lag-pf-preview[data-frame=\"mat\"] .lag-pf-quote { text-align: left; }\n  .lag-pf-preview[data-frame=\"mat\"] .lag-pf-note { text-align: left; }\n  .lag-pf-preview[data-frame=\"mat\"] .lag-pf-time { font-size: 20px; }\n  .lag-pf-preview[data-frame=\"mat\"] .lag-pf-quote { font-size: 9px; }\n  .lag-pf-preview[data-frame=\"mat\"] .lag-pf-note p { font-size: 9px; }\n  .lag-pf-preview[data-frame=\"film\"] { padding: 21px 0 18px; }\n  .lag-pf-preview[data-frame=\"film\"] .lag-pf-hud { flex-direction: column; align-items: flex-start; padding: 6px 11px 0; gap: 4px; }\n  .lag-pf-preview[data-frame=\"film\"] .lag-pf-hudbottom { align-items: flex-start; max-width: 100%; text-align: left; gap: 3px; }\n  .lag-pf-preview[data-frame=\"film\"] .lag-pf-note { text-align: left; }\n  .lag-pf-preview[data-frame=\"film\"] .lag-pf-time { font-size: 20px; }\n  .lag-pf-preview[data-frame=\"film\"] .lag-pf-quote { font-size: 8.5px; }\n  .lag-pf-preview[data-frame=\"film\"] .lag-pf-note p { font-size: 8.5px; }\n  .lag-pf-preview[data-frame=\"film\"] .lag-pf-date, .lag-pf-preview[data-frame=\"film\"] .lag-pf-wx { font-size: 7.5px; }\n  .lag-pf-preview[data-frame=\"note\"] .lag-pf-hudbottom { gap: 6px 8px; }\n  .lag-pf-preview[data-frame=\"note\"] .lag-pf-quote { font-size: 10px; }\n  .lag-pf-preview[data-frame=\"note\"] .lag-pf-note { padding: 6px 7px 5px; }\n  .lag-pf-preview[data-frame=\"note\"] .lag-pf-note p { font-size: 9.5px; }\n  .lag-pf-controls { padding: 12px; }\n  .lag-pf-under { font-size: 9px; }\n  .lag-pf-noteinputs { grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 6px; }\n  .lag-pf-btns .lag-fine { font-size: 9px; }\n}\n@media (max-width: 390px) {\n  .lag-ww-tallyrow { grid-template-columns: minmax(70px, 1fr) 32px 36px; }\n  .lag-ww-targetgrid { grid-template-columns: repeat(3, minmax(0, 1fr)); }\n  .lag-pf-thumbs { gap: 4px; }\n  .lag-pf-preview[data-frame=\"note\"] .lag-pf-note { flex-basis: 50%; max-width: 50%; }\n  .lag-pf-preview[data-frame=\"note\"] .lag-pf-quote { flex-basis: 38%; max-width: 42%; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .lag-chat *, .lag-diag *, .lag-ww *, .lag-frame * { animation-duration: .001s !important; animation-iteration-count: 1 !important; transition-duration: .001s !important; scroll-behavior: auto !important; }\n  .lag-profile-card, .lag-rep { animation: none !important; }\n  .lag-dots i { animation: none !important; opacity: .6; }\n  .lag-pipe-step.is-on .lag-pipe-mark, .lag-run-ticks i { animation: none !important; }\n}\n";
    document.head.appendChild(st);
  }
  /* 各模块为独立 IIFE，通过 Lab.register 挂入。 */

/* ============================================================
   AI 人聊天 — 学语气 → 人格档案 → 对话（浏览器规则版）
   Grounded in ai-agents/ai-chat-studio: README, app/core/persona.py,
   app/core/profile.py, tools/sample_chat.txt, requirements.txt.
   ============================================================ */
(function () {
  'use strict';
  var Lab = window.Lab;
  if (!Lab) return;

  var PRESETS = [
    {
      key: 'zhang',
      label: '深夜话多的朋友',
      who: '张小明',
      source: 'repo 示例样本 · tools/sample_chat.txt',
      lines: [
        '今天好无聊啊～',
        '躺平……你又在加班？',
        '辛苦辛苦 😂 等会请你喝奶茶',
        '必须的～ 你要什么口味',
        '收到收到 [表情]',
        '哈哈哈哈别急，已经点啦',
        '马上就到，你下楼',
        '嘿嘿，看你今天这么拼，必须犒劳你',
        '下次再忙也要记得吃饭哦'
      ],
      starters: ['今天好累啊', '在干嘛呢？', '周末一起吃饭吗？', '跟你说个好消息！']
    },
    {
      key: 'senior',
      label: '惜字如金的学长',
      who: '学长',
      source: '示例样本 · 为演示写的语气片段',
      lines: ['嗯。', '在忙。', '说。', '可以。', '别熬太晚。', '周末？再说。', '……行吧。', '早点睡。'],
      starters: ['学长在忙吗？', '周末有空吗？', '论文写完了吗？', '我有点焦虑']
    },
    {
      key: 'zhou',
      label: '爱讲道理的同事',
      who: '周工',
      source: '示例样本 · 为演示写的语气片段',
      lines: [
        '先别急着下结论，我们把问题拆开看。',
        '这个需求的本质是先定优先级，不是把功能堆上去。',
        '我建议你把数据拉出来，再决定要不要改方案。',
        '你明白我的意思吗？',
        '从流程上看，这一步其实是多余的。',
        '可以，但你要先想清楚回滚方案。',
        '别急着上线，风险还没评估完。',
        '我发你一份清单，对照着过一遍。'
      ],
      starters: ['这个方案你觉得行吗？', '我今天又被需求改了', '周末要不要放松一下？', '我不想加班了']
    }
  ];

  var TONE_WORDS = ['哈哈', '嘿嘿', '嗯嗯', '啊', '哦', '哈', '呢', '吧', '啦', '嘛', '呀', '嗯', '嘿', '唉', '哎', '喔', '行吧', '好耶'];
  var CATCH_WORDS = [
    '哈哈哈哈', '收到收到', '辛苦辛苦', '马上就到', '必须的', '别急', '记得吃饭', '早点睡', '别熬太晚',
    '先别急', '本质上', '我建议', '你明白我的意思吗', '从流程上看', '想清楚', '再说', '没问题', '包在我身上'
  ];

  var STYLE_LABEL = { terse: '惜字如金', warm: '松弛热络', earnest: '条理展开' };
  var STYLE_NOTE = { terse: '短句，少修饰，问一句答一句', warm: '肯接话、爱拖尾音，情绪写在字面', earnest: '句子更整，喜欢拆问题、给步骤' };

  // Reply banks are chosen by the *learned* style, so editing the sample changes the voice.
  var BANKS = {
    terse: {
      tired: ['早点睡。', '别硬撑。'],
      good: ['恭喜。', '不错。'],
      food: ['吃吧。', '好。'],
      plan: ['看情况。', '再说。'],
      doing: ['在忙。', '看书。'],
      sleep: ['嗯，晚安。', '早点睡。'],
      question: ['你觉得呢。', '先想清楚。'],
      default: ['嗯。', '然后呢。']
    },
    warm: {
      tired: ['辛苦啦～ 先别硬撑，喝口水歇一会儿 😂', '又忙到这么晚？快收尾，剩下的明天再说～'],
      good: ['哈哈哈哈真的假的！必须庆祝一下～', '太好了吧！快跟我说说细节，我比你还激动 😂'],
      food: ['奶茶安排！你今天想喝什么口味？', '说到吃的我就不困了～ 走，吃什么我请。'],
      plan: ['可以呀～ 你想去哪儿？我都可以。', '行啊，到时候提前叫我，别忘了～'],
      doing: ['躺平中……你又在忙？', '刚刷完手机，正想找你聊天呢～'],
      sleep: ['快去睡吧，明天再聊～ 晚安。', '别熬太晚，记得把手机放远一点。'],
      question: ['你猜？～ 先说说你怎么想。', '嗯……让我想想，你先告诉我今天怎么样。'],
      default: ['哈哈，然后呢？我在听～', '真的吗～ 你接着说，我正好闲着呢。']
    },
    earnest: {
      tired: ['先别急着扛。把今天最耗神的那件事写下来，我们看看能不能砍掉一半。', '累的时候先停十分钟，再决定要不要继续；效率比时长更重要。'],
      good: ['这个结果值得复盘一下：是哪一步起了作用？把经验留下来。', '恭喜。先别急着庆祝，确认一下后续还有没有收尾项。'],
      food: ['吃饭这件事优先级不低。先吃点正经的，再回来处理问题。', '可以。你定地方，我看看时间。'],
      plan: ['可以，先把时间定下来，再看各自的安排；别只停在“有空再说”。', '我建议先明确目标和预算，再决定去哪儿，不然容易临时改。'],
      doing: ['在收尾一件事。你那边进展怎么样？', '正在把问题拆开看。你有具体想讨论的吗？'],
      sleep: ['先睡。睡眠不足会让判断力明显下降，明天再处理。', '建议现在就收尾。把没做完的写下来，明天接着做。'],
      question: ['先别急着问行不行——把你的目标、约束和回滚方案列出来，我们再判断。', '这个问题要拆成两步：先确认现状，再决定要不要改。你觉得呢？'],
      default: ['我先确认一下：你现在最想解决的是哪一部分？', '可以先说结论，再补理由；这样我们更快对齐。']
    }
  };

  function esc(s) { return Lab.esc(s); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function countRe(text, re) { var m = text.match(re); return m ? m.length : 0; }
  function occurrences(text, word) {
    if (!word) return 0;
    var n = 0, i = 0;
    while ((i = text.indexOf(word, i)) !== -1) { n++; i += word.length; }
    return n;
  }

  function pickTones(text) {
    var items = TONE_WORDS.map(function (w) { return { w: w, n: occurrences(text, w) }; }).filter(function (x) { return x.n > 0; });
    items.sort(function (a, b) { return b.w.length - a.w.length || b.n - a.n; });
    var out = [];
    items.forEach(function (x) {
      if (out.length >= 3) return;
      var clash = out.some(function (y) { return y.indexOf(x.w) !== -1 || (x.w.length > 1 && x.w.indexOf(y) !== -1 && y.length === 1); });
      if (!clash) out.push(x.w);
    });
    return out;
  }

  function pickCatchphrases(text, lines) {
    var hits = CATCH_WORDS.map(function (w) { return { w: w, n: occurrences(text, w) }; }).filter(function (x) { return x.n > 0; });
    hits.sort(function (a, b) { return b.n - a.n || b.w.length - a.w.length; });
    var out = [];
    hits.forEach(function (x) {
      if (out.length >= 3) return;
      if (!out.some(function (y) { return y.indexOf(x.w) !== -1 || x.w.indexOf(y) !== -1; })) out.push(x.w);
    });
    if (!out.length) {
      // Fallback for arbitrary pasted text: repeated 2–4 字片段.
      var grams = {};
      lines.forEach(function (line) {
        var chars = Array.from(line.replace(/[\s\p{P}\p{S}\p{Extended_Pictographic}]/gu, ''));
        for (var size = 2; size <= 4; size++) {
          for (var i = 0; i + size <= chars.length; i++) {
            var g = chars.slice(i, i + size).join('');
            if (/^[的了是在我你他她它和就不也都很有这那吗呢啊吧]/.test(g)) continue;
            grams[g] = (grams[g] || 0) + 1;
          }
        }
      });
      Object.keys(grams).filter(function (g) { return grams[g] > 1; })
        .sort(function (a, b) { return grams[b] - grams[a] || b.length - a.length; })
        .slice(0, 3).forEach(function (g) { out.push(g); });
    }
    return out;
  }

  function analyze(lines, preset) {
    var clean = lines.map(function (s) { return s.trim(); }).filter(Boolean);
    var n = clean.length;
    var lens = clean.map(function (s) { return Array.from(s).length; });
    var avg = lens.reduce(function (a, b) { return a + b; }, 0) / n;
    var shortRatio = lens.filter(function (x) { return x <= 8; }).length / n;
    var longRatio = lens.filter(function (x) { return x > 25; }).length / n;
    var all = clean.join(' ');
    var style = 'warm';
    if (longRatio >= 0.3 || avg >= 15.5) style = 'earnest';
    else if (shortRatio >= 0.6 || avg <= 9) style = 'terse';

    var emojiItems = all.match(/\p{Extended_Pictographic}|\[[^\]\s]{1,8}\]/gu) || [];
    var emojiCounts = {};
    emojiItems.forEach(function (e) { emojiCounts[e] = (emojiCounts[e] || 0) + 1; });
    var emojiTop = Object.keys(emojiCounts).sort(function (a, b) { return emojiCounts[b] - emojiCounts[a]; }).slice(0, 4);
    var emojiMsgs = clean.filter(function (s) { return /\p{Extended_Pictographic}|\[[^\]\s]{1,8}\]/u.test(s); }).length;
    var emojiRate = emojiMsgs / n;

    var punct = {
      exclam: countRe(all, /[!！]/g),
      question: countRe(all, /[?？]/g),
      tilde: countRe(all, /[~～]/g),
      ellipsis: countRe(all, /…+|\.{3,}/g)
    };
    var laugh = (all.match(/哈{2,}|hhh+|嘿嘿|嘻嘻/g) || []).length;
    var toneTop = pickTones(all);
    var catchphrases = pickCatchphrases(all, clean);

    var energyRaw = punct.exclam * 10 + punct.tilde * 7 + emojiItems.length * 9 + laugh * 9 + punct.ellipsis * 4 + (style === 'terse' ? 5 : 20);
    var energy = Math.max(4, Math.min(100, Math.round(energyRaw)));
    var energyLabel = energy >= 60 ? '外放' : energy >= 32 ? '温和' : '内敛';
    var questionish = (all.match(/[吗呢嘛]/g) || []).length;
    var interact = Math.max(5, Math.min(100, Math.round(punct.question * 18 + questionish * 9 + (style === 'warm' ? 25 : style === 'earnest' ? 15 : 5))));
    var interactLabel = interact >= 55 ? '爱抛问题' : interact >= 28 ? '会接话' : '话少';
    var lenMeter = Math.min(100, Math.round(avg / 26 * 100));
    var emojiMeter = Math.min(100, Math.round(emojiRate * 100));

    var traits = [STYLE_LABEL[style]];
    if (shortRatio >= 0.5) traits.push('短句为主');
    if (longRatio >= 0.25) traits.push('长句展开');
    if (punct.tilde >= 2) traits.push('爱拖波浪号');
    if (punct.exclam > 0) traits.push('感叹号外放');
    if (punct.question > 0) traits.push('会抛问题');
    if (punct.ellipsis > 0) traits.push('爱留白');
    if (emojiItems.length > 0 || emojiRate >= 0.15) traits.push('带表情');
    if (traits.length < 3) traits.push(style === 'terse' ? '不绕弯' : style === 'earnest' ? '先拆再答' : '愿意接话');

    var boundaries = [];
    if (style === 'terse') boundaries.push('不主动展开话题；问一句，答一句。');
    else if (style === 'earnest') boundaries.push('习惯先拆问题再给建议；不替你拍板。');
    else boundaries.push('愿意接话和关心；不替你做决定。');
    if (energy < 32) boundaries.push('情绪收着说，不靠表情和感叹号撑气氛。');
    else boundaries.push('情绪会写在字面上，但不会替你做决定。');
    boundaries.push('样本之外的事不假装知道——答不上来会直说。');

    var sortedByLen = clean.slice().sort(function (a, b) { return b.length - a.length; });
    var picks = [];
    [clean[0], sortedByLen[0], clean[n - 1]].forEach(function (s) {
      if (s && picks.indexOf(s) === -1 && picks.length < 2) picks.push(s);
    });

    return {
      who: preset.who, presetLabel: preset.label, source: preset.source, sampleCount: n,
      avgLen: round1(avg), shortRatio: shortRatio, longRatio: longRatio,
      style: style, styleLabel: STYLE_LABEL[style], styleNote: STYLE_NOTE[style],
      toneTop: toneTop, catchphrases: catchphrases, emojiTop: emojiTop, emojiRate: emojiRate,
      punct: punct, traits: traits.slice(0, 5), boundaries: boundaries,
      energy: energy, energyLabel: energyLabel, interact: interact, interactLabel: interactLabel,
      lenMeter: lenMeter, emojiMeter: emojiMeter, picks: picks, first: clean[0],
      hasEmoji: emojiItems.length > 0, hasTilde: punct.tilde > 0, hasLaugh: laugh > 0
    };
  }

  function meterRow(label, valueText, pct) {
    return '<div class="lag-meter"><div class="lag-meter-head"><span>' + esc(label) + '</span><b>' + esc(valueText) + '</b></div><div class="lag-meter-bar" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div></div>';
  }

  function profileHTML(p, stale) {
    var html = '';
    html += '<article class="lag-profile-card' + (stale ? ' is-stale' : '') + '">';
    html += '<div class="lag-pc-top"><div><p class="lag-pc-kicker">PERSONA PROFILE · 规则画像</p><h4>' + esc(p.who) + '<small>' + esc(p.presetLabel) + '</small></h4></div><span class="lag-badge">' + esc(p.styleLabel) + ' · 浏览器</span></div>';
    html += '<blockquote class="lag-pc-quote">“' + esc(p.first) + '”</blockquote>';
    html += '<div class="lag-meters">';
    html += meterRow('平均句长', p.avgLen + ' 字', p.lenMeter);
    html += meterRow('情绪外露', p.energyLabel + ' ' + p.energy, p.energy);
    html += meterRow('互动', p.interactLabel + ' ' + p.interact, p.interact);
    html += meterRow('表情', Math.round(p.emojiRate * 100) + '%', p.emojiMeter);
    html += '</div>';
    html += '<dl class="lag-pc-facts">';
    html += '<div><dt>样本</dt><dd>' + p.sampleCount + ' 条 · ' + esc(p.source) + '</dd></div>';
    html += '<div><dt>表达</dt><dd>' + esc(p.styleNote) + '</dd></div>';
    html += '<div><dt>语气词</dt><dd>' + (p.toneTop.length ? esc(p.toneTop.join('、')) : '没抓到最后语气词') + '</dd></div>';
    html += '<div><dt>口头禅</dt><dd>' + (p.catchphrases.length ? esc(p.catchphrases.join('、')) : '未命中固定短语') + ' <span class="lag-dim">（词表命中 + 片段重复）</span></dd></div>';
    html += '<div><dt>标点 / 表情</dt><dd>' + (p.punct.tilde ? '～×' + p.punct.tilde + ' ' : '') + (p.punct.exclam ? '！×' + p.punct.exclam + ' ' : '') + (p.punct.question ? '？×' + p.punct.question + ' ' : '') + (p.emojiTop.length ? esc(p.emojiTop.join(' ')) : '无 emoji') + '</dd></div>';
    html += '</dl>';
    html += '<div class="lag-chip-row">' + p.traits.map(function (t) { return '<span class="lag-tag">' + esc(t) + '</span>'; }).join('') + '</div>';
    html += '<div class="lag-boundary"><span class="lag-boundary-title">说话边界</span><ul>' + p.boundaries.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>';
    html += '<p class="lag-pc-evidence"><span>原话凭据</span>' + p.picks.map(function (q) { return '<q>“' + esc(q) + '”</q>'; }).join('') + '</p>';
    if (stale) html += '<p class="lag-stale">样本已改，档案还是上一次的；点「重新学一学」后，回复才会换成新语气。</p>';
    html += '</article>';
    return html;
  }

  function emptyProfileHTML() {
    return '<div class="lag-profile-empty"><span class="lag-empty-mark" aria-hidden="true">“</span><p><b>还没有档案。</b>先选一份样本，点「让它学一学」。</p><p class="lag-fine">统计句长、语气词、标点、表情与高频短语——全是可解释的规则，不调用模型。</p></div>';
  }

  function buildHTML() {
    return '<div class="lag-profile-build"><p class="lag-eyebrow">READING TONE…</p><p class="lag-build-title">正在学 TA 的说话方式</p><div class="lag-build-bar" aria-hidden="true"><i></i></div><ul class="lag-build-list"><li data-b="0"><b>01</b>切句，量一量每句话有多长</li><li data-b="1"><b>02</b>数语气词、标点、表情与停顿</li><li data-b="2"><b>03</b>找常挂嘴边的短语和结尾习惯</li><li data-b="3"><b>04</b>写边界，把档案卡拼起来</li></ul></div>';
  }

  function applyFlavor(line, p) {
    var out = line;
    if (!p.hasEmoji) out = out.replace(/\p{Extended_Pictographic}/gu, '');
    if (!p.hasTilde) out = out.replace(/～/g, '。');
    if (!p.hasLaugh) out = out.replace(/哈哈哈哈/g, '太好了').replace(/哈哈/g, '嗯');
    return out.replace(/\s{2,}/g, ' ').replace(/^[\s，。]+|[\s]+$/g, '');
  }

  function detectIntent(text) {
    if (/累|忙|加班|困|烦|焦虑|压力|难受|崩|不想干|不想加班|疲惫|需求.*改|又被.*改/.test(text)) return 'tired';
    if (/好消息|开心|过了|成功|升职|加薪|中奖|拿到|offer|考上|通过|完成|庆祝/.test(text)) return 'good';
    if (/吃|饭|奶茶|饿|夜宵|火锅|喝|咖啡/.test(text)) return 'food';
    if (/在干嘛|干嘛呢|在做什么|在忙什么|忙吗/.test(text)) return 'doing';
    if (/晚安|熬夜|几点睡|去睡|睡觉/.test(text)) return 'sleep';
    if (/周末|一起|约|出来|有空|明天|见面|旅游|放松/.test(text)) return 'plan';
    if (/[?？]|吗|呢|怎么|为什么|行吗|可以吗/.test(text)) return 'question';
    return 'default';
  }

  function makeReply(text, p, counts) {
    var intent = detectIntent(text);
    counts[intent] = (counts[intent] || 0) + 1;
    var bank = (BANKS[p.style] || BANKS.warm)[intent] || BANKS[p.style].default;
    var line = bank[(counts[intent] - 1) % bank.length];
    line = applyFlavor(line, p);
    return { text: line, tag: '规则回复 · ' + p.styleLabel + ' · ' + p.avgLen + ' 字/句' };
  }

  Lab.register({
    id: 'ai-chat-studio',
    n: 1,
    name: 'AI 人聊天',
    repo: 'AI Agents',
    source: 'https://github.com/lianjingfan4-cloud/ai-agents/tree/main/ai-chat-studio',
    sourceLabel: 'GitHub · ai-chat-studio →',
    short: '学一场语气，捏一张人格档案，再开聊',
    lede: '把一个人说过的话喂进来，先按句长、口头禅、语气词与标点统计出一张人格档案，再照着这份档案接话。真实项目是本地运行的 FastAPI + Ollama / OpenAI 兼容接口；这里用确定性规则把「学语气 → 人格档案 → 对话」走一遍，改了样本，语气也会跟着变。',
    hint: '挑一份样本（或直接改几行 TA 的话），点「让它学一学」看档案逐步拼出来，再选快捷句或自己打一句开聊。',
    mount: function (root, L) {
      var disposed = false;
      var state = {
        key: PRESETS[0].key, profile: null, stale: false, learning: false,
        pending: false, learnedText: '', token: 0, replyCounts: {}
      };
      var timers = new Set();
      var learnFrame = null;
      var typingEl = null;

      function preset() { return PRESETS.filter(function (p) { return p.key === state.key; })[0] || PRESETS[0]; }

      var wrap = L.h('div', { class: 'lag-chat' });
      wrap.innerHTML = [
        '<div class="lag-bar"><span class="lag-eyebrow">LAB 01 · 学语气 → 档案 → 对话</span><span class="lag-bar-tags"><span class="lag-tag">真实版 · FastAPI + Ollama / OpenAI</span><span class="lag-tag lag-tag-on">本页 · 浏览器规则</span></span></div>',
        '<div class="lag-chat-grid">',
        '<section class="lag-card lag-chat-src" aria-labelledby="lagChatSrcTitle">',
        '<div class="lag-sec-head"><span class="lag-step">01</span><h3 id="lagChatSrcTitle">喂它一段语气</h3><span class="lag-sec-note">SAMPLE</span></div>',
        '<p class="lag-lead">不用真的聊天记录。先挑一份现成的，或者把下面的句子改成你认识的某个人。</p>',
        '<div class="lag-opts" id="lagChatPresets" role="group" aria-label="选择样本"></div>',
        '<label class="lag-field-label" for="lagChatSamples">TA 的发言 <span>每行一条 · 只统计这一侧</span></label>',
        '<textarea id="lagChatSamples" class="lag-textarea" rows="10" spellcheck="false" aria-describedby="lagChatFine"></textarea>',
        '<div class="lag-chat-actions"><button class="lab-btn primary" id="lagChatLearn" type="button">让它学一学</button><span class="lag-status" id="lagChatStatus" role="status" aria-live="polite"></span></div>',
        '<p class="lag-fine" id="lagChatFine">真实项目会读聊天导出（txt / csv / json），把统计画像、人设提示词和真实样例一起交给大模型；这里只做可解释的统计和模板回复。</p>',
        '</section>',
        '<section class="lag-card lag-chat-out" aria-label="人格档案与对话">',
        '<div class="lag-sec-head"><span class="lag-step">02</span><h3>人格档案</h3><span class="lag-sec-note">PERSONA</span></div>',
        '<div class="lag-profile-host" id="lagChatProfile"></div>',
        '<div class="lag-chatbox">',
        '<div class="lag-sec-head lag-sec-head-tight"><span class="lag-step">03</span><h3>照着档案聊两句</h3><span class="lag-sec-note">REPLY</span></div>',
        '<div class="lag-thread" id="lagChatThread" role="log" aria-live="polite" aria-label="对话记录"></div>',
        '<div class="lag-quick" id="lagChatQuick" role="group" aria-label="快捷开场"></div>',
        '<form class="lag-say" id="lagChatForm" autocomplete="off"><input class="lag-input" id="lagChatInput" type="text" maxlength="120" placeholder="学完档案，再来对它说句话…" aria-label="想对 TA 说的话" disabled /><button class="lab-btn primary" id="lagChatSend" type="submit" disabled>发送</button></form>',
        '</div>',
        '</section>',
        '</div>',
        '<p class="lag-fine lag-footnote">所有「档案」与回复都由浏览器里的确定性规则生成，不是真模型，也不会上传或保存文字。真实项目：<code>python -m app.main</code>（FastAPI）→ 本地 Ollama <code>qwen2.5:7b</code>，或在 settings 里填 OpenAI 兼容接口。</p>'
      ].join('');
      root.appendChild(wrap);

      var $ = function (id) { return wrap.querySelector('#' + id); };
      var presetsEl = $('lagChatPresets');
      var samplesEl = $('lagChatSamples');
      var learnBtn = $('lagChatLearn');
      var statusEl = $('lagChatStatus');
      var profileEl = $('lagChatProfile');
      var threadEl = $('lagChatThread');
      var quickEl = $('lagChatQuick');
      var formEl = $('lagChatForm');
      var inputEl = $('lagChatInput');
      var sendBtn = $('lagChatSend');

      function setStatus(text, isError) {
        statusEl.textContent = text || '';
        statusEl.classList.toggle('is-error', !!isError);
      }

      function buildPresetButtons() {
        presetsEl.innerHTML = '';
        PRESETS.forEach(function (p) {
          var b = L.h('button', { type: 'button', class: 'lag-opt', 'data-key': p.key, 'aria-pressed': p.key === state.key ? 'true' : 'false' });
          b.appendChild(L.h('b', { text: p.label }));
          b.appendChild(L.h('span', { text: p.who + ' · ' + p.source.split(' · ')[0] }));
          b.addEventListener('click', function () { selectPreset(p.key); });
          presetsEl.appendChild(b);
        });
      }

      function setPresetPressed() {
        Array.prototype.forEach.call(presetsEl.querySelectorAll('.lag-opt'), function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-key') === state.key ? 'true' : 'false');
        });
      }

      function stopLearnFrame() {
        if (learnFrame) { try { learnFrame.stop(); } catch (_) {} learnFrame = null; }
      }

      function cancelPending() {
        state.token++;
        state.pending = false;
        timers.forEach(function (t) { clearTimeout(t); });
        timers.clear();
        if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
        typingEl = null;
      }

      function typingMarkup() {
        return '<span class="lag-avatar" aria-hidden="true">' + esc(preset().who.slice(0, 1)) + '</span><span class="lag-bubble lag-typing" aria-label="对方正在输入"><span class="lag-dots" aria-hidden="true"><i></i><i></i><i></i></span></span>';
      }

      function emptyThreadMarkup() {
        return '<div class="lag-thread-empty">档案生成后，这里会亮起对话。<br>可以从下面挑一句，或自己打一句。</div>';
      }

      function scrollThread() { threadEl.scrollTop = threadEl.scrollHeight; }

      function appendMsg(role, text, tag) {
        var empty = threadEl.querySelector('.lag-thread-empty');
        if (empty) empty.remove();
        var row = L.h('div', { class: 'lag-msg ' + role });
        row.appendChild(L.h('span', { class: 'lag-avatar', 'aria-hidden': 'true', text: role === 'user' ? '我' : preset().who.slice(0, 1) }));
        var bubble = L.h('div', { class: 'lag-bubble' });
        bubble.appendChild(L.h('p', { text: text }));
        if (tag) bubble.appendChild(L.h('span', { class: 'lag-msg-tag', text: tag }));
        row.appendChild(bubble);
        threadEl.appendChild(row);
        scrollThread();
        return row;
      }

      function renderQuick() {
        var ready = !!state.profile && !state.stale && !state.learning && !state.pending;
        quickEl.innerHTML = '';
        preset().starters.forEach(function (text) {
          var b = L.h('button', { type: 'button', class: 'lag-quick-btn', text: text, disabled: !ready });
          b.addEventListener('click', function () { sendMessage(text); });
          quickEl.appendChild(b);
        });
      }

      function syncChat() {
        var ready = !!state.profile && !state.stale && !state.learning && !state.pending;
        inputEl.disabled = !ready;
        sendBtn.disabled = !ready;
        Array.prototype.forEach.call(quickEl.querySelectorAll('button'), function (b) { b.disabled = !ready; });
        if (!state.profile) inputEl.placeholder = '学完档案，再来对它说句话…';
        else if (state.stale) inputEl.placeholder = '样本改了，重新学一学再聊…';
        else if (state.pending) inputEl.placeholder = '对方正在接话…';
        else inputEl.placeholder = '对 ' + preset().who + ' 说点什么…（Enter 发送）';
      }

      function renderProfile() {
        if (state.learning) return;
        if (!state.profile) {
          profileEl.innerHTML = emptyProfileHTML();
          return;
        }
        profileEl.innerHTML = profileHTML(state.profile, state.stale);
      }

      function renderBuild(prof) {
        profileEl.innerHTML = buildHTML();
        updateBuild(0, prof);
      }

      function updateBuild(p, prof) {
        var bar = profileEl.querySelector('.lag-build-bar i');
        if (bar) bar.style.width = Math.round(p * 100) + '%';
        var rows = profileEl.querySelectorAll('.lag-build-list li');
        var thresholds = [0.16, 0.4, 0.64, 0.88];
        Array.prototype.forEach.call(rows, function (row, i) {
          var start = i === 0 ? 0 : thresholds[i - 1];
          row.classList.toggle('is-done', p >= thresholds[i]);
          row.classList.toggle('is-on', p >= start && p < thresholds[i]);
        });
        var title = profileEl.querySelector('.lag-build-title');
        if (title) {
          if (p >= 0.88) title.textContent = '快好了，把边界写进档案…';
          else if (p >= 0.64) title.textContent = '在整理 TA 的口头禅与停顿…';
          else if (p >= 0.4) title.textContent = '在数语气词、标点与表情…';
          else if (p > 0.05) title.textContent = '在切句，量每句话的长度…';
        }
      }

      function finishLearn(prof) {
        stopLearnFrame();
        state.learning = false;
        state.profile = prof;
        state.stale = false;
        state.replyCounts = {};
        learnBtn.disabled = false;
        learnBtn.textContent = '重新学一学';
        samplesEl.disabled = false;
        setPresetDisabled(false);
        setStatus('档案就绪 · 可以开聊（规则回复）');
        renderProfile();
        renderQuick();
        syncChat();
      }

      function setPresetDisabled(disabled) {
        Array.prototype.forEach.call(presetsEl.querySelectorAll('.lag-opt'), function (b) { b.disabled = disabled; });
      }

      function handleLearn() {
        if (state.learning) return;
        var raw = samplesEl.value;
        var lines = raw.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (!lines.length) {
          setStatus('样本是空的——先写一两句 TA 说的话。', true);
          samplesEl.focus();
          return;
        }
        cancelPending();
        stopLearnFrame();
        state.learning = true;
        state.stale = false;
        state.learnedText = raw.trim();
        var prof = analyze(lines, preset());
        learnBtn.disabled = true;
        learnBtn.textContent = '正在学…';
        samplesEl.disabled = true;
        setPresetDisabled(true);
        setStatus('正在读样本、数语气…');
        renderQuick();
        syncChat();
        renderBuild(prof);
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce) { finishLearn(prof); return; }
        var t0 = performance.now();
        var duration = 1400;
        learnFrame = L.onFrame(function (ts) {
          if (disposed) return false;
          var p = Math.max(0, Math.min(1, (ts - t0) / duration));
          updateBuild(p, prof);
          if (p >= 1) { finishLearn(prof); return false; }
          return true;
        });
      }

      function selectPreset(key) {
        if (state.learning) return;
        if (key === state.key && !state.profile) { /* still reload text below */ }
        cancelPending();
        var p = PRESETS.filter(function (x) { return x.key === key; })[0] || PRESETS[0];
        state.key = key;
        state.profile = null;
        state.stale = false;
        state.learnedText = '';
        state.replyCounts = {};
        samplesEl.value = p.lines.join('\n');
        samplesEl.disabled = false;
        learnBtn.disabled = false;
        learnBtn.textContent = '让它学一学';
        setPresetPressed();
        setPresetDisabled(false);
        threadEl.innerHTML = emptyThreadMarkup();
        renderProfile();
        renderQuick();
        syncChat();
        setStatus('样本已换 · 点「让它学一学」');
      }

      function onSamplesInput() {
        if (state.learning) return;
        setStatus(state.profile ? '样本改过了 · 重新学一学生效' : '样本改好了 · 点「让它学一学」');
        if (!state.profile) return;
        var nowStale = samplesEl.value.trim() !== state.learnedText;
        if (nowStale !== state.stale) {
          state.stale = nowStale;
          if (nowStale) cancelPending();
          renderProfile();
          renderQuick();
          syncChat();
          if (!nowStale) { learnBtn.textContent = '重新学一学'; setStatus('跟上次学的一样 · 可以继续聊'); }
        }
      }

      function sendMessage(raw) {
        var text = String(raw == null ? '' : raw).trim().slice(0, 120);
        if (!text || !state.profile || state.stale || state.learning || state.pending) return;
        cancelPending();
        state.pending = true;
        state.token++;
        var token = state.token;
        appendMsg('user', text, '');
        inputEl.value = '';
        renderQuick();
        syncChat();
        var reply = makeReply(text, state.profile, state.replyCounts);
        typingEl = L.h('div', { class: 'lag-msg ai', 'aria-hidden': 'false' });
        typingEl.innerHTML = typingMarkup();
        threadEl.appendChild(typingEl);
        scrollThread();
        var delay = 420 + Math.min(700, reply.text.length * 16);
        var timer = setTimeout(function () {
          timers.delete(timer);
          if (disposed || token !== state.token) return;
          if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
          typingEl = null;
          state.pending = false;
          appendMsg('ai', reply.text, reply.tag);
          syncChat();
          renderQuick();
        }, delay);
        timers.add(timer);
      }

      buildPresetButtons();
      selectPreset(PRESETS[0].key);

      samplesEl.addEventListener('input', onSamplesInput);
      learnBtn.addEventListener('click', handleLearn);
      formEl.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (!state.pending) sendMessage(inputEl.value);
      });

      return function cleanup() {
        disposed = true;
        stopLearnFrame();
        cancelPending();
        timers.forEach(function (t) { clearTimeout(t); });
        timers.clear();
      };
    }
  });
})();

/* ============================================================
   Abaqus 仿真故障多智能体诊断 — 四步流水线重演（规则版）
   Real data embedded from ai-agents/qoder-agent-demo:
     test_data/demo.msg, test_data/demo.sta, cases/case_001.txt
   Parsing / report structure / recommendations follow:
     agents/log_parser.py, agents/report_generator.py, agents/case_retriever.py
     agents/mechanics_reasoner.py (evidence-cited, INSUFFICIENT_INFO rule)
   ============================================================ */
(function () {
  'use strict';
  var Lab = window.Lab;
  if (!Lab) return;
  const QD_DATA = {"demoMsg":"Abaqus Simulation Log - Demo File\r\n====================================\r\n\r\nSTEP 1 PROCEDURE NAME: General\r\n\r\nINCREMENT 1 BEGIN\r\n   ***WARNING: CONTACT PAIR (ASSEMBLY_SLAVE, ASSEMBLY_MASTER) STATUS: CLOSED\r\n   ***NOTE: CONVERGENCE ACHIEVED IN 3 ITERATIONS\r\n\r\nINCREMENT 2 BEGIN\r\n   ***WARNING: CONTACT PAIR (ASSEMBLY_SLAVE, ASSEMBLY_MASTER) STATUS: SLIDING\r\n   ***NOTE: CONVERGENCE ACHIEVED IN 5 ITERATIONS\r\n\r\nINCREMENT 3 BEGIN\r\n   ***WARNING: NODE 1001 HAS EXCESSIVE ROTATION\r\n   ***WARNING: CONTACT PAIR (ASSEMBLY_SLAVE, ASSEMBLY_MASTER) STATUS: OPENING\r\n   ***NOTE: CONVERGENCE CHECK FAILED - NOT CONVERGED\r\n\r\nINCREMENT 4 BEGIN\r\n   ***ERROR: ELEMENT 5432 IS DISTORTED MORE THAN 5.0 TIMES\r\n   ***ERROR: ELEMENT 5433 IS DISTORTED MORE THAN 8.2 TIMES\r\n   ***ERROR: ELEMENT 5434 IS DISTORTED MORE THAN 12.1 TIMES\r\n   ***WARNING: NUMERICAL SINGULARITY AT NODE 2001\r\n   ***WARNING: NUMERICAL SINGULARITY AT NODE 2002\r\n   ***WARNING: ZERO PIVOT AT NODE 3001\r\n   ***WARNING: CONVERGENCE CHECK FAILED - NOT CONVERGED\r\n   ***ERROR: ANALYSIS TERMINATED DUE TO EXCESSIVE DISTORTION\r\n\r\nSTEP SUMMARY:\r\n  Step 1 terminated due to errors.\r\n  Total increments attempted: 4\r\n  Last converged increment: 2\r\n","demoSta":"Abaqus/Standard Analysis Summary\r\n==================================\r\n\r\nSTEP 1 SUMMARY\r\n\r\n     TOTAL    SEVERE           TOTAL      MAXIMUM      TOTAL       MAXIMUM\r\n     STEP     DISCON-          ITER-      FORCE        DISP.       DISP.\r\n     INCR     VEMENTS          ATIONS     RESIDUAL     CORRECTION  CORRECTION\r\n\r\n     1        1        0       3     1.2E-06     3     2.1E-08     3     1.5E-09\r\n     1        2        0       5     3.4E-05     5     8.7E-07     5     4.2E-08\r\n     1        3        1       8     5.6E+02     8     1.3E+01     8     9.8E-01\r\n     1        4        3      16     8.9E+15    16     4.5E+12    16     2.1E+08\r\n","case001":"Case ID: CASE-001\r\nDate: 2024-03-15\r\nModel: Rubber gasket compression simulation\r\nAbaqus Version: 2022\r\n\r\nProblem Description:\r\nSimulation of rubber gasket compression between two steel plates.\r\nThe simulation failed at increment 15 of step 1 due to excessive\r\nelement distortion in the rubber material near the contact zone.\r\n\r\nError Messages:\r\n- Element 5432 distorted more than 5.0 times\r\n- Element 5433 distorted more than 8.2 times\r\n- Convergence not achieved after 16 iterations\r\n\r\nRoot Cause Analysis:\r\nThe root cause was identified as mesh distortion in the rubber\r\nmaterial near the contact zone. The rubber underwent large\r\ndeformation (>200% strain) but the mesh was too coarse (element\r\nsize 2mm) to capture the deformation gradient accurately.\r\nAdditionally, the Mooney-Rivlin material parameters were not\r\nproperly calibrated for large strain behavior.\r\n\r\nResolution:\r\n1. Refined mesh in the contact zone from 2mm to 0.5mm element size\r\n2. Switched from Mooney-Rivlin to Ogden hyperelastic material model\r\n   with properly fitted parameters from biaxial test data\r\n3. Added contact stabilization with damping factor 0.0002\r\n4. Reduced initial increment size from 0.1 to 0.01\r\n5. Enabled adaptive mesh remeshing (ALE) in the rubber region\r\n\r\nResult: Simulation converged successfully after modifications.\r\nContact pressure distribution was smooth and physically reasonable.\r\n\r\nLessons Learned:\r\n- Mesh refinement in contact zones is critical for hyperelastic materials\r\n- Material model selection must match the strain range of the application\r\n- Contact stabilization helps with sudden contact status changes\r\n- ALE remeshing is essential for large deformation rubber simulations\r\n"};

  var esc = function (s) { return Lab.esc(s == null ? '' : s); };
  var CASE_SUMMARY = '橡胶垫片压缩（Rubber gasket compression simulation，Abaqus 2022）：step 1 / increment 15 因接触区橡胶单元过度畸变失败；Element 5432 / 5433 分别超过 5.0× / 8.2×。根因归于接触区网格过粗（2 mm）与 Mooney-Rivlin 参数未针对大应变校准。修复：网格 2 mm→0.5 mm、改用 Ogden、接触稳定化阻尼 0.0002、初始增量 0.1→0.01、ALE 重划分；修改后收敛。';
  var CASE_LEVEL = { high: '高', medium: '中', low: '低', none: '未命中' };
  var FILE_LABEL = { msg: 'Abaqus .msg 日志', sta: 'Abaqus .sta 残差表', 'msg+sta': '.msg + .sta 两件套', unknown: '文本' };

  function zipUniq(arr) { var seen = {}; var out = []; arr.forEach(function (x) { var k = String(x); if (!seen[k]) { seen[k] = 1; out.push(k); } }); return out; }
  function nonConv(inc) { return inc.iterations >= 15 || Math.abs(inc.maxForce) > 1e10; }
  function hasAny(f) {
    return !!(f.errors.length || f.warnings.length || f.distorted.length || f.contact.length || f.convFailures.length ||
      f.steps.length || f.increments.length || f.rotations.length || f.zeroPivots.length || f.singularities.length || f.sta.length || f.terminated);
  }

  /* ---------------- parser (mirrors agents/log_parser.py) ---------------- */
  function parseLog(text) {
    var f = {
      errors: [], warnings: [], distorted: [], contact: [], convFailures: [], steps: [], increments: [],
      rotations: [], zeroPivots: [], singularities: [], sta: [], terminated: false, termLine: null
    };
    var hasMsg = false;
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i].trim();
      if (!s) continue;
      var m;
      if (/(?:analysis|job|run)\s+(?:has\s+)?(?:been\s+)?(?:terminated|stopped|aborted|killed)/i.test(s)) {
        f.terminated = true; f.termLine = s; hasMsg = true;
      }
      m = /\*{3}ERROR:\s*(.*)/i.exec(s);
      if (m) { f.errors.push(m[1].trim()); hasMsg = true; }
      m = /\*{3}WARNING:\s*(.*)/i.exec(s);
      if (m) { f.warnings.push(m[1].trim()); hasMsg = true; }
      m = /element\s+(\d+)\s+.*distorted\s+more\s+than\s+([\d.]+)\s+times/i.exec(s);
      if (m) { f.distorted.push({ id: m[1], ratio: m[2] }); hasMsg = true; }
      m = /contact\s+pair\s*\((.+?)\).*?status[:\s]+(.+)/i.exec(s);
      if (m) { f.contact.push({ pair: m[1].trim(), status: m[2].trim() }); hasMsg = true; }
      if (/convergence\s+.*not\s+achieved|not\s+converged|convergence\s+check\s+failed/i.test(s)) { f.convFailures.push(s); hasMsg = true; }
      m = /STEP\s+(\d+)\s+.*/i.exec(s);
      if (m) { f.steps.push(Number(m[1])); hasMsg = true; }
      m = /INCREMENT\s+(\d+)/i.exec(s);
      if (m) { f.increments.push(Number(m[1])); hasMsg = true; }
      m = /(?:excessive\s+rotation.*?node\s+(\d+)|node\s+(\d+)\s+.*excessive\s+rotation)/i.exec(s);
      if (m) { f.rotations.push(Number(m[1] || m[2])); hasMsg = true; }
      m = /zero\s+pivot.*?node\s+(\d+)/i.exec(s);
      if (m) { f.zeroPivots.push(Number(m[1])); hasMsg = true; }
      m = /numerical\s+singularity.*?(?:node|element)\s+(\d+)/i.exec(s);
      if (m) { f.singularities.push(Number(m[1])); hasMsg = true; }
      // .sta rows — same nine columns as repo's RE_STA_DATA_ROW
      m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+([\d.Ee+-]+)\s+(\d+)\s+([\d.Ee+-]+)\s+(\d+)\s+([\d.Ee+-]+)\s*$/.exec(s);
      if (m) {
        f.sta.push({
          step: Number(m[1]), increment: Number(m[2]), attempts: Number(m[3]), severe: Number(m[4]),
          totalForce: Number(m[5]), iterations: Number(m[6]), maxForce: Number(m[7]),
          totalDisp: Number(m[8]), maxDisp: Number(m[9]),
          totalForceRaw: m[5], maxForceRaw: m[7], maxDispRaw: m[9]
        });
      }
    }
    f.steps = zipUniq(f.steps).map(Number);
    f.increments = zipUniq(f.increments).map(Number);
    f.fileType = f.sta.length ? (hasMsg ? 'msg+sta' : 'sta') : (hasMsg ? 'msg' : 'unknown');
    if (hasMsg) {
      if (f.termLine) f.terminationType = f.termLine.replace(/^\*{3}(?:ERROR|WARNING):\s*/i, '');
      else if (f.distorted.length) f.terminationType = 'Element distortion';
      else if (f.convFailures.length) f.terminationType = 'Convergence failure';
      else if (f.singularities.length) f.terminationType = 'Numerical singularity';
      else if (f.errors.length) f.terminationType = 'Error (other)';
      else if (f.warnings.length) f.terminationType = '仅告警，未见明确终止';
      else f.terminationType = 'Unknown / no error detected';
    } else if (f.sta.length) {
      f.terminationType = '未提供 .msg；.sta 残差表显示末增量未收敛';
    } else {
      f.terminationType = 'Unknown / no error detected';
    }
    return f;
  }

  /* ---------------- case retrieval (keyword overlap, not Chroma) ---------------- */
  function matchCase(f) {
    var terms = [];
    if (f.distorted.length) {
      terms.push('element', 'distorted', 'times');
      f.distorted.forEach(function (d) { terms.push(String(d.id)); terms.push(String(d.ratio)); });
    }
    if (f.contact.length) terms.push('contact');
    if (f.convFailures.length) terms.push('convergence', 'not', 'achieved');
    if (f.errors.length) terms.push('error');
    if (f.terminated) terms.push('terminated');
    if (f.sta.length) {
      var bad = f.sta.filter(nonConv);
      var row = bad.length ? bad[bad.length - 1] : f.sta[f.sta.length - 1];
      terms.push('convergence', 'not', 'achieved', 'iterations', String(row.iterations));
    }
    if (f.singularities.length) terms.push('numerical', 'singularity');
    if (f.zeroPivots.length) terms.push('zero', 'pivot');
    if (f.rotations.length) terms.push('excessive', 'rotation');
    var uniq = zipUniq(terms.map(function (t) { return t.toLowerCase(); }));
    var cTokens = {};
    (QD_DATA.case001.toLowerCase().match(/[a-z]{2,}|\d+(?:\.\d+)?/g) || []).forEach(function (t) { cTokens[t] = 1; });
    var matched = uniq.filter(function (t) { return !!cTokens[t]; });
    var hasDist = f.distorted.length > 0;
    var level = 'none';
    if (hasDist && matched.length >= 5) level = 'high';
    else if (matched.length >= 3) level = 'medium';
    else if (matched.length >= 1) level = 'low';
    return { level: level, label: CASE_LEVEL[level], matched: matched, termsCount: uniq.length };
  }

  /* ---------------- deterministic diagnosis (rule re-enactment) ---------------- */
  function buildDiagnosis(f, cm) {
    var hasDist = f.distorted.length > 0;
    var hasContact = f.contact.length > 0;
    var hasSta = f.sta.length > 0;
    var badRows = f.sta.filter(nonConv);
    var hasStaIssue = badRows.length > 0;
    var hasSing = (f.singularities.length + f.zeroPivots.length + f.rotations.length) > 0;
    var hasMsg = f.fileType === 'msg' || f.fileType === 'msg+sta';
    var chains = [];

    if (hasDist) {
      var d = f.distorted;
      var ev = ['ERROR：ELEMENT ' + d[0].id + ' IS DISTORTED MORE THAN ' + d[0].ratio + ' TIMES'];
      if (d.length > 1) ev.push('同组畸变单元：' + d.slice(1).map(function (x) { return x.id + '（' + x.ratio + '×）'; }).join('、'));
      ev.push('终止：' + (f.termLine || f.terminationType));
      if (cm.level === 'high') ev.push('历史案例 CASE-001：Element 5432 / 5433 同样记录畸变（5.0× / 8.2×）');
      chains.push({
        claim: '畸变单元与异常终止同时存在，是本次失败最直接的证据链。',
        evidence: ev,
        mechanism: '大变形下单元雅可比退化、应变梯度失真，积分点响应不可靠，增量迭代难以继续；Abaqus 以“单元畸变过大”终止，与 CASE-001 的橡胶垫片失效属于同一类机理。'
      });
    }
    if (hasContact) {
      var cev = f.contact.slice(0, 5).map(function (c) { return '接触对 (' + c.pair + ')：' + c.status; });
      if (f.convFailures.length) cev.push(f.convFailures.length + ' 条收敛失败记录，如「' + f.convFailures[0].slice(0, 72) + '」');
      if (hasStaIssue) cev.push('同时段 STA 残差量级跃升（见下一条链）');
      chains.push({
        claim: '接触状态在 ' + zipUniq(f.contact.map(function (c) { return c.status; })).join(' / ') + ' 之间切换，是并行的诱因线索；不能单凭它定因果。',
        evidence: cev,
        mechanism: '接触开闭会让刚度矩阵突变、迭代振荡；它可能是畸变的诱因，也可能是畸变后的伴随现象，需要接触定义与增量细节才能分辨。'
      });
    }
    if (hasStaIssue) {
      var bad = badRows[badRows.length - 1];
      var bi = f.sta.indexOf(bad);
      var prev = bi > 0 ? f.sta[bi - 1] : null;
      var sev = [];
      if (prev) sev.push('STA 增量 ' + prev.increment + '：总力残差 ' + prev.totalForceRaw + '，最大力残差 ' + prev.maxForceRaw + '，迭代 ' + prev.iterations + ' 次');
      sev.push('STA 增量 ' + bad.increment + '：总力残差 ' + bad.totalForceRaw + '，最大力残差 ' + bad.maxForceRaw + '，最大位移修正 ' + bad.maxDispRaw + '，迭代 ' + bad.iterations + ' 次');
      sev.push('判定规则（沿用 repo log_parser）：iterations ≥ 15 或 |max_force_residual| > 1e10 记为未收敛');
      chains.push({
        claim: '增量 ' + (prev ? prev.increment + '→' + bad.increment + ' ' : '') + '残差连续放大，末段迭代 ' + bad.iterations + ' 次仍未收敛：这是数值发散的直接证据。',
        evidence: sev,
        mechanism: (hasDist || hasContact ? '畸变 / 接触跳变使切线刚度失真，Newton 迭代离开收敛域；' : '残差与位移修正量级同时放大，说明迭代已离开收敛域；') + '但只看残差表无法区分网格、接触、材料或约束哪一种才是根因。'
      });
      if (!hasMsg) {
        chains.push({
          claim: '仅凭 .sta 无法锁定网格畸变、接触突变或约束问题中的哪一种。',
          evidence: ['输入只有 .sta 增量行：没有 .msg 的错误、告警、畸变单元与接触状态记录', '末段仍未收敛：最大力残差 ' + bad.maxForceRaw + '，迭代 ' + bad.iterations + ' 次'],
          mechanism: '残差表只描述数值行为，不包含力学机理证据；原项目的 reasoner 也要求逐条引用证据，信息不足时写明 INSUFFICIENT_INFO。'
        });
      }
    }
    if (hasSing) {
      var sev2 = [];
      if (f.singularities.length) sev2.push('NUMERICAL SINGULARITY · NODE ' + f.singularities.join(' / '));
      if (f.zeroPivots.length) sev2.push('ZERO PIVOT · NODE ' + f.zeroPivots.join(' / '));
      if (f.rotations.length) sev2.push('EXCESSIVE ROTATION · NODE ' + f.rotations.join(' / '));
      chains.push({
        claim: '日志还出现节点奇异 / 零主元 / 过大转角告警；它们更像畸变或接触跳变后的次生数值现象，暂不能据此认定约束问题。',
        evidence: sev2,
        mechanism: '局部刚度矩阵接近奇异或刚体位移未消除都会触发零主元。日志不足以区分“约束/载荷导致”与“单元畸变导致”，只能提示排查方向。'
      });
    }
    if (!chains.length) {
      if (hasStaIssue) {
        chains.push({
          claim: '仅凭 .sta 残差表无法锁定网格畸变、接触突变或约束问题中的哪一种。',
          evidence: ['输入只有 .sta 数值行：没有 .msg 的错误、告警、畸变单元与接触状态记录', '末段增量 ' + badRows[badRows.length - 1].increment + '：最大力残差 ' + badRows[badRows.length - 1].maxForceRaw + '，迭代 ' + badRows[badRows.length - 1].iterations + ' 次'],
          mechanism: '残差表只描述数值行为，不包含力学机理证据；原项目的 reasoner 也要求逐条引用证据，信息不足时写明 INSUFFICIENT_INFO。'
        });
      } else {
        var fev = [];
        f.errors.slice(0, 3).forEach(function (e) { fev.push('ERROR：' + e); });
        f.warnings.slice(0, 3).forEach(function (w) { fev.push('WARNING：' + w); });
        if (f.convFailures.length) fev.push('收敛失败记录：' + f.convFailures.length + ' 条');
        if (!fev.length) fev.push('输入中只识别到少量日志行，没有可归类的错误特征');
        chains.push({
          claim: '提取到告警 / 错误，但缺少可归类的机理特征（畸变单元、接触状态或未收敛增量）。',
          evidence: fev,
          mechanism: '原项目允许的故障类别（网格畸变 / 接触 / 材料损伤 / 奇异 / 边界）都需要对应的日志证据；当前信息不足以归因。'
        });
      }
    }
    if (hasStaIssue && (hasDist || hasContact)) {
      // The combined chain above already says "不能区分"; add the crisp limits chain only for STA-only.
    } else if (hasStaIssue && hasMsg && !hasDist && !hasContact) {
      chains.push({
        claim: '输入含 .msg 线索，但其中没有畸变单元或接触状态记录；仍不能把未收敛归到某个具体机理。',
        evidence: ['已读取 ' + f.errors.length + ' 条 ERROR、' + f.warnings.length + ' 条 WARNING；未见 element ... distorted / contact pair 记录', 'STA 未收敛行：增量 ' + badRows[badRows.length - 1].increment + ''],
        mechanism: '证据不足时不补写机理；原项目的 reasoner 会用 INSUFFICIENT_INFO 标出需要的材料 / 网格 / 边界信息。'
      });
    }

    var hasDistLike = hasDist || hasContact;
    var conf = hasDist ? 'medium' : 'low';
    var faultCn, faultEn;
    if (hasDist) {
      faultCn = '网格畸变' + (hasContact ? ' + 接触收敛困难' : '');
      faultEn = 'Mesh distortion' + (hasContact ? ' + Contact convergence difficulty' : '');
    } else if (hasContact) {
      faultCn = '接触收敛困难（仅见接触线索）';
      faultEn = 'Contact convergence difficulty';
    } else if (hasSing && hasMsg) {
      faultCn = '数值奇异线索 · 机理未定';
      faultEn = 'Stress singularity signals — cause undetermined';
    } else if (hasStaIssue) {
      faultCn = '收敛失败 · 具体机理待定';
      faultEn = 'Convergence failure — mechanism undetermined';
    } else {
      faultCn = '信息不足 · 未归入具体故障类别';
      faultEn = 'Insufficient evidence for a fault category';
    }

    var uncertainties = [];
    if (hasStaIssue) uncertainties.push('残差上升只说明迭代发散，不单独指向畸变、接触或约束中的某一个。');
    if (!hasDist) uncertainties.push('输入里没有畸变单元记录，不能把本例归入网格畸变。');
    if (!hasContact) uncertainties.push('输入里没有接触状态记录，不能判断接触是否参与。');
    if (cm.level !== 'high') uncertainties.push('CASE-001 与当前输入的关键词重合有限，只能当弱参考。');
    uncertainties.push('日志没有给出网格尺寸、单元类型、材料本构、接触参数与边界条件，本页不替这些参数下结论。');
    uncertainties.push('本页是确定性规则重演，不是原项目 LLM 的输出；同一份日志交给真实系统可能得到不同表述。');

    var gaps = [];
    if (!hasDist) gaps.push('INSUFFICIENT_INFO: 需要 .msg 中的 ERROR / WARNING、畸变单元与接触状态记录，才能定位具体机理。');
    if (hasDist) gaps.push('INSUFFICIENT_INFO: 需要接触区单元类型、网格尺寸与材料本构参数，才能给出具体网格 / 材料调整量。');
    if (hasDist && !hasSta) gaps.push('INSUFFICIENT_INFO: 如需判断残差趋势，还需要对应的 .sta 增量残差表。');
    if (hasSta && !hasMsg) gaps.push('INSUFFICIENT_INFO: 需要对应的 .msg 日志（错误 / 告警 / 畸变 / 接触）与 .dat 输出。');
    if (hasDist && hasSta) gaps.push('INSUFFICIENT_INFO: 材料本构与单元类型无法从日志读出；换本构 / 换单元需另行验证。');
    gaps.push('INSUFFICIENT_INFO: 需要完整边界条件、载荷步与接触定义，排除约束或刚体位移导致的假象。');

    var recs = [];
    if (hasDist) {
      recs.push('细化畸变区网格并检查单元长宽比：repo 报告模板建议优先在接触 / 大变形区加密（约减小 50% 量级）。');
      recs.push('考虑自适应重划分（ALE）或大变形区的单元替换策略。');
      recs.push('减小增量步，让变形逐步累积；同时评估单元类型是否适合大应变 / 近不可压（可考虑杂交单元）。');
    }
    if (hasContact) {
      recs.push('检查主从面与接触对定义，确认 master / slave 方向合理。');
      recs.push('检查初始过盈 / 间隙，必要时用 ADJUST 调整；接触跳变时可评估 penalty / augmented Lagrange 与自动稳定化（STABILIZE）。');
    }
    if (hasStaIssue && !hasDist && !hasContact) {
      recs.push('先补对应的 .msg 日志再做机理归因：当前只能确认“未收敛”，不能确认“为什么”。');
      recs.push('继续求解前，可先减小增量步、启用自动稳定化，并检查接触与网格质量——这是通用收敛排查，不是本日志的定论。');
      recs.push('用重启动 / 场输出定位残差突增的增量，并对照是否伴随接触状态切换或单元畸变告警。');
    }
    if (hasStaIssue && (hasDist || hasContact)) recs.push('用重启动或场输出定位残差突增的增量（如 ' + (f.sta.length > 1 ? f.sta[f.sta.length - 2].increment + '→' : '') + badRows[badRows.length - 1].increment + '），确认它与畸变 / 接触事件的先后。');
    if (hasSing) recs.push('在排除畸变与接触跳变后，再核对零主元 / 奇异节点附近的约束与载荷是否冲突（如 NODE ' + (f.zeroPivots[0] || f.singularities[0] || f.rotations[0] || '—') + '）。');
    if (!recs.length) recs.push('现有证据不足以给出具体排查项；请补齐 .msg / .sta、模型文件与参数后再诊断。');

    var params = [];
    if (hasDist) {
      params.push({ p: '畸变区单元尺寸', c: '—（日志未给出）', s: '细化（repo 模板：约减小 50%）', r: '改善畸变区单元长宽比与变形梯度' });
      params.push({ p: '单元类型', c: '—（日志未给出）', s: '评估杂交（H）/ 大变形适用单元', r: '大应变、近不可压时更稳（repo 模板）' });
    }
    if (hasContact) {
      params.push({ p: '接触公式', c: '—（日志未给出）', s: '评估 augmented Lagrange', r: '改善接触收敛（repo 报告模板）' });
      params.push({ p: '接触稳定化', c: '—（日志未给出）', s: '评估自动 STABILIZE', r: '阻尼接触状态跳变（repo 报告模板）' });
    }
    if (hasStaIssue) params.push({ p: '初始 / 最大增量步', c: '—（日志未给出）', s: '减小（CASE-001 做过 0.1→0.01）', r: '放慢加载，避免一步跨过接触 / 畸变事件' });
    if (!params.length) params.push({ p: '—', c: '—', s: '证据不足，暂不建议具体参数', r: '补齐 .msg 与模型信息后再诊断（与 repo report_generator 的兜底行一致）' });

    var sanity = hasDistLike
      ? { passed: true, notes: '通过（仅限日志证据）：每条判断都引用了输入中的告警、残差或 CASE-001；没有补写材料参数，也没有把相关性当成因果。' }
      : { passed: true, notes: '通过（仅限数值证据）：只描述残差 / 迭代趋势；没有把日志里没出现的信息补成机理结论。' };

    return {
      faultCn: faultCn, faultEn: faultEn, confidence: conf, confShort: conf === 'medium' ? '中' : '低',
      confLabel: conf === 'medium' ? '中 · 证据链较完整' : '低 · 信息不足 / 仅数值线索',
      chains: chains, sanity: sanity, uncertainties: uncertainties, gaps: gaps, recs: recs, params: params,
      hasDist: hasDist, hasContact: hasContact, hasStaIssue: hasStaIssue, hasSing: hasSing
    };
  }

  /* ---------------- HTML builders ---------------- */
  function chips(arr) { return arr.map(function (x) { return '<span class="lag-ev">' + esc(x) + '</span>'; }).join(''); }
  function codeItems(items, limit) {
    if (!items.length) return '<p class="lag-none">无</p>';
    var lim = limit || 8;
    var out = items.slice(0, lim).map(function (x) { return '<li><code>' + esc(x) + '</code></li>'; }).join('');
    if (items.length > lim) out += '<li class="lag-none">… 另 ' + (items.length - lim) + ' 条（见下方原始 JSON）</li>';
    return '<ul class="lag-code-list">' + out + '</ul>';
  }
  function miniTable(headers, rows) {
    var out = '<div class="lag-table-wrap"><table class="lag-mini-table"><thead><tr>' + headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) { out += '<tr' + (r.bad ? ' class="is-bad"' : '') + '>' + r.cells.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; });
    out += '</tbody></table></div>';
    return out;
  }

  function reportHTML(f, cm, d, steps, sourceLabel) {
    var html = '<section class="lag-rep" aria-label="诊断报告">';
    html += '<header class="lag-rep-head"><div><p class="lag-eyebrow">DIAGNOSIS REPORT · 规则重演</p><h3>' + esc(d.faultCn) + '</h3><p class="lag-rep-sub">' + esc(d.faultEn) + '</p></div><div class="lag-rep-tags"><span class="lag-conf lag-conf-' + d.confidence + '">置信度 · ' + esc(d.confLabel) + '</span><span class="lag-tag">' + esc(FILE_LABEL[f.fileType] || '文本') + '</span></div></header>';
    html += '<p class="lag-rep-src">来源：<code>' + esc(sourceLabel) + '</code> · 4 个 Agent 已按顺序跑完 · 本页为确定性规则结果</p>';

    html += '<div class="lag-rep-stats">' +
      '<div class="lag-stat"><span>ERROR</span><b>' + f.errors.length + '</b><small>错误行</small></div>' +
      '<div class="lag-stat"><span>WARNING</span><b>' + f.warnings.length + '</b><small>告警行</small></div>' +
      '<div class="lag-stat"><span>DISTORTED</span><b>' + f.distorted.length + '</b><small>畸变单元</small></div>' +
      '<div class="lag-stat"><span>INCREMENTS</span><b>' + f.sta.length + '</b><small>.sta 增量行</small></div>' +
      '</div>';

    /* 1 + 2 */
    html += '<div class="lag-rep-cols">';
    html += '<section class="lag-sec"><div class="lag-sec-title"><span>01</span><h4>现象与终止</h4></div>';
    html += '<dl class="lag-dl">';
    html += '<dt>终止行</dt><dd>' + (f.termLine ? '<code>' + esc(f.termLine) + '</code>' : '<span class="lag-dim">' + (f.fileType === 'sta' ? '未提供 .msg，无法读取终止行' : '未检测到明确终止行') + '</span>') + '</dd>';
    html += '<dt>终止类别</dt><dd>' + esc(f.terminationType) + '</dd>';
    html += '<dt>异常终止</dt><dd>' + (f.terminated ? '是' : (f.fileType === 'sta' && d.hasStaIssue ? '.sta 显示未收敛（无 .msg 终止行）' : '否 / 未检测到')) + '</dd>';
    html += '<dt>文件识别</dt><dd>' + esc(FILE_LABEL[f.fileType] || '文本') + (f.steps.length ? ' · STEP ' + f.steps.join(' / ') : '') + (f.increments.length ? ' · INCREMENT ' + f.increments.join(' / ') : '') + '</dd>';
    html += '</dl>';
    html += '<p class="lag-subhead">ERROR（' + f.errors.length + '）</p>' + codeItems(f.errors, 6);
    html += '<p class="lag-subhead">WARNING（' + f.warnings.length + '）</p>' + codeItems(f.warnings, 8);
    html += '</section>';

    html += '<section class="lag-sec"><div class="lag-sec-title"><span>02</span><h4>提取特征</h4></div>';
    if (f.distorted.length) {
      html += '<p class="lag-subhead">畸变单元</p>' + miniTable(['ELEMENT', '畸变倍数'], f.distorted.map(function (x) { return { cells: [x.id, x.ratio + '×'] }; }));
    } else {
      html += '<p class="lag-subhead">畸变单元</p><p class="lag-none">输入里没有 element … distorted more than … times 记录。</p>';
    }
    if (f.contact.length) {
      html += '<p class="lag-subhead">接触状态</p><div class="lag-ev-row">' + f.contact.map(function (c) { return '<span class="lag-ev"><b>' + esc(c.status) + '</b> · ' + esc(c.pair) + '</span>'; }).join('') + '</div>';
    } else {
      html += '<p class="lag-subhead">接触状态</p><p class="lag-none">输入里没有 contact pair 状态记录。</p>';
    }
    html += '<p class="lag-subhead">收敛 / 数值告警</p>';
    var extras = [];
    if (f.convFailures.length) extras.push('收敛失败记录 × ' + f.convFailures.length + '（如 ' + f.convFailures[0].slice(0, 60) + '）');
    if (f.singularities.length) extras.push('数值奇异节点：' + f.singularities.join('、'));
    if (f.zeroPivots.length) extras.push('零主元节点：' + f.zeroPivots.join('、'));
    if (f.rotations.length) extras.push('过大转角节点：' + f.rotations.join('、'));
    if (extras.length) html += '<ul class="lag-dot-list">' + extras.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    else html += '<p class="lag-none">输入里没有收敛失败、奇异、零主元或过大转角记录。</p>';
    html += '</section>';
    html += '</div>';

    if (f.sta.length) {
      html += '<section class="lag-sec"><div class="lag-sec-title"><span>02·b</span><h4>.sta 增量残差表</h4></div>';
      html += miniTable(['STEP', 'INC', 'ATTEMPTS', 'ITER', '总力残差', '最大力残差', '最大位移修正'], f.sta.slice(-8).map(function (inc) {
        return { bad: nonConv(inc), cells: [inc.step, inc.increment, inc.attempts, inc.iterations, inc.totalForceRaw, inc.maxForceRaw, inc.maxDispRaw] };
      }));
      html += '<p class="lag-fine">表头沿用 repo <code>log_parser.py</code> 的列映射；底色标出未收敛行（iterations ≥ 15 或 |max_force_residual| > 1e10）。</p></section>';
    }

    /* 3 case */
    html += '<section class="lag-sec lag-case"><div class="lag-sec-title"><span>03</span><h4>历史案例检索</h4><span class="lag-sec-side">CASE-001 · cases/case_001.txt</span></div>';
    html += '<div class="lag-case-head"><h5>CASE-001 · Rubber gasket compression simulation</h5><span class="lag-rel lag-rel-' + cm.level + '">关键词重合 · ' + esc(cm.label) + '</span></div>';
    html += '<p class="lag-case-meta">2024-03-15 · Abaqus 2022 · 橡胶垫片压缩 · 共入库 1 个案例文件</p>';
    html += '<p class="lag-case-sum">' + esc(CASE_SUMMARY) + '</p>';
    html += '<p class="lag-subhead">重合词元（' + cm.matched.length + '）</p>' + (cm.matched.length ? '<div class="lag-ev-row">' + cm.matched.slice(0, 14).map(function (t) { return '<span class="lag-ev">' + esc(t) + '</span>'; }).join('') + (cm.matched.length > 14 ? '<span class="lag-none">+' + (cm.matched.length - 14) + '</span>' : '') + '</div>' : '<p class="lag-none">没有重合词元；这个案例只作为对照展示。</p>');
    html += '<details class="lag-details"><summary>展开 case_001.txt 原文</summary><pre>' + esc(QD_DATA.case001) + '</pre></details>';
    html += '<p class="lag-fine">检索说明：原项目把 case 文件切块入 Chroma，按向量相似度取 top-3；本页没有向量库，用关键词重合做透明演示，<b>不是</b> Chroma 的 distance。</p>';
    html += '</section>';

    /* 4 mechanism */
    html += '<section class="lag-sec"><div class="lag-sec-title"><span>04</span><h4>力学机理推理</h4><span class="lag-sec-side">' + esc(d.confLabel) + '</span></div>';
    html += '<ol class="lag-chains">';
    d.chains.forEach(function (c, i) {
      html += '<li><div class="lag-chain-head"><span class="lag-chain-no">CHAIN ' + (i + 1) + '</span><p>' + esc(c.claim) + '</p></div>';
      html += '<div class="lag-evidence"><span class="lag-evidence-label">证据</span><ul>' + c.evidence.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div>';
      html += '<p class="lag-mech"><span>机理</span>' + esc(c.mechanism) + '</p></li>';
    });
    html += '</ol>';
    html += '<div class="lag-sanity"><span class="lag-sanity-badge">SANITY CHECK · 通过</span><p>' + esc(d.sanity.notes) + '</p></div>';
    html += '<div class="lag-rep-cols lag-rep-cols-tight"><div><p class="lag-subhead">不确定性</p><ul class="lag-dot-list">' + d.uncertainties.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul></div>';
    html += '<div><p class="lag-subhead">信息缺口</p><ul class="lag-gaps">' + d.gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div></div>';
    html += '</section>';

    /* 5 recs */
    html += '<section class="lag-sec"><div class="lag-sec-title"><span>05</span><h4>排查建议</h4><span class="lag-sec-side">troubleshooting plan</span></div>';
    html += '<ol class="lag-recs">' + d.recs.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>';
    html += '</section>';

    /* 6 params */
    html += '<section class="lag-sec"><div class="lag-sec-title"><span>06</span><h4>建议参数变化</h4><span class="lag-sec-side">先读信息缺口，再改参数</span></div>';
    html += '<div class="lag-table-wrap"><table class="lag-mini-table lag-param-table"><thead><tr><th>参数</th><th>当前（日志）</th><th>建议</th><th>依据</th></tr></thead><tbody>';
    d.params.forEach(function (r) { html += '<tr><td>' + esc(r.p) + '</td><td>' + esc(r.c) + '</td><td>' + esc(r.s) + '</td><td>' + esc(r.r) + '</td></tr>'; });
    html += '</tbody></table></div>';
    html += '<p class="lag-fine">参数建议沿用 repo 的 <code>report_generator.py</code> 模板与 CASE-001，不是从日志推算出的数值；本页不虚构材料参数。</p></section>';

    html += '<details class="lag-details"><summary>本次提取的 parsed_features JSON（供核对）</summary><pre>' + esc(JSON.stringify(f, null, 2)) + '</pre></details>';
    html += '<div class="lag-rep-actions"><button type="button" class="lab-btn" data-rep="replay">再跑一遍</button><button type="button" class="lab-btn" data-rep="reset">换份样本</button></div>';
    html += '<p class="lag-fine lag-footnote">真实项目：<code>python main.py --log ./demo.msg --case_dir ./cases</code>，LangGraph 状态图编排 + Chroma 检索 + OpenAI 兼容 LLM（默认 gpt-4o-mini，可换端点）；本页只嵌入 <code>test_data/demo.msg</code>、<code>demo.sta</code> 与 <code>cases/case_001.txt</code>，以确定性规则重演，不调用模型、不上传日志。</p>';
    html += '</section>';
    return html;
  }

  /* ---------------- register ---------------- */
  Lab.register({
    id: 'qoder-agent-demo',
    n: 2,
    name: 'Abaqus 仿真故障多智能体诊断',
    repo: 'AI Agents',
    source: 'https://github.com/lianjingfan4-cloud/ai-agents/tree/main/qoder-agent-demo',
    sourceLabel: 'GitHub · qoder-agent-demo →',
    short: '一条 Abaqus 日志，四个 Agent 接力会诊',
    lede: '一条 Abaqus 求解日志进来，四个 Agent 接力：解析报错与畸变单元、检索历史案例、按固体力学机理给出带证据的推断，最后生成带信息缺口的报告。原项目是 Python 多智能体 CLI（LangGraph 状态图 + Chroma + LLM）；这里用 repo 里真实的 demo.msg、demo.sta 与 CASE-001 做确定性重演。',
    hint: '选 demo.msg 或 demo.sta（或换一段日志），点「开始诊断」看四个 Agent 依次走完，再展开报告里的证据链、自检与信息缺口。',
    mount: function (root, L) {
      var disposed = false;
      var MODES = [
        { key: 'msg', label: 'demo.msg', sub: '求解日志 · 真实样本', file: 'test_data/demo.msg', text: QD_DATA.demoMsg },
        { key: 'sta', label: 'demo.sta', sub: '增量残差表 · 真实样本', file: 'test_data/demo.sta', text: QD_DATA.demoSta },
        { key: 'custom', label: '换一段日志', sub: '可编辑 · 预填两件套', file: '自填 / 可编辑文本', text: '' }
      ];
      var customDefault = QD_DATA.demoMsg + '\n\n' + QD_DATA.demoSta;
      var state = {
        mode: 'msg', customText: customDefault, running: false, frame: null, token: 0,
        parsed: null, diag: null, caseInfo: null, steps: null
      };
      var timers = new Set();

      function modeDef(key) { return MODES.filter(function (m) { return m.key === key; })[0] || MODES[0]; }
      function sourceLabel() { return state.mode === 'custom' ? '自填 / 可编辑文本' : modeDef(state.mode).file; }
      function currentText() { return state.mode === 'custom' ? state.customText : modeDef(state.mode).text; }

      var wrap = L.h('div', { class: 'lag-diag' });
      wrap.innerHTML = [
        '<div class="lag-bar"><span class="lag-eyebrow">LAB 02 · 日志解析 → 案例检索 → 机理推理 → 报告</span><span class="lag-bar-tags"><span class="lag-tag">真实版 · Python 多智能体 CLI</span><span class="lag-tag lag-tag-on">本页 · 规则重演</span></span></div>',
        '<div class="lag-diag-grid">',
        '<aside class="lag-card lag-diag-console" aria-label="诊断控制台">',
        '<div class="lag-sec-head"><span class="lag-step">01</span><h3>选一份日志</h3><span class="lag-sec-note">INPUT</span></div>',
        '<p class="lag-lead">下面两份都来自 repo 的 <code>test_data/</code>；第三项可以把两件套拼在一起改，或换成你自己的片段。</p>',
        '<div class="lag-opts lag-opts-col" id="lagDiagModes" role="group" aria-label="选择日志样本"></div>',
        '<label class="lag-field-label" for="lagDiagText" id="lagDiagTextLabel" hidden>自填日志 <span>可编辑；支持 .msg / .sta 片段</span></label>',
        '<textarea id="lagDiagText" class="lag-textarea lag-diag-text" rows="10" spellcheck="false" hidden aria-label="自填 Abaqus 日志"></textarea>',
        '<div class="lag-diag-actions"><button type="button" class="lab-btn primary" id="lagDiagRun">开始诊断</button><span class="lag-status" id="lagDiagStatus" role="status" aria-live="polite">等待运行</span></div>',
        '<div class="lag-diag-progress"><div class="lag-progress" aria-hidden="true"><i id="lagDiagBar"></i></div><div class="lag-progress-meta"><span id="lagDiagPct">0%</span><span>4 agents</span></div></div>',
        '<ol class="lag-pipe" id="lagDiagPipe" aria-label="诊断流水线"></ol>',
        '<details class="lag-details lag-raw" id="lagDiagRaw"><summary>查看当前原始日志</summary><pre id="lagDiagRawPre"></pre></details>',
        '<p class="lag-fine">原项目命令：<code>python main.py --log ./demo.msg --case_dir ./cases</code>。支持从 checkpoint 断点续跑；本页把流程压成 4 步可视化。</p>',
        '</aside>',
        '<section class="lag-card lag-diag-out" id="lagDiagOut" aria-label="诊断输出"></section>',
        '</div>',
        '<p class="lag-fine lag-footnote">这是确定性规则演示：解析 / 报告结构沿用 repo 的 <code>log_parser.py</code>、<code>report_generator.py</code>，案例检索用关键词重合代替 Chroma，机理推断用规则代替 LLM。不能替代真实工程判断。</p>'
      ].join('');
      root.appendChild(wrap);

      var modesEl = wrap.querySelector('#lagDiagModes');
      var textEl = wrap.querySelector('#lagDiagText');
      var textLabel = wrap.querySelector('#lagDiagTextLabel');
      var runBtn = wrap.querySelector('#lagDiagRun');
      var statusEl = wrap.querySelector('#lagDiagStatus');
      var barEl = wrap.querySelector('#lagDiagBar');
      var pctEl = wrap.querySelector('#lagDiagPct');
      var pipeEl = wrap.querySelector('#lagDiagPipe');
      var rawEl = wrap.querySelector('#lagDiagRaw');
      var rawPre = wrap.querySelector('#lagDiagRawPre');
      var outEl = wrap.querySelector('#lagDiagOut');
      var consoleEl = wrap.querySelector('.lag-diag-console');
      var runBtnLabelBase = '开始诊断';

      var stepEls = [];
      var stepMarkEls = [];
      var stepResEls = [];

      function setStatus(text, isError) {
        statusEl.textContent = text || '';
        statusEl.classList.toggle('is-error', !!isError);
      }

      function buildModes() {
        modesEl.innerHTML = '';
        MODES.forEach(function (m) {
          var b = L.h('button', { type: 'button', class: 'lag-opt', 'data-mode': m.key, 'aria-pressed': m.key === state.mode ? 'true' : 'false' });
          b.appendChild(L.h('b', { text: m.label }));
          b.appendChild(L.h('span', { text: m.sub }));
          b.addEventListener('click', function () { selectMode(m.key); });
          modesEl.appendChild(b);
        });
      }

      function buildPipe() {
        pipeEl.innerHTML = '';
        stepEls = []; stepMarkEls = []; stepResEls = [];
        [['日志解析', 'LogParser'], ['历史案例检索', 'CaseRetriever'], ['力学机理推理', 'MechanicsReasoner'], ['诊断报告', 'ReportGenerator']].forEach(function (x, i) {
          var li = L.h('li', { class: 'lag-pipe-step', 'data-step': String(i) });
          li.appendChild(L.h('span', { class: 'lag-pipe-no', text: '0' + (i + 1) }));
          var body = L.h('div', { class: 'lag-pipe-body' });
          var name = L.h('p', { class: 'lag-pipe-name' });
          name.appendChild(document.createTextNode(x[0]));
          name.appendChild(L.h('em', { text: x[1] }));
          body.appendChild(name);
          body.appendChild(L.h('p', { class: 'lag-pipe-detail', text: ['正则提取错误 / 畸变 / 接触 / 增量', '在 cases 里按特征重合找相似案例', '证据链 + 自检 + 信息缺口', '把结果装进固定报告模板'][i] }));
          var res = L.h('p', { class: 'lag-pipe-res', text: '' });
          body.appendChild(res);
          li.appendChild(body);
          var mark = L.h('span', { class: 'lag-pipe-mark', 'aria-hidden': 'true', text: '' });
          li.appendChild(mark);
          pipeEl.appendChild(li);
          stepEls.push(li); stepMarkEls.push(mark); stepResEls.push(res);
        });
      }

      function updateModeUI() {
        Array.prototype.forEach.call(modesEl.querySelectorAll('.lag-opt'), function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-mode') === state.mode ? 'true' : 'false');
        });
        var isCustom = state.mode === 'custom';
        textEl.hidden = !isCustom;
        textLabel.hidden = !isCustom;
        rawEl.hidden = isCustom;
        if (isCustom) {
          textEl.value = state.customText;
        } else {
          rawPre.textContent = modeDef(state.mode).text;
          // keep textarea in sync when coming back to custom later
          textEl.value = state.customText;
        }
      }

      function idleHTML() {
        return '<div class="lag-diag-idle">' +
          '<p class="lag-eyebrow">AWAITING LOG</p>' +
          '<h3>四个 Agent，一条日志。</h3>' +
          '<p>左侧选一份真实样本（或改一段日志），点「开始诊断」。流水线会一步一亮，报告在最后落下来。</p>' +
          '<ol class="lag-flow">' +
          '<li><b>01 · 日志解析</b><span>提取 ERROR / WARNING、畸变单元、接触状态与增量残差——对应 repo 的 log_parser.py。</span></li>' +
          '<li><b>02 · 历史案例检索</b><span>拿特征去 cases/ 找相似案例。原项目用 Chroma；这里用关键词重合。</span></li>' +
          '<li><b>03 · 力学机理推理</b><span>每条结论必须引用证据；不够就写 INSUFFICIENT_INFO。</span></li>' +
          '<li><b>04 · 诊断报告</b><span>现象、特征、案例、机理、排查建议、参数变化，六段固定模板。</span></li>' +
          '</ol>' +
          '<p class="lag-fine">本页的「置信度」是规则演示的置信度，不是原项目 LLM 输出的置信度。</p>' +
          '</div>';
      }

      function runningHTML() {
        return '<div class="lag-diag-running">' +
          '<p class="lag-eyebrow">RUNNING · 4 个 Agent 接力中</p>' +
          '<p class="lag-run-big"><span id="lagRunPct">0</span><small>%</small></p>' +
          '<p class="lag-run-phase" id="lagRunPhase">正在读取日志…</p>' +
          '<div class="lag-run-ticks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
          '<p class="lag-fine">解析 → 检索 → 推理 → 写报告。真实项目会调用 LLM 与 Chroma；这里不联网。</p>' +
          '</div>';
      }

      function setPipeline(p, allDone) {
        var steps = state.steps || [];
        var clamped = Math.max(0, Math.min(1, p));
        var active = -1;
        for (var i = 0; i < 4; i++) {
          var done = allDone || clamped >= (i + 1) / 4;
          var isActive = state.running && !done && clamped >= i / 4 && clamped < (i + 1) / 4;
          if (isActive) active = i;
          stepEls[i].classList.toggle('is-done', done);
          stepEls[i].classList.toggle('is-on', isActive);
          if (active === i) stepEls[i].setAttribute('aria-current', 'step'); else stepEls[i].removeAttribute('aria-current');
          stepMarkEls[i].textContent = done ? '✓' : (isActive ? '·' : '');
          if (steps[i]) stepResEls[i].textContent = done ? steps[i].result : (isActive ? '运行中…' : '');
        }
        var pct = allDone ? 100 : Math.round(clamped * 100);
        barEl.style.width = pct + '%';
        pctEl.textContent = pct + '%';
        var rp = outEl.querySelector('#lagRunPct');
        var rph = outEl.querySelector('#lagRunPhase');
        if (rp) rp.textContent = String(pct);
        if (rph && steps.length) rph.textContent = allDone ? '四个 Agent 已完成，报告生成。' : (active >= 0 ? 'Agent 0' + (active + 1) + ' · ' + steps[active].label + ' 正在工作…' : '正在启动…');
        if (active >= 0 && steps[active]) setStatus('Agent ' + (active + 1) + '/4 · ' + steps[active].label + '…');
      }

      function stopFrame() { if (state.frame) { try { state.frame.stop(); } catch (_) {} state.frame = null; } }
      function clearTimers() { timers.forEach(function (t) { clearTimeout(t); }); timers.clear(); }

      function setBusy(busy) {
        state.running = busy;
        Array.prototype.forEach.call(modesEl.querySelectorAll('.lag-opt'), function (b) { b.disabled = busy; });
        runBtn.disabled = busy;
        textEl.disabled = busy;
        runBtn.textContent = busy ? '诊断中…' : (state.parsed ? '重新诊断' : '开始诊断');
      }

      function resetRun(showIdle) {
        stopFrame();
        clearTimers();
        state.token++;
        state.running = false;
        state.parsed = null; state.diag = null; state.caseInfo = null; state.steps = null;
        setBusy(false);
        runBtn.textContent = '开始诊断';
        setPipeline(0, false);
        if (showIdle !== false) outEl.innerHTML = idleHTML();
        setStatus(state.mode === 'custom' ? '自填日志 · 等待运行' : '样本已就绪 · 等待运行');
      }

      function selectMode(key) {
        if (state.running) return;
        if (key === state.mode) return;
        state.mode = key;
        updateModeUI();
        resetRun(true);
      }

      function finishRun(token) {
        if (disposed || token !== state.token) return;
        stopFrame();
        state.running = false;
        setBusy(false);
        runBtn.textContent = '重新诊断';
        setPipeline(1, true);
        setStatus('报告已生成 · 可重播或换样本');
        outEl.innerHTML = reportHTML(state.parsed, state.caseInfo, state.diag, state.steps, sourceLabel());
        if (window.matchMedia && window.matchMedia('(max-width: 980px)').matches) {
          var t = setTimeout(function () {
            timers.delete(t);
            if (disposed) return;
            try { outEl.scrollIntoView({ behavior: (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth', block: 'start' }); } catch (_) {}
          }, 120);
          timers.add(t);
        }
      }

      function beginRun(replay) {
        if (state.running) return;
        stopFrame();
        clearTimers();
        var text = currentText();
        if (state.mode === 'custom' && !text.trim()) {
          setStatus('先粘贴一段 Abaqus 日志，再开始诊断。', true);
          textEl.focus();
          return;
        }
        var parsed;
        try { parsed = parseLog(text); } catch (e) {
          setStatus('日志读取失败：' + (e && e.message ? e.message : e), true);
          return;
        }
        if (!hasAny(parsed)) {
          resetRun(true);
          setStatus('没认出 Abaqus 日志特征：保留 ***ERROR / ***WARNING / INCREMENT / .sta 数值行再试。', true);
          return;
        }
        var caseInfo = matchCase(parsed);
        var diag = buildDiagnosis(parsed, caseInfo);
        var steps = [
          { label: '日志解析', result: parsed.errors.length + ' ERROR · ' + parsed.warnings.length + ' WARNING · ' + parsed.distorted.length + ' 畸变单元' },
          { label: '历史案例检索', result: 'CASE-001 · 重合 ' + caseInfo.matched.length + ' 项 · ' + caseInfo.label },
          { label: '力学机理推理', result: diag.chains.length + ' 条证据链 · 置信度 ' + diag.confShort },
          { label: '诊断报告', result: '报告已生成' }
        ];
        state.parsed = parsed; state.caseInfo = caseInfo; state.diag = diag; state.steps = steps;
        state.token++;
        var token = state.token;
        state.running = true;
        setBusy(true);
        runBtn.textContent = '诊断中…';
        setStatus('四个 Agent 开始接力…');
        outEl.innerHTML = runningHTML();
        setPipeline(0, false);
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce) { setPipeline(1, true); finishRun(token); return; }
        var t0 = performance.now();
        var dur = 3000;
        state.frame = L.onFrame(function (ts) {
          if (disposed || token !== state.token) return false;
          var p = Math.max(0, Math.min(1, (ts - t0) / dur));
          setPipeline(p, false);
          if (p >= 1) { finishRun(token); return false; }
          return true;
        });
      }

      buildModes();
      buildPipe();
      updateModeUI();
      outEl.innerHTML = idleHTML();
      setPipeline(0, false);

      textEl.addEventListener('input', function () {
        state.customText = textEl.value;
        if (state.parsed && !state.running) setStatus('日志已改 · 重新诊断后生效');
      });
      runBtn.addEventListener('click', function () { beginRun(false); });
      outEl.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-rep]') : null;
        if (!b) return;
        var act = b.getAttribute('data-rep');
        if (act === 'replay') {
          try { consoleEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
          beginRun(true);
        } else if (act === 'reset') {
          resetRun(true);
        }
      });

      return function cleanup() {
        disposed = true;
        state.token++;
        stopFrame();
        clearTimers();
      };
    }
  });
})();

/* ============================================================
   狼人杀 · 多 Agent 联机房间 — 单人本机简化局
   Role set / decks / win conditions / witch & hunter rules follow
   mini-games/werewolf-multiplayer: server/engine/roles.js, game.js.
   AI logic here is scripted (no server, no WebSocket, no LLM).
   ============================================================ */
(function () {
  'use strict';
  var Lab = window.Lab;
  if (!Lab) return;

  var ROLES = {
    werewolf: { name: '狼人', icon: '🐺', camp: 'wolf', kind: 'wolf', detail: '夜晚与狼队共同选择一名玩家击杀；白天需要伪装身份、引导投票。' },
    seer: { name: '预言家', icon: '🔮', camp: 'good', kind: 'god', detail: '每晚查验一名玩家的阵营（狼人 / 好人），是好人阵营的信息核心。' },
    witch: { name: '女巫', icon: '🧪', camp: 'good', kind: 'god', detail: '解药与毒药各一瓶，各限一次；一晚只能用一瓶。首夜可自救（沿 repo 默认 firstNight）。' },
    hunter: { name: '猎人', icon: '🎯', camp: 'good', kind: 'god', detail: '被狼人击杀或被投票放逐时可开枪带走一人；被女巫毒杀时不能开枪。' },
    villager: { name: '平民', icon: '👤', camp: 'good', kind: 'villager', detail: '没有夜间技能，靠发言与投票找出狼人。' }
  };
  var PRESETS = {
    6: { count: 6, label: '6 人新手局', tag: '2 狼 · 1 预 · 1 女巫 · 2 民', deck: { werewolf: 2, seer: 1, witch: 1, villager: 2 }, repo: 'p6-basic' },
    8: { count: 8, label: '8 人带猎人', tag: '2 狼 · 预 / 女巫 / 猎人 · 3 民', deck: { werewolf: 2, seer: 1, witch: 1, hunter: 1, villager: 3 }, repo: 'p8-hunter' }
  };
  // Names + taglines below are the repo's own 18 Agent personas (subset used for seats).
  var PERSONAS = [
    { name: '冷面推演者', tag: '我只看票型，不看演技。', pre: ['按票型看，', '我只看证据：'] },
    { name: '数据帝', tag: '我把所有人的票都记下来了。', pre: ['我记着票型：', '数一下：'] },
    { name: '暴脾气', tag: '别跟我绕，我就是要出人！', pre: ['别绕了，', '直接说：'] },
    { name: '老江湖', tag: '这板子我摸过一百局。', pre: ['这板子我熟，', '听我一句：'] },
    { name: '话痨哥', tag: '我可以讲到你听晕。', pre: ['我说两句啊，', '讲道理，'] },
    { name: '沉默的石头', tag: '过。', pre: ['……', ''] },
    { name: '直觉派', tag: '我看他眼神就知道。', pre: ['我凭直觉，', '眼神不对：'] },
    { name: '小可爱', tag: '我真的是第一次玩，别骗我。', pre: ['我、我有点紧张，', '那我觉得吧，'] },
    { name: '和事佬', tag: '大家别吵，先把信息对齐。', pre: ['先对齐一下，', '别急，'] },
    { name: '老干部', tag: '不着急，慢慢来。', pre: ['不着急，', '沉稳一点：'] }
  ];

  function esc(s) { return Lab.esc(s == null ? '' : s); }
  function meta(role) { return ROLES[role] || ROLES.villager; }
  function isWolf(p) { return meta(p.role).camp === 'wolf'; }
  function roleLabel(role) { return meta(role).icon + ' ' + meta(role).name; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function roundPersona(seat, personas) { return personas[(seat - 2) % personas.length]; }

  function gameState(count) {
    var seed = ((Date.now() & 0x7fffffff) ^ ((count || 6) * 2654435761) ^ 0x5bd1e995) >>> 0;
    return { phase: 'setup', count: count || 6, players: [], seed: seed };
  }

  Lab.register({
    id: 'werewolf-multiplayer',
    n: 5,
    name: '狼人杀 · 多 Agent 联机房间',
    repo: 'Mini Games',
    source: 'https://github.com/lianjingfan4-cloud/mini-games/tree/main/werewolf-multiplayer',
    sourceLabel: 'GitHub · werewolf-multiplayer →',
    short: '6/8 人本机局：狼刀、查验、投票',
    lede: '一桌 6 或 8 人，你是唯一的真人：随机发到狼人、预言家、女巫、猎人或平民，其余座位由脚本 AI 坐满。按 repo 的板子与屠边规则，走完狼人刀人、预言家查验、女巫用药、天亮发言与放逐投票。真实项目是零依赖 Node + WebSocket 联机房间，含 18 种人格与复盘；这里把夜晚到投票压成一局可点的本机演示。',
    hint: '选 6 / 8 人发牌，夜里按你的身份点目标，白天看 AI 发言后投票；终局会公布全部身份、时间线与上帝视角夜间记录。',
    mount: function (root, L) {
      var disposed = false;
      var lastFocusKey = null;
      var wrap = L.h('div', { class: 'lag-ww' });
      var sr = L.h('div', { class: 'lag-sr', role: 'status', 'aria-live': 'polite' });
      var inner = L.h('div', { class: 'lag-ww-inner' });
      wrap.appendChild(sr);
      wrap.appendChild(inner);
      root.appendChild(wrap);

      var G = gameState(6);

      function human() { return G.players[0]; }
      function bySeat(seat) {
        for (var i = 0; i < G.players.length; i++) if (G.players[i].seat === seat) return G.players[i];
        return null;
      }
      function alivePlayers() { return G.players.filter(function (p) { return p.alive; }); }
      function seatLabel(seat) { var p = bySeat(seat); return p && p.isHuman ? '你（1 号）' : seat + ' 号'; }
      function seatShort(seat) { return seat + ' 号'; }
      function markDead(seat, cause) {
        var p = bySeat(seat);
        if (p && p.alive) { p.alive = false; p.cause = cause; return true; }
        return false;
      }
      function hashPick(pool, a, b) {
        if (!pool.length) return null;
        var x = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663) ^ 0x9e3779b9) >>> 0;
        x = Math.imul(x ^ (x >>> 16), 2246822507) >>> 0;
        x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
        x = (x ^ (x >>> 16)) >>> 0;
        return pool[x % pool.length];
      }

      /* ---------------- win / decks ---------------- */
      function checkWin() {
        var alive = alivePlayers();
        var wolves = alive.filter(isWolf);
        if (!wolves.length) return { camp: 'good', reason: '所有狼人出局' };
        if (!alive.some(function (p) { return meta(p.role).camp === 'good'; })) return { camp: 'wolf', reason: '好人阵营全部出局' };
        var gods = alive.filter(function (p) { return meta(p.role).kind === 'god'; });
        if (!gods.length) return { camp: 'wolf', reason: '神职全部出局（屠神）' };
        var hasVillagers = G.players.some(function (p) { return meta(p.role).kind === 'villager'; });
        var villagers = alive.filter(function (p) { return meta(p.role).kind === 'villager'; });
        if (hasVillagers && !villagers.length) return { camp: 'wolf', reason: '平民全部出局（屠民）' };
        return null;
      }

      function newGame(count) {
        var preset = PRESETS[count] || PRESETS[6];
        var deck = [];
        Object.keys(preset.deck).forEach(function (role) {
          for (var i = 0; i < preset.deck[role]; i++) deck.push(role);
        });
        var seed = ((Date.now() & 0x7fffffff) ^ Math.imul(count, 2654435761) ^ 0x27d4eb2d) >>> 0;
        var rng = L.rng(seed || 1);
        for (var i = deck.length - 1; i > 0; i--) {
          var j = Math.floor(rng() * (i + 1));
          var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
        }
        var players = deck.map(function (role, idx) {
          var seat = idx + 1;
          var persona = idx === 0 ? null : roundPersona(seat, PERSONAS);
          return {
            seat: seat, isHuman: idx === 0, role: role, alive: true, cause: null,
            persona: persona ? persona.name : null, tagline: persona ? persona.tag : null,
            pre: persona ? persona.pre : null
          };
        });
        G = {
          phase: 'night', count: preset.count, preset: preset, players: players, rng: rng, seed: seed,
          night: 0, day: 0, winner: null, winReason: '',
          witchHealUsed: false, witchPoisonUsed: false,
          claim: null, seerChecks: {}, speeches: [], dayAccusations: {}, lastVotes: null,
          vote: null, voteResult: null, voteNotice: '', claimNotice: '',
          lastNight: null, pendingHunter: null, nightRecords: [], log: [],
          draft: null
        };
        G.log.push('发牌完毕：' + preset.label + '（' + preset.tag + '）。');
        startNight();
      }

      /* ---------------- night ---------------- */
      function pickWolfTarget() {
        var pool = alivePlayers().filter(function (p) { return !isWolf(p); });
        if (!pool.length) return null;
        if (G.claim && G.claim.seat) {
          for (var i = 0; i < pool.length; i++) if (pool[i].seat === G.claim.seat) return pool[i].seat;
        }
        return pool[Math.floor(G.rng() * pool.length)].seat;
      }
      function pickSeerTarget(seer) {
        var all = alivePlayers().filter(function (p) { return p.seat !== seer.seat; });
        var fresh = all.filter(function (p) { return !G.seerChecks[p.seat]; });
        var pool = fresh.length ? fresh : all;
        return pool.length ? pool[Math.floor(G.rng() * pool.length)] : null;
      }
      function aiWitchDecision(witch, victimSeat) {
        var victim = victimSeat ? bySeat(victimSeat) : null;
        var canHeal = !G.witchHealUsed && !!victim && victim.alive && (victim.seat !== witch.seat || G.night === 1);
        if (canHeal) return { save: true, poison: null };
        var poison = null;
        if (!G.witchPoisonUsed && G.claim) {
          var cand = alivePlayers().filter(function (p) {
            return p.seat !== witch.seat && p.seat !== victimSeat && G.claim.checks && G.claim.checks[p.seat] === 'wolf';
          });
          if (cand.length) poison = cand[0].seat;
        }
        return { save: false, poison: poison };
      }

      function startNight() {
        G.night += 1;
        G.phase = 'night';
        G.voteNotice = '';
        var h = human();
        var humanIsWolf = h.alive && isWolf(h);
        G.draft = { wolfTarget: null, suggestion: null, humanWolfTarget: null, humanSeerTarget: null, aiSeerCheck: null, humanSave: null, humanPoison: null, aiWitch: undefined };
        // AI wolves act unless the human wolf is alive.
        if (!humanIsWolf) G.draft.wolfTarget = pickWolfTarget();
        else G.draft.suggestion = pickWolfTarget();
        // AI seer checks (human seer acts through the UI).
        var humanIsSeer = h.alive && h.role === 'seer';
        var seer = G.players.filter(function (p) { return p.role === 'seer' && p.alive; })[0];
        if (!humanIsSeer && seer) {
          var t = pickSeerTarget(seer);
          if (t) {
            var result = isWolf(t) ? 'wolf' : 'good';
            G.seerChecks[t.seat] = result;
            G.draft.aiSeerCheck = { seat: t.seat, result: result };
          }
        }
        // AI witch needs to know the wolf victim; when a human wolf chooses, defer to confirmNight().
        var humanIsWitch = h.alive && h.role === 'witch';
        var witch = G.players.filter(function (p) { return p.role === 'witch' && p.alive; })[0];
        if (!humanIsWitch && witch && G.draft.wolfTarget) G.draft.aiWitch = aiWitchDecision(witch, G.draft.wolfTarget);
        G.log.push('第 ' + G.night + ' 夜，天黑请闭眼。');
        render();
      }

      function poisonCandidates() {
        var h = human();
        var victimSeat = G.draft ? G.draft.wolfTarget : null;
        return alivePlayers().filter(function (p) { return p.seat !== h.seat && p.seat !== victimSeat; }).map(function (p) { return p.seat; });
      }
      function witchState() {
        var h = human();
        var d = G.draft;
        var victimSeat = d.wolfTarget;
        var victim = victimSeat ? bySeat(victimSeat) : null;
        var canHeal = !G.witchHealUsed && !!victim && (victim.seat !== h.seat || G.night === 1);
        var cands = poisonCandidates();
        var save = d.humanSave; // null | true | false
        var canPoison = !G.witchPoisonUsed && save !== true && cands.length > 0;
        var ready;
        if (canHeal && save === null) ready = false;
        else if (save === true) ready = true;
        else if (!G.witchPoisonUsed && cands.length > 0 && d.humanPoison === null) ready = false;
        else ready = true;
        return { victimSeat: victimSeat, victim: victim, canHeal: canHeal, cands: cands, canPoison: canPoison, save: save, ready: ready };
      }
      function nightReady() {
        var h = human();
        if (!h.alive) return true;
        if (h.role === 'werewolf') return !!G.draft.humanWolfTarget;
        if (h.role === 'seer') return !!G.draft.humanSeerTarget;
        if (h.role === 'witch') return witchState().ready;
        return true;
      }

      function confirmNight() {
        if (!G || G.phase !== 'night') return;
        var h = human();
        var d = G.draft;
        var wolfTarget = (h.alive && h.role === 'werewolf') ? d.humanWolfTarget : d.wolfTarget;
        if (!wolfTarget) return;
        var save = false, poison = null;
        if (h.alive && h.role === 'witch') {
          var ws = witchState();
          if (ws.canHeal) {
            if (d.humanSave === null) return;
            save = d.humanSave === true;
          }
          if (save) G.witchHealUsed = true;
          else if (!G.witchPoisonUsed && ws.cands.length) {
            if (d.humanPoison === null) return;
            poison = d.humanPoison ? d.humanPoison : null;
            if (poison) G.witchPoisonUsed = true;
          }
        } else {
          var aw = d.aiWitch;
          if (!aw) {
            var witch = G.players.filter(function (p) { return p.role === 'witch' && p.alive; })[0];
            if (witch) aw = aiWitchDecision(witch, wolfTarget);
          }
          if (aw) {
            save = aw.save === true;
            if (save) G.witchHealUsed = true;
            if (aw.poison) { poison = aw.poison; G.witchPoisonUsed = true; }
          }
        }
        if (h.alive && h.role === 'seer' && d.humanSeerTarget) {
          var st = bySeat(d.humanSeerTarget);
          G.seerChecks[st.seat] = isWolf(st) ? 'wolf' : 'good';
        }
        var seerCheck = null;
        if (h.alive && h.role === 'seer' && d.humanSeerTarget) {
          seerCheck = { seat: d.humanSeerTarget, result: G.seerChecks[d.humanSeerTarget] };
        } else if (d.aiSeerCheck) {
          seerCheck = d.aiSeerCheck;
        }
        G.nightRecords.push('第 ' + G.night + ' 夜：狼人刀 ' + (wolfTarget ? seatLabel(wolfTarget) : '—') +
          (save ? ' · 女巫用解药救下' : '') + (poison ? ' · 女巫毒 ' + seatLabel(poison) : '') +
          (seerCheck ? ' · 预言家验 ' + seatLabel(seerCheck.seat) + ' → ' + (seerCheck.result === 'wolf' ? '狼人' : '好人') : ''));
        var deaths = [];
        if (!save && wolfTarget) { markDead(wolfTarget, 'wolf'); deaths.push({ seat: wolfTarget, cause: 'wolf' }); }
        if (poison && poison !== wolfTarget) { markDead(poison, 'poison'); deaths.push({ seat: poison, cause: 'poison' }); }
        G.lastNight = { deaths: deaths, hunterShot: null, saved: save };
        var hunter = null;
        deaths.forEach(function (x) { var p = bySeat(x.seat); if (p && p.role === 'hunter' && x.cause !== 'poison') hunter = p; });
        if (hunter) {
          if (hunter.isHuman) {
            G.pendingHunter = { seat: hunter.seat, context: 'night' };
            G.phase = 'hunter';
            render();
            return;
          }
          var shot = aiHunterTarget(hunter.seat);
          if (shot) {
            markDead(shot, 'hunter');
            G.lastNight.deaths.push({ seat: shot, cause: 'hunter' });
            G.lastNight.hunterShot = { by: hunter.seat, target: shot };
          }
        }
        finishNight();
      }

      function finishNight() {
        var ln = G.lastNight;
        var names = ln.deaths.map(function (x) { return seatLabel(x.seat); });
        G.log.push(names.length ? '天亮了：' + names.join('、') + ' 倒牌。' : '天亮了：平安夜。');
        if (ln.hunterShot) G.log.push('猎人 ' + seatLabel(ln.hunterShot.by) + ' 开枪带走了 ' + seatLabel(ln.hunterShot.target) + '。');
        var w = checkWin();
        G.winner = w ? w.camp : null;
        G.winReason = w ? w.reason : '';
        G.phase = 'dawn';
        render();
      }

      /* ---------------- day / speech / vote ---------------- */
      function checksSummary(checks) {
        var entries = Object.keys(checks || {}).map(function (k) { return { seat: Number(k), res: checks[k] }; });
        if (!entries.length) return '我昨晚没有拿到有效查验。';
        return entries.map(function (e) { return '我验了 ' + e.seat + ' 号，是' + (e.res === 'wolf' ? '狼人' : '好人'); }).join('；') + '。';
      }
      function firstAliveCheckedWolf(checks) {
        var ids = Object.keys(checks || {}).map(Number).filter(function (s) { return checks[s] === 'wolf'; });
        for (var i = 0; i < ids.length; i++) { var p = bySeat(ids[i]); if (p && p.alive) return ids[i]; }
        return null;
      }
      function personaPre(p) {
        if (!p.pre) return '';
        return p.pre[G.day % p.pre.length] || '';
      }
      function maybeAIClaim() {
        var seer = G.players.filter(function (p) { return p.role === 'seer' && p.alive; })[0];
        if (seer && !seer.isHuman) G.claim = { seat: seer.seat, checks: clone(G.seerChecks) };
      }
      function generateSpeeches() {
        var alive = alivePlayers();
        var claim = G.claim;
        var checks = claim ? claim.checks || {} : {};
        var hasClaim = !!claim;
        var speeches = [];
        G.dayAccusations = {};
        function push(s) {
          speeches.push(s);
          if (s.accuses) G.dayAccusations[s.accuses] = (G.dayAccusations[s.accuses] || 0) + 1;
        }
        var h = human();
        if (claim && claim.seat === 1 && h.alive) {
          push({ seat: 1, human: true, text: '我是预言家。' + checksSummary(checks), accuses: firstAliveCheckedWolf(checks) });
        }
        alive.filter(function (p) { return !p.isHuman; }).forEach(function (p) {
          var pre = personaPre(p);
          var text = '', accuses = null;
          if (p.role === 'werewolf') {
            if (checks[p.seat] === 'wolf') {
              text = pre + '我是好人，这个查杀不成立。' + (claim && claim.seat !== p.seat ? ' ' + claim.seat + ' 号的身份我有疑问。' : '');
              accuses = claim && claim.seat !== p.seat && bySeat(claim.seat) && bySeat(claim.seat).alive ? claim.seat : null;
            } else {
              if (claim && claim.seat !== p.seat && bySeat(claim.seat) && bySeat(claim.seat).alive) {
                accuses = claim.seat; text = pre + '我怀疑 ' + claim.seat + ' 号，预言家身份存疑。';
              } else {
                var goods = alive.filter(function (x) { return x.seat !== p.seat && !isWolf(x); });
                var t = hashPick(goods, p.seat + 17, G.day + 3);
                if (t) { accuses = t.seat; text = pre + '我怀疑 ' + t.seat + ' 号，发言太像好人了。'; }
                else text = pre + '我先过。';
              }
            }
          } else if (p.role === 'seer') {
            if (hasClaim && claim.seat === p.seat) {
              text = '我是预言家。' + checksSummary(checks);
              accuses = firstAliveCheckedWolf(checks);
            } else {
              text = pre + '我先听听大家怎么说。';
            }
          } else {
            if (hasClaim) {
              var wolfId = firstAliveCheckedWolf(checks);
              if (wolfId) {
                accuses = wolfId;
                text = pre + (claim.seat === p.seat ? '' : '我信 ' + claim.seat + ' 号预言家，') + wolfId + ' 号是查杀，这票我跟。';
              } else {
                var pool = alive.filter(function (x) { return x.seat !== p.seat && x.seat !== claim.seat && checks[x.seat] !== 'good'; });
                var tt = hashPick(pool, p.seat + 7, G.day + 11);
                if (tt) { accuses = tt.seat; text = pre + '预言家的金水先放，我怀疑 ' + tt.seat + ' 号。'; }
                else text = pre + '先听听大家怎么说。';
              }
            } else {
              var pool2 = alive.filter(function (x) { return x.seat !== p.seat; });
              var t2 = hashPick(pool2, p.seat + 5, G.day + 13);
              if (t2) { accuses = t2.seat; text = pre + '我先怀疑 ' + t2.seat + ' 号，感觉太稳了。'; }
              else text = pre + '我过。';
            }
          }
          push({ seat: p.seat, persona: p.persona, text: text, accuses: accuses });
        });
        G.speeches = speeches;
      }
      function startDay() {
        G.day += 1;
        G.phase = 'day';
        G.voteNotice = '';
        G.claimNotice = '';
        G.vote = { round: 1, candidates: null, humanChoice: null };
        G.voteResult = null;
        maybeAIClaim();
        generateSpeeches();
        render();
      }
      function aiVote(voter, candidateSeats) {
        var opts = candidateSeats.filter(function (s) { var p = bySeat(s); return p && p.alive && s !== voter.seat; });
        if (!opts.length) return 'abstain';
        var claim = G.claim;
        var checks = claim ? claim.checks || {} : {};
        var best = null, bestScore = -1e9;
        opts.forEach(function (s) {
          var target = bySeat(s);
          var score = G.rng() * 0.55;
          if (voter.role === 'werewolf') {
            if (isWolf(target)) score -= 20;
            else {
              score += 1.2;
              if (claim && target.seat === claim.seat) score += 4.6;
              if (checks[target.seat] === 'wolf') score -= 15; // never help a wagon on a teammate
            }
          } else {
            if (claim && claim.seat !== voter.seat) {
              if (checks[target.seat] === 'wolf') score += 6;
              else if (checks[target.seat] === 'good') score -= 2.5;
              if (target.seat === claim.seat) score -= 1.5;
            }
            if (voter.role === 'seer' || (claim && claim.seat === voter.seat)) {
              if (checks[target.seat] === 'wolf') score += 6;
              else if (checks[target.seat] === 'good') score -= 3;
            }
            if ((G.dayAccusations[target.seat] || 0) > 0) score += Math.min(2, G.dayAccusations[target.seat]) * 0.35;
            if (G.lastVotes && G.lastVotes[target.seat] === voter.seat) score += 0.7;
          }
          if (score > bestScore) { bestScore = score; best = s; }
        });
        return best || 'abstain';
      }
      function voteCandidates() {
        if (G.vote && G.vote.candidates) return G.vote.candidates.slice();
        return alivePlayers().map(function (p) { return p.seat; });
      }
      function voteReady() {
        var h = human();
        return !h.alive || G.vote.humanChoice !== null;
      }
      function resolveVote() {
        if (!G || G.phase !== 'day') return;
        var h = human();
        if (h.alive && G.vote.humanChoice === null) return;
        var cands = voteCandidates();
        var votes = {};
        alivePlayers().filter(function (p) { return !p.isHuman; }).forEach(function (p) { votes[p.seat] = aiVote(p, cands); });
        if (h.alive) {
          var pick = G.vote.humanChoice;
          if (pick === 'abstain' || pick === h.seat || cands.indexOf(pick) === -1) votes[h.seat] = 'abstain';
          else votes[h.seat] = pick;
        }
        var tally = {};
        cands.forEach(function (s) { tally[s] = 0; });
        Object.keys(votes).forEach(function (v) { var t = votes[v]; if (t !== 'abstain' && tally[t] !== undefined) tally[t]++; });
        var max = 0;
        Object.keys(tally).forEach(function (s) { if (tally[s] > max) max = tally[s]; });
        var top = Object.keys(tally).map(Number).filter(function (s) { return tally[s] === max && max > 0; });
        var result = { round: G.vote.round, candidates: cands, votes: votes, tally: tally, top: top, max: max, tie: false, tieReason: '', exiled: null, hunterShot: null };
        if (!top.length) {
          result.tie = true; result.tieReason = '本轮无人得票';
          G.log.push('第 ' + G.day + ' 天：无人得票，本轮无人出局。');
          G.lastVotes = votes;
          G.voteResult = result;
          var w0 = checkWin();
          G.winner = w0 ? w0.camp : null; G.winReason = w0 ? w0.reason : '';
          G.phase = G.winner ? 'end' : 'voteResult';
          render();
          return;
        }
        if (top.length > 1) {
          if (G.vote.round === 1) {
            var keep = (h.alive && top.indexOf(G.vote.humanChoice) !== -1 && G.vote.humanChoice !== h.seat) ? G.vote.humanChoice : null;
            G.vote = { round: 2, candidates: top.slice(), humanChoice: keep };
            G.voteNotice = '平票：' + top.map(seatShort).join('、') + ' 进入 PK 复投（仅在并列者中投票）；再平票则本轮无人出局。';
            G.log.push('第 ' + G.day + ' 天：平票（' + top.map(seatShort).join('、') + '），进入 PK 复投。');
            G.phase = 'day';
            render();
            return;
          }
          result.tie = true; result.tieReason = '复投仍平票';
          G.log.push('第 ' + G.day + ' 天：复投仍平票（' + top.map(seatShort).join('、') + '），本轮无人出局。');
          G.lastVotes = votes;
          G.voteResult = result;
          var w1 = checkWin();
          G.winner = w1 ? w1.camp : null; G.winReason = w1 ? w1.reason : '';
          G.phase = G.winner ? 'end' : 'voteResult';
          render();
          return;
        }
        // one top candidate
        var exiledSeat = top[0];
        var exiled = bySeat(exiledSeat);
        result.exiled = exiledSeat;
        markDead(exiledSeat, 'vote');
        G.log.push('第 ' + G.day + ' 天：投票放逐 ' + seatLabel(exiledSeat) + '（' + tally[exiledSeat] + ' 票）。');
        G.lastVotes = votes;
        G.voteResult = result;
        if (exiled.role === 'hunter') {
          if (exiled.isHuman) {
            G.pendingHunter = { seat: exiledSeat, context: 'vote' };
            G.phase = 'hunter';
            render();
            return;
          }
          var shot = aiHunterTarget(exiledSeat);
          if (shot) {
            markDead(shot, 'hunter');
            result.hunterShot = { by: exiledSeat, target: shot };
            G.log.push('猎人 ' + seatLabel(exiledSeat) + ' 开枪带走了 ' + seatLabel(shot) + '。');
          }
        }
        finishVoteResult();
      }
      function finishVoteResult() {
        var w = checkWin();
        G.winner = w ? w.camp : null;
        G.winReason = w ? w.reason : '';
        G.phase = G.winner ? 'end' : 'voteResult';
        render();
      }

      /* ---------------- hunter ---------------- */
      function aiHunterTarget(shooterSeat) {
        var alive = alivePlayers().filter(function (p) { return p.seat !== shooterSeat; });
        if (!alive.length) return null;
        var claim = G.claim;
        var checks = claim ? claim.checks || {} : {};
        for (var i = 0; i < alive.length; i++) if (claim && checks[alive[i].seat] === 'wolf') return alive[i].seat;
        var best = null, bestScore = -1e9;
        alive.forEach(function (p) {
          var score = G.rng() * 0.4;
          if (G.dayAccusations[p.seat]) score += G.dayAccusations[p.seat] * 0.4;
          if (claim && p.seat === claim.seat) score -= 2;
          if (score > bestScore) { bestScore = score; best = p.seat; }
        });
        return best || alive[0].seat;
      }
      function hunterPick(seat) {
        if (!G.pendingHunter) return;
        var pH = G.pendingHunter;
        var target = bySeat(seat);
        if (!target || !target.alive || target.seat === pH.seat) return;
        markDead(seat, 'hunter');
        G.pendingHunter = null;
        if (pH.context === 'night') {
          G.lastNight.deaths.push({ seat: seat, cause: 'hunter' });
          G.lastNight.hunterShot = { by: pH.seat, target: seat };
          finishNight();
        } else {
          G.voteResult.hunterShot = { by: pH.seat, target: seat };
          G.log.push('猎人 ' + seatLabel(pH.seat) + ' 开枪带走了 ' + seatLabel(seat) + '。');
          finishVoteResult();
        }
      }
      function hunterSkip() {
        if (!G.pendingHunter) return;
        var pH = G.pendingHunter;
        G.pendingHunter = null;
        if (pH.context === 'night') finishNight();
        else finishVoteResult();
      }

      /* ---------------- actions ---------------- */
      function handleAction(act, val) {
        if (act === 'pick-count') {
          if (G.phase !== 'setup') return;
          G.count = Number(val) === 8 ? 8 : 6;
          render();
          return;
        }
        if (act === 'deal') { newGame(G.count === 8 ? 8 : 6); return; }
        if (act === 'again') { newGame(G.count === 8 ? 8 : 6); return; }
        if (act === 'setup') { G = gameState(G.count === 8 ? 8 : 6); lastFocusKey = null; render(); return; }
        if (!G.players.length) return;

        if (act === 'night-wolf' && G.phase === 'night') {
          var t = bySeat(Number(val));
          if (t && t.alive && !isWolf(t) && !t.isHuman) { G.draft.humanWolfTarget = t.seat; render(); }
          return;
        }
        if (act === 'night-seer' && G.phase === 'night') {
          var st = bySeat(Number(val));
          if (st && st.alive && st.seat !== human().seat && !G.seerChecks[st.seat]) { G.draft.humanSeerTarget = st.seat; render(); }
          return;
        }
        if (act === 'night-witch-save' && G.phase === 'night') {
          var save = val === '1';
          G.draft.humanSave = save;
          if (save) G.draft.humanPoison = null;
          render();
          return;
        }
        if (act === 'night-witch-poison' && G.phase === 'night') {
          if (G.draft.humanSave === true) return;
          var pv = Number(val);
          if (pv === 0) G.draft.humanPoison = 0;
          else if (poisonCandidates().indexOf(pv) !== -1) G.draft.humanPoison = pv;
          render();
          return;
        }
        if (act === 'night-confirm' && G.phase === 'night') { confirmNight(); return; }
        if (act === 'dawn-continue' && G.phase === 'dawn') {
          if (G.winner) { G.phase = 'end'; render(); }
          else startDay();
          return;
        }
        if (act === 'seer-claim' && G.phase === 'day') {
          var h = human();
          if (h.alive && h.role === 'seer' && !(G.claim && G.claim.seat === 1)) {
            G.claim = { seat: 1, checks: clone(G.seerChecks) };
            G.claimNotice = '你已公开预言家身份与查验。好人 AI 会采信；入夜后狼人会优先刀你。';
            generateSpeeches();
            render();
          }
          return;
        }
        if (act === 'vote-pick' && G.phase === 'day') {
          if (val === 'abstain') G.vote.humanChoice = 'abstain';
          else {
            var vt = Number(val);
            if (voteCandidates().indexOf(vt) !== -1 && vt !== human().seat && bySeat(vt) && bySeat(vt).alive) G.vote.humanChoice = vt;
          }
          render();
          return;
        }
        if (act === 'vote-confirm' && G.phase === 'day') { resolveVote(); return; }
        if (act === 'to-night' && G.phase === 'voteResult') {
          G.voteResult = null;
          startNight();
          return;
        }
        if (act === 'hunter-pick' && G.phase === 'hunter') { hunterPick(Number(val)); return; }
        if (act === 'hunter-skip' && G.phase === 'hunter') { hunterSkip(); return; }
      }

      /* ---------------- HTML ---------------- */
      function barHTML() {
        return '<div class="lag-bar"><span class="lag-eyebrow">LAB 05 · 狼人杀 · 本机简化桌</span><span class="lag-bar-tags"><span class="lag-tag">真实版 · Node + WebSocket 联机</span><span class="lag-tag lag-tag-on">本页 · 单人脚本局</span></span></div>';
      }
      function deathsInline(lastNight) {
        if (!lastNight) return '';
        if (!lastNight.deaths.length) return '<p class="lag-ww-lead lag-ww-safe">昨夜是平安夜，无人出局。</p>';
        var names = lastNight.deaths.map(function (x) { return seatLabel(x.seat); });
        return '<p class="lag-ww-lead">昨夜倒牌：<b>' + esc(names.join('、')) + '</b>。</p>';
      }
      function rosterHTML(reveal) {
        var h = human();
        var html = '<div class="lag-ww-roster' + (reveal ? ' is-revealed' : '') + '" role="list" aria-label="座位与存活状态" style="--ww-cols:' + (G.count === 6 ? 3 : 4) + '">';
        G.players.forEach(function (p) {
          var r = meta(p.role);
          var cls = 'lag-ww-seat' + (p.alive ? '' : ' is-dead') + (p.isHuman ? ' is-human' : '');
          if (reveal) cls += ' is-shown';
          html += '<div class="' + cls + '" role="listitem">';
          html += '<span class="lag-ww-seat-no">' + p.seat + '</span>';
          if (reveal) {
            html += '<span class="lag-ww-seat-role">' + r.icon + ' ' + esc(r.name) + '</span>';
          } else {
            var name = p.isHuman ? '你' : (p.persona || 'AI');
            html += '<span class="lag-ww-seat-name">' + esc(name) + '</span>';
          }
          var tags = [];
          if (!reveal) {
            if (G.claim && G.claim.seat === p.seat) tags.push('认预');
            if (h && h.alive && h.role === 'seer' && G.seerChecks && G.seerChecks[p.seat]) tags.push(G.seerChecks[p.seat] === 'wolf' ? '✕ 查杀' : '✓ 金水');
            if (h && h.role === 'werewolf' && p.seat !== h.seat && isWolf(p)) tags.push('狼队友');
          }
          if (tags.length) html += '<span class="lag-ww-seat-tags">' + tags.map(function (x) { return '<em>' + esc(x) + '</em>'; }).join('') + '</span>';
          html += '<span class="lag-ww-seat-state">' + (p.alive ? '存活' : '出局' + (reveal && p.cause ? ' · ' + ({ wolf: '狼刀', poison: '毒杀', vote: '放逐', hunter: '枪杀' }[p.cause] || p.cause) : '')) + '</span>';
          html += '</div>';
        });
        html += '</div>';
        return html;
      }
      function identityHTML() {
        var h = human();
        var r = meta(h.role);
        var html = '<section class="lag-ww-idcard' + (h.alive ? '' : ' is-dead') + '" aria-label="你的身份">';
        html += '<div class="lag-ww-idtop"><p class="lag-eyebrow">YOUR ROLE · 仅你可见</p><span class="lag-ww-idstate">' + (h.alive ? '存活' : '已出局') + '</span></div>';
        html += '<div class="lag-ww-idmain"><span class="lag-ww-idicon" aria-hidden="true">' + r.icon + '</span><div><h3>' + esc(r.name) + '</h3><p>' + esc(r.detail) + '</p></div></div>';
        var extra = '';
        if (h.role === 'werewolf') {
          var mates = G.players.filter(function (p) { return p.seat !== h.seat && isWolf(p); });
          extra = mates.length ? '<p class="lag-ww-priv"><b>狼队友</b>' + mates.map(function (p) { return p.seat + ' 号' + (p.alive ? '' : '（已出局）'); }).join('、') + '</p>' : '<p class="lag-ww-priv"><b>狼队友</b>你是最后一匹狼。</p>';
        } else if (h.role === 'seer') {
          var ck = Object.keys(G.seerChecks || {});
          extra = '<p class="lag-ww-priv"><b>你的查验</b>' + (ck.length ? ck.map(function (k) { return k + ' 号 → ' + (G.seerChecks[k] === 'wolf' ? '狼人' : '好人'); }).join('；') : '还没有查验') + '</p>';
          if (h.alive && G.phase === 'day' && !(G.claim && G.claim.seat === 1)) extra += '<p class="lag-ww-priv lag-ww-priv-note">白天可以公开身份与查验，让好人 AI 采信；夜里会被狼人盯上。</p>';
        } else if (h.role === 'witch') {
          extra = '<p class="lag-ww-priv"><b>药剂</b>解药：' + (G.witchHealUsed ? '已用' : '可用') + ' · 毒药：' + (G.witchPoisonUsed ? '已用' : '可用') + ' · 一晚只能一瓶</p>';
        } else if (h.role === 'hunter') {
          extra = '<p class="lag-ww-priv"><b>技能</b>被狼刀或被放逐时可开枪；被毒杀不能开枪。</p>';
        } else {
          extra = '<p class="lag-ww-priv"><b>技能</b>没有夜间行动。听发言、看票型，把票投给最像狼的人。</p>';
        }
        html += extra + '</section>';
        return html;
      }
      function logHTML() {
        var items = G.log.slice(-7);
        return '<section class="lag-ww-logbox"><div class="lag-ww-side-head"><span>对局记录</span><em>PUBLIC LOG</em></div><ol class="lag-ww-log">' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></section>';
      }
      function rulesHTML() {
        return '<details class="lag-details lag-ww-rules"><summary>本机规则与简化范围</summary><div class="lag-ww-rulesbody">' +
          '<p>板子沿用 repo：6 人 = 2 狼 / 1 预言家 / 1 女巫 / 2 平民（<code>p6-basic</code>）；8 人 = 2 狼 / 预 / 女巫 / 猎人 / 3 平民（<code>p8-hunter</code>）。</p>' +
          '<p>屠边胜负：狼人全灭好人胜；神职全灭（屠神）、平民全灭（屠民）或好人全灭则狼人胜。女巫解药毒药各一次、同夜只能用一瓶、首夜可自救（repo 默认 <code>firstNight</code>）；猎人被毒不能开枪。</p>' +
          '<p>本机局略去：警长竞选与警徽、白痴、守卫、狼王、自爆、人类公开发言（除预言家亮身份）、平票 PK 发言（保留复投）。AI 发言 / 投票是确定性脚本，不调用 repo 的 18 人格信念模型与 LLM。</p>' +
          '<p>真实项目：<code>npm start</code> 起 Node HTTP + 手写 WebSocket 服务，手机 / 平板扫码入房；空位由 AI 补满，终局有完整复盘与票型矩阵。</p></div></details>';
      }
      function targetCells(seats, act, selected, fkPrefix) {
        return seats.map(function (s) {
          var p = bySeat(s);
          if (!p) return '';
          var name = p.isHuman ? '你' : (p.persona || 'AI');
          return '<button type="button" class="lag-ww-target' + (selected === s ? ' is-on' : '') + '" data-act="' + act + '" data-val="' + s + '" data-fk="' + fkPrefix + '-' + s + '" aria-pressed="' + (selected === s ? 'true' : 'false') + '"><b>' + s + ' 号</b><span>' + esc(name) + '</span></button>';
        }).join('');
      }
      function primary(label, act, disabled, fk) {
        return '<button type="button" class="lab-btn primary" data-act="' + act + '" data-fk="' + (fk || act) + '"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
      }

      function nightHTML() {
        var h = human();
        var d = G.draft;
        var html = '<section class="lag-ww-phase" aria-label="夜晚行动">';
        html += '<div class="lag-ww-phase-top"><span class="lag-ww-kicker">NIGHT ' + G.night + ' · 天黑请闭眼</span><span class="lag-tag">仅你的行动可见</span></div>';
        if (!h.alive) {
          html += '<h3>你已经出局。</h3><p class="lag-ww-lead">夜晚由 AI 继续行动；天亮了再旁观发言与投票。</p>';
          html += '<div class="lag-ww-actions">' + primary('等到天亮', 'night-confirm') + '</div>';
        } else if (h.role === 'werewolf') {
          var targets = alivePlayers().filter(function (p) { return p.seat !== h.seat && !isWolf(p); }).map(function (p) { return p.seat; });
          html += '<h3>狼人请睁眼。</h3><p class="lag-ww-lead">和狼队友一起选今晚要刀的人。' + (d.suggestion ? '队友建议：<b>' + d.suggestion + ' 号</b>（可改）。' : '') + '</p>';
          html += '<div class="lag-ww-targetgrid" role="group" aria-label="选择今晚狼刀目标">' + targetCells(targets, 'night-wolf', d.humanWolfTarget, 'nw') + '</div>';
          html += '<div class="lag-ww-actions">' + primary('确认刀人 · 等到天亮', 'night-confirm', !nightReady(), 'night-confirm') + '</div>';
        } else if (h.role === 'seer') {
          var unchecked = alivePlayers().filter(function (p) { return p.seat !== h.seat && !G.seerChecks[p.seat]; }).map(function (p) { return p.seat; });
          html += '<h3>预言家请睁眼。</h3><p class="lag-ww-lead">选一名玩家查验阵营。已验过的人不会再出现在这里；结果只有你知道。</p>';
          if (unchecked.length) html += '<div class="lag-ww-targetgrid" role="group" aria-label="选择查验目标">' + targetCells(unchecked, 'night-seer', d.humanSeerTarget, 'ns') + '</div>';
          else html += '<p class="lag-none">没有新的可查验目标。</p>';
          if (d.humanSeerTarget) {
            var res = isWolf(bySeat(d.humanSeerTarget)) ? 'wolf' : 'good';
            html += '<div class="lag-ww-reveal" role="status"><span>查验结果</span><b>' + d.humanSeerTarget + ' 号是' + (res === 'wolf' ? '狼人' : '好人') + '</b><em>' + (res === 'wolf' ? '✦ 查杀' : '✓ 金水') + '</em></div>';
          }
          html += '<div class="lag-ww-actions">' + primary('确认查验 · 等到天亮', 'night-confirm', !nightReady(), 'night-confirm') + '</div>';
        } else if (h.role === 'witch') {
          var ws = witchState();
          html += '<h3>女巫请睁眼。</h3>';
          if (ws.victimSeat) html += '<p class="lag-ww-lead">今晚被狼人袭击的是：<b>' + esc(seatLabel(ws.victimSeat)) + '</b>。</p>';
          if (ws.canHeal) {
            html += '<p class="lag-ww-subq">用解药救 ' + esc(seatLabel(ws.victimSeat)) + ' 吗？</p><div class="lag-ww-choices" role="group" aria-label="是否使用解药">';
            html += '<button type="button" class="lag-ww-choice' + (d.humanSave === true ? ' is-on' : '') + '" data-act="night-witch-save" data-val="1" data-fk="witch-save-1" aria-pressed="' + (d.humanSave === true ? 'true' : 'false') + '">用解药救</button>';
            html += '<button type="button" class="lag-ww-choice' + (d.humanSave === false ? ' is-on' : '') + '" data-act="night-witch-save" data-val="0" data-fk="witch-save-0" aria-pressed="' + (d.humanSave === false ? 'true' : 'false') + '">不用解药</button></div>';
          } else {
            html += '<p class="lag-fine">解药不可用（' + (G.witchHealUsed ? '已用过' : '首夜之后不能自救') + '）。</p>';
          }
          if (d.humanSave === true) {
            html += '<p class="lag-fine">今晚已用解药：一晚只能用一瓶药，毒药今晚不能用。</p>';
          } else if (!G.witchPoisonUsed) {
            var pc = poisonCandidates();
            html += '<p class="lag-ww-subq">要用毒药吗？<span class="lag-dim">（一晚只能一瓶；不毒也可以）</span></p>';
            if (pc.length) {
              html += '<div class="lag-ww-targetgrid" role="group" aria-label="选择毒药目标">' + targetCells(pc, 'night-witch-poison', d.humanPoison === 0 ? 0 : d.humanPoison, 'np') + '</div>';
              html += '<div class="lag-ww-choices"><button type="button" class="lag-ww-choice' + (d.humanPoison === 0 ? ' is-on' : '') + '" data-act="night-witch-poison" data-val="0" data-fk="np-0" aria-pressed="' + (d.humanPoison === 0 ? 'true' : 'false') + '">不用毒</button></div>';
            } else {
              html += '<p class="lag-fine">没有可毒目标。</p>';
            }
          } else if (d.humanSave !== true) {
            html += '<p class="lag-fine">毒药已经用过了。</p>';
          }
          html += '<div class="lag-ww-actions">' + primary('确认用药 · 等到天亮', 'night-confirm', !nightReady(), 'night-confirm') + '</div>';
        } else {
          html += '<h3>你把眼睛闭上。</h3><p class="lag-ww-lead">夜里没有属于' + (h.role === 'hunter' ? '猎人' : '平民') + '的行动。等天亮看看谁倒牌，再听发言、投票。</p>';
          html += '<div class="lag-ww-actions">' + primary('等到天亮', 'night-confirm', false, 'night-confirm') + '</div>';
        }
        html += '</section>';
        return html;
      }

      function dawnHTML() {
        var html = '<section class="lag-ww-phase" aria-label="天亮">';
        html += '<div class="lag-ww-phase-top"><span class="lag-ww-kicker">DAYBREAK · 天亮了</span><span class="lag-tag">第 ' + G.night + ' 夜结束</span></div>';
        html += '<h3>天亮了。</h3>';
        html += deathsInline(G.lastNight);
        if (G.lastNight.hunterShot) html += '<p class="lag-ww-lead">猎人 <b>' + esc(seatLabel(G.lastNight.hunterShot.by)) + '</b> 开枪带走了 <b>' + esc(seatLabel(G.lastNight.hunterShot.target)) + '</b>。</p>';
        html += '<div class="lag-ww-actions">' + primary(G.winner ? '查看结局' : '进入白天 · 听发言、投票', 'dawn-continue', false, 'dawn-continue') + '</div>';
        if (G.winner) html += '<p class="lag-fine">胜负已定；全部身份、票型与夜间记录会在结局页公开。</p>';
        html += '</section>';
        return html;
      }

      function speechesHTML() {
        var html = '<div class="lag-ww-speeches" aria-label="白天发言">';
        G.speeches.forEach(function (s) {
          var p = bySeat(s.seat);
          var who = s.seat === 1 ? '你' : (p.persona || 'AI');
          html += '<div class="lag-ww-speech' + (s.seat === 1 ? ' is-human' : '') + '"><span class="lag-ww-speech-who"><b>' + s.seat + ' 号</b><small>' + esc(who) + '</small></span><p>' + esc(s.text) + '</p></div>';
        });
        html += '</div>';
        return html;
      }
      function dayHTML() {
        var h = human();
        var round = G.vote.round;
        var cands = voteCandidates();
        var html = '<section class="lag-ww-phase" aria-label="白天发言与投票">';
        html += '<div class="lag-ww-phase-top"><span class="lag-ww-kicker">DAY ' + G.day + (round === 2 ? ' · PK 复投' : ' · 白天') + '</span><span class="lag-tag">第 ' + G.day + ' 天</span></div>';
        html += '<h3>听发言，再投票。</h3>';
        html += deathsInline(G.lastNight);
        html += '<p class="lag-ww-lead">AI 玩家按自己的视角与脚本规则发言；你可以参考票型与查验，也可以不按他们说的投。</p>';
        if (G.claimNotice) html += '<p class="lag-ww-notice" role="status">' + esc(G.claimNotice) + '</p>';
        if (h.alive && h.role === 'seer' && !(G.claim && G.claim.seat === 1)) {
          html += '<div class="lag-ww-claimbox"><div><b>你是预言家</b><p>公开身份与查验后，好人 AI 会采信；狼人夜里会优先刀你。</p></div>' + primary('公开预言家身份与查验', 'seer-claim', false, 'seer-claim') + '</div>';
        }
        html += '<p class="lag-ww-subhead">白天发言 <span class="lag-dim">脚本生成 · 不是 LLM</span></p>';
        html += speechesHTML();
        html += '<div class="lag-ww-vote" aria-label="放逐投票">';
        html += '<p class="lag-ww-subhead">放逐投票 · ' + (round === 2 ? 'PK 复投' : '第 ' + G.day + ' 天') + ' <span class="lag-dim">' + (h.alive ? '先选票，再公布' : '你已出局，只旁观') + '</span></p>';
        if (G.voteNotice) html += '<p class="lag-ww-notice">' + esc(G.voteNotice) + '</p>';
        if (h.alive) {
          var eligible = cands.filter(function (s) { return s !== h.seat && bySeat(s) && bySeat(s).alive; });
          html += '<div class="lag-ww-targetgrid lag-ww-votegrid" role="group" aria-label="选择放逐投票目标">' + targetCells(eligible, 'vote-pick', G.vote.humanChoice, 'vp') + '</div>';
          html += '<div class="lag-ww-choices"><button type="button" class="lag-ww-choice lag-ww-abstain' + (G.vote.humanChoice === 'abstain' ? ' is-on' : '') + '" data-act="vote-pick" data-val="abstain" data-fk="vp-abstain" aria-pressed="' + (G.vote.humanChoice === 'abstain' ? 'true' : 'false') + '">弃票</button></div>';
        } else {
          html += '<p class="lag-fine">你已出局，本轮由存活的 AI 玩家投票。</p>';
        }
        var label = round === 2 ? '公布复投结果' : (h.alive ? '公布投票结果' : '公布投票结果（旁观）');
        html += '<div class="lag-ww-actions">' + primary(label, 'vote-confirm', !voteReady(), 'vote-confirm') + '</div>';
        html += '</div></section>';
        return html;
      }

      function voteResultHTML() {
        var r = G.voteResult;
        if (!r) return '';
        var votersBy = {};
        Object.keys(r.votes).forEach(function (v) {
          var t = r.votes[v];
          if (t === 'abstain') return;
          (votersBy[t] = votersBy[t] || []).push(Number(v));
        });
        var maxN = Math.max(1, r.max);
        var html = '<section class="lag-ww-phase" aria-label="投票结果">';
        html += '<div class="lag-ww-phase-top"><span class="lag-ww-kicker">DAY ' + G.day + ' · 票型落定</span><span class="lag-tag">' + (r.round === 2 ? 'PK 复投' : '第 ' + G.day + ' 天') + '</span></div>';
        html += '<h3>' + (r.exiled ? '放逐票落定。' : (r.tie ? '平票，本轮无人出局。' : '投票结果')) + '</h3>';
        html += '<p class="lag-ww-lead">' + (r.exiled ? esc(seatLabel(r.exiled)) + ' 被放逐。' : esc(r.tieReason || '无人出局') + '；本轮不产生放逐。') + '</p>';
        html += '<div class="lag-ww-tally" role="table" aria-label="票数">';
        r.candidates.slice().sort(function (a, b) { return (r.tally[b] || 0) - (r.tally[a] || 0) || a - b; }).forEach(function (s) {
          var count = r.tally[s] || 0;
          var voters = (votersBy[s] || []).map(function (v) { return seatLabel(v); });
          html += '<div class="lag-ww-tallyrow' + (r.exiled === s ? ' is-exiled' : '') + '" role="row"><span class="lag-ww-tallywho" role="rowheader">' + esc(seatLabel(s)) + (bySeat(s) && bySeat(s).isHuman ? '' : (bySeat(s) ? ' <small>' + esc(bySeat(s).persona || '') + '</small>' : '')) + '</span><span class="lag-ww-tallybar" aria-hidden="true"><i style="width:' + Math.round(count / maxN * 100) + '%"></i></span><b role="cell">' + count + ' 票</b><small role="cell">' + (voters.length ? esc(voters.join('、')) : '—') + '</small></div>';
        });
        html += '</div>';
        var abstain = Object.keys(r.votes).filter(function (v) { return r.votes[v] === 'abstain'; }).map(function (v) { return seatLabel(Number(v)); });
        if (abstain.length) html += '<p class="lag-fine">弃票：' + esc(abstain.join('、')) + '</p>';
        if (r.hunterShot) html += '<p class="lag-ww-lead">猎人 <b>' + esc(seatLabel(r.hunterShot.by)) + '</b> 开枪带走了 <b>' + esc(seatLabel(r.hunterShot.target)) + '</b>。</p>';
        html += '<div class="lag-ww-actions">' + primary('进入第 ' + (G.night + 1) + ' 夜', 'to-night', false, 'to-night') + '</div>';
        html += '</section>';
        return html;
      }

      function hunterHTML() {
        var pH = G.pendingHunter;
        var h = human();
        var targets = alivePlayers().filter(function (p) { return p.seat !== pH.seat; }).map(function (p) { return p.seat; });
        var html = '<section class="lag-ww-phase" aria-label="猎人开枪">';
        html += '<div class="lag-ww-phase-top"><span class="lag-ww-kicker">' + (pH.context === 'night' ? 'NIGHT ' + G.night : 'DAY ' + G.day) + ' · 猎人开枪</span><span class="lag-tag">仅你可见</span></div>';
        html += '<h3>你倒牌了，可以开枪。</h3><p class="lag-ww-lead">你是猎人：被狼刀或被放逐时可以带走场上任意一名存活玩家；被毒杀时不能开枪。现在，选一个人。</p>';
        html += '<div class="lag-ww-targetgrid" role="group" aria-label="选择开枪目标">' + (targets.length ? targetCells(targets, 'hunter-pick', null, 'hp') : '') + '</div>';
        html += '<div class="lag-ww-actions"><button type="button" class="lab-btn" data-act="hunter-skip" data-fk="hunter-skip">不开枪</button></div>';
        html += '</section>';
        return html;
      }

      function setupHTML() {
        var cards = [6, 8].map(function (n) {
          var p = PRESETS[n];
          return '<button type="button" class="lag-ww-preset' + (G.count === n ? ' is-on' : '') + '" data-act="pick-count" data-val="' + n + '" data-fk="preset-' + n + '" aria-pressed="' + (G.count === n ? 'true' : 'false') + '"><span class="lag-ww-preset-no">0' + (n === 6 ? '1' : '2') + '</span><b>' + esc(p.label) + '</b><span class="lag-ww-preset-tag">' + esc(p.tag) + '</span><small>repo · ' + esc(p.repo) + '</small></button>';
        }).join('');
        return '<div class="lag-ww-setup">' +
          '<div class="lag-ww-setuphead"><p class="lag-eyebrow">WEREWOLF · LOCAL TABLE</p><h3>一桌人，只有你是真的。</h3><p class="lag-ww-lead">选一个 repo 里的板子，随机发牌。你坐 1 号位，其余座位由带人格名字的脚本 AI 坐满。</p></div>' +
          '<div class="lag-ww-presets" role="group" aria-label="选择人数与板子">' + cards + '</div>' +
          '<div class="lag-ww-actions">' + primary('发牌 · 开第 1 夜', 'deal', false, 'deal') + '</div>' +
          '<div class="lag-ww-setuprules"><p><b>怎么玩</b>　夜里只做你身份对应的行动；天亮后看 AI 发言，再选人投票。票型、倒牌、身份只在终局全部公开。</p><p><b>胜负</b>　屠边：狼人全灭 → 好人胜；神职全灭（屠神）或平民全灭（屠民）→ 狼人胜。</p></div>' +
          '<p class="lag-fine">真实项目是 Node + WebSocket 联机房间（9 种板子、18 种人格、信念模型与完整复盘）；本机局是单人简化重演，不联网、不调用 LLM，未模拟警长 / 自爆 / 白痴 / 守卫。发牌随机、每局不同。</p>' +
          '</div>';
      }

      function endHTML() {
        var w = G.winner || 'good';
        var html = '<div class="lag-ww-end">';
        html += '<div class="lag-ww-endhead"><p class="lag-eyebrow">GAME OVER · 身份公开</p><h3 class="lag-ww-winner ' + (w === 'wolf' ? 'is-wolf' : 'is-good') + '">' + (w === 'wolf' ? '狼人阵营获胜' : '好人阵营获胜') + '</h3><p class="lag-ww-reason">' + esc(G.winReason || '') + '</p></div>';
        html += '<div class="lag-ww-endroster">' + rosterHTML(true) + '</div>';
        html += '<div class="lag-ww-endcols">';
        html += '<section><p class="lag-ww-subhead">对局时间线</p><ol class="lag-ww-timeline">' + G.log.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></section>';
        html += '<section><p class="lag-ww-subhead">上帝视角 · 夜间记录</p><ol class="lag-ww-timeline">' + (G.nightRecords.length ? G.nightRecords.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li>没有夜间记录。</li>') + '</ol><p class="lag-fine">仅终局公开。真实项目会生成完整赛后复盘、票型矩阵与心态曲线。</p></section>';
        html += '</div>';
        html += '<div class="lag-ww-endnote"><p>本局板子：<b>' + esc(G.preset.label) + '</b> · repo <code>' + esc(G.preset.repo) + '</code>。AI 由脚本规则驱动（首夜救人的女巫、信预言家查验的好人、优先刀预言家的狼），不是原项目的完整人格与信念模型。</p></div>';
        html += '<div class="lag-rep-actions"><button type="button" class="lab-btn primary" data-act="again" data-fk="again">再来一局（' + G.count + ' 人）</button><button type="button" class="lab-btn" data-act="setup" data-fk="setup">换人数</button></div>';
        html += '</div>';
        return html;
      }

      function statusLine() {
        if (!G || G.phase === 'setup') return '选人数并发牌。';
        if (G.phase === 'end') return '游戏结束，' + (G.winner === 'wolf' ? '狼人阵营获胜' : '好人阵营获胜') + '。' + (G.winReason || '');
        if (G.phase === 'night') return '第 ' + G.night + ' 夜。' + (human().alive ? '按你的身份行动。' : '你已出局，旁观夜晚。');
        if (G.phase === 'dawn') {
          var d = G.lastNight && G.lastNight.deaths.length
            ? G.lastNight.deaths.map(function (x) { return seatLabel(x.seat); }).join('、') + ' 倒牌。'
            : '平安夜。';
          return '天亮了。' + d + (G.winner ? '胜负已定，查看结局。' : '');
        }
        if (G.phase === 'day') return '第 ' + G.day + ' 天。' + (G.vote.round === 2 ? 'PK 复投。' : '看发言并投票。');
        if (G.phase === 'hunter') return '你出局了，请选择猎人开枪目标。';
        if (G.phase === 'voteResult') return '投票结果已出，可进入下一夜。';
        return '';
      }

      function render() {
        var html;
        if (G.phase === 'setup') {
          html = barHTML() + setupHTML() + '<p class="lag-fine lag-footnote">本页是狼人杀联机项目的单人本机演示：规则与板子取自 repo，AI 行为为简化脚本；没有后端、没有联网，也不假装你在和真人同桌。</p>';
        } else if (G.phase === 'end') {
          html = barHTML() + endHTML() + '<p class="lag-fine lag-footnote">真实版：<code>npm start</code> 起本地服务器，朋友扫码 / 输房间号加入，空位 AI 补满；支持 9 种板子、18 种人格、警长、自爆、守卫、白痴、狼王与完整赛后复盘。本页未模拟这些进阶内容。</p>';
        } else {
          var phase = '';
          if (G.phase === 'night') phase = nightHTML();
          else if (G.phase === 'dawn') phase = dawnHTML();
          else if (G.phase === 'day') phase = dayHTML();
          else if (G.phase === 'voteResult') phase = voteResultHTML();
          else if (G.phase === 'hunter') phase = hunterHTML();
          html = barHTML() +
            '<div class="lag-ww-game">' +
            '<div class="lag-ww-main">' + identityHTML() + rosterHTML(false) + phase + '</div>' +
            '<aside class="lag-ww-side">' + logHTML() + rulesHTML() + '</aside>' +
            '</div>' +
            '<p class="lag-fine lag-footnote">单人本机简化局：AI 由脚本规则驱动，不联网、不调用 LLM；真实项目是 Node + WebSocket 联机房间，含 18 种人格、狼队计划、信念模型与完整赛后复盘。</p>';
        }
        inner.innerHTML = html;
        sr.textContent = statusLine();
        if (lastFocusKey) {
          var target = inner.querySelector('[data-fk="' + lastFocusKey + '"]');
          if (target && !target.disabled) {
            target.focus({ preventScroll: true });
          } else {
            var fallback = inner.querySelector('.lag-ww-phase, .lag-ww-setup, .lag-ww-end');
            if (fallback) {
              fallback.setAttribute('tabindex', '-1');
              try { fallback.focus({ preventScroll: false }); } catch (_) {}
            }
          }
        }
      }

      wrap.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !wrap.contains(btn) || btn.disabled) return;
        lastFocusKey = btn.getAttribute('data-fk') || null;
        handleAction(btn.getAttribute('data-act'), btn.getAttribute('data-val'));
      });

      render();

      return function cleanup() {
        disposed = true;
      };
    }
  });
})();

/* ============================================================
   AI 桌面相框 — 相框预览台（浏览器版）
   Grounded in tools-and-automation/ai-photo-frame:
   README, frame.html (full-screen photo + clock/date/weather/quote/note,
   night dim, local quote templates, notes), server.py (scan/serve/loop).
   Preview skins are ours; photos are local me/assets/photos-web files.
   ============================================================ */
(function () {
  'use strict';
  var Lab = window.Lab;
  if (!Lab) return;

  var PHOTOS = [
    { src: 'assets/photos-web/a1000.jpg', tag: 'a1000', title: '叶上螳螂', alt: '一只绿色螳螂停在叶片上' },
    { src: 'assets/photos-web/a1500.jpg', tag: 'a1500', title: '红砖老楼', alt: '树影里的红砖老建筑' },
    { src: 'assets/photos-web/a2500.jpg', tag: 'a2500', title: '冰球馆', alt: '看台视野里的冰球馆与球场灯光' },
    { src: 'assets/photos-web/a5000.jpg', tag: 'a5000', title: '太空展', alt: '太空探索展板与航天员合影' }
  ];
  var FRAMES = [
    { key: 'full', label: '满幅', sub: 'repo 默认 · 照片铺满 / HUD 压在底部' },
    { key: 'mat', label: '展签', sub: '留白装裱 · 说明落在照片下面' },
    { key: 'film', label: '胶片', sub: '片孔边 · 一截暗房片尾' },
    { key: 'note', label: '便签', sub: '悬浮留言卡 · 更轻的 HUD' }
  ];
  var QUOTES = [
    '风、光、和当时的我们，都还在。',
    '那天没什么特别，却最想再来一次。',
    '把普通的下午，留成一张底片。',
    '时间轻轻翻页，这一格还亮着。',
    '快门替这一刻留了个座。',
    '日子就这样亮着。'
  ];
  var WEATHERS = [
    { icon: '☀️', text: '晴 18°C · 湿度 54%' },
    { icon: '⛅', text: '多云 21°C · 湿度 62%' },
    { icon: '🌧', text: '小雨 15°C · 湿度 81%' },
    { icon: '❄️', text: '雪 -2°C · 湿度 70%' }
  ];
  var TIMES = [
    { label: '清晨', min: 400, short: '06:40' },
    { label: '午后', min: 860, short: '14:20' },
    { label: '傍晚', min: 1100, short: '18:20' },
    { label: '深夜', min: 1390, short: '23:10' }
  ];
  var SHICHEN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];

  function esc(s) { return Lab.esc(s == null ? '' : s); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function hhmm(mins) { var m = ((Number(mins) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }

  Lab.register({
    id: 'ai-photo-frame',
    n: 34,
    name: 'AI 桌面相框',
    repo: 'Tools & Automation',
    source: 'https://github.com/lianjingfan4-cloud/tools-and-automation/tree/main/ai-photo-frame',
    sourceLabel: 'GitHub · ai-photo-frame →',
    short: '旧手机相框：照片、时钟、天气与留言',
    lede: '拿本机相册里的 4 张真实照片，选一个画框、一个时刻，叠上时钟、天气、旁白与留言，当场拼出一台旧手机相框的样子。真实项目是 Termux 里的 Python 本机服务：扫相册生成 manifest、全屏轮播、同 WiFi 留言；这里只重演相框页的视觉与信息层，不读相册、不联网。',
    hint: '换照片与画框，拖时刻和亮度 / 柔焦 / 暗角滑杆；点「换一句」或改留言，预览会即时变化。',
    mount: function (root, L) {
      var disposed = false;
      var timer = null;
      var DEF = {
        photo: 0, frame: 'full', live: true, minutes: 0, weatherOn: true, weatherIdx: 0,
        quoteOn: true, quoteIdx: 0, noteOn: true, noteText: '记得早点睡。', noteAuthor: '来自客厅',
        brightness: 100, blur: 0, dim: 22
      };
      var state = Object.assign({}, DEF);
      var now = new Date();
      state.minutes = now.getHours() * 60 + now.getMinutes();

      var wrap = L.h('div', { class: 'lag-frame' });
      var thumbsHTML = PHOTOS.map(function (p, i) {
        return '<button type="button" class="lag-pf-thumb" data-pf="photo" data-val="' + i + '" aria-pressed="' + (i === state.photo ? 'true' : 'false') + '"><span class="lag-pf-thumbimg"><img src="' + esc(p.src) + '" alt="" loading="lazy" decoding="async" /></span><b>' + esc(p.title) + '</b><small>' + esc(p.tag) + '</small></button>';
      }).join('');
      var stylesHTML = FRAMES.map(function (f) {
        return '<button type="button" class="lag-pf-style" data-pf="frame" data-val="' + f.key + '" aria-pressed="' + (f.key === state.frame ? 'true' : 'false') + '"><b>' + esc(f.label) + '</b><span>' + esc(f.sub) + '</span></button>';
      }).join('');
      var timesHTML = TIMES.map(function (t) {
        return '<button type="button" class="lag-pf-timebtn" data-pf="time" data-val="' + t.min + '" aria-pressed="false"><b>' + esc(t.label) + '</b><span>' + esc(t.short) + '</span></button>';
      }).join('') + '<button type="button" class="lag-pf-timebtn" data-pf="time" data-val="live" data-live="1" aria-pressed="' + (state.live ? 'true' : 'false') + '"><b>此刻</b><span>实时</span></button>';
      var weatherHTML = WEATHERS.map(function (w, i) {
        return '<button type="button" class="lag-opt lag-pf-wxbtn" data-pf="weather" data-val="' + i + '" aria-pressed="' + (i === state.weatherIdx ? 'true' : 'false') + '"><b>' + w.icon + ' ' + esc(w.text) + '</b></button>';
      }).join('');

      wrap.innerHTML = [
        '<div class="lag-bar"><span class="lag-eyebrow">LAB 34 · 桌面相框预览台</span><span class="lag-bar-tags"><span class="lag-tag">真实版 · Termux Python 本机服务</span><span class="lag-tag lag-tag-on">本页 · 纯前端预览</span></span></div>',
        '<div class="lag-pf-grid">',
        '<section class="lag-pf-view" aria-label="相框预览">',
        '<div class="lag-pf-previewbar"><div class="lag-pf-pbtitle"><span class="lag-eyebrow">FRAME PREVIEW</span><span class="lag-pf-pbmeta">4 : 3 · 本地照片 · 不联网</span></div><div class="lag-pf-pbacts"><button type="button" class="lab-btn small" data-pf="nextPhoto" data-fk="nextPhoto">换一张</button><button type="button" class="lab-btn small" data-pf="nextQuote" data-fk="nextQuote">换一句</button></div></div>',
        '<div class="lag-pf-stage">',
        '<div class="lag-pf-preview" id="lagPfPreview" data-frame="full" role="img" aria-label="相框预览">',
        '<div class="lag-pf-photo"><img id="lagPfImg" src="assets/photos-web/a1000.jpg" alt="" decoding="async" /><div class="lag-pf-fallback" id="lagPfFallback" hidden><span>这张照片没加载出来</span><small id="lagPfFallbackSub">仍可预览版式与文字</small></div><div class="lag-pf-scrim" aria-hidden="true"></div></div>',
        '<div class="lag-pf-badge" aria-hidden="true"><span id="lagPfBadge">a1000 · 01 / 04</span></div>',
        '<div class="lag-pf-hud" aria-hidden="true">',
        '<div class="lag-pf-hudtop"><div class="lag-pf-time"><span id="lagPfTime">--:--</span><small id="lagPfSec"></small></div><div class="lag-pf-date" id="lagPfDate"></div><div class="lag-pf-wx" id="lagPfWx"></div></div>',
        '<div class="lag-pf-hudbottom"><p class="lag-pf-quote" id="lagPfQuote"></p><div class="lag-pf-note" id="lagPfNote"><p id="lagPfNoteText"></p><span id="lagPfNoteAuthor"></span></div></div>',
        '</div>',
        '<div class="lag-pf-off" id="lagPfOff" hidden>叠加层都关掉了 · 只留照片</div>',
        '</div>',
        '<p class="lag-pf-under"><span>预览不是截图：改任一项都会即时重排。</span><span>四张照片来自 <code>me/assets/photos-web/</code></span></p>',
        '</section>',
        '<section class="lag-card lag-pf-controls" aria-label="相框控制台">',
        '<div class="lag-sec-head"><span class="lag-step">PANEL</span><h3>调一台相框</h3><span class="lag-sec-note">CONTROLS</span></div>',
        '<div class="lag-pf-group"><div class="lag-pf-grouphead"><span>01</span><h4>照片</h4><em>4 张 · 本地相册</em></div><div class="lag-pf-thumbs" role="group" aria-label="选择照片">' + thumbsHTML + '</div></div>',
        '<div class="lag-pf-group"><div class="lag-pf-grouphead"><span>02</span><h4>画框</h4><em>本页预览皮肤</em></div><div class="lag-pf-styles" role="group" aria-label="选择画框样式">' + stylesHTML + '</div></div>',
        '<div class="lag-pf-group"><div class="lag-pf-grouphead"><span>03</span><h4>时刻</h4><em>时钟 / 日期 / 时辰</em></div><div class="lag-pf-times" role="group" aria-label="选择时刻">' + timesHTML + '</div><label class="lag-pf-rangelabel" for="lagPfTimeRange"><span>手动时刻</span><b id="lagPfTimeVal">--:--</b></label><input class="lag-pf-range" id="lagPfTimeRange" type="range" min="0" max="1439" step="10" aria-label="手动选择时刻" /></div>',
        '<div class="lag-pf-group"><div class="lag-pf-grouphead"><span>04</span><h4>叠加层</h4><em>像 repo 一样可选</em></div>',
        '<div class="lag-pf-checks"><label class="lag-pf-check"><input type="checkbox" id="lagPfWeatherOn" checked /> 天气</label><label class="lag-pf-check"><input type="checkbox" id="lagPfQuoteOn" checked /> 旁白</label><label class="lag-pf-check"><input type="checkbox" id="lagPfNoteOn" checked /> 留言</label></div>',
        '<div class="lag-pf-sub"><span>天气预设 <em>演示用，不是实时天气</em></span><div class="lag-pf-wxs" role="group" aria-label="天气预设">' + weatherHTML + '</div></div>',
        '<div class="lag-pf-sub lag-pf-quoterow"><span>旁白 <em>本地模板 · <b id="lagPfQuoteCount">1 / 6</b></em></span><button type="button" class="lag-pf-minibtn" data-pf="nextQuote" data-fk="nextQuoteRow">换一句 →</button></div>',
        '<div class="lag-pf-noteinputs"><div class="lag-pf-field"><label class="lag-pf-inputlabel" for="lagPfNoteTextIn">留言 / 题注<span>最多 40 字</span></label><input class="lag-input" id="lagPfNoteTextIn" type="text" maxlength="40" autocomplete="off" /></div><div class="lag-pf-field"><label class="lag-pf-inputlabel" for="lagPfNoteAuthorIn">署名<span>最多 12 字</span></label><input class="lag-input" id="lagPfNoteAuthorIn" type="text" maxlength="12" autocomplete="off" /></div></div>',
        '</div>',
        '<div class="lag-pf-group"><div class="lag-pf-grouphead"><span>05</span><h4>调色</h4><em>只作用在预览</em></div><div class="lag-pf-sliders" id="lagPfSliders"></div></div>',
        '<div class="lag-pf-btns"><button type="button" class="lab-btn small" data-pf="reset" data-fk="reset">恢复默认</button><span class="lag-fine">亮度 / 柔焦 / 暗角对应 repo 的夜间压暗与画面可读性；不写回照片。</span></div>',
        '</section>',
        '</div>',
        '<p class="lag-fine lag-footnote">真实项目在安卓 Termux 里跑 <code>python server.py scan / serve / loop</code>（默认 <code>:8080</code>）：扫描相册生成 manifest、轮播照片，叠加时间 / 日期 / 天气（open-meteo）/ 本地模板旁白 / 同 WiFi 留言（<code>/api/notes</code>），另有全屏、勿扰与休眠。本页只使用 <code>me/assets/photos-web/</code> 的 4 张站点照片；天气是演示预设，旁白为本地模板示例，不读取你的相册，也不发起任何网络请求。</p>'
      ].join('');
      root.appendChild(wrap);

      var $ = function (id) { return wrap.querySelector('#' + id); };
      var preview = $('lagPfPreview');
      var img = $('lagPfImg');
      var fallback = $('lagPfFallback');
      var fallbackSub = $('lagPfFallbackSub');
      var timeEl = $('lagPfTime');
      var secEl = $('lagPfSec');
      var dateEl = $('lagPfDate');
      var wxEl = $('lagPfWx');
      var quoteEl = $('lagPfQuote');
      var noteEl = $('lagPfNote');
      var noteTextEl = $('lagPfNoteText');
      var noteAuthorEl = $('lagPfNoteAuthor');
      var badgeEl = $('lagPfBadge');
      var offEl = $('lagPfOff');
      var rangeEl = $('lagPfTimeRange');
      var timeValEl = $('lagPfTimeVal');
      var weatherOnEl = $('lagPfWeatherOn');
      var quoteOnEl = $('lagPfQuoteOn');
      var noteOnEl = $('lagPfNoteOn');
      var quoteCountEl = $('lagPfQuoteCount');
      var noteTextIn = $('lagPfNoteTextIn');
      var noteAuthorIn = $('lagPfNoteAuthorIn');

      var sliderCtl = {};
      var slidersEl = $('lagPfSliders');
      sliderCtl.brightness = L.slider({
        label: '照片亮度', min: 60, max: 130, step: 5, value: state.brightness, format: function (v) { return v + '%'; },
        onInput: function (v) { state.brightness = v; applyImage(); }
      });
      sliderCtl.blur = L.slider({
        label: '柔焦', min: 0, max: 8, step: 1, value: state.blur, format: function (v) { return v + ' px'; },
        onInput: function (v) { state.blur = v; applyImage(); }
      });
      sliderCtl.dim = L.slider({
        label: '暗角 / 压暗', min: 0, max: 70, step: 2, value: state.dim, format: function (v) { return v + '%'; },
        onInput: function (v) { state.dim = v; applyImage(); }
      });
      ['brightness', 'blur', 'dim'].forEach(function (k) { slidersEl.appendChild(sliderCtl[k]); });

      function clockParts() {
        var d = new Date();
        var h, m, s, base;
        if (state.live) {
          h = d.getHours(); m = d.getMinutes(); s = d.getSeconds();
          base = d;
        } else {
          h = Math.floor(state.minutes / 60); m = state.minutes % 60; s = 0;
          base = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0);
        }
        return {
          h: h, m: m, s: s,
          time: pad(h) + ':' + pad(m),
          sec: state.live ? ':' + pad(s) : '',
          date: base.getFullYear() + '年' + (base.getMonth() + 1) + '月' + base.getDate() + '日 周' + WEEK[base.getDay()] + ' · ' + SHICHEN[Math.floor(h / 2)] + '时',
          minutes: h * 60 + m
        };
      }

      function updateClockUI() {
        var c = clockParts();
        timeEl.textContent = c.time;
        secEl.textContent = c.sec;
        secEl.className = state.live ? '' : 'is-manual';
        dateEl.textContent = c.date;
        timeValEl.textContent = c.time + (state.live ? ' · 实时' : ' · 手动');
        rangeEl.value = String(c.minutes);
        var t = state.live ? null : state.minutes;
        Array.prototype.forEach.call(wrap.querySelectorAll('.lag-pf-timebtn'), function (b) {
          var isLive = b.getAttribute('data-live') === '1';
          var on = isLive ? state.live : (!state.live && Number(b.getAttribute('data-val')) === t);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('is-on', on);
        });
      }

      function applyImage() {
        preview.style.setProperty('--pf-bright', (state.brightness / 100).toFixed(2));
        preview.style.setProperty('--pf-blur', state.blur + 'px');
        preview.style.setProperty('--pf-dim', (state.dim / 100).toFixed(2));
      }

      function previewLabel() {
        var p = PHOTOS[state.photo];
        var f = FRAMES.filter(function (x) { return x.key === state.frame; })[0] || FRAMES[0];
        var c = clockParts();
        var bits = [p.title, p.tag, f.label + '画框', c.time, c.date];
        if (state.weatherOn) bits.push(WEATHERS[state.weatherIdx].text);
        if (state.quoteOn) bits.push(QUOTES[state.quoteIdx]);
        if (state.noteOn && state.noteText.trim()) bits.push('留言：' + state.noteText.trim() + (state.noteAuthor.trim() ? '——' + state.noteAuthor.trim() : ''));
        return bits.join(' · ');
      }

      function applyPreview() {
        var p = PHOTOS[state.photo];
        if (img.getAttribute('data-src') !== p.src) {
          img.setAttribute('data-src', p.src);
          img.hidden = false;
          fallback.hidden = true;
          img.src = p.src;
        }
        img.alt = p.alt;
        preview.setAttribute('data-frame', state.frame);
        badgeEl.textContent = p.tag + ' · 0' + (state.photo + 1) + ' / 0' + PHOTOS.length;
        fallbackSub.textContent = p.tag + ' · 仍可预览版式与文字';
        wxEl.hidden = !state.weatherOn;
        wxEl.textContent = WEATHERS[state.weatherIdx].icon + ' ' + WEATHERS[state.weatherIdx].text;
        quoteEl.hidden = !state.quoteOn;
        quoteEl.textContent = QUOTES[state.quoteIdx];
        noteEl.hidden = !state.noteOn || !state.noteText.trim();
        noteTextEl.textContent = state.noteText.trim();
        noteAuthorEl.textContent = state.noteAuthor.trim() ? '—— ' + state.noteAuthor.trim() : '';
        noteAuthorEl.hidden = !state.noteAuthor.trim();
        noteTextEl.hidden = !state.noteText.trim();
        offEl.hidden = !!(state.weatherOn || state.quoteOn || noteEl.hidden === false);
        quoteCountEl.textContent = (state.quoteIdx + 1) + ' / ' + QUOTES.length;
        preview.setAttribute('aria-label', previewLabel());
        updateClockUI();
        applyImage();
      }

      function syncUI() {
        Array.prototype.forEach.call(wrap.querySelectorAll('.lag-pf-thumb'), function (b) {
          var on = Number(b.getAttribute('data-val')) === state.photo;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('is-on', on);
        });
        Array.prototype.forEach.call(wrap.querySelectorAll('.lag-pf-style'), function (b) {
          var on = b.getAttribute('data-val') === state.frame;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('is-on', on);
        });
        Array.prototype.forEach.call(wrap.querySelectorAll('.lag-pf-wxbtn'), function (b) {
          var on = Number(b.getAttribute('data-val')) === state.weatherIdx;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('is-on', on);
        });
        weatherOnEl.checked = state.weatherOn;
        quoteOnEl.checked = state.quoteOn;
        noteOnEl.checked = state.noteOn;
        noteTextIn.disabled = !state.noteOn;
        noteAuthorIn.disabled = !state.noteOn;
        noteTextIn.value = state.noteText;
        noteAuthorIn.value = state.noteAuthor;
        quoteCountEl.textContent = (state.quoteIdx + 1) + ' / ' + QUOTES.length;
        updateClockUI();
      }

      function setDefaults() {
        var liveMin = new Date().getHours() * 60 + new Date().getMinutes();
        Object.assign(state, DEF, { minutes: liveMin });
        sliderCtl.brightness.setValue(state.brightness);
        sliderCtl.blur.setValue(state.blur);
        sliderCtl.dim.setValue(state.dim);
        applyPreview();
        syncUI();
      }

      wrap.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-pf]') : null;
        if (!b || !wrap.contains(b)) return;
        var act = b.getAttribute('data-pf');
        var val = b.getAttribute('data-val');
        if (act === 'photo') state.photo = Number(val) % PHOTOS.length;
        else if (act === 'frame') state.frame = val;
        else if (act === 'time') {
          if (val === 'live') { state.live = true; }
          else { state.live = false; state.minutes = Number(val); }
        } else if (act === 'weather') {
          state.weatherIdx = Number(val) % WEATHERS.length; state.weatherOn = true;
        } else if (act === 'nextPhoto') state.photo = (state.photo + 1) % PHOTOS.length;
        else if (act === 'nextQuote') { state.quoteIdx = (state.quoteIdx + 1) % QUOTES.length; state.quoteOn = true; }
        else if (act === 'reset') { setDefaults(); return; }
        else return;
        applyPreview();
        syncUI();
      });

      rangeEl.addEventListener('input', function () {
        state.live = false;
        state.minutes = Number(rangeEl.value);
        applyPreview();
        syncUI();
      });
      weatherOnEl.addEventListener('change', function () { state.weatherOn = weatherOnEl.checked; applyPreview(); syncUI(); });
      quoteOnEl.addEventListener('change', function () { state.quoteOn = quoteOnEl.checked; applyPreview(); syncUI(); });
      noteOnEl.addEventListener('change', function () { state.noteOn = noteOnEl.checked; applyPreview(); syncUI(); });
      noteTextIn.addEventListener('input', function () { state.noteText = noteTextIn.value; applyPreview(); });
      noteAuthorIn.addEventListener('input', function () { state.noteAuthor = noteAuthorIn.value; applyPreview(); });

      img.addEventListener('error', function () {
        img.hidden = true;
        fallback.hidden = false;
        fallbackSub.textContent = (PHOTOS[state.photo] || PHOTOS[0]).tag + ' · 仍可预览版式与文字';
      });
      img.addEventListener('load', function () { img.hidden = false; fallback.hidden = true; });

      applyPreview();
      syncUI();
      // live clock: only ticks text while "此刻" is selected; interval is cleaned up on route change.
      timer = setInterval(function () {
        if (disposed) return;
        if (state.live) { updateClockUI(); preview.setAttribute('aria-label', previewLabel()); }
      }, 1000);

      return function cleanup() {
        disposed = true;
        if (timer) { clearInterval(timer); timer = null; }
      };
    }
  });
})();

})();
