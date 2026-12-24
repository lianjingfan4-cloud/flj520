/* Go Capture (围棋吃子) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'go-capture';
  c.width = 400; c.height = 400;
  const SIZE = 9;
  const CELL = c.width / (SIZE + 1);

  let board, turn, capturedBlack, capturedWhite, gameOver, lastMove, ko;

  function init() {
    board = Array(SIZE).fill().map(() => Array(SIZE).fill(null));
    turn = 'black';
    capturedBlack = 0; capturedWhite = 0;
    gameOver = false; lastMove = null; ko = null;
    info.textContent = '⚪ 围棋吃子 | 黑先 | 点击交点落子 | 空格跳过';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#dcb35c'; ctx.fillRect(0, 0, c.width, c.height);
    const off = CELL;
    for (let i = 0; i < SIZE; i++) {
      ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(off, off + i*CELL); ctx.lineTo(off + (SIZE-1)*CELL, off + i*CELL); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(off + i*CELL, off); ctx.lineTo(off + i*CELL, off + (SIZE-1)*CELL); ctx.stroke();
    }
    for (let p of [[3,3],[3,5],[5,3],[5,5],[4,4]]) {
      ctx.beginPath(); ctx.arc(off+p[1]*CELL, off+p[0]*CELL, 3, 0, Math.PI*2); ctx.fillStyle='#333'; ctx.fill();
    }

    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (board[r][c2] === 'black') {
        ctx.beginPath(); ctx.arc(off+c2*CELL, off+r*CELL, CELL*0.4, 0, Math.PI*2);
        ctx.fillStyle = '#222'; ctx.fill();
        ctx.strokeStyle = '#555'; ctx.lineWidth=1; ctx.stroke();
      } else if (board[r][c2] === 'white') {
        ctx.beginPath(); ctx.arc(off+c2*CELL, off+r*CELL, CELL*0.4, 0, Math.PI*2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = '#ccc'; ctx.lineWidth=1; ctx.stroke();
      }
    }

    if (lastMove) {
      ctx.strokeStyle = turn === 'black' ? '#fff' : '#000';
      ctx.lineWidth = 2;
      ctx.strokeRect(off+lastMove.c*CELL - 5, off+lastMove.r*CELL - 5, 10, 10);
    }

    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.fillText(`●黑: ${capturedWhite}  ○白: ${capturedBlack}`, 10, 20);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle = '#ffd93d'; ctx.font = '24px Arial'; ctx.textAlign = 'center';
      const winner = capturedWhite > capturedBlack ? '黑胜' : capturedBlack > capturedWhite ? '白胜' : '平局';
      ctx.fillText(winner, c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+25);
    }
  }

  function getGroup(r, c2, color) {
    const visited = new Set();
    const group = [];
    const liberties = new Set();
    const stack = [[r, c2]];
    while (stack.length > 0) {
      const [cr, cc] = stack.pop();
      const key = `${cr},${cc}`;
      if (visited.has(key)) continue;
      visited.add(key);
      if (board[cr][cc] === color) {
        group.push([cr, cc]);
        for (let [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0]]) {
          const nr = cr + dr, nc = cc + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
            if (board[nr][nc] === null) liberties.add(`${nr},${nc}`);
            else if (board[nr][nc] === color) stack.push([nr, nc]);
          }
        }
      }
    }
    return {group, libs: liberties.size};
  }

  function placeStone(r, c2) {
    if (board[r][c2] !== null) return false;
    board[r][c2] = turn;
    const opp = turn === 'black' ? 'white' : 'black';
    let captured = 0;

    // Check opponent groups
    for (let [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      const nr = r + dr, nc = c2 + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === opp) {
        const {group: g, libs} = getGroup(nr, nc, opp);
        if (libs === 0) {
          g.forEach(([gr, gc]) => { board[gr][gc] = null; captured++; });
        }
      }
    }

    // Check own group (suicide rule)
    const {libs} = getGroup(r, c2, turn);
    if (libs === 0 && captured === 0) { board[r][c2] = null; return false; }

    // Check KO
    if (captured === 1 && ko && ko.r === r && ko.c === c2) { board[r][c2] = null; return false; }

    if (captured > 1) ko = null;
    else ko = captured === 1 ? {r: r, c: c2} : null;

    if (turn === 'black') capturedWhite += captured;
    else capturedBlack += captured;

    lastMove = {r, c: c2};
    turn = opp;
    return true;
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const off = CELL;
    const px = (e.clientX - rect.left) * (c.width / rect.width) - off;
    const py = (e.clientY - rect.top) * (c.height / rect.height) - off;
    const col = Math.round(px / CELL);
    const row = Math.round(py / CELL);
    if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return;
    if (placeStone(row, col)) draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
