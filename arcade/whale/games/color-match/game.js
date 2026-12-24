/* Color Match (颜色匹配) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'color-match';
  c.width = 300; c.height = 350;

  let colors, targetColor, score, highScore, timeLeft, gameOver, running;

  const ALL_COLORS = ['#ff6b6b','#ff9f43','#ffd93d','#6bcb77','#54a0ff','#9b59b6','#ff9ff3','#00d4ff'];
  const COLOR_NAMES = ['红色','橙色','黄色','绿色','蓝色','紫色','粉色','青色'];

  function init() {
    running = false; gameOver = false;
    score = 0; timeLeft = 30;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    info.textContent = '🎨 颜色匹配 | 点击正确的颜色文字 | 空格开始';
    draw();
  }

  function newRound() {
    if (gameOver || !running) return;
    const textColor = Math.floor(Math.random() * ALL_COLORS.length);
    const meaningColor = Math.floor(Math.random() * ALL_COLORS.length);
    const correctColor = Math.floor(Math.random() * 4);
    
    // Display 4 color buttons as text
    const btns = document.getElementById('color-btns');
    if (!btns) {
      const d = document.createElement('div');
      d.id = 'color-btns';
      d.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;max-width:300px;margin-left:auto;margin-right:auto;';
      c.parentElement.appendChild(d);
      btns = d;
    }
    
    const options = [0,1,2,3].map(i => (textColor + i) % ALL_COLORS.length);
    const targetIdx = options[correctColor];
    targetColor = targetIdx;

    btns.innerHTML = '';
    options.forEach((optIdx, i) => {
      const btn = document.createElement('button');
      btn.textContent = COLOR_NAMES[optIdx];
      btn.style.cssText = `padding:20px;font-size:18px;font-weight:bold;border-radius:10px;border:2px solid #333;cursor:pointer;background:${ALL_COLORS[optIdx]};color:${ALL_COLORS[textColor]};`;
      btn.onclick = function() {
        if (gameOver || !running) return;
        if (optIdx === targetColor) {
          score++;
          if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
          newRound();
        } else {
          gameOver = true;
          info.textContent = `❌ 错误! 得分: ${score}`;
          draw();
        }
      };
      btns.appendChild(btn);
    });
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#fff'; ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    if (running && !gameOver) {
      ctx.fillText(COLOR_NAMES[targetColor] || '?', c.width/2, 80);
    }
    ctx.font = '16px Arial';
    ctx.fillText(`分数: ${score} | 最高: ${highScore}`, c.width/2, 130);
    ctx.fillText(`⏱ ${timeLeft}s`, c.width/2, 170);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 24px Arial';
      ctx.fillText('⏰ 结束!', c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 30);
    }
  }

  function startGame() {
    running = true; gameOver = false;
    score = 0; timeLeft = 30;
    if (window.colorTimer) clearInterval(window.colorTimer);
    window.colorTimer = setInterval(() => {
      if (gameOver) { clearInterval(window.colorTimer); return; }
      timeLeft--;
      if (timeLeft <= 0) {
        gameOver = true;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        clearInterval(window.colorTimer);
        info.textContent = `⏰ 时间到! 得分: ${score}`;
      }
      draw();
    }, 1000);
    newRound();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      if (gameOver) { const old = document.getElementById('color-btns'); if(old) old.remove(); init(); return; }
      if (!running) startGame();
    }
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m+'px'; c.style.height = m*1.17+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
