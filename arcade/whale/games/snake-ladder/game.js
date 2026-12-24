/* Snake & Ladder (蛇梯棋) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'snake-ladder';
  c.width = 300; c.height = 380;

  let playerPos, aiPos, turn, dice, gameOver, score;

  const SNAKES = { 99: 54, 95: 75, 92: 35, 87: 36, 64: 60, 62: 19, 56: 53, 49: 11, 48: 9, 16: 6 };
  const LADDERS = { 2: 23, 8: 29, 22: 41, 28: 84, 30: 32, 44: 95, 58: 77, 70: 89, 79: 81, 88: 96 };

  function init() {
    playerPos = 0; aiPos = 0; turn = 'player';
    dice = 0; gameOver = false; score = 0;
    info.textContent = '🎲 蛇梯棋 | 你和AI轮流掷骰 | 点击掷骰';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);

    // Grid
    const gridW = c.width, gridH = c.width;
    const SZ = gridW / 10;
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1;

    for (let i = 0; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(i*SZ, 0); ctx.lineTo(i*SZ, gridH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i*SZ); ctx.lineTo(gridW, i*SZ); ctx.stroke();
    }

    // Numbers
    ctx.font = '10px Arial'; ctx.fillStyle = '#555';
    for (let i = 1; i <= 100; i++) {
      const cell = getCellPos(i);
      ctx.fillText(i, cell.x*SZ+2, cell.y*SZ+10);
    }

    // Snake/Ladder markers
    ctx.font = '8px Arial';
    for (let [s, e] of Object.entries(SNAKES)) {
      const p1 = getCellPos(parseInt(s));
      const p2 = getCellPos(e);
      ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p1.x*SZ+SZ/2, p1.y*SZ+SZ/2); ctx.lineTo(p2.x*SZ+SZ/2, p2.y*SZ+SZ/2); ctx.stroke();
    }
    for (let [s, e] of Object.entries(LADDERS)) {
      const p1 = getCellPos(parseInt(s));
      const p2 = getCellPos(e);
      ctx.strokeStyle = '#6bcb77'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p1.x*SZ+SZ/2, p1.y*SZ+SZ/2); ctx.lineTo(p2.x*SZ+SZ/2, p2.y*SZ+SZ/2); ctx.stroke();
    }

    // Player positions
    if (playerPos > 0) {
      const p = getCellPos(playerPos);
      ctx.fillStyle = '#00d4ff';
      ctx.beginPath(); ctx.arc(p.x*SZ+SZ/2-6, p.y*SZ+SZ/2-4, 6, 0, Math.PI*2); ctx.fill();
    }
    if (aiPos > 0) {
      const p = getCellPos(aiPos);
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath(); ctx.arc(p.x*SZ+SZ/2+6, p.y*SZ+SZ/2+4, 6, 0, Math.PI*2); ctx.fill();
    }

    // Dice display
    ctx.fillStyle = '#fff'; ctx.font = '18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`🎲 ${dice || '?'}`, c.width/2, gridH + 30);
    ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
    ctx.fillText(`你:${playerPos}  AI:${aiPos}`, c.width/2, gridH + 55);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, gridH);
      ctx.fillStyle = '#ffd93d'; ctx.font = '24px Arial';
      ctx.fillText(playerPos >= 100 ? '🎉 你赢了!' : '🤖 AI赢了', c.width/2, gridH/2);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, gridH/2 + 30);
    }
  }

  function getCellPos(num) {
    const row = 9 - Math.floor((num - 1) / 10);
    const isEven = row % 2 === 0;
    const col = isEven ? 9 - (num - 1) % 10 : (num - 1) % 10;
    return {x: col, y: row};
  }

  function rollDice() {
    if (gameOver) return;
    if (turn !== 'player') return;
    dice = Math.floor(Math.random() * 6) + 1;
    playerPos += dice;
    if (playerPos > 100) playerPos = 100 - (playerPos - 100);
    if (SNAKES[playerPos]) playerPos = SNAKES[playerPos];
    if (LADDERS[playerPos]) playerPos = LADDERS[playerPos];
    if (playerPos >= 100) { playerPos = 100; gameOver = true; info.textContent = '🎉 你赢了!'; draw(); return; }
    turn = 'ai';
    draw();
    setTimeout(aiTurn, 800);
  }

  function aiTurn() {
    if (gameOver) return;
    dice = Math.floor(Math.random() * 6) + 1;
    aiPos += dice;
    if (aiPos > 100) aiPos = 100 - (aiPos - 100);
    if (SNAKES[aiPos]) aiPos = SNAKES[aiPos];
    if (LADDERS[aiPos]) aiPos = LADDERS[aiPos];
    if (aiPos >= 100) { aiPos = 100; gameOver = true; info.textContent = '🤖 AI赢了!'; }
    turn = 'player';
    draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', rollDice);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m+'px'; c.style.height = m*1.27+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
