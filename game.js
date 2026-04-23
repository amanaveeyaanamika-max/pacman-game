const canvas  = document.getElementById('canvas');
const ctx     = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const levelEl = document.getElementById('level');
const uiEl    = document.getElementById('ui');
const controlsEl = document.getElementById('controls');

// ── Level unlock state (session only) ────────────────────────
// unlockedUpTo = highest level index unlocked (0-based)
let unlockedUpTo = 0;

// ── Level Menu ────────────────────────────────────────────────
const levelMenu    = document.getElementById('level-menu');
const levelGrid    = document.getElementById('level-grid');
const menuBtn      = document.getElementById('menu-btn');
const overlayMenuBtn = document.getElementById('overlay-menu-btn');

function buildLevelGrid() {
  levelGrid.innerHTML = '';
  LEVELS.forEach((lvl, i) => {
    const card = document.createElement('div');
    card.className = 'level-card ' + (i <= unlockedUpTo ? 'unlocked' : 'locked');
    card.innerHTML = `
      <div class="card-num">${i + 1}</div>
      <div class="card-name">${lvl.name}</div>
      <div class="lock-icon">${i <= unlockedUpTo ? '▶' : '🔒'}</div>
    `;
    if (i <= unlockedUpTo) {
      card.addEventListener('click', () => launchLevel(i));
    }
    levelGrid.appendChild(card);
  });
}

function showLevelMenu() {
  buildLevelGrid();
  gameActive = false;
  levelMenu.classList.remove('hidden');
  canvas.classList.add('hidden');
  uiEl.classList.add('hidden');
  controlsEl.classList.add('hidden');
  overlay.classList.add('hidden');
}

function launchLevel(idx) {
  levelMenu.classList.add('hidden');
  canvas.classList.remove('hidden');
  uiEl.classList.remove('hidden');
  controlsEl.classList.remove('hidden');
  score = 0; lives = 3; paused = false;
  pauseBtn.textContent = '⏸ Pause';
  scoreEl.textContent = 0;
  renderLives();
  gameOver = false; allWon = false;
  currentLevel = idx;
  startLevel(idx);
  gameActive = true;
}

menuBtn.addEventListener('click', () => showLevelMenu());
overlayMenuBtn.addEventListener('click', () => showLevelMenu());

const pauseBtn = document.getElementById('pause-btn');
function togglePause() {
  if (!gameActive || gameOver || allWon) return;
  paused = !paused;
  pauseBtn.textContent = paused ? '▶ Resume' : '⏸ Pause';
  if (paused) {
    // draw pause overlay on canvas
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ff0';
    ctx.font = 'bold 32px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', canvas.width/2, canvas.height/2 - 10);
    ctx.font = '16px Courier New';
    ctx.fillStyle = '#aaa';
    ctx.fillText('Press P or Escape to resume', canvas.width/2, canvas.height/2 + 20);
    ctx.textAlign = 'left';
  }
}
pauseBtn.addEventListener('click', togglePause);

const CELL = 24, COLS = 19, ROWS = 21;
canvas.width  = COLS * CELL;
canvas.height = ROWS * CELL;

const MAX_LIVES = 5;
const GHOST_COLORS   = ['#f00','#f9c','#0ff','#fa0'];
const PEN_EXIT       = { x:9, y:8 };
const SCATTER_TARGETS = [
  {x:17,y:0},{x:1,y:0},{x:17,y:20},{x:1,y:20},
];

let map, score, lives, currentLevel, gameOver, allWon;
let frightened, frightenTimer, tick, gameStarted;
let pac, pacDir, pacNextDir, ghosts;
let gameActive = false;
let paused = false;

// ── Overlay helpers ───────────────────────────────────────────
const overlay    = document.getElementById('overlay');
const oTitle     = document.getElementById('overlay-title');
const oSub       = document.getElementById('overlay-sub');
const oBtn       = document.getElementById('overlay-btn');

function showOverlay(title, sub, btnText, color, onConfirm) {
  oTitle.textContent = title;
  oTitle.style.color = color || '#ff0';
  oSub.innerHTML     = sub;
  oBtn.textContent   = btnText;
  overlay.classList.remove('hidden');
  oBtn.onclick = () => { overlay.classList.add('hidden'); onConfirm(); };
}

// ── Confetti ──────────────────────────────────────────────────
let celebCanvas, celebCtx, particles = [], celebAnim;

function startCelebration(onDone) {
  if (!celebCanvas) {
    celebCanvas = document.createElement('canvas');
    celebCanvas.id = 'celebrate';
    document.body.appendChild(celebCanvas);
    celebCtx = celebCanvas.getContext('2d');
  }
  celebCanvas.width  = window.innerWidth;
  celebCanvas.height = window.innerHeight;
  celebCanvas.style.display = 'block';

  particles = Array.from({length: 180}, () => ({
    x: Math.random() * celebCanvas.width,
    y: Math.random() * celebCanvas.height - celebCanvas.height,
    r: 6 + Math.random() * 8,
    color: `hsl(${Math.random()*360},100%,60%)`,
    vx: (Math.random() - 0.5) * 4,
    vy: 3 + Math.random() * 5,
    spin: (Math.random() - 0.5) * 0.3,
    angle: Math.random() * Math.PI * 2,
    shape: Math.random() > 0.5 ? 'rect' : 'circle',
  }));

  let frames = 0;
  function animateConfetti() {
    celebCtx.clearRect(0, 0, celebCanvas.width, celebCanvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.angle += p.spin;
      celebCtx.save();
      celebCtx.translate(p.x, p.y);
      celebCtx.rotate(p.angle);
      celebCtx.fillStyle = p.color;
      celebCtx.globalAlpha = Math.max(0, 1 - frames / 220);
      if (p.shape === 'rect') {
        celebCtx.fillRect(-p.r/2, -p.r/4, p.r, p.r/2);
      } else {
        celebCtx.beginPath();
        celebCtx.arc(0, 0, p.r/2, 0, Math.PI*2);
        celebCtx.fill();
      }
      celebCtx.restore();
    });
    frames++;
    if (frames < 240) {
      celebAnim = requestAnimationFrame(animateConfetti);
    } else {
      celebCanvas.style.display = 'none';
      if (onDone) onDone();
    }
  }
  cancelAnimationFrame(celebAnim);
  animateConfetti();
}

// ── Lives display ─────────────────────────────────────────────
function renderLives() {
  livesEl.textContent = '❤'.repeat(lives);
}

// ── Init ──────────────────────────────────────────────────────
function initGame() {
  score = 0; lives = 3; currentLevel = 0;
  gameOver = false; allWon = false;
  scoreEl.textContent = 0;
  renderLives();
  showLevelMenu();
}

function startLevel(idx) {
  const lvl = LEVELS[idx];
  map = lvl.map.map(r => [...r]);
  frightened = false; frightenTimer = 0;
  tick = 0; gameStarted = false;
  gameOver = false; allWon = false;
  levelEl.textContent = idx + 1;
  spawnEntities(lvl);
}

function spawnEntities(lvl) {
  pac = { x:9, y:15, mouthOpen:true };
  pacDir     = { dx:0, dy:0 };
  pacNextDir = { dx:0, dy:0 };
  ghosts = GHOST_COLORS.map((color, i) => ({
    x: 8 + (i % 2), y: 9 + Math.floor(i / 2),
    dx:0, dy:0, color,
    frightened: false, inPen: true,
    releaseAt: i * lvl.releaseInterval,
    moveTimer: 0, speed: lvl.ghostSpeed,
    scatter: SCATTER_TARGETS[i],
    scatterTicks: lvl.scatterTicks,
  }));
}

// ── Input ─────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    togglePause();
    return;
  }
  const map2 = {
    ArrowLeft:{dx:-1,dy:0}, ArrowRight:{dx:1,dy:0},
    ArrowUp:{dx:0,dy:-1},   ArrowDown:{dx:0,dy:1},
    a:{dx:-1,dy:0}, d:{dx:1,dy:0}, w:{dx:0,dy:-1}, s:{dx:0,dy:1},
  };
  if (map2[e.key]) {
    pacNextDir = map2[e.key];
    if (!gameStarted) { gameStarted = true; }
    e.preventDefault();
  }
});

// ── Helpers ───────────────────────────────────────────────────
function isWall(x, y) {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return false;
  return map[y][x] === 1;
}
function wrap(x, y) { return { x:(x+COLS)%COLS, y:(y+ROWS)%ROWS }; }
function ghostCanMove(x, y) { const w=wrap(x,y); return map[w.y][w.x] !== 1; }
function dist(a, b) { return Math.abs(a.x-b.x) + Math.abs(a.y-b.y); }

// ── Level clear handler ───────────────────────────────────────
function handleLevelClear() {
  gameStarted = false;
  const isLast = currentLevel === LEVELS.length - 1;

  // Unlock next level in this session
  if (!isLast && currentLevel + 1 > unlockedUpTo) {
    unlockedUpTo = currentLevel + 1;
  }

  // Bonus life (max MAX_LIVES)
  const gotLife = lives < MAX_LIVES;
  if (gotLife) { lives++; renderLives(); }

  if (isLast) {
    allWon = true;
    startCelebration(() => {
      showOverlay(
        '🎉 YOU DID IT! 🎉',
        `You conquered all ${LEVELS.length} levels!<br>
         Final Score: <strong style="color:#ff0">${score}</strong><br><br>
         ${gotLife ? '❤ +1 Bonus Life awarded!' : ''}`,
        'Play Again',
        '#0f0',
        () => showLevelMenu()
      );
    });
  } else {
    const nextIdx = currentLevel + 1;
    showOverlay(
      `Level ${currentLevel + 1} Clear!`,
      `Well done! Get ready for <strong style="color:#ff0">${LEVELS[nextIdx].name}</strong>.<br><br>
       ${gotLife ? '❤ +1 Bonus Life awarded!' : 'Lives full — no bonus this time.'}`,
      `Start Level ${nextIdx + 1}`,
      '#ff0',
      () => {
        currentLevel = nextIdx;
        startLevel(currentLevel);
      }
    );
  }
}

// ── Update ────────────────────────────────────────────────────
function update() {
  if (gameOver || allWon || !gameStarted) return;
  tick++;
  const lvl = LEVELS[currentLevel];

  if (tick % 8 === 0) {
    const tn = wrap(pac.x + pacNextDir.dx, pac.y + pacNextDir.dy);
    if (!isWall(tn.x, tn.y)) pacDir = { ...pacNextDir };
    const mn = wrap(pac.x + pacDir.dx, pac.y + pacDir.dy);
    if (!isWall(mn.x, mn.y)) { pac.x = mn.x; pac.y = mn.y; }
    pac.mouthOpen = !pac.mouthOpen;

    const cell = map[pac.y][pac.x];
    if (cell === 2) { map[pac.y][pac.x] = 0; score += 10; scoreEl.textContent = score; }
    if (cell === 3) {
      map[pac.y][pac.x] = 0; score += 50; scoreEl.textContent = score;
      frightened = true; frightenTimer = lvl.frightenTicks;
      ghosts.forEach(g => { if (!g.inPen) g.frightened = true; });
    }

    if (!map.some(r => r.includes(2) || r.includes(3))) {
      handleLevelClear();
      return;
    }
  }

  if (frightened && --frightenTimer <= 0) {
    frightened = false;
    ghosts.forEach(g => g.frightened = false);
  }

  ghosts.forEach((g) => {
    if (g.inPen) {
      if (tick >= g.releaseAt) {
        g.x = PEN_EXIT.x; g.y = PEN_EXIT.y;
        g.dx = 0; g.dy = -1; g.inPen = false;
      }
      return;
    }
    g.moveTimer++;
    if (g.moveTimer < (g.frightened ? 18 : g.speed)) return;
    g.moveTimer = 0;
    if (g.scatterTicks > 0) g.scatterTicks--;

    const dirs = [{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1}];
    const rev  = { dx:-g.dx, dy:-g.dy };
    let choices = dirs.filter(d =>
      !(d.dx===rev.dx && d.dy===rev.dy) && ghostCanMove(g.x+d.dx, g.y+d.dy)
    );
    if (!choices.length) choices = dirs.filter(d => ghostCanMove(g.x+d.dx, g.y+d.dy));
    if (!choices.length) return;

    let chosen;
    if (g.frightened) {
      chosen = choices[Math.floor(Math.random() * choices.length)];
    } else if (g.scatterTicks > 0) {
      chosen = choices.reduce((b,d) => dist(wrap(g.x+d.dx,g.y+d.dy),g.scatter) < dist(wrap(g.x+b.dx,g.y+b.dy),g.scatter) ? d : b);
    } else {
      chosen = choices.reduce((b,d) => dist(wrap(g.x+d.dx,g.y+d.dy),pac) < dist(wrap(g.x+b.dx,g.y+b.dy),pac) ? d : b);
    }

    g.dx = chosen.dx; g.dy = chosen.dy;
    const nw = wrap(g.x+g.dx, g.y+g.dy);
    g.x = nw.x; g.y = nw.y;
  });

  ghosts.forEach((g, idx) => {
    if (g.inPen || g.x !== pac.x || g.y !== pac.y) return;
    if (g.frightened) {
      score += 200; scoreEl.textContent = score;
      g.x = 8+(idx%2); g.y = 9+Math.floor(idx/2);
      g.inPen = true; g.frightened = false;
      g.releaseAt = tick + 300; g.scatterTicks = 100;
    } else {
      lives--;
      renderLives();
      if (lives <= 0) {
        gameOver = true;
        showOverlay(
          'GAME OVER',
          `Score: <strong style="color:#ff0">${score}</strong><br>You reached Level ${currentLevel + 1}`,
          'Level Menu',
          '#f44',
          () => showLevelMenu()
        );
      } else {
        gameStarted = false;
        spawnEntities(LEVELS[currentLevel]);
        // brief pause then auto-resume on next keypress
      }
    }
  });
}

// ── Draw ──────────────────────────────────────────────────────
function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = map[r][c];
      const x = c*CELL, y = r*CELL;
      if (cell === 1) {
        ctx.fillStyle = '#1a1aff';
        ctx.fillRect(x, y, CELL, CELL);
        ctx.strokeStyle = '#3333cc';
        ctx.lineWidth = 1;
        ctx.strokeRect(x+1, y+1, CELL-2, CELL-2);
      } else if (cell === 2) {
        ctx.fillStyle = '#ffff99';
        ctx.beginPath();
        ctx.arc(x+CELL/2, y+CELL/2, 2.5, 0, Math.PI*2);
        ctx.fill();
      } else if (cell === 3) {
        const pulse = 4 + Math.sin(tick * 0.15) * 2;
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(x+CELL/2, y+CELL/2, pulse, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }

  // Pac-Man
  const px = pac.x*CELL + CELL/2;
  const py = pac.y*CELL + CELL/2;
  const angle = Math.atan2(pacDir.dy, pacDir.dx) || 0;
  const mouth = pac.mouthOpen ? 0.22 : 0.04;
  ctx.fillStyle = '#ffe000';
  ctx.shadowColor = '#ff0';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, CELL/2-2, angle+mouth*Math.PI, angle+(2-mouth)*Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // Ghosts
  ghosts.forEach((g, idx) => {
    ctx.globalAlpha = g.inPen ? 0.3 : 1;
    const gx = g.x*CELL + CELL/2;
    const gy = g.y*CELL + CELL/2;
    const gr = CELL/2 - 2;

    let color;
    if (g.frightened) {
      color = frightenTimer < 100 && Math.floor(tick/8)%2===0 ? '#fff' : '#0000cc';
    } else {
      color = g.color;
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(gx, gy-2, gr, Math.PI, 0);
    const skirtY = gy + gr - 2;
    ctx.lineTo(gx+gr, skirtY);
    const ww = (gr*2)/3;
    for (let i = 0; i < 3; i++) {
      ctx.quadraticCurveTo(gx+gr-ww*(i+0.5), skirtY+(i%2===0?5:-1), gx+gr-ww*(i+1), skirtY);
    }
    ctx.closePath();
    ctx.fill();

    if (!g.frightened) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(gx-4, gy-4, 3.5, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx+4, gy-4, 3.5, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#00f';
      ctx.beginPath(); ctx.arc(gx-4+g.dx*1.5, gy-4+g.dy*1.5, 2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx+4+g.dx*1.5, gy-4+g.dy*1.5, 2, 0, Math.PI*2); ctx.fill();
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(gx-4, gy-2, 2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx+4, gy-2, 2, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

  // "Press arrow key" hint when paused mid-game
  if (!gameStarted && !gameOver && !allWon) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, canvas.height/2 - 22, canvas.width, 44);
    ctx.fillStyle = '#0ff';
    ctx.font = 'bold 18px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('Press an arrow key to start', canvas.width/2, canvas.height/2 + 7);
    ctx.textAlign = 'left';
  }
}

function loop() {
  if (gameActive && !paused) { update(); draw(); }
  requestAnimationFrame(loop);
}

initGame();
loop();
