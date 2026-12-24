/* Pong */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'pong';
  c.width = 600; c.height = 400;
  const PADDLE_W = 10, PADDLE_H = 70, BALL_S = 10;

  let playerY, compY, ballX, ballY, ballDX, ballDY, playerScore, compScore, gameOver, paused, speed, winScore;

  function init() {
    playerY = c.height/2 - PADDLE_H/2;
    compY = c.height/2 - PADDLE_H/2;
    ballX = c.width/2; ballY = c.height/2;
    resetBall();
    playerScore = 0; compScore = 0;
    gameOver = false; paused = true;
    speed = 4; winScore = 5;
    info.textContent = `🏓 乒乓 | 按空格开始 | 方向键/W 控制 | 目标 ${winScore} 分`;
    draw();
  }

  function resetBall() {
    ballX = c.width/2; ballY = c.height/2;
    const angle = (Math.random() * 0.5 + 0.25) * Math.PI;
    const dir = Math.random() > 0.5 ? 1 : -1;
    ballDX = Math.cos(angle) * speed * dir;
    ballDY = Math.sin(angle) * speed * (Math.random() > 0.5 ? 1 : -1);
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    ctx.setLineDash([5,5]);
    ctx.beginPath(); ctx.moveTo(c.width/2, 0); ctx.lineTo(c.width/2, c.height); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#00d4ff'; ctx.fillRect(10, playerY, PADDLE_W, PADDLE_H);
    ctx.fillStyle = '#ff6b6b'; ctx.fillRect(c.width-20, compY, PADDLE_W, PADDLE_H);
    ctx.fillStyle = '#fff'; ctx.fillRect(ballX-BALL_S/2, ballY-BALL_S/2, BALL_S, BALL_S);

    ctx.fillStyle = '#fff'; ctx.font = '36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(playerScore, c.width/4, 50);
    ctx.fillText(compScore, c.width*3/4, 50);
    ctx.textAlign = 'start';

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ffd93d'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center';
      ctx.fillText(playerScore > compScore ? '🎉 你赢了!' : '😵 电脑赢了', c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 25);
      ctx.textAlign = 'start';
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center';
      ctx.fillText('按空格开始', c.width/2, c.height/2);
      ctx.textAlign = 'start';
    }
  }

  let keys = {};
  function keyHandler(e) {
    const k = e.key;
    if (k === ' ' || k === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
      paused = !paused; draw(); return;
    }
    keys[k] = e.type === 'keydown';
  }

  function update() {
    if (gameOver || paused) return;

    // Player
    if (keys['ArrowUp'] || keys['w']) playerY = Math.max(0, playerY - 5);
    if (keys['ArrowDown'] || keys['s']) playerY = Math.min(c.height - PADDLE_H, playerY + 5);

    // Computer AI
    if (ballY > compY + PADDLE_H/2) compY = Math.min(c.height - PADDLE_H, compY + 3.2);
    else compY = Math.max(0, compY - 3.2);

    // Ball
    ballX += ballDX; ballY += ballDY;

    // Top/bottom walls
    if (ballY <= 0 || ballY >= c.height) ballDY = -ballDY;

    // Paddle collision
    if (ballX - BALL_S/2 <= 20 && ballX >= 10 && ballY >= playerY - BALL_S/2 && ballY <= playerY + PADDLE_H + BALL_S/2) {
      ballDX = Math.abs(ballDX);
      const hitPos = (ballY - playerY) / PADDLE_H;
      ballDY += (hitPos - 0.5) * 4;
    }
    if (ballX + BALL_S/2 >= c.width - 20 && ballX <= c.width - 10 && ballY >= compY - BALL_S/2 && ballY <= compY + PADDLE_H + BALL_S/2) {
      ballDX = -Math.abs(ballDX);
      const hitPos = (ballY - compY) / PADDLE_H;
      ballDY += (hitPos - 0.5) * 4;
    }

    // Score
    if (ballX < 0) { compScore++; checkScore(); }
    if (ballX > c.width) { playerScore++; checkScore(); }
  }

  function checkScore() {
    if (playerScore >= winScore || compScore >= winScore) {
      if (playerScore > highScore()) {
        localStorage.setItem(GID, playerScore);
      }
      gameOver = true;
      draw();
    } else {
      resetBall();
      draw();
    }
  }

  function highScore() {
    return parseInt(localStorage.getItem(GID) || '0');
  }

  // Mouse
  c.addEventListener('mousemove', e => {
    const rect = c.getBoundingClientRect();
    playerY = (e.clientY - rect.top) * (c.height / rect.height) - PADDLE_H/2;
    playerY = Math.max(0, Math.min(c.height - PADDLE_H, playerY));
  });

  document.addEventListener('keydown', keyHandler);
  document.addEventListener('keyup', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 640); c.style.width = m+'px'; c.style.height = m*2/3+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
