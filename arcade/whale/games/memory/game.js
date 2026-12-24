(function() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var info = document.getElementById('info');

  var W = canvas.width = 400;
  var H = canvas.height = 460;

  var EMOJIS = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍑', '🍒', '🥝'];
  var COLS = 4, ROWS = 4;
  var CARD_TOTAL = 16;

  var cards = [];
  var flippedIndices = [];
  var matched = 0;
  var moves = 0;
  var timer = 0;
  var timerInterval = null;
  var isProcessing = false;
  var highScore = 0;
  var gameStarted = false;

  var STATE = { READY: 'ready', PLAYING: 'playing', OVER: 'over' };
  var state = STATE.READY;

  var cardW, cardH;

  var STORAGE_KEY = 'memory_highscore';

  function calcLayout() {
    cardW = (W - 50) / COLS;
    cardH = (H - 50) / ROWS;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function reset() {
    calcLayout();
    var emojiPairs = [];
    for (var e = 0; e < EMOJIS.length; e++) {
      emojiPairs.push(EMOJIS[e]);
      emojiPairs.push(EMOJIS[e]);
    }
    shuffle(emojiPairs);

    cards = [];
    for (var i = 0; i < CARD_TOTAL; i++) {
      cards.push({
        emoji: emojiPairs[i],
        flipped: false,
        matched: false,
        col: i % COLS,
        row: Math.floor(i / COLS)
      });
    }
    flippedIndices = [];
    matched = 0;
    moves = 0;
    timer = 0;
    isProcessing = false;
    gameStarted = false;
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }

    highScore = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
    updateInfo();
  }

  function updateInfo() {
    var status = 'Click a card to start';
    if (state === STATE.PLAYING) status = 'Playing';
    else if (state === STATE.OVER) status = 'Complete!';
    info.innerHTML = '<b>Moves:</b> ' + moves + ' &nbsp;|&nbsp; <b>Time:</b> ' + timer + 's &nbsp;|&nbsp; <b>Pairs:</b> ' +
      matched + '/8 &nbsp;|&nbsp; <b>High:</b> ' + highScore + ' moves &nbsp;|&nbsp; ' + status;
  }

  function startTimer() {
    if (!timerInterval && state === STATE.PLAYING) {
      timerInterval = setInterval(function() {
        timer++;
        updateInfo();
      }, 1000);
    }
  }

  function flipCard(index) {
    if (isProcessing) return;
    if (index < 0 || index >= cards.length) return;
    var card = cards[index];
    if (card.flipped || card.matched) return;

    // Start game on first flip
    if (!gameStarted && state === STATE.PLAYING) {
      gameStarted = true;
      startTimer();
    }

    card.flipped = true;
    flippedIndices.push(index);
    moves++;
    updateInfo();

    if (flippedIndices.length === 2) {
      isProcessing = true;
      var idx1 = flippedIndices[0];
      var idx2 = flippedIndices[1];
      var c1 = cards[idx1];
      var c2 = cards[idx2];

      if (c1.emoji === c2.emoji) {
        c1.matched = true;
        c2.matched = true;
        matched++;
        flippedIndices = [];
        isProcessing = false;
        updateInfo();

        // Check win
        if (matched === 8) {
          if (timerInterval) clearInterval(timerInterval);
          state = STATE.OVER;
          var finalScore = moves;
          // High score is lower moves
          if (highScore === 0 || finalScore < highScore) {
            highScore = finalScore;
            localStorage.setItem(STORAGE_KEY, String(highScore));
          }
          info.innerHTML = '<b>You Win!</b> Completed in ' + moves + ' moves, ' + timer + 's &nbsp;|&nbsp; <b>Best:</b> ' + highScore + ' moves<br>Press SPACE to play again';
          isProcessing = false;
        }
      } else {
        // Unflip after delay
        clearTimeout(window._memoryTimeout);
        window._memoryTimeout = setTimeout(function() {
          c1.flipped = false;
          c2.flipped = false;
          flippedIndices = [];
          isProcessing = false;
          draw();
        }, 800);
      }
    }
  }

  function startGame() {
    reset();
    state = STATE.PLAYING;
    updateInfo();
  }

  function handleClick(clientX, clientY) {
    if (state === STATE.OVER) return;
    if (state === STATE.READY) {
      startGame();
      return;
    }
    if (state !== STATE.PLAYING) return;

    var rect = canvas.getBoundingClientRect();
    var scaleX = W / rect.width;
    var scaleY = H / rect.height;
    var mx = (clientX - rect.left) * scaleX;
    var my = (clientY - rect.top) * scaleY;

    var padding = 10;
    var col = Math.floor((mx - padding) / (cardW + padding));
    var row = Math.floor((my - padding) / (cardH + padding));
    if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
      var index = row * COLS + col;
      flipCard(index);
    }
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);

    // Card back color / theme
    var padding = 10;
    calcLayout();

    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var x = padding + card.col * (cardW + padding);
      var y = padding + card.row * (cardH + padding);

      if (card.matched) {
        ctx.fillStyle = 'rgba(46, 204, 113, 0.3)';
        ctx.fillRect(x, y, cardW, cardH);
      }

      if (card.flipped || card.matched) {
        // Card face
        ctx.fillStyle = '#fff';
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = 4;
        ctx.fillRect(x, y, cardW, cardH);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, cardW, cardH);

        ctx.font = Math.min(cardW * 0.5, cardH * 0.5) + 'px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.emoji, x + cardW / 2, y + cardH / 2);
      } else {
        // Card back
        var grad = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
        grad.addColorStop(0, '#667eea');
        grad.addColorStop(1, '#764ba2');
        ctx.fillStyle = grad;
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = 4;
        ctx.fillRect(x, y, cardW, cardH);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#5b6abf';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, cardW, cardH);

        // Question mark
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = 'bold ' + Math.min(cardW * 0.4, cardH * 0.4) + 'px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', x + cardW / 2, y + cardH / 2);
      }
    }
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }

  function loop() {
    draw();
    requestAnimationFrame(loop);
  }

  // --- Event handlers ---
  canvas.addEventListener('click', function(e) {
    handleClick(e.clientX, e.clientY);
  });
  canvas.addEventListener('touchstart', function(e) {
    e.preventDefault();
    var touch = e.touches[0];
    handleClick(touch.clientX, touch.clientY);
  });

  window.addEventListener('keydown', function(e) {
    if (e.key === ' ') {
      e.preventDefault();
      if (state === STATE.READY || state === STATE.OVER) {
        startGame();
      }
    }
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
