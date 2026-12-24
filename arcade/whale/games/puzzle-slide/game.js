/* Puzzle Slide (滑动拼图) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const GID = 'puzzle-slide';
  c.width = 300; c.height = 300;
  const SIZE = 3, CELL = c.width / SIZE;

  let board, moves, gameOver;

  function init() {
    const nums = [1,2,3,4,5,6,7,8,0];
    do { nums.sort(() => Math.random() - 0.5); } while (isSolved(nums));
    board = Array(SIZE).fill().map((_, r) => Array(SIZE).fill(0).map((_, c2) => nums[r*SIZE+c2]));
    moves = 0; gameOver = false;
    const info = document.getElementById('info');
    info.textContent = `🧩 滑动拼图 | 步数: ${moves} | 空格重开`;
    draw();
  }

  function isSolved(arr) {
    for (let i = 0; i < 8; i++) if (arr[i] !== i+1) return false;
    return true;
  }

  function findEmpty() {
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) if (board[r][c2] === 0) return {r, c: c2};
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      const val = board[r][c2];
      if (val !== 0) {
        ctx.fillStyle = '#2a5a8a'; ctx.fillRect(c2*CELL+2, r*CELL+2, CELL-4, CELL-4);
        ctx.fillStyle = '#fff'; ctx.font = `bold ${CELL*0.4}px Arial`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(val, c2*CELL+CELL/2, r*CELL+CELL/2);
      }
    }
  }

  function move(r, c2) {
    const empty = findEmpty();
    if (Math.abs(empty.r - r) + Math.abs(empty.c - c2) === 1) {
      [board[empty.r][empty.c], board[r][c2]] = [board[r][c2], board[empty.r][empty.c]];
      moves++;
      const info = document.getElementById('info');
      info.textContent = `🧩 滑动拼图 | 步数: ${moves} | 空格重开`;
      let done = true;
      for (let r = 0; r < SIZE && done; r++) for (let c2 = 0; c2 < SIZE && done; c2++) {
        if (r === SIZE-1 && c2 === SIZE-1) { if (board[r][c2] !== 0) done = false; }
        else if (board[r][c2] !== r*SIZE+c2+1) done = false;
      }
      if (done) { gameOver = true; info.textContent = `🎉 完成! 用了 ${moves} 步! 空格重开`; }
      draw();
    }
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const row = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    if (row >= 0 && row < SIZE && col >= 0 && col < SIZE) move(row, col);
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', function(e) { if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); } });
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
