(function() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var info = document.getElementById('info');

  var W = canvas.width = 450;
  var H = canvas.height = 450;

  // Example valid sudoku boards (9x9, 0 = empty)
  var PUZZLE_BANKS = [
    // Bank 0
    [
      [5,3,0,0,7,0,0,0,0],
      [6,0,0,1,9,5,0,0,0],
      [0,9,8,0,0,0,0,6,0],
      [8,0,0,0,6,0,0,0,3],
      [4,0,0,8,0,3,0,0,1],
      [7,0,0,0,2,0,0,0,6],
      [0,6,0,0,0,0,2,8,0],
      [0,0,0,4,1,9,0,0,5],
      [0,0,0,0,8,0,0,7,9]
    ],
    // Bank 1
    [
      [0,0,4,0,0,0,0,6,7],
      [0,0,0,1,0,0,0,0,0],
      [0,8,9,0,4,3,0,0,1],
      [0,0,0,0,0,0,0,8,0],
      [7,0,0,6,0,9,0,0,5],
      [0,2,0,0,0,0,0,0,0],
      [8,0,0,4,1,0,7,2,0],
      [0,0,0,0,0,6,0,0,0],
      [3,4,0,0,0,0,9,0,0]
    ],
    // Bank 2
    [
      [0,0,9,0,7,0,1,0,0],
      [4,0,0,0,6,0,0,0,8],
      [0,0,3,0,0,0,4,0,0],
      [0,5,0,9,0,8,0,7,0],
      [9,8,0,0,0,0,0,4,2],
      [0,1,0,3,0,5,0,6,0],
      [0,0,4,0,0,0,2,0,0],
      [7,0,0,0,1,0,0,0,6],
      [0,0,1,0,9,0,8,0,0]
    ],
    // Bank 3
    [
      [1,0,0,0,0,7,0,9,0],
      [0,3,0,0,2,0,0,0,8],
      [0,0,9,6,0,0,5,0,0],
      [0,0,5,3,0,8,9,0,0],
      [0,1,0,0,4,0,0,6,0],
      [0,0,7,9,0,2,3,0,0],
      [0,0,1,0,0,0,8,0,0],
      [8,0,0,0,3,0,0,7,0],
      [0,6,0,7,0,0,0,0,9]
    ],
    // Bank 4
    [
      [0,6,0,0,0,0,0,0,0],
      [0,0,8,0,3,0,0,5,0],
      [3,0,0,0,0,4,6,0,0],
      [5,0,0,8,0,0,0,1,0],
      [0,4,0,0,0,0,0,9,0],
      [0,2,0,0,0,5,0,0,7],
      [0,0,7,2,0,0,0,0,9],
      [0,1,0,0,6,0,3,0,0],
      [0,0,0,0,0,0,0,4,0]
    ]
  ];

  var board = [];
  var original = [];
  var selectedRow = -1, selectedCol = -1;
  var mistakes = 0;
  var gameWon = false;
  var currentBank = 0;
  var score = 0;
  var hintUsed = false;
  var highScore = 0;

  var STATE = { READY: 'ready', PLAYING: 'playing', OVER: 'over' };
  var state = STATE.READY;

  var STORAGE_KEY = 'sudoku_highscore';

  function reset() {
    board = [];
    original = [];
    // Clone the bank for playing
    var puzzle = PUZZLE_BANKS[currentBank % PUZZLE_BANKS.length];
    for (var r = 0; r < 9; r++) {
      board.push(puzzle[r].slice());
      original.push(puzzle[r].slice());
    }
    selectedRow = -1;
    selectedCol = -1;
    mistakes = 0;
    gameWon = false;
    hintUsed = false;

    // Count clues -> score target is basically fill all cells
    score = 0;
    for (var i = 0; i < 9; i++) {
      for (var j = 0; j < 9; j++) {
        if (board[i][j] !== 0) score++;
      }
    }

    highScore = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
    updateInfo();
  }

  function updateInfo() {
    var status = 'Fill the grid. Space = start';
    if (state === STATE.PLAYING) status = 'Playing';
    else if (state === STATE.OVER) status = 'You Win!';
    info.innerHTML = '<b>Filled:</b> ' + (81 - countEmpty()) + '/81 &nbsp;|&nbsp; <b>Mistakes:</b> ' + mistakes +
      '/3 &nbsp;|&nbsp; <b>High Score:</b> ' + highScore + ' &nbsp;|&nbsp; ' + status +
      '<br>CLICK a cell, use 1-9 to fill, R to reset, N for new puzzle';
  }

  function countEmpty() {
    var count = 0;
    for (var i = 0; i < 9; i++) {
      for (var j = 0; j < 9; j++) {
        if (board[i][j] === 0) count++;
      }
    }
    return count;
  }

  function isValid(row, col, num) {
    // Check row
    for (var c = 0; c < 9; c++) {
      if (board[row][c] === num) return false;
    }
    // Check column
    for (var r = 0; r < 9; r++) {
      if (board[r][col] === num) return false;
    }
    // Check 3x3 box
    var br = Math.floor(row / 3) * 3;
    var bc = Math.floor(col / 3) * 3;
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        if (board[br + i][bc + j] === num) return false;
      }
    }
    return true;
  }

  function isBoardComplete() {
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        if (board[r][c] === 0) return false;
        if (!isValid(r, c, board[r][c])) return false;
      }
    }
    return true;
  }

  function setNumber(num) {
    if (state !== STATE.PLAYING || gameWon) return;
    if (selectedRow < 0 || selectedCol < 0) return;
    if (original[selectedRow][selectedCol] !== 0) return;

    if (num === 0) {
      // Clear cell
      board[selectedRow][selectedCol] = 0;
      score = 81 - countEmpty();
      updateInfo();
      return;
    }

    if (board[selectedRow][selectedCol] !== 0) {
      board[selectedRow][selectedCol] = 0;
    }

    if (isValid(selectedRow, selectedCol, num)) {
      board[selectedRow][selectedCol] = num;
      score = 81 - countEmpty();
      if (!hintUsed && score > highScore) {
        highScore = score;
        localStorage.setItem(STORAGE_KEY, String(highScore));
      }
    } else {
      // Mistake - show wrong briefly and count
      mistakes++;
      board[selectedRow][selectedCol] = num;
      updateInfo();
      var br = selectedRow, bc = selectedCol;
      setTimeout(function() {
        if (state === STATE.PLAYING && board[br][bc] !== 0 &&
            original[br][bc] === 0) {
          // Check if it was valid after all (board state may have changed)
          if (!isValid(br, bc, board[br][bc])) {
            board[br][bc] = 0;
          }
        }
      }, 400);

      if (mistakes >= 3) {
        // Lose - let the board stay frozen, player sees mistakes
        states[state] = state; // no-op to keep reference
      }
    }

    updateInfo();

    // Check win
    if (isBoardComplete()) {
      gameWon = true;
      state = STATE.OVER;
      if (!hintUsed && score > highScore) {
        highScore = score;
        localStorage.setItem(STORAGE_KEY, String(highScore));
      }
      info.innerHTML = '<b>Congratulations!</b> You completed the puzzle! Score: ' + score +
        ' &nbsp;|&nbsp; <b>High Score:</b> ' + highScore + '<br>Press SPACE to play again';
    }
  }

  function startGame() {
    reset();
    state = STATE.PLAYING;
    updateInfo();
  }

  function newPuzzle() {
    currentBank = Math.floor(Math.random() * PUZZLE_BANKS.length);
    startGame();
  }

  function giveHint() {
    if (state !== STATE.PLAYING) return;
    // Find first empty cell and hint based on solved position
    // For simplicity, we'll solve the puzzle in memory and show one hint
    // This basic hint finds a cell where only one number fits
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          // Count possible numbers for hint
          var possible = [];
          for (var num = 1; num <= 9; num++) {
            if (isValid(r, c, num)) {
              possible.push(num);
            }
          }
          if (possible.length === 1) {
            board[r][c] = possible[0];
            hintUsed = true;
            score = 81 - countEmpty();
            updateInfo();
            if (isBoardComplete()) {
              setNumber(possible[0]); // triggers win check
            }
            return;
          }
        }
      }
    }
  }

  function handleClick(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var scaleX = W / rect.width;
    var scaleY = H / rect.height;
    var mx = (clientX - rect.left) * scaleX;
    var my = (clientY - rect.top) * scaleY;

    var cellW = W / 9;
    var cellH = H / 9;
    var col = Math.floor(mx / cellW);
    var row = Math.floor(my / cellH);
    if (row >= 0 && row < 9 && col >= 0 && col < 9) {
      selectedRow = row;
      selectedCol = col;
    }
  }

  function draw() {
    ctx.fillStyle = '#f5f0e8';
    ctx.fillRect(0, 0, W, H);

    var cellW = W / 9;
    var cellH = H / 9;

    // Highlight selected cell
    if (selectedRow >= 0 && selectedCol >= 0 && state === STATE.PLAYING && !gameWon) {
      ctx.fillStyle = 'rgba(52, 152, 219, 0.3)';
      ctx.fillRect(selectedCol * cellW, selectedRow * cellH, cellW, cellH);
    }

    // Draw cells
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) {
        var val = board[r][c];
        if (val !== 0) {
          var isOriginal = original[r][c] !== 0;
          ctx.fillStyle = isOriginal ? '#2c3e50' : '#2980b9';
          ctx.font = 'bold ' + Math.floor(cellH * 0.55) + 'px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(val), c * cellW + cellW / 2, r * cellH + cellH / 2 + 2);
        }
      }
    }
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // Grid lines
    ctx.strokeStyle = '#34495e';
    ctx.lineWidth = 2;
    // Vertical lines
    for (var i = 0; i <= 9; i++) {
      ctx.beginPath();
      var lw = (i % 3 === 0) ? 3 : 1;
      ctx.lineWidth = lw;
      ctx.moveTo(i * cellW, 0);
      ctx.lineTo(i * cellW, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellH);
      ctx.lineTo(W, i * cellH);
      ctx.stroke();
    }

    // Win overlay
    if (state === STATE.OVER && gameWon) {
      ctx.fillStyle = 'rgba(46, 204, 113, 0.7)';
      ctx.fillRect(0, H / 2 - 40, W, 80);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 28px Arial';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText('VICTORY!', W / 2, H / 2 + 10);
      ctx.fillText('VICTORY!', W / 2, H / 2 + 10);
      ctx.textAlign = 'left';
    } else if (state === STATE.READY) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, H / 2 - 30, W, 60);
      ctx.fillStyle = '#fff';
      ctx.font = '18px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Click a cell then use 1-9. Space to start.', W / 2, H / 2 + 6);
      ctx.textAlign = 'left';
    } else if (mistakes >= 3) {
      ctx.fillStyle = 'rgba(231, 76, 60, 0.7)';
      ctx.fillRect(0, H / 2 - 30, W, 60);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText('TOO MANY MISTAKES!', W / 2, H / 2 + 8);
      ctx.fillText('TOO MANY MISTAKES!', W / 2, H / 2 + 8);
      ctx.textAlign = 'left';
    }
  }

  function loop() {
    draw();
    requestAnimationFrame(loop);
  }

  // --- Events ---
  canvas.addEventListener('click', function(e) {
    if (state === STATE.READY) startGame();
    handleClick(e.clientX, e.clientY);
  });
  canvas.addEventListener('touchstart', function(e) {
    e.preventDefault();
    var touch = e.touches[0];
    if (state === STATE.READY) startGame();
    handleClick(touch.clientX, touch.clientY);
  });

  window.addEventListener('keydown', function(e) {
    if (e.key === ' ') {
      e.preventDefault();
      if (state === STATE.READY || state === STATE.OVER) {
        startGame();
      }
    }
    if (e.key === 'r' || e.key === 'R') startGame();
    if (e.key === 'n' || e.key === 'N') newPuzzle();
    if (e.key === 'h' || e.key === 'H') giveHint();

    var num = parseInt(e.key);
    if (!isNaN(num) && num >= 0 && num <= 9) {
      setNumber(num);
    }
  });

  function resize() {
    var maxW = Math.min(window.innerWidth - 20, 450);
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
