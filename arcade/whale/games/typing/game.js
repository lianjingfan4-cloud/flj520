/* Typing Game (打字练习) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'typing';
  c.width = 500; c.height = 300;

  let words, currentWord, score, highScore, timeLeft, gameOver, running, wordTimer;
  const WORD_LIST = ['hello','world','game','code','speed','type','fast','color','music','star','time','jump','snake','bird','fish','tree','play','quit','lamp','door','book','food','help','safe','gold','fire','wind','rain','sand','rock','sky','ball','bell','bird','card','coat','coin','cool','dark','deep','desk','dish','drag','drop','drum','dust','earn','echo','edge','even','ever','face','fact','fade','fail','fair','fall','farm','fast','feel','fill','film','find','fine','fire','fish','five','flag','flat','flow','fold','food','foot','ford','form','four','free','from','full','fund','game','gate','gift','girl','give','glad','goal','gold','golf','good','gray','grow','half','hand','hang','hard','harm','have','head','hear','heat','help','here','high','hill','hold','hole','home','hope','jump','just','keep','kind','king','know','lack','lamp','land','last','late','lazy','lead','leaf','left','lift','like','line'];

  function init() {
    words = [];
    score = 0;
    timeLeft = 60;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; running = false;
    info.textContent = '⌨️ 打字练习 | 输入显示的单词 | 空格开始';
    createInput();
    draw();
  }

  function createInput() {
    const old = document.getElementById('typing-input');
    if (old) old.remove();
    const input = document.createElement('input');
    input.id = 'typing-input';
    input.type = 'text';
    input.style.cssText = 'display:block;margin:10px auto;padding:8px;font-size:18px;width:80%;border:1px solid #00d4ff;background:#1a1a2e;color:#fff;border-radius:6px;text-align:center;';
    input.placeholder = '在这里输入...';
    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && running && !gameOver) {
        checkWord(this.value);
        this.value = '';
      }
    });
    c.parentElement.appendChild(input);
  }

  function getWords() {
    const w = [];
    const total = Math.min(WORD_LIST.length, 50);
    const shuffled = [...WORD_LIST].sort(() => Math.random() - 0.5);
    for (let i = 0; i < total; i++) {
      w.push(shuffled[i % shuffled.length]);
    }
    return w;
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    
    if (running && !gameOver) {
      // Draw current word prominently
      if (words.length > 0) {
        ctx.fillStyle = '#ffd93d';
        ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center';
        ctx.fillText(words[0], c.width/2, 120);
        // Remaining words
        ctx.fillStyle = '#aaa';
        ctx.font = '18px monospace';
        const remaining = words.slice(1, 6).join('  ');
        ctx.fillText(remaining, c.width/2, 180);
      }
    }

    ctx.fillStyle = '#fff'; ctx.font = '18px Arial';
    ctx.textAlign = 'start';
    ctx.fillText(`⏱ ${timeLeft}s`, 20, 30);
    ctx.fillText(`📝 ${score}`, c.width-120, 30);
    ctx.fillText(`🏆 ${highScore}`, c.width-120, 55);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center';
      ctx.fillText(`⏰ 时间到! 得分: ${score}`, c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+30);
    } else if (!running) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('按空格开始', c.width/2, c.height/2);
    }
  }

  function checkWord(input) {
    if (words.length === 0) return;
    const expected = words.shift().toLowerCase();
    if (input.trim().toLowerCase() === expected) {
      score++;
      if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
    } else {
      // Wrong! Show correct word briefly
      words.unshift(expected);
      score--;
    }
    if (words.length < 10) {
      words = words.concat(getWords());
    }
    draw();
  }

  function startGame() {
    running = true; gameOver = false;
    score = 0; timeLeft = 60;
    words = getWords();
    const input = document.getElementById('typing-input');
    if (input) { input.value = ''; input.focus(); }
    info.textContent = '⌨️ 输入单词!';

    if (window.typingTimer) clearInterval(window.typingTimer);
    window.typingTimer = setInterval(() => {
      if (!running || gameOver) return;
      timeLeft--;
      if (timeLeft <= 0) {
        gameOver = true;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        info.textContent = `⏰ 结束! 得分: ${score}`;
        clearInterval(window.typingTimer);
      }
      draw();
    }, 1000);

    draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
      if (!running) startGame();
    }
    if (!running && e.key === 'Enter') startGame();
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 640); c.style.width = m+'px'; c.style.height = m*0.6+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
