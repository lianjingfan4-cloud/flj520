/* Tic Tac Toe */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'tictactoe';
  c.width = 300; c.height = 300;

  let board, turn, gameOver, scoreX, scoreO, draws;
  const SIZE = 3;

  function init() {
    board = Array(9).fill(null);
    turn = 'X';
    gameOver = false;
    scoreX = parseInt(localStorage.getItem(GID+'_X')||'0');
    scoreO = parseInt(localStorage.getItem(GID+'_O')||'0');
    draws = parseInt(localStorage.getItem(GID+'_D')||'0');
    updateInfo();
    draw();
  }

  function updateInfo() {
    info.textContent = `玩家 X: ${scoreX} | 电脑 O: ${scoreO} | 平局: ${draws}`;
  }

  function draw() {
    ctx.fillStyle='#111'; ctx.fillRect(0,0,c.width,c.height);
    const s = c.width/3;
    ctx.strokeStyle='#333'; ctx.lineWidth=2;
    for(let i=1;i<3;i++){
      ctx.beginPath(); ctx.moveTo(i*s,0); ctx.lineTo(i*s,c.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0,i*s); ctx.lineTo(c.width,i*s); ctx.stroke();
    }
    for(let i=0;i<9;i++){
      const x=(i%3)*s, y=Math.floor(i/3)*s;
      if(board[i]==='X'){
        ctx.strokeStyle='#ff6b6b'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.moveTo(x+10,y+10); ctx.lineTo(x+s-10,y+s-10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+s-10,y+10); ctx.lineTo(x+10,y+s-10); ctx.stroke();
      } else if(board[i]==='O'){
        ctx.strokeStyle='#00d4ff'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.arc(x+s/2,y+s/2,s/2-10,0,Math.PI*2); ctx.stroke();
      }
    }
    if(gameOver){
      ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle='#fff'; ctx.font='bold 24px Arial'; ctx.textAlign='center';
      ctx.fillText('游戏结束', c.width/2, c.height/2-10);
      ctx.font='14px Arial'; ctx.fillStyle='#aaa';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+20);
    }
  }

  function checkWin(b){
    const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for(let w of wins){
      if(b[w[0]] && b[w[0]]===b[w[1]] && b[w[1]]===b[w[2]]) return b[w[0]];
    }
    return null;
  }

  function isFull(b){ return b.every(x=>x!==null); }

  function minimax(b, isMax){
    const winner=checkWin(b);
    if(winner==='O') return 1;
    if(winner==='X') return -1;
    if(isFull(b)) return 0;
    if(isMax){
      let best=-Infinity;
      for(let i=0;i<9;i++){
        if(!b[i]){ b[i]='O'; best=Math.max(best,minimax(b,false)); b[i]=null; }
      }
      return best;
    } else {
      let best=Infinity;
      for(let i=0;i<9;i++){
        if(!b[i]){ b[i]='X'; best=Math.min(best,minimax(b,true)); b[i]=null; }
      }
      return best;
    }
  }

  function aiMove(){
    let bestScore=-Infinity, bestMove=null;
    for(let i=0;i<9;i++){
      if(!board[i]){ board[i]='O'; let sc=minimax(board,false); board[i]=null; if(sc>bestScore){bestScore=sc;bestMove=i;} }
    }
    if(bestMove!==null){ board[bestMove]='O'; }
  }

  function handleClick(e){
    if(gameOver||turn==='O') return;
    const rect=c.getBoundingClientRect();
    const scaleX=c.width/rect.width, scaleY=c.height/rect.height;
    const mx=(e.clientX-rect.left)*scaleX, my=(e.clientY-rect.top)*scaleY;
    const col=Math.floor(mx/(c.width/3)), row=Math.floor(my/(c.height/3));
    const idx=row*3+col;
    if(board[idx]) return;
    board[idx]='X';
    const winner=checkWin(board);
    if(winner||isFull(board)){
      endGame(winner); return;
    }
    turn='O';
    setTimeout(()=>{
      aiMove();
      const w2=checkWin(board);
      if(w2||isFull(board)){ endGame(w2); return; }
      turn='X';
      draw();
    },200);
    draw();
  }

  function endGame(w){
    gameOver=true;
    if(w==='X'){ scoreX++; localStorage.setItem(GID+'_X',scoreX); }
    else if(w==='O'){ scoreO++; localStorage.setItem(GID+'_O',scoreO); }
    else { draws++; localStorage.setItem(GID+'_D',draws); }
    updateInfo(); draw();
  }

  function keyHandler(e){
    if(e.key===' '||e.key==='Space'){ e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize(){ const m=Math.min(window.innerWidth-20,400); c.style.width=m+'px'; c.style.height=m+'px'; }
  window.addEventListener('resize',resize); resize();
  init();
})();
