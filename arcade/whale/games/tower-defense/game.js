/* Tower Defense (塔防) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'tower-defense';
  c.width = 400; c.height = 300;

  let path, towers, enemies, money, hp, wave, score, gameOver, paused;

  function init() {
    path = [
      {x: 0, y: 150}, {x: 100, y: 150}, {x: 100, y: 60},
      {x: 200, y: 60}, {x: 200, y: 240}, {x: 300, y: 240},
      {x: 300, y: 100}, {x: 400, y: 100}
    ];
    towers = [];
    enemies = [];
    money = 200; hp = 10; wave = 0; score = 0;
    gameOver = false; paused = false;
    info.textContent = '🏰 塔防 | 点击空白建塔 | 敌人沿路进攻 | 空格开始';
    draw();
    createButtons();
  }

  function createButtons() {
    const old = document.getElementById('td-btns');
    if (old) old.remove();
    const div = document.createElement('div');
    div.id = 'td-btns';
    div.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-top:8px;';
    const btn = document.createElement('button');
    btn.textContent = '🏗 建塔 (100💰)';
    btn.style.cssText = 'padding:8px 16px;border-radius:8px;background:#2a5a2a;color:#fff;border:1px solid #6bcb77;cursor:pointer;';
    btn.onclick = function() {
      building = true;
      info.textContent = '🏰 点击地图中的空地建塔';
    };
    div.appendChild(btn);
    const startBtn = document.createElement('button');
    startBtn.textContent = '⚔️ 下一波';
    startBtn.style.cssText = 'padding:8px 16px;border-radius:8px;background:#5a2a5a;color:#fff;border:1px solid #9b59b6;cursor:pointer;';
    startBtn.onclick = function() {
      startWave();
    };
    div.appendChild(startBtn);
    c.parentElement.appendChild(div);
  }

  let building = false;

  function startWave() {
    wave++;
    const total = 5 + wave * 2;
    let released = 0;
    const interval = setInterval(() => {
      if (released < total) {
        enemies.push({
          x: 0, y: 150,
          hp: 10 + wave * 2,
          maxHp: 10 + wave * 2,
          speed: 1.5,
          pathIdx: 0,
          alive: true
        });
        released++;
      } else clearInterval(interval);
    }, 600);
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    // Path
    ctx.strokeStyle = '#8B4513'; ctx.lineWidth = 24;
    ctx.beginPath();
    path.forEach((p, i) => { if (i===0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    ctx.strokeStyle = '#a0522d'; ctx.lineWidth = 2;
    ctx.beginPath();
    path.forEach((p, i) => { if (i===0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();

    // Towers
    towers.forEach(t => {
      ctx.fillStyle = '#5b5bff';
      ctx.fillRect(t.x-8, t.y-8, 16, 16);
      ctx.fillStyle = '#aaa';
      ctx.font = '14px Arial'; ctx.textAlign = 'center';
      ctx.fillText('🗼', t.x, t.y+4);
    });

    // Enemies
    enemies.forEach(e => {
      if (!e.alive) return;
      ctx.fillStyle = e.hp < 5 ? '#ff6b6b' : '#ff4444';
      ctx.beginPath(); ctx.arc(e.x, e.y, 8, 0, Math.PI*2); ctx.fill();
      // HP bar
      ctx.fillStyle = '#4caf50';
      ctx.fillRect(e.x-10, e.y-14, 20 * (e.hp/e.maxHp), 4);
    });

    ctx.fillStyle = '#fff'; ctx.font = '14px monospace';
    ctx.fillText(`💰${money} ❤${hp} 波${wave} 🏆${score}`, 10, 20);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('💀 游戏结束', c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+25);
    }
  }

  function update() {
    if (gameOver || paused) return;
    enemies.forEach(e => {
      if (!e.alive) return;
      if (e.pathIdx < path.length - 1) {
        const target = path[e.pathIdx + 1];
        const dx = target.x - e.x, dy = target.y - e.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 2) { e.pathIdx++; }
        else {
          e.x += (dx/dist) * e.speed;
          e.y += (dy/dist) * e.speed;
        }
      } else {
        hp--;
        e.alive = false;
        if (hp <= 0) {
          gameOver = true;
          info.textContent = `💀 游戏结束! 分数: ${score}`;
        }
      }
    });

    // Tower shooting
    towers.forEach(t => {
      enemies.forEach(e => {
        if (!e.alive) return;
        const dist = Math.sqrt((t.x-e.x)**2 + (t.y-e.y)**2);
        if (dist < 60 && Math.random() < 0.03) {
          e.hp -= 5;
          if (e.hp <= 0) {
            e.alive = false;
            money += 20;
            score += 10;
          }
        }
      });
    });

    enemies = enemies.filter(e => e.alive || e.pathIdx < path.length);
    draw();
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);
    const y = (e.clientY - rect.top) * (c.height / rect.height);
    if (building && money >= 100) {
      towers.push({x, y, range: 60, dmg: 5});
      money -= 100;
      building = false;
      info.textContent = `🏰 塔已建! 💰${money}`;
      draw();
    }
  }

  document.addEventListener('keydown', function(e) { if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); } });
  c.addEventListener('click', handleClick);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m*0.75+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 50);
})();
