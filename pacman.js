const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const leftEl = document.getElementById("left");

// 0 = gomme, 1 = mur, 2 = vide (déjà mangé)
const map = [
  "11111111111111111111",
  "10000000001100000001",
  "10111111101101111101",
  "10000000000000000001",
  "10111101111111011101",
  "10000101000001010001",
  "11110101011111010111", 
  "10000001000001000001",
  "10111111011101111101",
  "10000000001100000001",
  "11111111111111111111",
];

const tile = 28;
const rows = map.length;
const cols = map[0].length;

canvas.width = cols * tile;
canvas.height = rows * tile;

let grid = map.map((r) => r.split("").map((c) => Number(c)));

let score = 0;

function countPellets() {
  let n = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid[y][x] === 0) n++;
    }
  }
  return n;
}

let pelletsLeft = countPellets();
leftEl.textContent = pelletsLeft;

const pac = {
  x: 1,
  y: 1,
  dir: { x: 0, y: 0 },
  nextDir: { x: 0, y: 0 },
  mouth: 0,
};

const ghost = {
  x: cols - 2,
  y: 1,
  dir: { x: -1, y: 0 },
};

function isWall(x, y) {
  return grid[y]?.[x] === 1;
}

function tryMove(entity, dir) {
  const nx = entity.x + dir.x;
  const ny = entity.y + dir.y;
  if (!isWall(nx, ny)) {
    entity.x = nx;
    entity.y = ny;
    return true;
  }
  return false;
}

function eat() {
  if (grid[pac.y][pac.x] === 0) {
    grid[pac.y][pac.x] = 2;
    score += 10;
    pelletsLeft--;
    scoreEl.textContent = score;
    leftEl.textContent = pelletsLeft;

    if (pelletsLeft <= 0) {
      setTimeout(() => alert("Bravo ! Niveau terminé 🎉"), 30);
      reset();
    }
  }
}

function reset() {
  grid = map.map((r) => r.split("").map((c) => Number(c)));

  score = 0;
  pac.x = 1;
  pac.y = 1;
  pac.dir = { x: 0, y: 0 };
  pac.nextDir = { x: 0, y: 0 };

  ghost.x = cols - 2;
  ghost.y = 1;
  ghost.dir = { x: -1, y: 0 };

  scoreEl.textContent = score;
  pelletsLeft = countPellets();
  leftEl.textContent = pelletsLeft;
}

function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function sameDir(a, b) {
  return a.x === b.x && a.y === b.y;
}
function oppositeDir(a, b) {
  return a.x === -b.x && a.y === -b.y;
}

function dirsAvailable(x, y) {
  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];
  return dirs.filter((d) => !isWall(x + d.x, y + d.y));
}

// IA simple: aux intersections -> choisit la direction qui rapproche de Pac-Man
function moveGhost() {
  const options = dirsAvailable(ghost.x, ghost.y);

  const atIntersection = options.length >= 3;
  const canContinue = options.some((d) => sameDir(d, ghost.dir));

  if (atIntersection || !canContinue) {
    // éviter demi-tour si possible
    const filtered = options.filter((d) => !oppositeDir(d, ghost.dir));
    const pickFrom = filtered.length ? filtered : options;

    // choisir direction qui réduit la distance vers Pac-Man
    let best = pickFrom[0];
    let bestDist = Infinity;

    for (const d of pickFrom) {
      const nx = ghost.x + d.x;
      const ny = ghost.y + d.y;
      const dist = manhattan(nx, ny, pac.x, pac.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    ghost.dir = best;
  }

  tryMove(ghost, ghost.dir);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // map
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = grid[y][x];

      if (v === 1) {
        ctx.fillStyle = "#1e39ff";
        ctx.fillRect(x * tile, y * tile, tile, tile);
      } else {
        ctx.fillStyle = "#000";
        ctx.fillRect(x * tile, y * tile, tile, tile);

        if (v === 0) {
          ctx.fillStyle = "#ffd87a";
          ctx.beginPath();
          ctx.arc(x * tile + tile / 2, y * tile + tile / 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // pacman
  const px = pac.x * tile + tile / 2;
  const py = pac.y * tile + tile / 2;

  pac.mouth = (pac.mouth + 0.15) % (Math.PI / 2);

  const facing =
    pac.dir.x === 1
      ? 0
      : pac.dir.x === -1
      ? Math.PI
      : pac.dir.y === 1
      ? Math.PI / 2
      : pac.dir.y === -1
      ? -Math.PI / 2
      : 0;

  const moving = pac.dir.x !== 0 || pac.dir.y !== 0;
  const mouthOpen = moving ? pac.mouth : 0;

  ctx.fillStyle = "#ffeb3b";
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, tile * 0.42, facing + mouthOpen, facing + (Math.PI * 2) - mouthOpen);
  ctx.closePath();
  ctx.fill();

  // œil
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(px + 4, py - 6, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // ghost
  const gx = ghost.x * tile + tile / 2;
  const gy = ghost.y * tile + tile / 2;

  ctx.fillStyle = "#ff4d6d";
  ctx.beginPath();
  ctx.arc(gx, gy, tile * 0.38, Math.PI, 0);
  ctx.lineTo(gx + tile * 0.38, gy + tile * 0.38);
  ctx.lineTo(gx - tile * 0.38, gy + tile * 0.38);
  ctx.closePath();
  ctx.fill();

  // yeux fantôme
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(gx - 6, gy - 2, 4, 0, Math.PI * 2);
  ctx.arc(gx + 6, gy - 2, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(gx - 6, gy - 2, 2, 0, Math.PI * 2);
  ctx.arc(gx + 6, gy - 2, 2, 0, Math.PI * 2);
  ctx.fill();
}

function update() {
  // appliquer la direction demandée si possible
  if (!(pac.nextDir.x === pac.dir.x && pac.nextDir.y === pac.dir.y)) {
    const nx = pac.x + pac.nextDir.x;
    const ny = pac.y + pac.nextDir.y;
    if (!isWall(nx, ny)) pac.dir = { ...pac.nextDir };
  }

  // move pac
  if (pac.dir.x !== 0 || pac.dir.y !== 0) {
    tryMove(pac, pac.dir);
    eat();
  }

  // move ghost
  moveGhost();

  // collision
  if (ghost.x === pac.x && ghost.y === pac.y) {
    setTimeout(() => alert("Game Over 👻"), 20);
    reset();
    return;
  }

  draw();
}

// boucle
let last = 0;
const stepMs = 130; // vitesse globale

function loop(ts) {
  if (ts - last > stepMs) {
    last = ts;
    update();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// contrôles
const keyToDir = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  z: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  q: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
};

window.addEventListener("keydown", (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const d = keyToDir[k];
  if (d) {
    e.preventDefault();
    pac.nextDir = d;
  }
});