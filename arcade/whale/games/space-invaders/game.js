(function() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var info = document.getElementById('info');

  // Game dimensions
  var W = canvas.width = 600;
  var H = canvas.height = 650;

  var STATE = { READY: 'ready', PLAYING: 'playing', PAUSED: 'paused', OVER: 'over' };
  var state = STATE.READY;

  var player, bullets, invaders, invaderBullets, keys;
  var score, highScore, lives, speed, dir, frameCount, moveTimer;
  var invaderW = 50, invaderH = 35;
  var stars = [];

  var STORAGE_KEY = 'space_invaders_highscore';

  // --- Starfield background ---
  function initStars() {
    stars = [];
    for (var i = 0; i < 80; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 2 + 0.5,
        speed: 0.3 + Math.random() * 0.7
      });
    }
  }

  function reset() {
    score = 0;
    lives = 3;
    speed = 1;
    dir = 1;
    frameCount = 0;
    moveTimer = 0;
    bullets = [];
    invaderBullets = [];

    player = {
      x: W / 2 - 25,
      y: H - 70,
      w: 55,
      h: 40,
      speed: 5
    };

    // Create grid of invaders
    invaders = [];
    var cols = 8, rows = 4;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        invaders.push({
          x: 60 + c * (invaderW + 15),
          y: 70 + r * (invaderH + 15),
          w: invaderW,
          h: invaderH,
          alive: true,
          type: r % 2,
          offset: 0
        });
      }
    }

    highScore = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
    updateInfo();
  }

  function updateInfo() {
    var status = 'Space to start';
    if (state === STATE.PLAYING) status = 'Playing';
    else if (state === STATE.PAUSED) status = 'Paused';
    else if (state === STATE.OVER) status = 'Game Over';
    info.innerHTML = '<b>Score:</b> ' + score + ' &nbsp;|&nbsp; <b>High:</b> ' + highScore +
      ' &nbsp;|&nbsp; <b>Lives:</b> ' + lives + ' &nbsp;|&nbsp; ' + status;
  }

  function startGame() {
    reset();
    state = STATE.PLAYING;
    updateInfo();
  }

  function shoot() {
    bullets.push({ x: player.x + player.w / 2 - 2, y: player.y, w: 4, h: 12, speed: 7 });
  }

  function enemyShoot() {
    var alive = invaders.filter(function(i) { return i.alive; });
    if (!alive.length) return;
    var inv = alive[Math.floor(Math.random() * alive.length)];
    invaderBullets.push({ x: inv.x + inv.w / 2 - 2, y: inv.y + inv.h, w: 5, h: 10, speed: 3.5 });
  }

  function update() {
    if (state !== STATE.PLAYING) return;

    // Player movement
    if (keys['ArrowLeft'] || keys['Left']) player.x -= player.speed;
    if (keys['ArrowRight'] || keys['Right']) player.x += player.speed;
    player.x = Math.max(5, Math.min(W - player.w - 5, player.x));

    // Shooting
    frameCount++;
    if ((keys[' '] || keys['Spacebar']) && frameCount % 10 === 0) shoot();

    // Move invaders
    moveTimer++;
    var moveEvery = Math.max(6, 20 - speed * 2);
    if (moveTimer >= moveEvery) {
      moveTimer = 0;
      var hitEdge = false;
      for (var i = 0; i < invaders.length; i++) {
        var inv = invaders[i];
        if (!inv.alive) continue;
        inv.x += dir * 8 * speed;
        // animate
        inv.offset = (inv.offset + 1) % 2;
        if (inv.x <= 10 || inv.x + inv.w >= W - 10) hitEdge = true;
      }
      if (hitEdge) {
        dir *= -1;
        for (var j = 0; j < invaders.length; j++) {
          if (invaders[j].alive) invaders[j].y += 20;
        }
      }
      // game speed up when fewer invaders
      var aliveCount = invaders.filter(function(v) { return v.alive; }).length;
      speed = 1 + (32 - aliveCount) * 0.07;
    }

    // Bullets
    for (var b = bullets.length - 1; b >= 0; b--) {
      bullets[b].y -= bullets[b].speed;
      if (bullets[b].y < 0) {
        bullets.splice(b, 1);
        continue;
      }
      for (var i2 = 0; i2 < invaders.length; i2++) {
        var inv = invaders[i2];
        if (!inv.alive) continue;
        if (bullets[b] && collide(bullets[b], inv)) {
          inv.alive = false;
          bullets.splice(b, 1);
          score += 10;
          if (score > highScore) { highScore = score; localStorage.setItem(STORAGE_KEY, String(highScore)); }
          updateInfo();
          break;
        }
      }
    }

    // Invader bullets
    if (invaderBullets.length < 3 && Math.random() < 0.02 * speed) enemyShoot();
    for (var ib = invaderBullets.length - 1; ib >= 0; ib--) {
      invaderBullets[ib].y += invaderBullets[ib].speed;
      if (invaderBullets[ib].y > H) {
        invaderBullets.splice(ib, 1);
        continue;
      }
      // Hit player?
      var pb = invaderBullets[ib];
      if (pb && collide(pb, player)) {
        invaderBullets.splice(ib, 1);
        onHit();
      }
    }

    // Win?
    var alive = invaders.filter(function(v) { return v.alive; });
    if (alive.length === 0) {
      // Victory! Reset with a fresh wave
      victory();
      return;
    }

    // Invaders reached player?
    for (var k = 0; k < invaders.length; k++) {
      if (invaders[k].alive && invaders[k].y + invaders[k].h >= player.y) {
        gameOver();
        return;
      }
    }
  }

  function onHit() {
    lives--;
    if (lives <= 0) {
      gameOver();
      return;
    }
    // Brief invulnerability, reposition player
    player.x = W / 2 - 25;
    invaderBullets = [];
    updateInfo();
  }

  function victory() {
    state = STATE.OVER;
    info.innerHTML = '<b>Victory!</b> Score: ' + score + ' &nbsp;|&nbsp; High: ' + highScore + ' &nbsp;|&nbsp; Press Space to restart';
  }

  function gameOver() {
    state = STATE.OVER;
    info.innerHTML = '<b>Game Over</b> Score: ' + score + ' &nbsp;|&nbsp; High: ' + highScore + ' &nbsp;|&nbsp; Press Space to restart';
  }

  function collide(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (var s = 0; s < stars.length; s++) {
      var st = stars[s];
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player (ship)
    if (state === STATE.PLAYING || state === STATE.PAUSED) {
      ctx.fillStyle = '#0ff';
      ctx.beginPath();
      ctx.moveTo(player.x + player.w / 2, player.y);
      ctx.lineTo(player.x, player.y + player.h - 10);
      ctx.lineTo(player.x + player.w, player.y + player.h - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(player.x + player.w / 2, player.y + player.h - 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Invaders
    for (var i = 0; i < invaders.length; i++) {
      var inv = invaders[i];
      if (!inv.alive) continue;
      ctx.fillStyle = inv.type === 0 ? '#f0f' : '#0f0';
      var cx = inv.x + inv.w / 2;
      var cy = inv.y + inv.h / 2 + (inv.offset * 2);
      // Draw simple alien crab
      for (var l = -1; l <= 1; l += 2) {
        ctx.fillStyle = inv.type === 0 ? '#f0f' : '#0f0';
        ctx.beginPath();
        ctx.arc(cx - 10 * l, cy - 4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 14 * l, cy + 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff0';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = inv.type === 0 ? '#f0f' : '#0f0';
      ctx.fillRect(cx - 14, cy + 8, 28, 6);
    }

    // Bullets
    ctx.fillStyle = '#ff0';
    for (var b = 0; b < bullets.length; b++) {
      ctx.fillRect(bullets[b].x, bullets[b].y, bullets[b].w, bullets[b].h);
    }

    // Enemy bullets
    ctx.fillStyle = '#f00';
    for (var eb = 0; eb < invaderBullets.length; eb++) {
      ctx.fillRect(invaderBullets[eb].x, invaderBullets[eb].y, invaderBullets[eb].w, invaderBullets[eb].h);
    }

    // Overlays
    if (state === STATE.READY || state === STATE.OVER) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 30px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(state === STATE.OVER ? 'GAME OVER' : 'SPACE INVADERS', W / 2, H / 2 - 30);
      ctx.font = '16px Arial';
      ctx.fillText('Press SPACE to ' + (state === STATE.OVER ? 'restart' : 'start'), W / 2, H / 2 + 10);
      ctx.textAlign = 'left';
    } else if (state === STATE.PAUSED) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 30px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', W / 2, H / 2);
      ctx.textAlign = 'left';
    }
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  keys = {};
  window.addEventListener('keydown', function(e) {
    keys[e.key] = true;
    if (e.key === ' ') {
      e.preventDefault();
      if (state === STATE.READY || state === STATE.OVER) {
        startGame();
      } else if (state === STATE.PLAYING) {
        shoot();
      }
    }
    if (e.key === 'p' || e.key === 'P') {
      if (state === STATE.PLAYING) state = STATE.PAUSED;
      else if (state === STATE.PAUSED) state = STATE.PLAYING;
      updateInfo();
    }
  });
  window.addEventListener('keyup', function(e) {
    keys[e.key] = false;
    if (e.key === ' ') e.preventDefault();
  });

  canvas.addEventListener('mousedown', function(e) {
    if (state === STATE.READY || state === STATE.OVER) {
      startGame();
    }
  });
  canvas.addEventListener('touchstart', function(e) {
    e.preventDefault();
    if (state === STATE.READY || state === STATE.OVER) {
      startGame();
    }
    var rect = canvas.getBoundingClientRect();
    var touch = e.touches[0];
    var x = (touch.clientX - rect.left) * (W / rect.width);
    player.x = x - player.w / 2;
    shoot();
  });
  canvas.addEventListener('touchmove', function(e) {
    e.preventDefault();
    var rect = canvas.getBoundingClientRect();
    var touch = e.touches[0];
    var x = (touch.clientX - rect.left) * (W / rect.width);
    player.x = x - player.w / 2;
    player.x = Math.max(5, Math.min(W - player.w - 5, player.x));
  });

  // --- resizing ---
  function resize() {
    var maxW = Math.min(window.innerWidth - 20, 500);
    var ratio = canvas.height / canvas.width;
    canvas.style.width = maxW + 'px';
    canvas.style.height = (maxW * ratio) + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  function init() {
    initStars();
    reset();
    loop();
  }

  init();
})();
