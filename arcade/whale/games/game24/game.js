/* 24 Game */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'game24';
  c.width = 400; c.height = 400;

  let numbers, target = 24, expression, guessed, gameOver, score, highScore;

  function init() {
    numbers = [];
    score = 0;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    guessed = false;
    gameOver = false;
    generateNumbers();
    info.textContent = '🧮 24点 | 用加减乘除使结果为24 | 输入表达式 e.g. (1+2)*3+4';
    // Simple UI: We'll render numbers, use input box
    createUI();
    draw();
  }

  function generateNumbers() {
    // Ensure solvable by generating a known solution and randomizing
    const solutions = [
      [1,2,3,4], [1,3,4,6], [2,3,5,6], [1,5,5,5], [3,3,8,8],
      [2,4,6,6], [4,4,6,6], [1,6,6,8], [2,2,6,9], [3,4,4,4]
    ];
    const sol = solutions[Math.floor(Math.random() * solutions.length)];
    numbers = sol.map(n => n).sort(() => Math.random() - 0.5);
  }

  function createUI() {
    let existing = document.getElementById('guess-input');
    if (!existing) {
      const input = document.createElement('input');
      input.id = 'guess-input';
      input.type = 'text';
      input.style.cssText = 'display:block;margin:10px auto;padding:8px;font-size:16px;width:80%;border:1px solid #00d4ff;background:#1a1a2e;color:#fff;border-radius:6px;text-align:center;';
      input.placeholder = '输入表达式 e.g. (1+2)*(3+4)';
      input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') checkExpression(this.value);
      });
      c.parentElement.insertBefore(input, c.nextSibling);
    }
    existing = document.getElementById('guess-input');
    if (existing) existing.value = '';
  }

  function checkExpression(expr) {
    if (gameOver) return;
    try {
      // Sanitize: only allow numbers, operators, parens, spaces
      const clean = expr.replace(/[^0-9+\-*/()\s\.]/g, '');
      if (!clean) { info.textContent = '⚠️ 输入无效!'; return; }
      
      // Check that all numbers are used exactly once
      const usedNums = clean.match(/\d+/g) || [];
      const numsUsed = usedNums.map(Number);
      const available = numbers.slice();
      
      // Simple validation: all in expr should be in numbers
      const isValid = numsUsed.every(n => {
        const idx = available.indexOf(n);
        if (idx !== -1) { available.splice(idx, 1); return true; }
        return false;
      });
      
      if (!isValid || available.length !== 0) {
        info.textContent = '⚠️ 必须恰好使用所有数字一次!';
        return;
      }
      
      const result = eval(clean.replace('x', '*'));
      if (Math.abs(result - 24) < 0.0001) {
        // Valid expression, check if it uses exactly the right numbers
        const exprStr = clean;
        const numsInExpr = exprStr.match(/\d+(\.\d+)?/g) || [];
        const sortedExprNums = numsInExpr.map(Number).sort().join(',');
        const sortedTargetNums = numbers.map(n => n).sort().join(',');
        if (sortedExprNums === sortedTargetNums) {
          score += 10;
          if (score > highScore) { highScore = score; localStorage.setItem(GID+'_score', highScore); }
          gameOver = true;
          info.textContent = `🎉 正确! ${clean} = 24 ✓ | 分数${score} | 空格下一题`;
          guessed = true;
        } else {
          info.textContent = '❌ 未使用所有给定数字';
        }
      } else {
        info.textContent = `❌ ${clean} = ${result.toFixed(4)} ≠ 24`;
      }
    } catch(e) {
      info.textContent = '⚠️ 表达式无效!';
    }
    draw();
  }

  function draw() {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffd93d'; ctx.font = '28px Arial'; ctx.textAlign = 'center';
    ctx.fillText('🧮 24点', c.width/2, 50);
    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.fillText('用 + - × ÷ 使结果等于 24', c.width/2, 80);

    // Numbers
    numbers.forEach((n, i) => {
      const x = c.width/2 - 150 + i * 100;
      ctx.fillStyle = '#00d4ff';
      ctx.fillRect(x, 120, 80, 80);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.strokeRect(x, 120, 80, 80);
      ctx.fillStyle = '#000'; ctx.font = 'bold 36px Arial';
      ctx.fillText(n, x + 40, 172);
    });

    ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
    ctx.fillText('输入表达式后按回车', c.width/2, 250);
    ctx.fillText(`分数: ${score} | 最高: ${highScore}`, c.width/2, 280);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#6bcb77'; ctx.font = 'bold 30px Arial';
      ctx.fillText('🎉 回答正确!', c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新出题', c.width/2, c.height/2 + 25);
    }

    // Update high score display
    localStorage.setItem(GID+'_score', Math.max(parseInt(localStorage.getItem(GID+'_score')||'0'), score));
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
    }
  }

  c.addEventListener('click', function() {
    if (gameOver) return;
    // Focus input
    const input = document.getElementById('guess-input');
    if (input) input.focus();
  });

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
