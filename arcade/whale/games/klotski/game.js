/* Klotski (Huarong Pass) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'klotski';
  c.width = 320; c.height = 400;
  const COLS = 4, ROWS = 5, CELL = c.width / COLS;

  // Block types: {name, w, h, color, emoji}
  const BLOCK_TYPES = [
    {name: '曹操', w: 2, h: 2, color: '#ff6b6b', emoji: '👑'},
    {name: '张飞', w: 1, h: 2, color: '#54a0ff', emoji: '⚔️'},
    {name: '赵云', w: 1, h: 2, color: '#6bcb77', emoji: '⚔️'},
    {name: '马超', w: 1, h: 2, color: '#ff9f43', emoji: '⚔️'},
    {name: '关羽', w: 2, h: 1, color: '#ffd93d', emoji: '🚩'},
    {name: '兵1', w: 1, h: 1, color: '#aaa', emoji: '🪖'},
    {name: '兵2', w: 1, h: 1, color: '#aaa', emoji: '🪖'},
    {name: '兵3', w: 1, h: 1, color: '#aaa', emoji: '🪖'},
    {name: '兵4', w: 1, h: 1, color: '#aaa', emoji: '🪖'},
  ];

  let blocks = [];
  let grid = Array(ROWS).fill().map(() => Array(COLS).fill(null));
  let moves = 0;
  let gameOver = false;

  const LEVELS = [
    // Classic Hengdao Limar
    [
      {type: 0, x: 1, y: 0}, // Cao Cao 2x2 center top
      {type: 1, x: 0, y: 0}, // Zhang Fei 1x2 left
      {type: 2, x: 3, y: 0}, // Zhao Yun 1x2 right
      {type: 3, x: 0, y: 2}, // Ma Chao 1x2
      {type: 4, x: 1, y: 2}, // Guan Yu 2x1
      {type: 5, x: 3, y: 2}, // Bing1
      {type: 6, x: 1, y: 3}, // Bing2
      {type: 7, x: 2, y: 3}, // Bing3
      {type: 8, x: 1, y: 4}, // Bing4
    ]
  ];

  function init() {
    moves = 0; gameOver = false;
    buildGrid();
    info.textContent = `🏯 华容道 | 将👑移到出口 | 步数: 0 | 点击兵，再点目标`;
    draw();
  }

  function buildGrid() {
    grid = Array(ROWS).fill().map(() => Array(COLS).fill(null));
    blocks = [];
    // Use first level
    const layout = LEVELS[0];
    layout.forEach((l, idx) => {
      const bt = BLOCK_TYPES[l.type];
      const block = {
        id: idx,
        typeIdx: l.type,
        x: l.x, y: l.y,
        w: bt.w, h: bt.h,
        color: bt.color, emoji: bt.emoji,
        name: bt.name
      };
      blocks.push(block);
      for (let r = block.y; r < block.y + block.h; r++)
        for (let c2 = block.x; c2 < block.x + block.w; c2++)
          grid[r][c2] = block.id;
    });
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, c.width, c.height);

    // Exit
    ctx.fillStyle = '#ff6b6b44';
    ctx.fillRect(CELL, c.height - 10, CELL*2, 10);
    ctx.fillStyle = '#ff6b6b'; ctx.font = '10px Arial'; ctx.textAlign = 'center';
    ctx.fillText('出口', c.width/2, c.height - 2);

    blocks.forEach(b => {
      const x = b.x * CELL, y = b.y * CELL;
      ctx.fillStyle = b.color;
      ctx.fillRect(x+2, y+2, b.w*CELL-4, b.h*CELL-4);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1;
      ctx.strokeRect(x+2, y+2, b.w*CELL-4, b.h*CELL-4);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cx = x + b.w*CELL/2, cy = y + b.h*CELL/2;
      ctx.fillText(b.emoji, cx, cy-8);
      ctx.font = '10px Arial';
      ctx.fillText(b.name, cx, cy+10);
    });

    ctx.fillStyle = '#fff'; ctx.font = '14px Arial'; ctx.textAlign = 'center';
    ctx.fillText(`步数: ${moves}`, c.width/2, 15);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#6bcb77'; ctx.font = 'bold 28px Arial';
      ctx.fillText('🎉 逃脱成功!', c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 25);
    }
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const y = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;

    const bid = grid[y][x];
    if (bid === null) return;
    
    const clickedBlock = blocks.find(b => b.id === bid);
    if (!clickedBlock) return;

    // Try to find blank area adjacent
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
    for (let [dx, dy] of dirs) {
      const nx = clickedBlock.x + dx, ny = clickedBlock.y + dy;
      if (nx < 0 || nx + clickedBlock.w > COLS || ny < 0 || ny + clickedBlock.h > ROWS) continue;
      let canMove = true;
      for (let r = 0; r < clickedBlock.h && canMove; r++)
        for (let c2 = 0; c2 < clickedBlock.w && canMove; c2++) {
          const cell = grid[ny + r][nx + c2];
          if (cell !== null && cell !== bid) canMove = false;
        }
      if (canMove) {
        // Clear old
        for (let r = clickedBlock.y; r < clickedBlock.y + clickedBlock.h; r++)
          for (let c2 = clickedBlock.x; c2 < clickedBlock.x + clickedBlock.w; c2++)
            grid[r][c2] = null;
        clickedBlock.x = nx; clickedBlock.y = ny;
        for (let r = clickedBlock.y; r < clickedBlock.y + clickedBlock.h; r++)
          for (let c2 = clickedBlock.x; c2 < clickedBlock.x + clickedBlock.w; c2++)
            grid[r][c2] = bid;
        moves++;

        // Check win: block 0 (Cao Cao) at position (1,3)
        const caocao = blocks[0];
        if (caocao.x === 1 && caocao.y === 3) {
          gameOver = true;
          const best = parseInt(localStorage.getItem(GID) || '999');
          if (moves < best) localStorage.setItem(GID, moves);
          info.textContent = `🎉 逃脱成功! 用了 ${moves} 步!`;
        } else {
          info.textContent = `🏯 华容道 | 步数: ${moves}`;
        }
        draw();
        return;
      }
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m+'px'; c.style.height = m*1.25+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
