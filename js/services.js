/* services.js — 站内实时服务的唯一网关地址（由 _services/gateway.py + Tunnelmole 提供）
   2026-12-24 晚：AI 乐曲生成器 + 范连璟的声音（GPT-SoVITS）共用这一个网关。
   如果隧道换了地址，只改这里，然后重跑 version-assets / build-dist。
   页面可在加载本文件之前用 window.SITE_GATEWAY 覆盖（测试用）。 */
(function () {
  'use strict';
  var g = (window.SITE_GATEWAY || 'https://qzfsga-ip-58-247-22-35.tunnelmole.net').replace(/\/+$/, '');
  window.SITE_GATEWAY = g;
  window.SITE_SERVICES = {
    gateway: g,
    music: g,
    voice: g,
    updatedAt: '2026-12-26T10:45:00+08:00'
  };
  window.AI_PIANO_API_BASE = window.AI_PIANO_API_BASE || g;
  window.VOICE_API_BASE = window.VOICE_API_BASE || g;
})();
