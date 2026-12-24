/* Tower of Hanoi */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'hanoi';
  c.width = 500; c.height = 300;

  let pegs = [[], [], []];
  let disks = 4;
  let selected = null;
  let moves = 0;
  let bestMoves = parseInt(localStorage.getItem(GID) || '999');
  let gameOver = false;

  function init() {
    pegs = [[], [], []];
    selected = null;
    moves = 0;
    gameOver = false;
    bestMoves = parseInt(localStorage.getItem(GID) || '999');
    for (let i = disks; i >= 1; i--) pegs[0].push(i);
    info.textContent = `🗼 汉诺塔 | ${disks}层 | 步数: 0 | 点击柱子选择圆盘`;
    draw();
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, c.width, c.height);

    const pegX = [c.width/6, c.width/2, c.width*5/6];
    const groundY = c.height - 30;

    // Pegs
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = '#888'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pegX[i], groundY); ctx.lineTo(pegX[i], groundY - 220); ctx.stroke();
      // Base
      ctx.fillStyle = '#555';
      ctx.fillRect(pegX[i] - 45, groundY, 90, 8);
    }

    // Disks
    const colors = ['#ff6b6b', '#ff9f43', '#ffd93d', '#6bcb77', '#54a0ff', '#9b59b6', '#ff9ff3', '#00d4ff'];
    const diskH = 18;
    for (let p = 0; p < 3; p++) {
      for (let d = 0; d < pegs[p].length; d++) {
        const size = pegs[p][d];
        const w = 30 + size * 12;
        const dy = groundY - (d + 1) * diskH;
        const dx = pegX[p] - w/2;
        ctx.fillStyle = colors[size-1];
        ctx.fillRect(dx, dy, w, diskH - 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.strokeRect(dx, dy, w, diskH - 2);
      }
    }

    // Selection highlight
    if (selected !== null) {
      const p = selected.peg, d = selected.index;
      ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3;
      ctx.strokeRect(pegX[p] - 60, groundY - (d + 1) * diskH - 5, 120, 110);
    }

    // Info
    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`步数: ${moves} | 最佳: ${bestMoves < 999 ? bestMoves : '-'} | ${disks}层`, c.width/2, 20);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, 40);
      ctx.fillStyle = '#6bcb77'; ctx.font = 'bold 22px Arial';
      ctx.fillText(`🎉 完成! 用了 ${moves} 步 | 按空格重新开始`, c.width/2, 28);
    }
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);

    let pegIndex = -1;
    if (x < c.width/3) pegIndex = 0;
    else if (x < c.width*2/3) pegIndex = 1;
    else pegIndex = 2;

    if (pegIndex < 0 || pegIndex > 2) return;
    const peg = pegs[pegIndex];

    if (selected === null) {
      if (peg.length > 0) {
        selected = {peg: pegIndex, size: peg[peg.length-1], index: peg.length};
      }
    } else {
      if (selected.peg === pegIndex) {
        selected = null;
        return;
      }
      const targetPeg = pegs[pegIndex];
      if (targetPeg.length === 0 || targetPeg[targetPeg.length-1] > selected.size) {
        pegs[selected.peg].pop();
        targetPeg.push(selected.size);
        moves++;
        selected = null;
        // Check win
        if (pegs[1].length === disks || pegs[2].length === disks) {
          gameOver = true;
          if (moves < bestMoves) {
            bestMoves = moves;
            localStorage.setItem(GID, bestMoves);
          }
        }
        info.textContent = `🗼 汉诺塔 | 步数: ${moves} | 最佳: ${bestMoves < 999 ? bestMoves : '-'}`;
      } else {
        selected = null;
      }
    }
    draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 600); c.style.width = m+'px'; c.style.height = m*0.6+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
