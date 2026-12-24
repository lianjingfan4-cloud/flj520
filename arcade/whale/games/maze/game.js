(function() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var info = document.getElementById('info');

  var W = canvas.width = 400;
  var H = canvas.height = 400;

  var STATE = { READY: 'ready', PLAYING: 'playing', OVER: 'over' };
  var state = STATE.READY;

  // Maze generation
  var COLS = 15;
  var ROWS = 15;
  var cellW, cellH;
  var grid = [];
  var walls = [];
  var visited = null;

  var player = { x: 0, y: 0 };
  var finish = { x: 0, y: 0 };
  var path = [];
  var playerTrace = [];

  var timer = 0;
  var timerInterval = null;
  var bestTime = 0;
  var STORAGE_KEY = 'maze_besttime';

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function generateMaze() {
    grid = [];
    for (var r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (var c = 0; c < COLS; c++) {
        grid[r][c] = { top: true, right: true, bottom: true, left: true };
      }
    }

    // DFS from (0, 0)
    var stack = [];
    visited = {};
    function getKey(c) { return c.x + ',' + c.y; }

    var start = { x: 0, y: 0 };
    visited[getKey(start)] = true;
    stack.push(start);

    while (stack.length > 0) {
      var current = stack[stack.length - 1];
      var neighbours = [];
      var dirs = [
        { dx: 0, dy: -1, wall: 'top', opp: 'bottom' },
        { dx: 1, dy: 0, wall: 'right', opp: 'left' },
        { dx: 0, dy: 1, wall: 'bottom', opp: 'top' },
        { dx: -1, dy: 0, wall: 'left', opp: 'right' }
      ];

      for (var i = 0; i < dirs.length; i++) {
        var nc = current.x + dirs[i].dx;
        var nr = current.y + dirs[i].dy;
        if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && !visited[getKey({ x: nc, y: nr })]) {
          neighbours.push({ x: nc, y: nr, d: dirs[i] });
        }
      }

      if (neighbours.length > 0) {
        var next = neighbours[Math.floor(Math.random() * neighbours.length)];
        // Remove walls
        var cell = grid[current.y][current.x];
        var nextCell = grid[next.y][next.x];
        if (next.d.wall === 'top') { cell.top = false; nextCell.bottom = false; }
        else if (next.d.wall === 'right') { cell.right = false; nextCell.left = false; }
        else if (next.d.wall === 'bottom') { cell.bottom = false; nextCell.top = false; }
        else if (next.d.wall === 'left') { cell.left = false; nextCell.right = false; }

        visited[getKey(next)] = true;
        stack.push({ x: next.x, y: next.y });
      } else {
        stack.pop();
      }
    }

    // Player at (0,0), finish at (COLS-1, ROWS-1)
    player = { x: 0, y: 0 };
    finish = { x: COLS - 1, y: ROWS - 1 };
    playerTrace = [{ x: 0, y: 0 }];
    path = [];
    cellW = W / COLS;
    cellH = H / ROWS;
  }

  function reset() {
    generateMaze();
    timer = 0;
    bestTime = parseFloat(localStorage.getItem(STORAGE_KEY) || '999');
    if (isNaN(bestTime) || bestTime === 999) bestTime = 999;
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    updateInfo();
  }

  function updateInfo() {
    var status = 'Ready. Arrow keys to move. Space = start';
    if (state === STATE.PLAYING) status = 'Playing';
    else if (state === STATE.OVER) status = 'Finish!';
    var bt = bestTime < 999 ? bestTime.toFixed(1) + 's' : '--';
    info.innerHTML = '<b>Time:</b> ' + timer.toFixed(1) + 's &nbsp;|&nbsp; <b>Best:</b> ' + bt +
      ' &nbsp;|&nbsp; <b>Steps:</b> ' + playerTrace.length + ' &nbsp;|&nbsp; ' + status;
  }

  function startGame() {
    reset();
    state = STATE.PLAYING;
    timerInterval = setInterval(function() {
      timer += 0.1;
      updateInfo();
    }, 100);
    updateInfo();
  }

  function movePlayer(dx, dy) {
    if (state !== STATE.PLAYING) return;

    var nx = player.x + dx;
    var ny = player.y + dy;
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;

    var cell = grid[player.y][player.x];
    // Can we move there?
    if (dx === 1 && cell.right) return;
    if (dx === -1 && cell.left) return;
    if (dy === 1 && cell.bottom) return;
    if (dy === -1 && cell.top) return;

    player.x = nx;
    player.y = ny;
    playerTrace.push({ x: nx, y: ny });

    // Check finish
    if (player.x === finish.x && player.y === finish.y) {
      state = STATE.OVER;
      if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
      if (timer < bestTime) {
        bestTime = timer;
        localStorage.setItem(STORAGE_KEY, String(bestTime));
      }
      updateInfo();
      info.innerHTML = '<b>Maze Complete!</b> Time: ' + timer.toFixed(1) + 's &nbsp;|&nbsp; <b>Best:</b> ' + bestTime.toFixed(1) + 's &nbsp;|&nbsp; Press SPACE to play again';
    }
    updateInfo();
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);

    cellW = W / COLS;
    cellH = H / ROWS;

    // Draw cells
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var x = c * cellW;
        var y = r * cellH;
        var cell = grid[r][c];

        // Cell background
        ctx.fillStyle = '#16162a';
        ctx.fillRect(x, y, cellW, cellH);

        // Walls
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 3;
        if (cell.top) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cellW, y); ctx.stroke();
        }
        if (cell.right) {
          ctx.beginPath(); ctx.moveTo(x + cellW, y); ctx.lineTo(x + cellW, y + cellH); ctx.stroke();
        }
        if (cell.bottom) {
          ctx.beginPath(); ctx.moveTo(x, y + cellH); ctx.lineTo(x + cellW, y + cellH); ctx.stroke();
        }
        if (cell.left) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + cellH); ctx.stroke();
        }
      }
    }

    // Draw player trace
    ctx.strokeStyle = 'rgba(46, 204, 113, 0.2)';
    ctx.lineWidth = cellW * 0.3;
    ctx.beginPath();
    for (var t = 0; t < playerTrace.length; t++) {
      var p = playerTrace[t];
      var px = (p.x + 0.5) * cellW;
      var py = (p.y + 0.5) * cellH;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Finish (red)
    ctx.fillStyle = '#e74c3c';
    ctx.shadowColor = '#e74c3c';
    ctx.shadowBlur = 10;
    ctx.fillRect(finish.x * cellW + 3, finish.y * cellH + 3, cellW - 6, cellH - 6);
    ctx.shadowBlur = 0;

    // Player (green dot)
    ctx.fillStyle = '#2ecc71';
    ctx.shadowColor = '#2ecc71';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc((player.x + 0.5) * cellW, (player.y + 0.5) * cellH, Math.min(cellW, cellH) * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Overlays
    if (state === STATE.READY) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, H / 2 - 30, W, 60);
      ctx.fillStyle = '#fff';
      ctx.font = '18px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Arrow keys to move. Space to start.', W / 2, H / 2 + 6);
      ctx.textAlign = 'left';
    } else if (state === STATE.OVER && player.x === finish.x && player.y === finish.y) {
      ctx.fillStyle = 'rgba(46, 204, 113, 0.7)';
      ctx.fillRect(0, H / 2 - 25, W, 50);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px Arial';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText('MAZE COMPLETE!', W / 2, H / 2 + 8);
      ctx.fillText('MAZE COMPLETE!', W / 2, H / 2 + 8);
      ctx.textAlign = 'left';
    }
  }

  function loop() {
    draw();
    requestAnimationFrame(loop);
  }

  // --- Events ---
  window.addEventListener('keydown', function(e) {
    if (e.key === ' ') {
      e.preventDefault();
      if (state === STATE.READY || state === STATE.OVER) {
        startGame();
      }
    }
    if (e.key === 'ArrowUp' || e.key === 'Up') { e.preventDefault(); movePlayer(0, -1); }
    if (e.key === 'ArrowDown' || e.key === 'Down') { e.preventDefault(); movePlayer(0, 1); }
    if (e.key === 'ArrowLeft' || e.key === 'Left') { e.preventDefault(); movePlayer(-1, 0); }
    if (e.key === 'ArrowRight' || e.key === 'Right') { e.preventDefault(); movePlayer(1, 0); }
  });

  // Touch / swipe
  var touchStartX = 0, touchStartY = 0;
  canvas.addEventListener('touchstart', function(e) {
    e.preventDefault();
    var touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    if (state === STATE.READY || state === STATE.OVER) startGame();
  });
  canvas.addEventListener('touchmove', function(e) {
    e.preventDefault();
  });
  canvas.addEventListener('touchend', function(e) {
    if (!touchStartX) return;
    // We need the end position or use the change touch
    var rect = canvas.getBoundingClientRect();
    var dx = 0, dy = 0;
    var minDist = 30;
    var distX = 0, distY = 0;

    // Try to get touch end from changedTouches
    if (e.changedTouches && e.changedTouches.length > 0) {
      var touch = e.changedTouches[0];
      distX = touch.clientX - touchStartX;
      distY = touch.clientY - touchStartY;
    } else {
      return;
    }

    if (Math.abs(distX) > Math.abs(distY) && Math.abs(distX) > minDist) {
      dx = distX > 0 ? 1 : -1;
    } else if (Math.abs(distY) >= minDist) {
      dy = distY > 0 ? 1 : -1;
    }
    if (dx !== 0 || dy !== 0) movePlayer(dx, dy);
  });

  function resize() {
    var maxW = Math.min(window.innerWidth - 20, 400);
    var ratio = canvas.height / canvas.width;
    canvas.style.width = maxW + 'px';
    canvas.style.height = (maxW * ratio) + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  function init() {
    reset();
    loop();
  }

  init();
})();
