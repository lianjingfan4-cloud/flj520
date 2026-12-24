/* Sokoban */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'sokoban';
  c.width = 400; c.height = 400;
  const CELL = 40;

  const LEVELS = [
    {
      map: [
        "##########",
        "#        #",
        "#   $    #",
        "#   .    #",
        "#   @    #",
        "#   .    #",
        "#   $    #",
        "#        #",
        "#        #",
        "##########"
      ]
    },
    {
      map: [
        "########",
        "#  .   #",
        "#  $   #",
        "#  .   #",
        "#  $   #",
        "#  @   #",
        "#      #",
        "########"
      ]
    },
    {
      map: [
        "  ######",
        "  #   .#",
        "  # $ # ",
        "  # #$ #",
        "  # @ .#",
        "  #  ###",
        "  #  #  ",
        "#### ## ",
        "#   $   ",
        "#   .   ",
        "#      #",
        "########"
      ]
    },
    {
      map: [
        "######",
        "#    #",
        "# $  #",
        "# .@ #",
        "#  $ #",
        "# .  #",
        "#    #",
        "######"
      ]
    },
    {
      map: [
        "  ######",
        "  #    #",
        "### $  #",
        "# . .$ #",
        "# $ @  #",
        "###    #",
        "  ######"
      ]
    }
  ];

  let currentLevel, grid, playerX, playerY, targets, boxes, rows, cols, moves, gameOver, won;

  function loadLevel(idx) {
    currentLevel = idx;
    const lvl = LEVELS[idx];
    const mapArr = lvl.map;
    rows = mapArr.length;
    cols = Math.max(...mapArr.map(r => r.length));
    grid = Array(rows).fill().map(() => Array(cols).fill(' '));
    targets = [];
    boxes = [];
    moves = 0; gameOver = false; won = false;

    for (let r = 0; r < rows; r++) {
      for (let c2 = 0; c2 < mapArr[r].length; c2++) {
        const ch = mapArr[r][c2];
        if (ch === '#') grid[r][c2] = '#';
        else if (ch === '.') { grid[r][c2] = '.'; targets.push({r,c: c2}); }
        else if (ch === '$') { grid[r][c2] = ' '; boxes.push({r,c: c2}); }
        else if (ch === '@') { grid[r][c2] = ' '; playerX = c2; playerY = r; }
        else if (ch === '+') { grid[r][c2] = '.'; targets.push({r,c: c2}); playerX = c2; playerY = r; }
        else grid[r][c2] = ' ';
      }
    }
    info.textContent = `📦 推箱子 第${idx+1}关 | 步数: 0 | 按空格重新开始`;
    draw();
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) {
      const x = c2 * CELL, y = r * CELL;
      if (grid[r][c2] === '#') { ctx.fillStyle = '#4a4a6a'; ctx.fillRect(x, y, CELL, CELL); }
      else { ctx.fillStyle = '#2a2a3e'; ctx.fillRect(x, y, CELL, CELL); }
      ctx.strokeStyle = '#3a3a5e'; ctx.strokeRect(x, y, CELL, CELL);
    }
    // Targets
    for (let t of targets) {
      ctx.fillStyle = '#ffd93d44'; ctx.fillRect(t.c*CELL, t.r*CELL, CELL, CELL);
      ctx.fillStyle = '#ffd93d'; ctx.font = '20px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⭐', t.c*CELL+CELL/2, t.r*CELL+CELL/2);
    }
    // Boxes
    for (let b of boxes) {
      const onTarget = targets.some(t => t.r === b.r && t.c === b.c);
      ctx.fillStyle = onTarget ? '#6bcb77' : '#8B4513';
      ctx.fillRect(b.c*CELL+3, b.r*CELL+3, CELL-6, CELL-6);
      ctx.strokeStyle = '#5a3520'; ctx.lineWidth = 2;
      ctx.strokeRect(b.c*CELL+3, b.r*CELL+3, CELL-6, CELL-6);
    }
    // Player
    ctx.fillStyle = '#00d4ff';
    ctx.fillRect(playerX*CELL+5, playerY*CELL+5, CELL-10, CELL-10);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(playerX*CELL+CELL/2-4, playerY*CELL+CELL/2-4, 3, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(playerX*CELL+CELL/2+4, playerY*CELL+CELL/2-4, 3, 0, Math.PI*2); ctx.fill();

    if (won) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#6bcb77'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('🎉 过关！', c.width/2, c.height/2 - 20);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格下一关', c.width/2, c.height/2 + 15);
      ctx.textAlign = 'start';
    }
  }

  function checkWin() {
    for (let b of boxes) {
      if (!targets.some(t => t.r === b.r && t.c === b.c)) return false;
    }
    return true;
  }

  function movePlayer(dx, dy) {
    if (gameOver || won) return;
    const nx = playerX + dx, ny = playerY + dy;
    if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || grid[ny][nx] === '#') return;
    const boxHere = boxes.findIndex(b => b.r === ny && b.c === nx);
    if (boxHere !== -1) {
      const bx = nx + dx, by = ny + dy;
      if (bx < 0 || bx >= cols || by < 0 || by >= rows || grid[by][bx] === '#') return;
      if (boxes.some(b => b.r === by && b.c === bx)) return;
      boxes[boxHere].r = by; boxes[boxHere].c = bx;
    }
    playerX = nx; playerY = ny; moves++;
    info.textContent = `📦 推箱子 第${currentLevel+1}关 | 步数: ${moves}`;
    if (checkWin()) { won = true; draw(); return; }
    draw();
  }

  function keyHandler(e) {
    const k = e.key;
    if (k === ' ' || k === 'Space') {
      e.preventDefault();
      if (won) {
        if (currentLevel < LEVELS.length - 1) { loadLevel(currentLevel + 1); }
        else { info.textContent = '🎉 所有关卡完成！'; init(); }
        return;
      }
      loadLevel(currentLevel);
      return;
    }
    if (k.startsWith('Arrow')) {
      e.preventDefault();
      if (k === 'ArrowUp') movePlayer(0, -1);
      else if (k === 'ArrowDown') movePlayer(0, 1);
      else if (k === 'ArrowLeft') movePlayer(-1, 0);
      else if (k === 'ArrowRight') movePlayer(1, 0);
    }
  }

  // Touch
  let tsx, tsy;
  c.addEventListener('touchstart', e => { const t = e.touches[0]; tsx = t.clientX; tsy = t.clientY; });
  c.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    const dx = t.clientX - tsx, dy = t.clientY - tsy;
    if (Math.abs(dx) > Math.abs(dy)) movePlayer(dx > 0 ? 1 : -1, 0);
    else movePlayer(0, dy > 0 ? 1 : -1);
  });

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 480); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();

  function init() { loadLevel(0); }
  init();
})();
