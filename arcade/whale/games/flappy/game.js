(function() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var info = document.getElementById('info');

  var W = canvas.width = 400;
  var H = canvas.height = 600;

  var STATE = { READY: 'ready', PLAYING: 'playing', PAUSED: 'paused', OVER: 'over' };
  var state = STATE.READY;

  var bird, pipes, score, highScore, gameSpeed, frameCount;
  var gravity = 0.5;
  var flapPower = -8;
  var pipeW = 60;
  var pipeGap = 155;
  var pipeInterval = 145;
  var STORAGE_KEY = 'flappy_highscore';

  function reset() {
    bird = { x: 80, y: H / 2, w: 30, h: 26, vy: 0, rot: 0 };
    pipes = [];
    score = 0;
    gameSpeed = 4;
    frameCount = 0;
    highScore = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
    updateInfo();
  }

  function updateInfo() {
    var status = 'Space/Tap to flap';
    if (state === STATE.PLAYING) status = 'Playing';
    else if (state === STATE.PAUSED) status = 'Paused';
    else if (state === STATE.OVER) status = 'Game Over';
    info.innerHTML = '<b>Score:</b> ' + score + ' &nbsp;|&nbsp; <b>High:</b> ' + highScore +
      ' &nbsp;|&nbsp; <b>Status:</b> ' + status;
  }

  function startGame() {
    reset();
    state = STATE.PLAYING;
    flap();
    updateInfo();
  }

  function flap() {
    if (state === STATE.PLAYING) {
      bird.vy = flapPower;
    }
  }

  function gameOver() {
    state = STATE.OVER;
    info.innerHTML = '<b>Game Over!</b> Score: ' + score + ' &nbsp;|&nbsp; High: ' + highScore +
      '<br>Press SPACE or Tap to restart';
  }

  function update() {
    if (state !== STATE.PLAYING) return;

    // Bird physics
    bird.vy += gravity;
    bird.y += bird.vy;
    bird.rot = Math.min(Math.max(bird.vy * 3, -0.4), 1.4);

    // Ground / ceiling collision
    if (bird.y + bird.h >= H - 10) {
      bird.y = H - 10 - bird.h;
      gameOver();
      return;
    }
    if (bird.y < 0) {
      bird.y = 0;
      bird.vy = 0;
    }

    // Move pipes
    frameCount++;
    if (frameCount % pipeInterval === 0) {
      var gapY = 80 + Math.random() * (H - pipeGap - 160);
      pipes.push({ x: W, gapY: gapY, passed: false });
    }

    for (var i = pipes.length - 1; i >= 0; i--) {
      var pipe = pipes[i];
      pipe.x -= gameSpeed;

      // Remove offscreen
      if (pipe.x + pipeW < 0) {
        pipes.splice(i, 1);
        continue;
      }

      // Score when passing
      if (!pipe.passed && pipe.x + pipeW < bird.x) {
        pipe.passed = true;
        score++;
        if (score > highScore) {
          highScore = score;
          localStorage.setItem(STORAGE_KEY, String(highScore));
        }
        updateInfo();
      }

      // Collision
      if (bird.x + bird.w > pipe.x && bird.x < pipe.x + pipeW) {
        if (bird.y < pipe.gapY || bird.y + bird.h > pipe.gapY + pipeGap) {
          gameOver();
          return;
        }
      }
    }
  }

  function draw() {
    // Sky gradient
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#87CEEB');
    grad.addColorStop(1, '#b0e0ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (var c = 0; c < 5; c++) {
      var cx = (c * 120 + frameCount * 0.3) % (W + 100) - 50;
      var cy = 60 + (c * 80) % 200;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 30, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 20, cy - 10, 22, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 20, cy + 5, 20, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pipes
    for (var i = 0; i < pipes.length; i++) {
      var p = pipes[i];
      // Top pipe
      ctx.fillStyle = '#2e8b57';
      ctx.fillRect(p.x, 0, pipeW, p.gapY - pipeGap / 2);
      ctx.fillStyle = '#3cb371';
      ctx.fillRect(p.x - 3, p.gapY - pipeGap / 2 - 18, pipeW + 6, 18);
      // Bottom pipe
      var bottomY = p.gapY + pipeGap / 2;
      ctx.fillStyle = '#2e8b57';
      ctx.fillRect(p.x, bottomY, pipeW, H - bottomY);
      ctx.fillStyle = '#3cb371';
      ctx.fillRect(p.x - 3, bottomY, pipeW + 6, 18);
      // Shading
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(p.x + pipeW - 8, 0, 8, p.gapY - pipeGap / 2);
      ctx.fillRect(p.x + pipeW - 8, bottomY, 8, H - bottomY);
    }

    // Ground
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, H - 10, W, 10);
    ctx.fillStyle = '#228B22';
    ctx.fillRect(0, H - 25, W, 15);

    // Bird (rotated)
    ctx.save();
    ctx.translate(bird.x + bird.w / 2, bird.y + bird.h / 2);
    ctx.rotate(bird.rot);
    // Body
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.ellipse(-4, 4, 7, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(8, -4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(10, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = '#FF6347';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(22, 1);
    ctx.lineTo(13, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Score display on canvas
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.strokeText(String(score), W / 2, 50);
    ctx.fillText(String(score), W / 2, 50);
    ctx.textAlign = 'left';

    // Start overlay
    if (state === STATE.READY || state === STATE.OVER) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 36px Arial';
      ctx.textAlign = 'center';
      ctx.strokeText(state === STATE.OVER ? 'GAME OVER' : 'FLAPPY BIRD', W / 2, H / 2 - 50);
      ctx.fillText(state === STATE.OVER ? 'GAME OVER' : 'FLAPPY BIRD', W / 2, H / 2 - 50);
      ctx.fillStyle = '#fff';
      ctx.font = '18px Arial';
      if (state === STATE.OVER) {
        ctx.strokeText('Final Score: ' + score, W / 2, H / 2 - 10);
        ctx.fillText('Final Score: ' + score, W / 2, H / 2 - 10);
        ctx.strokeText('Press SPACE to restart', W / 2, H / 2 + 30);
        ctx.fillText('Press SPACE to restart', W / 2, H / 2 + 30);
      } else {
        ctx.strokeText('Press SPACE or Tap to start', W / 2, H / 2);
        ctx.fillText('Press SPACE or Tap to start', W / 2, H / 2);
      }
      ctx.textAlign = 'left';
    } else if (state === STATE.PAUSED) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 30px Arial';
      ctx.textAlign = 'center';
      ctx.strokeText('PAUSED', W / 2, H / 2);
      ctx.fillText('PAUSED', W / 2, H / 2);
      ctx.textAlign = 'left';
    }
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  function startGame() {
    reset();
    state = STATE.PLAYING;
    bird.vy = flapPower;
    updateInfo();
  }

  window.addEventListener('keydown', function(e) {
    if (e.key === ' ') {
      e.preventDefault();
      if (state === STATE.READY || state === STATE.OVER) {
        startGame();
      } else if (state === STATE.PLAYING) {
        flap();
      }
    }
    if (e.key === 'p' || e.key === 'P') {
      if (state === STATE.PLAYING) state = STATE.PAUSED;
      else if (state === STATE.PAUSED) state = STATE.PLAYING;
      updateInfo();
    }
  });

  canvas.addEventListener('mousedown', function() {
    if (state === STATE.READY || state === STATE.OVER) {
      startGame();
    } else if (state === STATE.PLAYING) {
      flap();
    }
  });
  canvas.addEventListener('touchstart', function(e) {
    e.preventDefault();
    if (state === STATE.READY || state === STATE.OVER) {
      startGame();
    } else if (state === STATE.PLAYING) {
      flap();
    }
  });

  function resize() {
    var maxW = Math.min(window.innerWidth - 20, 500);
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
