/* Fishing (钓鱼) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'fishing';
  c.width = 400; c.height = 350;

  let fishCount, bait, bobberY, fishY, fishBiting, gameOver, caught, bobberGoing;

  function init() {
    fishCount = 0; bait = 5;
    bobberY = 150; fishY = 200;
    fishBiting = false; gameOver = false;
    caught = false; bobberGoing = false;
    info.textContent = '🎣 钓鱼 | 点击按钮抛竿 | 看到鱼在动时收杆';
    draw();
    createButtons();
  }

  function createButtons() {
    const old = document.getElementById('fish-btns');
    if (old) old.remove();
    const cont = document.createElement('div');
    cont.id = 'fish-btns';
    cont.style.cssText = 'display:flex;gap:12px;justify-content:center;margin-top:12px;';
    
    const cast = document.createElement('button');
    cast.textContent = '🎣 抛竿';
    cast.style.cssText = 'padding:10px 24px;font-size:16px;border-radius:8px;background:#2a5a8a;color:#fff;border:1px solid #54a0ff;cursor:pointer;';
    cast.onclick = function() {
      if (bait <= 0 || bobberGoing || fishBiting) return;
      bait--;
      bobberGoing = true;
      bobberY = 50;
      animateCast();
    };
    cont.appendChild(cast);

    const reel = document.createElement('button');
    reel.textContent = '🔄 收杆';
    reel.style.cssText = 'padding:10px 24px;font-size:16px;border-radius:8px;background:#6bcb77;color:#fff;border:1px solid #4caf50;cursor:pointer;';
    reel.onclick = function() {
      if (!bobberGoing) return;
      if (fishBiting) {
        fishCount++;
        info.textContent = `🎉 钓到鱼了! 共: ${fishCount}条`;
      } else {
        info.textContent = '😅 没有鱼... 再试一次';
      }
      bobberGoing = false;
      fishBiting = false;
      if (bait <= 0 && !bobberGoing) {
        const hs = parseInt(localStorage.getItem(GID) || '0');
        if (fishCount > hs) localStorage.setItem(GID, fishCount);
        info.textContent = `🎣 鱼饵用完! 钓到 ${fishCount} 条`;
        gameOver = true;
      }
      draw();
    };
    cont.appendChild(reel);
    c.parentElement.appendChild(cont);
  }

  function animateCast() {
    if (!bobberGoing) return;
    bobberY += 2;
    if (bobberY >= 150) {
      bobberY = 150;
      // Wait for fish
      setTimeout(() => {
        if (!bobberGoing) return;
        fishBiting = true;
        info.textContent = '🐟 鱼在咬钩! 快收杆!';
        draw();
        setTimeout(() => {
          if (fishBiting && bobberGoing) {
            // Miss chance
            if (Math.random() < 0.5) {
              fishBiting = false;
              info.textContent = '🐟 鱼跑了...';
            }
            draw();
          }
        }, 3000);
      }, 1000 + Math.random() * 2000);
      draw();
      return;
    }
    draw();
    requestAnimationFrame(animateCast);
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    // Water
    ctx.fillStyle = '#1a3a5a';
    ctx.fillRect(0, 100, c.width, c.height-100);
    // Waves
    ctx.strokeStyle = '#2a5a8a'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      for (let x = 0; x < c.width; x+=10)
        ctx.lineTo(x, 110 + i*40 + Math.sin((x+Date.now()/1000)/30)*5);
      ctx.stroke();
    }
    // Bobber
    ctx.fillStyle = '#ff4444';
    ctx.beginPath(); ctx.arc(c.width/2, bobberY, 6, 0, Math.PI*2); ctx.fill();
    // Line
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(c.width/2, 0); ctx.lineTo(c.width/2, bobberY); ctx.stroke();

    // Fish indicator
    if (fishBiting) {
      ctx.fillStyle = '#ffd93d';
      ctx.font = '24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('🐟!!!', c.width/2, bobberY+40);
    }

    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.fillText(`🐟 ${fishCount} | 🪱 ${bait}`, 10, 25);
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m*0.875+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
