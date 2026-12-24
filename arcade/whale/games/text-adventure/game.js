/* Text Adventure (文字冒险) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const GID = 'text-adventure';
  c.width = 400; c.height = 400;
  
  let state, story, currentId, hp, gold, inventory, flags;

  function init() {
    hp = 100; gold = 0; inventory = []; flags = {};
    state = 'start';
    currentId = 'start';
    createUI();
    showStory('start');
  }

  const STORY = {
    'start': {
      text: '🌅 你醒来时发现自己身处一个古老的城堡。面前有三条路。',
      choices: [
        {text: '🚪 走进大厅', next: 'hall', req: null, effect: null},
        {text: '🌲 探索花园', next: 'garden', req: null, effect: null},
        {text: '⬇️ 走下地窖', next: 'cellar', req: null, effect: null}
      ]
    },
    'hall': {
      text: '🏰 大厅里有一个宝箱和一幅诡异的画像。',
      choices: [
        {text: '📦 打开宝箱', next: 'treasure', req: null, effect: null},
        {text: '🖼️ 检查画像', next: 'portrait', req: null, effect: null},
        {text: '↩️ 回到走廊', next: 'start', req: null, effect: null}
      ]
    },
    'treasure': {
      text: '✨ 你获得了一把生锈的钥匙和 50 金币!',
      choices: [
        {text: '↩️ 返回', next: 'hall', req: null, effect: 'getkey'}
      ]
    },
    'portrait': {
      text: '👁️ 画像的眼睛似乎在看你... 你感到一阵寒意，损失 10 HP。',
      choices: [
        {text: '↩️ 快点离开', next: 'hall', req: null, effect: 'dmg10'}
      ]
    },
    'garden': {
      text: '🌷 花园里有一口古井，还能看到一个密室入口。',
      choices: [
        {text: '🕳️ 跳进井里', next: 'well', req: null, effect: null},
        {text: '🗝️ 用钥匙打开密室', next: 'secret', req: 'getkey', effect: null},
        {text: '↩️ 回到走廊', next: 'start', req: null, effect: null}
      ]
    },
    'well': {
      text: '💀 井里有毒气! 你失去了 30 HP... 艰难地爬了出来。',
      choices: [
        {text: '😮‍💨 回到花园', next: 'garden', req: null, effect: 'dmg30'}
      ]
    },
    'secret': {
      text: '🏆 密室里有神器「圣光之剑」! 你获得了强大的武器!',
      choices: [
        {text: '🗡️ 拿起圣剑', next: 'garden', req: null, effect: 'getsword'}
      ]
    },
    'cellar': {
      text: '🕯️ 地窖阴暗潮湿，你能听到奇怪的声响。',
      choices: [
        {text: '🔦 深入探索', next: 'deepcellar', req: null, effect: null},
        {text: '↩️ 回到走廊', next: 'start', req: null, effect: null}
      ]
    },
    'deepcellar': {
      text: '👻 一个骷髅骑士挡住了去路! 如果不打败它就无法离开!',
      choices: [
        {text: '⚔️ 战斗!', next: 'battle', req: 'getsword', effect: null},
        {text: '🏃 逃离!', next: 'start', req: null, effect: 'dmg20'}
      ]
    },
    'battle': {
      text: '🌟 圣剑发出耀眼的光芒! 你击败了骷髅骑士! 「圣殿宝藏」属于你了!!',
      choices: [
        {text: '🎉 通关! 按空格读取新游戏', next: 'win', req: null, effect: 'win'}
      ]
    },
    'win': {
      text: '🎊 恭喜通关!! 你已探索完整个城堡。按空格重新开始。',
      choices: []
    }
  };

  function createUI() {
    const old = document.getElementById('adventure-ui');
    if (old) old.remove();
    const div = document.createElement('div');
    div.id = 'adventure-ui';
    div.innerHTML = `<p id="adv-text" style="margin:10px;padding:15px;background:#1a1a2e;border-radius:10px;min-height:150px;text-align:left;"></p><div id="adv-choices" style="display:flex;flex-direction:column;gap:8px;margin:10px;text-align:left;"></div>`;
    c.parentElement.appendChild(div);
  }

  function applyEffect(effect) {
    if (!effect) return;
    if (effect === 'getkey') { inventory.push('key'); flags.hasKey = true; gold += 50; }
    if (effect === 'dmg10') { hp -= 10; }
    if (effect === 'dmg30') { hp -= 30; }
    if (effect === 'getsword') { inventory.push('sword'); flags.hasSword = true; }
    if (effect === 'win') {
      const hs = parseInt(localStorage.getItem(GID) || '0');
      if (inventory.includes('sword') && inventory.includes('key')) {
        const score = hp + gold * 2;
        if (score > hs) localStorage.setItem(GID, score);
      }
    }
    cf = document.getElementById('fill');
  }

  function showStory(id) {
    currentId = id;
    const s = STORY[id];
    const textEl = document.getElementById('adv-text');
    if (!textEl) return;
    textEl.innerHTML = `<strong>❤️ ${hp}</strong> | 🪙 ${gold} | 🎒 ${inventory.join(', ') || '空'}<br><br>${s.text}`;
    const choicesEl = document.getElementById('adv-choices');
    choicesEl.innerHTML = '';
    
    if (id === 'win') {
      choicesEl.innerHTML = '<button class="adv-btn" onclick="window.dispatchEvent(new KeyboardEvent(\'keydown\', {key: \' \'}))">按空格重来</button>';
      window.dispatchEvent(new KeyboardEvent('keydown', {key:' ', bubbles:true}));
      // Special: reset after showing
      setTimeout(() => init(), 3000);
      return;
    }

    s.choices.forEach((ch, i) => {
      if (ch.req && !flags[ch.req]) return;
      const btn = document.createElement('button');
      btn.textContent = ch.text;
      btn.style.cssText = 'padding:10px;font-size:14px;border-radius:8px;background:#2a2a4e;color:#fff;border:1px solid #00d4ff;cursor:pointer;text-align:left;';
      btn.onclick = function() {
        applyEffect(ch.effect);
        if (hp <= 0) {
          textEl.innerHTML = '💀 你死了... 按空格重新开始';
          setTimeout(() => init(), 2000);
          return;
        }
        showStory(ch.next);
      };
      choicesEl.appendChild(btn);
    });
  }

  function keyHandler(e) {
    if (e.key === ' ') {
      e.preventDefault();
      if (hp <= 0 || currentId === 'win') init();
    }
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
