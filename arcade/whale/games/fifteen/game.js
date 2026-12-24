/* Fifteen Puzzle (十五数字谜) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'fifteen';
  c.width = 320; c.height = 320;
  const SIZE = 4, CELL = c.width / SIZE;

  let board, moves, gameOver, highScore;

  function init() {
    const nums = Array.from({length: SIZE*SIZE-1}, (_,i) => i+1).concat(0);
    // Shuffle
    do {
      for (let i = nums.length-1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i+1));
        [nums[i], nums[j]] = [nums[j], nums[i]];
      }
    } while (!isSolvable(nums));
    board = Array(SIZE).fill().map((_, r) => Array(SIZE).fill(0).map((_, c2) => nums[r*SIZE+c2]));
    moves = 0;
    gameOver = false;
    highScore = parseInt(localStorage.getItem(GID) || '9999');
    info.textContent = `🔢 十五数字谜 | 步数: 0 | 交换数字块到正确位置`;
    draw();
  }

  function isSolvable(arr) {
    let inv = 0;
    for (let i = 0; i < arr.length; i++) {
      for (let j = i+1; j < arr.length; j++) {
        if (arr[i] !== 0 && arr[j] !== 0 && arr[i] > arr[j]) inv++;
      }
    }
    return inv % 2 === 0;
  }

  function isSolved() {
    let expected = 1;
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (r === SIZE-1 && c2 === SIZE-1) {
        if (board[r][c2] !== 0) return false;
      } else if (board[r][c2] !== expected) return false;
      expected++;
    }
    return true;
  }

  function findEmpty() {
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (board[r][c2] === 0) return {r, c: c2};
    }
  }

  function moveTile(r, c2) {
    if (gameOver) return;
    const empty = findEmpty();
    if (Math.abs(empty.r - r) + Math.abs(empty.c - c2) === 1) {
      board[empty.r][empty.c] = board[r][c2];
      board[r][c2] = 0;
      moves++;
      info.textContent = `🔢 十五数字谜 | 步数: ${moves}`;
      if (isSolved()) {
        gameOver = true;
        if (moves < highScore) { highScore = moves; localStorage.setItem(GID, moves); }
        info.textContent = `🎉 完成! 用了 ${moves} 步 | 最佳: ${highScore} | 空格重开`;
      }
      draw();
    }
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      const val = board[r][c2];
      if (val !== 0) {
        ctx.fillStyle = val === r*SIZE+c2+1 ? '#6bcb77' : '#3a5f95';
        ctx.fillRect(c2*CELL+2, r*CELL+2, CELL-4, CELL-4);
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${CELL*0.4}px Arial`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(val, c2*CELL+CELL/2, r*CELL+CELL/2);
      }
    }
    ctx.fillStyle = '#fff'; ctx.font = '14px Arial';
    ctx.textAlign = 'start';
    ctx.fillText(`步数: ${moves} | 🏆 ${highScore}`, 5, c.height - 5);
  }

  function handleClick(e) {
    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const row = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    if (row >= 0 && row < SIZE && col >= 0 && col < SIZE) moveTile(row, col);
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
