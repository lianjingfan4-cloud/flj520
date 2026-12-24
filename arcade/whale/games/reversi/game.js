/* Reversi (黑白棋) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'reversi';
  c.width = 360; c.height = 360;
  const SIZE = 8, CELL = c.width / SIZE;

  let board, turn, gameOver, validMoves;

  function init() {
    board = Array(SIZE).fill().map(() => Array(SIZE).fill(null));
    board[3][3] = 'white'; board[3][4] = 'black';
    board[4][3] = 'black'; board[4][4] = 'white';
    turn = 'black';
    gameOver = false;
    calculateValidMoves();
    updateInfo();
    draw();
  }

  function calculateValidMoves() {
    validMoves = [];
    const opp = turn === 'black' ? 'white' : 'black';
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (board[r][c2]) continue;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        let cr = r + dr, cc = c2 + dc;
        let foundOpp = false;
        while (cr >= 0 && cr < SIZE && cc >= 0 && cc < SIZE && board[cr][cc] === opp) {
          cr += dr; cc += dc; foundOpp = true;
        }
        if (foundOpp && cr >= 0 && cr < SIZE && cc >= 0 && cc < SIZE && board[cr][cc] === turn) {
          validMoves.push({r, c: c2});
          cr = r - dr; cc = c2 - dc;
        }
      }
    }
    validMoves = [...new Set(validMoves.map(m => JSON.stringify(m)))].map(JSON.parse);
  }

  function flipDiscs(r, c2, color) {
    const opp = color === 'black' ? 'white' : 'black';
    let flipped = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const toFlip = [];
      let cr = r + dr, cc = c2 + dc;
      while (cr >= 0 && cr < SIZE && cc >= 0 && cc < SIZE && board[cr][cc] === opp) {
        toFlip.push({r: cr, c: cc});
        cr += dr; cc += dc;
      }
      if (cr >= 0 && cr < SIZE && cc >= 0 && cc < SIZE && board[cr][cc] === color && toFlip.length > 0) {
        toFlip.forEach(p => { board[p.r][p.c] = color; flipped++; });
      }
    }
    return flipped;
  }

  function updateInfo() {
    let b = 0, w = 0;
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (board[r][c2] === 'black') b++;
      if (board[r][c2] === 'white') w++;
    }
    info.textContent = `${turn === 'black' ? '⬛' : '⬜'} ${turn === 'black' ? '黑棋' : '白棋'} 走 | 黑: ${b} 白: ${w} | 空格重开`;
  }

  function draw() {
    ctx.fillStyle = '#0a3d3d'; ctx.fillRect(0, 0, c.width, c.height);
    // Grid
    ctx.strokeStyle = '#1a5a5a'; ctx.lineWidth = 1;
    for (let i = 0; i <= SIZE; i++) {
      ctx.beginPath(); ctx.moveTo(i*CELL, 0); ctx.lineTo(i*CELL, c.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i*CELL); ctx.lineTo(c.width, i*CELL); ctx.stroke();
    }
    // Pieces
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (board[r][c2]) {
        ctx.beginPath();
        ctx.arc(c2*CELL+CELL/2, r*CELL+CELL/2, CELL*0.4, 0, Math.PI*2);
        ctx.fillStyle = board[r][c2] === 'black' ? '#111' : '#fff';
        ctx.fill();
      }
    }
    // Valid moves
    validMoves.forEach(m => {
      ctx.strokeStyle = '#46e88a'; ctx.lineWidth = 2;
      ctx.strokeRect(m.c*CELL+3, m.r*CELL+3, CELL-6, CELL-6);
    });
    updateInfo();
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const row = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    const valid = validMoves.find(m => m.r === row && m.c === col);
    if (valid) {
      board[row][col] = turn;
      flipDiscs(row, col, turn);
      turn = turn === 'black' ? 'white' : 'black';
      calculateValidMoves();
      // Check game over
      let b = 0, w = 0;
      for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
        if (board[r][c2] === 'black') b++;
        if (board[r][c2] === 'white') w++;
      }
      if (b + w === 64 || validMoves.length === 0) {
        gameOver = true;
        info.textContent = b > w ? `🎉 黑棋获胜! ${b}:${w}` : w > b ? `🎉 白棋获胜! ${w}:${b}` : `🤝 平局! ${b}:${w}`;
        // Check if opponent has moves
        const oldTurn = turn;
        turn = oldTurn === 'black' ? 'white' : 'black';
        calculateValidMoves();
        if (validMoves.length > 0) {
          gameOver = false;
          turn = oldTurn;
          calculateValidMoves();
        }
      }
      draw();
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 450); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
