// Capture a short cinematic tour of the digital twin for the MP4 deliverable.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const OUT = path.resolve(__dirname, '..', 'video', 'frames');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3200);

  let n = 0;
  async function snap() {
    const file = path.join(OUT, `frame_${String(n).padStart(4, '0')}.png`);
    await page.screenshot({ path: file });
    n++;
  }
  async function hold(frames, delay = 80) {
    for (let i = 0; i < frames; i++) {
      await page.waitForTimeout(delay);
      await snap();
    }
  }

  // 1. Hero orbit around the ship.
  for (let i = 0; i < 120; i++) {
    const a = -0.85 + (i / 119) * 1.7;
    await page.evaluate(({ a }) => {
      const app = window.app;
      const r = 1760;
      app.camera.position.set(40 + Math.cos(a) * r, 430 + Math.sin(a * 2) * 30, 1120 + Math.sin(a) * r);
      app.controls.target.set(40, 10, 0);
      app.controls.update();
    }, { a });
    await page.waitForTimeout(60);
    await snap();
  }

  // 2. Cutaway.
  await page.click('#toggle-cutaway');
  await hold(34, 90);
  await page.evaluate(() => {
    const app = window.app;
    app.camera.position.set(900, 520, 1100);
    app.controls.target.set(-80, 0, 0);
    app.controls.update();
  });
  await hold(26, 90);

  // 3. Exploded view.
  await page.evaluate(() => {
    const e = document.getElementById('explode');
    e.value = 90;
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await hold(34, 100);
  await page.evaluate(() => {
    const e = document.getElementById('explode');
    e.value = 0;
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('#toggle-cutaway');

  // 4. Mars mission map.
  await page.click('[data-mode="map"]');
  await page.waitForTimeout(400);
  await page.click('[data-warp="2592000"]');
  await page.click('#play-btn');
  await hold(80, 90);

  // 5. Alpha Centauri with the conceptual torch.
  await page.selectOption('#destination', 'AlphaCentauri');
  await page.selectOption('#propulsion', 'torch');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    window.app.state.timeWarp = 315576000 * 20; // 20 years per second
  });
  await page.click('#play-btn');
  await hold(70, 90);

  // 6. End card.
  await page.evaluate(() => {
    document.querySelectorAll('.topbar, #left-panel, #right-panel, #timeline, #labels, .viewport-top, .viewport-bottom, #map-hud, .reticle').forEach((e) => e.style.display = 'none');
    const d = document.createElement('div');
    d.id = 'endcard';
    d.innerHTML = `
      <div class="ec-kicker">XIHE-CLASS · DIGITAL TWIN</div>
      <div class="ec-title">歼星舰的加工制造方法</div>
      <div class="ec-sub">从星际向往到巨舰工程的 66 个模块</div>
      <div class="ec-line"></div>
      <div class="ec-quote">我们造的不是一艘船，而是一个能造船的文明。</div>
      <div class="ec-meta">概念工程 · 三维模型 · 交互仿真 · 2026</div>
    `;
    const s = d.style;
    s.position = 'fixed'; s.inset = '0'; s.zIndex = '9999';
    s.display = 'grid'; s.placeContent = 'center'; s.justifyItems = 'center';
    s.background = 'radial-gradient(900px 500px at 50% 30%, #0b2433 0%, #03060c 70%)';
    s.color = '#dbe8f2'; s.fontFamily = '"Microsoft YaHei", sans-serif'; s.textAlign = 'center';
    d.querySelector('.ec-kicker').style.cssText = 'font-size:11px;letter-spacing:0.35em;color:#4fd1e0;margin-bottom:18px';
    d.querySelector('.ec-title').style.cssText = 'font-size:46px;font-weight:700;letter-spacing:0.08em;color:#f0f6fc';
    d.querySelector('.ec-sub').style.cssText = 'font-size:16px;color:#9fb6c8;margin-top:14px;letter-spacing:0.12em';
    d.querySelector('.ec-line').style.cssText = 'width:360px;height:1px;background:#c9a15a;margin:30px 0 24px;opacity:0.8';
    d.querySelector('.ec-quote').style.cssText = 'font-size:18px;color:#e8d5ad;letter-spacing:0.06em';
    d.querySelector('.ec-meta').style.cssText = 'font-size:10px;color:#6f8798;margin-top:26px;letter-spacing:0.18em';
    document.body.appendChild(d);
  });
  await hold(60, 100);

  console.log(`captured ${n} frames`);
  await browser.close();
})();


