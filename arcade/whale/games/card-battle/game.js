/* Card Battle (卡牌战斗) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'card-battle';
  c.width = 500; c.height = 350;

  let playerHP, enemyHP, playerEnergy, enemyEnergy, playerCard, enemyCard, gameOver, round, message, resultText;

  const CARDS = [
    {name: '⚔️ 猛击', dmg: 10, cost: 1, effects: []},
    {name: '🔥 火焰', dmg: 15, cost: 2, effects: ['burn']},
    {name: '💧 水柱', dmg: 12, cost: 1, effects: []},
    {name: '⚡ 雷电', dmg: 20, cost: 3, effects: ['stun']},
    {name: '🛡️ 护盾', dmg: 0, cost: 1, effects: ['shield']},
    {name: '💖 治疗', dmg: 0, cost: 2, effects: ['heal']},
  ];

  let playerShield = 0, enemyBurned = false, enemyStunned = false;

  function init() {
    playerHP = 100; enemyHP = 100;
    playerEnergy = 3; enemyEnergy = 2;
    gameOver = false; round = 1;
    playerShield = 0; enemyBurned = false; enemyStunned = false;
    playerCard = null;
    message = '你先行！点击一张卡牌攻击敌人';
    resultText = '';
    info.innerHTML = `⚔️ 卡牌战斗 | 回合 ${round} | 你的能量: ${playerEnergy}`;
    draw();
    showCardOptions();
  }

  function showCardOptions() {
    // Create card buttons
    let cardContainer = document.getElementById('card-container');
    if (!cardContainer) {
      cardContainer = document.createElement('div');
      cardContainer.id = 'card-container';
      cardContainer.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap;';
      c.parentElement.appendChild(cardContainer);
    }
    cardContainer.innerHTML = '';
    CARDS.forEach(card => {
      const btn = document.createElement('button');
      btn.textContent = `${card.name} (${card.cost}⚡)`;
      btn.style.cssText = 'padding:10px 16px;font-size:14px;border-radius:8px;background:#2a2a4e;color:#fff;border:1px solid #00d4ff;cursor:pointer;';
      btn.onclick = function() {
        if (gameOver) return;
        if (playerEnergy < card.cost) {
          message = '能量不足!';
          draw();
          return;
        }
        playerCard = card;
        playerEnergy -= card.cost;
        playTurn();
      };
      cardContainer.appendChild(btn);
    });
  }

  function playTurn() {
    // Player's action
    let playerMsg = '';
    if (playerCard.dmg > 0) {
      enemyHP -= playerCard.dmg;
      playerMsg = `你使用了 ${playerCard.name} 造成 ${playerCard.dmg} 点伤害!`;
    } else if (playerCard.effects.includes('shield')) {
      playerShield = 10;
      playerMsg = `你使用护盾，获得10点防护!`;
    } else if (playerCard.effects.includes('heal')) {
      playerHP = Math.min(100, playerHP + 15);
      playerMsg = `你使用治疗，恢复15点HP!`;
    }
    if (playerCard.effects.includes('burn')) enemyBurned = true;
    if (playerCard.effects.includes('stun')) enemyStunned = true;

    if (enemyHP <= 0) {
      gameOver = true;
      resultText = '🎉 你赢了!';
      finishGame();
      return;
    }

    // Enemy's action
    let enemyMsg = '';
    if (!enemyStunned) {
      const enemyCard = CARDS[Math.floor(Math.random() * 4)];
      if (enemyCard.dmg > 0) {
        let dmg = enemyCard.dmg;
        if (playerShield > 0) {
          dmg = Math.max(0, dmg - playerShield);
          playerShield = Math.max(0, playerShield - enemyCard.dmg);
          if (playerShield === 0) {
            playerShield = 0;
          }
        }
        playerHP -= dmg;
        enemyMsg = `敌人使用 ${enemyCard.name} 对你造成 ${dmg} 点伤害!`;
      }
    } else {
      enemyStunned = false;
      enemyMsg = '敌人被眩晕了!';
    }

    if (enemyBurned) {
      enemyHP -= 5;
      enemyBurned = false;
      enemyMsg += ' 敌人被灼烧，损失5点HP!';
    }

    if (playerHP <= 0) {
      gameOver = true;
      resultText = '💀 你输了!';
      finishGame();
      return;
    }

    round++;
    playerEnergy = Math.min(5, playerEnergy + 1);
    message = `${playerMsg} | ${enemyMsg}`;
    if (resultText) {
      message = resultText + ' | ' + message;
    }
    info.innerHTML = `⚔️ 卡牌战斗 | 回合 ${round} | 你的能量: ${playerEnergy}`;
    draw();
  }

  function finishGame() {
    info.innerHTML = `⚔️ 卡牌战斗 | 回合 ${round} | 按空格重新开始`;
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height);

    // HP bars
    ctx.fillStyle = '#333';
    ctx.fillRect(20, 40, 200, 20);
    ctx.fillStyle = playerHP > 50 ? '#4caf50' : playerHP > 25 ? '#ff9800' : '#f44336';
    ctx.fillRect(20, 40, 200 * playerHP / 100, 20);
    ctx.fillStyle = '#fff';
    ctx.fillText(`你 ${playerHP}/100`, 30, 80);

    ctx.fillStyle = '#333';
    ctx.fillRect(c.width - 220, 40, 200, 20);
    ctx.fillStyle = '#f44336';
    ctx.fillRect(c.width - 220, 40, 200 * enemyHP / 100, 20);
    ctx.fillStyle = '#fff';
    ctx.fillText(`敌人 ${enemyHP}/100`, c.width - 210, 80);

    // Energy
    ctx.fillStyle = '#ffd93d';
    ctx.fillText(`⚡ ${playerEnergy}`, 30, 115);

    // Status
    ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
    ctx.fillText(`能量: ${playerEnergy}`, 30, 100);
    ctx.fillText(`敌方护盾: ${enemyBurned ? '着🔥' : '无'}`, c.width - 210, 100);

    // Message
    ctx.fillStyle = '#00d4ff'; ctx.font = '16px Arial';
    ctx.fillText(message || '', c.width/2, 200);

    if (gameOver) {
      ctx.font = 'bold 32px Arial';
      ctx.fillText(resultText, c.width/2, 280);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, 310);
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 640); c.style.width = m+'px'; c.style.height = m*0.7+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
