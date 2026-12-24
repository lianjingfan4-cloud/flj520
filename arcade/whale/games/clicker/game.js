/* Clicker (放置点击) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'clicker';
  c.width = 400; c.height = 350;

  let coins, clickPower, autoPower, level, highScore;

  function init() {
    coins = 0;
    clickPower = 1;
    autoPower = 0;
    level = 1;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    info.textContent = '👆 放置点击 | 点击中间赚币 | 购买升级';
    draw();
    createBuyButtons();
  }

  function createBuyButtons() {
    const cont = document.createElement('div');
    cont.id = 'click-btns';
    cont.style.cssText = 'display:flex;gap:10px;justify-content:center;margin-top:10px;';
    const upgrades = [
      {name: '🖱️ 点击+1', cost: 10, effect: () => clickPower++ },
      {name: '🤖 自动+1', cost: 50, effect: () => autoPower++ },
      {name: '⚡ 双倍', cost: 200, effect: () => clickPower *= 2 },
      {name: '🏭 工厂+5', cost: 500, effect: () => autoPower += 5 },
    ];
    upgrades.forEach(u => {
      const btn = document.createElement('button');
      btn.textContent = u.name + ` [${u.cost}🪙]`;
      btn.style.cssText = 'padding:8px 14px;font-size:13px;border-radius:8px;background:#2a2a4e;color:#fff;border:1px solid #ffd93d;cursor:pointer;';
      btn.onclick = function() {
        if (coins >= u.cost) {
          coins -= u.cost;
          u.effect();
          u.cost = Math.floor(u.cost * 1.5);
          btn.textContent = u.name + ` [${u.cost}🪙]`;
          level++;
          if (level > highScore) { highScore = level; localStorage.setItem(GID, highScore); }
          draw();
        }
      };
      cont.appendChild(btn);
    });
    const old = document.getElementById('click-btns');
    if (old) old.remove();
    c.parentElement.appendChild(cont);
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffd93d';
    ctx.font = 'bold 48px Arial'; ctx.textAlign = 'center';
    ctx.fillText('🪙', c.width/2, 120);
    ctx.fillStyle = '#fff';
    ctx.font = '36px Arial';
    ctx.fillText(`${Math.floor(coins)}`, c.width/2, 180);
    ctx.font = '16px Arial';
    ctx.fillText(`点击: +${clickPower} | 自动: +${autoPower}/s | 等级: ${level}`, c.width/2, 220);
    ctx.fillText(`🏆 ${highScore}`, c.width/2, 250);
    ctx.font = '14px Arial'; ctx.fillStyle = '#aaa';
    ctx.fillText('点击 🪙 赚币 | 购买升级 | 空格重置', c.width/2, 290);
  }

  function handleClick(e) {
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);
    const y = (e.clientY - rect.top) * (c.height / rect.height);
    if (x > c.width/2 - 60 && x < c.width/2 + 60 && y > 60 && y < 180) {
      coins += clickPower;
      draw();
    }
  }

  let autoLoop;
  function autoUpdate() {
    if (autoPower > 0) {
      coins += autoPower / 10;
      if (level > highScore) { highScore = level; localStorage.setItem(GID, highScore); }
      draw();
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m*0.875+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  autoLoop = setInterval(autoUpdate, 100);
})();
