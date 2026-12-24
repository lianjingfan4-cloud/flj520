/* Mancala (播棋) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'mancala';
  c.width = 560; c.height = 300;

  // 6 pits each side + store left/right
  let board, turn, gameOver, lastSow;

  function init() {
    board = {
      player: [4,4,4,4,4,4],
      ai: [4,4,4,4,4,4],
      playerStore: 0,
      aiStore: 0
    };
    turn = 'player';
    gameOver = false;
    lastSow = null;
    info.textContent = '🪨 播棋 | 点击你的坑位播种 | 空格重开';
    draw();
  }

  function sow(index) {
    if (gameOver || turn !== 'player') return;
    let seeds = board.player[index];
    if (seeds === 0) return;
    board.player[index] = 0;
    let pos = {side: 'player', idx: index};
    while (seeds > 0) {
      if (pos.side === 'player') {
        pos.idx--;
        if (pos.idx < 0) {
          board.playerStore++;
          seeds--;
          if (seeds === 0) { lastSow = 'store'; break; }
          pos = {side: 'ai', idx: 6};
          continue;
        }
      } else {
        pos.idx--;
        if (pos.idx < 0) {
          pos = {side: 'player', idx: 7};
          continue;
        }
      }
      if (pos.side === 'ai' && pos.idx >= 0 && pos.idx < 6) {
        board.ai[pos.idx]++;
        seeds--;
        if (seeds === 0) { lastSow = {side: 'ai', idx: pos.idx}; }
      } else if (pos.side === 'player' && pos.idx >= 0 && pos.idx < 6) {
        board.player[pos.idx]++;
        seeds--;
        if (seeds === 0) { lastSow = {side: 'player', idx: pos.idx}; }
      }
    }

    // Capture: last seed on empty pit of player side and opposite has seeds
    if (lastSow && lastSow.side === 'player' && board.player[lastSow.idx] === 1) {
      const opp = 5 - lastSow.idx;
      if (board.ai[opp] > 0) {
        board.playerStore += board.ai[opp] + 1;
        board.ai[opp] = 0;
        board.player[lastSow.idx] = 0;
      }
    }

    // Check game over
    if (board.player.every(x => x === 0) || board.ai.every(x => x === 0)) {
      const playerTotal = board.playerStore + board.player.reduce((a,b)=>a+b,0);
      const aiTotal = board.aiStore + board.ai.reduce((a,b)=>a+b,0);
      board.playerStore = playerTotal;
      board.aiStore = aiTotal;
      board.player = [0,0,0,0,0,0];
      board.ai = [0,0,0,0,0,0];
      gameOver = true;
      info.textContent = playerTotal > aiTotal ? '🎉 你赢了!' : aiTotal > playerTotal ? '🤖 AI赢了!' : '🤝 平局';
    }

    draw();
  }

  function draw() {
    ctx.fillStyle = '#8B6914'; ctx.fillRect(0, 0, c.width, c.height);
    
    // Draw pits
    const pitW = 60, pitH = 60;
    const startX = 90, startY = 90;
    
    // AI pits (top)
    for (let i = 0; i < 6; i++) {
      const x = startX + i * (pitW + 5);
      ctx.fillStyle = '#6B4E2E';
      ctx.beginPath(); ctx.arc(x + pitW/2, startY - 40, pitW/2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '18px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(board.ai[i] || '0', x + pitW/2, startY - 40);
    }

    // Player pits
    for (let i = 0; i < 6; i++) {
      const x = startX + i * (pitW + 5);
      ctx.fillStyle = '#4E2E6B';
      ctx.beginPath(); ctx.arc(x + pitW/2, startY + 40, pitW/2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(board.player[i] || '0', x + pitW/2, startY + 40);
    }

    // Stores
    ctx.fillStyle = '#3E42...';
    ctx.fillStyle = '#6B3E2E';
    ctx.fillRect(20, 120, 50, 100); 
    ctx.fillStyle = '#fff';
    ctx.fillText('🪨', 45, 160);
    ctx.fillText(board.playerStore, 45, 180);
    ctx.fillStyle = '#3E2E6B';
    ctx.fillRect(c.width-70, 120, 50, 100);
    ctx.fillStyle = '#fff';
    ctx.fillText('🪨', c.width-45, 160);
    ctx.fillText(board.aiStore, c.width-45, 180);
  }

  function handleClick(e) {
    if (gameOver || turn !== 'player') return;
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);
    const y = (e.clientY - rect.top) * (c.height / rect.height);
    if (y > rect.top + 200 && y < rect.bottom) {
      const idx = Math.floor((x - 90) / 65);
      if (idx >= 0 && idx < 6) sow(idx);
    }
  }

  document.addEventListener('keydown', function(e) { if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); } });
  function resize() { const m = Math.min(window.innerWidth - 20, 640); c.style.width = m+'px'; c.style.height = m*0.536+'px'; }
  window.addEventListener('resize', resize); resize();
  c.addEventListener('click', handleClick);
  init();
})();
