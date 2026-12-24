/* Solitaire (Simplified Klondike) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'solitaire';
  c.width = 560; c.height = 400;

  const CARD_W = 60, CARD_H = 84;
  const SUITS = ['♠','♥','♦','♣'];
  const SUIT_COLORS = ['#000','#ff0000','#ff0000','#000'];

  const FOUNDATION_X = [310, 380, 450, 520];

  let deck, waste, columns, foundations, selected, moves, time, gameOver, timer;

  function createDeck() {
    const d = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({suit: s, rank: r, faceUp: false});
    return d;
  }

  function shuffle(a) { for (let i = a.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

  function init() {
    const d = shuffle(createDeck());
    columns = [[],[],[],[],[],[],[]];
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j <= i; j++) {
        const card = d.pop();
        card.faceUp = j === i;
        columns[i].push(card);
      }
    }
    deck = d;
    waste = [];
    foundations = [[],[],[],[]];
    selected = null; moves = 0; gameOver = false; time = 0;
    if (timer) clearInterval(timer);
    timer = setInterval(() => { if (!gameOver) time++; }, 1000);
    info.textContent = `🃏 纸牌接龙 | 步数: 0 | 时间: 0s`;
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0a5c36'; ctx.fillRect(0, 0, c.width, c.height);

    // Deck & waste
    ctx.fillStyle = '#1a5c';
    ctx.fillRect(5, 5, CARD_W, CARD_H);
    ctx.fillStyle = '#fff'; ctx.font = '20px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🂠', 35, 47);

    if (waste.length > 0) {
      drawCard(75, 5, waste[waste.length-1]);
    }

    // Foundations
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
      ctx.strokeRect(FOUNDATION_X[i], 5, CARD_W, CARD_H);
      if (foundations[i].length > 0) {
        drawCard(FOUNDATION_X[i], 5, foundations[i][foundations[i].length-1]);
      }
    }

    // Columns
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < columns[i].length; j++) {
        const card = columns[i][j];
        const y = 100 + j * 25;
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.strokeRect(5 + i * 80, y, CARD_W, CARD_H);
        if (card.faceUp) drawCard(5 + i * 80, y, card);
        else {
          ctx.fillStyle = '#1a5c'; ctx.fillRect(6 + i * 80, y + 1, CARD_W-2, CARD_H-2);
        }
      }
    }

    ctx.fillStyle = '#fff'; ctx.font = '14px Arial'; ctx.textAlign = 'start';
    ctx.fillText(`步数: ${moves} | 时间: ${Math.floor(time/60)}:${(time%60).toString().padStart(2,'0')}`, 10, 395);

    if (gameOver) {
      ctx.fillStyle = '#6bcb77';
      ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('🎉 你赢了! 按空格重新开始', c.width/2, c.height - 15);
    }
  }

  function drawCard(x, y, card) {
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, CARD_W, CARD_H);
    ctx.strokeStyle = '#ccc'; ctx.strokeRect(x, y, CARD_W, CARD_H);
    const color = SUIT_COLORS[card.suit];
    ctx.fillStyle = color;
    ctx.font = '18px Arial';
    ctx.textAlign = 'start'; ctx.textBaseline = 'top';
    const rankStr = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'][card.rank-1];
    ctx.fillText(rankStr, x+4, y+4);
    ctx.font = '16px Arial';
    ctx.fillText(SUITS[card.suit], x+4, y+22);
    ctx.textBaseline = 'bottom'; ctx.textAlign = 'end';
    ctx.fillText(rankStr, x+CARD_W-4, y+CARD_H-4);
    ctx.fillText(SUITS[card.suit], x+CARD_W-4, y+CARD_H-20);
  }

  function handleClick(e) {
    const rect = c.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (c.width / rect.width);
    const my = (e.clientY - rect.top) * (c.height / rect.height);

    // Deck click
    if (my < 90 && mx < 70) {
      if (deck.length === 0) {
        deck = waste.reverse();
        waste = [];
        deck.forEach(c => c.faceUp = false);
      } else {
        const card = deck.pop();
        card.faceUp = true;
        waste.push(card);
      }
      draw();
      return;
    }

    // Waste click
    if (my < 90 && mx >= 75 && mx < 135 && waste.length > 0) {
      selected = {source: 'waste', cards: [waste[waste.length-1]]};
      drawSelection(mx, my);
      return;
    }

    // Foundation click
    for (let i = 0; i < 4; i++) {
      if (my < 90 && mx >= FOUNDATION_X[i] && mx < FOUNDATION_X[i] + CARD_W) {
        if (selected) {
          if (selected.source === 'waste' || selected.source === 'column') {
            const card = selected.cards[0];
            const dest = foundations[i];
            if (dest.length === 0 && card.rank === 1) {
              dest.push(selected.cards.shift());
              if (selected.source === 'waste') waste.pop();
              else popColumn(selected.col, selected.idx);
              moves++;
              selected = null;
              checkWin();
            } else if (dest.length > 0 && dest[dest.length-1].suit === card.suit && dest[dest.length-1].rank === card.rank - 1) {
              dest.push(selected.cards.shift());
              if (selected.source === 'waste') waste.pop();
              else popColumn(selected.col, selected.idx);
              moves++;
              selected = null;
              checkWin();
            }
          }
        }
        draw(); return;
      }
    }

    // Column click
    for (let i = 0; i < 7; i++) {
      const cx = 5 + i * 80;
      if (mx >= cx && mx < cx + CARD_W) {
        if (selected) {
          if (selected.source !== 'column' && selected.cards.length > 0) {
            // Place card on column
            const card = selected.cards[0];
            const col = columns[i];
            if (col.length === 0 && card.rank === 13) {
              col.push(card);
              if (selected.source === 'waste') waste.pop();
              moves++;
              selected = null; draw(); return;
            } else if (col.length > 0) {
              const top = col[col.length-1];
              if (top.faceUp && top.rank === card.rank + 1 && SUIT_COLORS[top.suit] !== SUIT_COLORS[card.suit]) {
                col.push(card);
                if (selected.source === 'waste') waste.pop();
                moves++;
                selected = null; draw(); return;
              }
            }
          }
        } else {
          // Select from column
          for (let j = columns[i].length - 1; j >= 0; j--) {
            if (columns[i][j].faceUp) {
              const cy = 100 + j * 25;
              if (my >= cy && my < cy + CARD_H) {
                const cards = columns[i].slice(j);
                selected = {source: 'column', col: i, idx: j, cards};
                draw(); return;
              }
            }
          }
        }
        draw(); return;
      }
    }

    selected = null; draw();
  }

  function popColumn(col, idx) {
    const cards = columns[col].splice(idx);
    if (columns[col].length > 0 && !columns[col][columns[col].length-1].faceUp)
      columns[col][columns[col].length-1].faceUp = true;
  }

  function checkWin() {
    for (let f of foundations) if (f.length !== 13) return;
    gameOver = true;
    clearInterval(timer);
    info.textContent = `🎉 你赢了! ${moves}步 ${Math.floor(time/60)}:${(time%60).toString().padStart(2,'0')}`;
    draw();
  }

  function drawSelection(mx, my) {
    if (selected) {
      ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3;
      const c2 = selected.cards[0];
      if (selected.source === 'waste') ctx.strokeRect(76, 6, CARD_W-2, CARD_H-2);
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); clearInterval(timer); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 640); c.style.width = m+'px'; c.style.height = m*0.714+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
