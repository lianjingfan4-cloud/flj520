/* Guess the Number */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'guess-number';
  c.width = 400; c.height = 400;

  let target, low, high, guesses, gameOver, guessesMap;

  function init() {
    target = Math.floor(Math.random() * 100) + 1;
    low = 1; high = 100;
    guesses = 0; gameOver = false;
    guessesMap = [];
    info.textContent = `❓ 猜数字 1-100 | 键盘输入或点击按钮`;
    draw();
  }

  function draw() {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffd93d'; ctx.font = '28px Arial'; ctx.textAlign = 'center';
    ctx.fillText('🔢 猜数字', c.width/2, 50);

    ctx.fillStyle = '#fff'; ctx.font = '18px Arial';
    ctx.fillText(`范围: ${low} - ${high}`, c.width/2, 110);
    ctx.fillText(`已猜: ${guesses} 次`, c.width/2, 140);

    // History
    ctx.font = '14px Arial'; ctx.fillStyle = '#aaa';
    if (guessesMap.length > 0) {
      ctx.fillText('猜测历史:', c.width/2, 170);
      guessesMap.slice(-8).forEach((g, i) => {
        ctx.fillText(`${g.num} → ${g.result === 'high' ? '太大了' : g.result === 'low' ? '太小了' : '🎯 正确!'}`, c.width/2, 195 + i * 22);
      });
    }

    // Guesses histogram
    if (guessesMap.length > 0) {
      ctx.strokeStyle = '#333'; ctx.beginPath();
      ctx.moveTo(50, 300); ctx.lineTo(350, 300);
      for (let n = 1; n <= 100; n += 10) {
        ctx.moveTo(50 + (n/100)*300, 295); ctx.lineTo(50 + (n/100)*300, 305);
      }
      ctx.stroke();
      ctx.fillStyle = '#00d4ff';
      guessesMap.forEach(g => {
        ctx.fillRect(50 + (g.num/100)*300 - 3, 298 - Math.min(g.ind * 15, 100), 6, Math.min(g.ind*15, 6));
      });
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#6bcb77'; ctx.font = 'bold 30px Arial';
      ctx.fillText(`🎉 猜对了! 数字是 ${target}`, c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText(`用了 ${guesses} 次 | 按空格重新开始`, c.width/2, c.height/2 + 25);
    } else if (guesses === 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 22px Arial';
      ctx.fillText('按 1-100 输入猜测', c.width/2, c.height/2);
      ctx.font = '14px Arial'; ctx.fillStyle = '#aaa';
      ctx.fillText('或点击下方按钮', c.width/2, c.height/2 + 25);
    }
  }

  function makeGuess(num) {
    if (gameOver || num === undefined || num === null) return;
    guesses++;
    const result = num === target ? 'correct' : num < target ? 'low' : 'high';
    guessesMap.push({num, result, ind: guesses});
    if (result === 'low') low = Math.max(low, num + 1);
    if (result === 'high') high = Math.min(high, num - 1);
    if (result === 'correct') {
      gameOver = true;
      const best = parseInt(localStorage.getItem(GID) || '999');
      if (guesses < best) { localStorage.setItem(GID, guesses); }
    }
    info.textContent = `❓ 猜数字 | 范围: ${low}-${high} | 已猜 ${guesses} 次`;
    draw();
  }

  function handleClick(e) {
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);
    const y = (e.clientY - rect.top) * (c.height / rect.height);
    if (y > 310 && y < 390) {
      const num = Math.floor((x - 30) / 34) + 1;
      if (num >= 1 && num <= 100 && !gameOver) makeGuess(num);
    }
  }

  function handleClick2(e) {
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);
    const y = (e.clientY - rect.top) * (c.height / rect.height);
    console.log('click', x, y);
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
    }
    if (e.key >= '0' && e.key <= '9') {
      const num = parseInt(e.key);
      if (num >= 1 && num <= 100) makeGuess(num);
    }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  document.body.addEventListener('click', handleClick2);
  
  // Draw title button hints in info
  info.innerHTML = '❓ 猜数字 1-100 | 按数字键猜测 | 空格重开';
})();
