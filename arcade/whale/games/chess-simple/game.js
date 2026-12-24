/* Simple Chess */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'chess-simple';
  c.width = 400; c.height = 400;
  const CELL = c.width / 8;

  let board, selected, turn, gameOver, moves;
  const PIECES = {
    wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
    bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟'
  };

  function init() {
    board = Array(8).fill().map(() => Array(8).fill(null));
    selected = null;
    turn = 'w';
    gameOver = false;
    moves = 0;

    // Set up pieces
    const setup = ['r','n','b','q','k','b','n','r'];
    for (let i = 0; i < 8; i++) {
      board[0][i] = 'b' + setup[i];
      board[1][i] = 'bp';
      board[6][i] = 'wp';
      board[7][i] = 'w' + setup[i];
    }

    info.textContent = '♟ 象棋 | 白方先行 | 点击棋子选中，再点目标';
    draw();
  }

  function draw() {
    for (let r = 0; r < 8; r++) for (let c2 = 0; c2 < 8; c2++) {
      ctx.fillStyle = (r + c2) % 2 === 0 ? '#f0d9b5' : '#b58863';
      ctx.fillRect(c2*CELL, r*CELL, CELL, CELL);
      if (board[r][c2]) {
        ctx.fillStyle = board[r][c2][0] === 'w' ? '#fff' : '#111';
        ctx.font = `${CELL*0.7}px Arial`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(PIECES[board[r][c2]] || '?', c2*CELL+CELL/2, r*CELL+CELL/2);
      }
    }

    if (selected) {
      ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3;
      ctx.strokeRect(selected.c*CELL, selected.r*CELL, CELL, CELL);
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ffd93d'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('♚ 将杀!', c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 30);
    }
  }

  function getMoves(r, c2) {
    const piece = board[r][c2];
    if (!piece) return [];
    const color = piece[0];
    const type = piece[1];
    const moves2 = [];
    const addMove = (tr, tc) => {
      if (tr < 0 || tr >= 8 || tc < 0 || tc >= 8) return false;
      if (!board[tr][tc] || board[tr][tc][0] !== color) moves2.push({r:tr, c:tc});
      return !board[tr][tc];
    };

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      if (r + dir >= 0 && r + dir < 8 && !board[r+dir][c2]) {
        moves2.push({r:r+dir, c:c2});
        if (r === startRow && !board[r+2*dir][c2]) moves2.push({r:r+2*dir, c:c2});
      }
      for (let dc of [-1, 1]) {
        const nr = r+dir, nc = c2+dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] && board[nr][nc][0] !== color)
          moves2.push({r:nr, c:nc});
      }
    } else if (type === 'n') {
      for (let [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]])
        addMove(r+dr, c2+dc);
    } else if (type === 'b') {
      for (let [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]])
        for (let i = 1; i < 8; i++) if (!addMove(r+dr*i, c2+dc*i)) break;
    } else if (type === 'r') {
      for (let [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]])
        for (let i = 1; i < 8; i++) if (!addMove(r+dr*i, c2+dc*i)) break;
    } else if (type === 'q') {
      for (let [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]])
        for (let i = 1; i < 8; i++) if (!addMove(r+dr*i, c2+dc*i)) break;
    } else if (type === 'k') {
      for (let [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]])
        addMove(r+dr, c2+dc);
    }
    return moves2;
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const row = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    if (row < 0 || row > 7 || col < 0 || col > 7) return;

    if (selected) {
      const valid = selected.moves.some(m => m.r === row && m.c === col);
      if (valid) {
        // Check if capturing king (game over)
        if (board[row][col] && board[row][col][1] === 'k') {
          board[row][col] = board[selected.r][selected.c];
          board[selected.r][selected.c] = null;
          gameOver = true;
          info.textContent = `🎉 ${turn === 'w' ? '白' : '黑'}方胜利!`;
          draw(); return;
        }
        board[row][col] = board[selected.r][selected.c];
        board[selected.r][selected.c] = null;
        // Pawn promotion
        if (board[row][col] && board[row][col][1] === 'p' && (row === 0 || row === 7))
          board[row][col] = board[row][col][0] + 'q';
        turn = turn === 'w' ? 'b' : 'w';
        moves++;
        info.textContent = `♟ 象棋 | ${turn === 'w' ? '白' : '黑'}方走 | 回合: ${moves}`;
      }
      selected = null;
      draw();
      return;
    }

    if (board[row][col] && board[row][col][0] === turn) {
      const m2 = getMoves(row, col);
      if (m2.length > 0) selected = {r: row, c: col, moves: m2};
      draw();
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 480); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
