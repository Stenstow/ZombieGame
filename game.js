const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const stats = document.getElementById("stats");

const world = {
  width: 5200,
  height: 3200,
};

const keys = { W:false, A:false, S:false, D:false,
  ArrowLeft: false,
  ArrowRight: false,
  ArrowUp: false,
  ArrowDown: false,
  Shift: false,
  Space: false, Fire: false, Aim: false, E: false, C: false,
  R: false,
  H: false,
};

const flameLife = .54;
const player = {
  x: 2250,
  y: 2010,
  r: 18,
  height: 52, lift: 0, verticalSpeed: 0, zoom: 0,
  slide: 0, slideCooldown: 0,  wasJump: false,
  baseSpeed: 230,
  sprintBoost: 1.65,
  stamina: 100,
  maxStamina: 100,
  health: 100,
  score: 0,
  dirX: 1,
  dirY: 0,
  hitCooldown: 0,
  fireCooldown: 0,
  reloadTime: 0,
  shotAge: 1, equip: 0, stride: 0, gait: 0, lean: 0, stance: 52,
  currentWeapon: 0,
  weapons: [
    { name: "Gewehr", ammo: 30, magSize: 30, reserveAmmo: Infinity, maxReserve: Infinity, reloadTime: 1.5, fireCooldown: 0.1, speed: 860, spread: 0.08, pellets: 1, damage: 0.5, r: 4, type: "bullet", color: "#ffef9d" },
    { name: "Schrotflinte", ammo: 8, magSize: 8, reserveAmmo: 64, maxReserve: 128, reloadTime: 1.5, fireCooldown: 0.8, speed: 700, spread: 0.35, pellets: 10, damage: 1, r: 3, type: "bullet", color: "#f3c153" },
    { name: "Flammenwerfer", unlimited: true, ammo: Infinity, magSize: Infinity, reserveAmmo: Infinity, maxReserve: Infinity, reloadTime: 2.8, fireCooldown: 0.04, speed: 760, spread: 0.095, pellets: 1, damage: 0.4, r: 10, type: "flame", color: "#ff5000" },
    { name: "Sniper", ammo: 5, magSize: 5, reserveAmmo: 45, maxReserve: 90, reloadTime: 2.1, fireCooldown: .94, speed: 2000, spread: .035, pellets: 1, damage: 8, r: 4, type: "bullet", color: "#fff9d5" },
    { name: "MP", ammo: 42, magSize: 42, reserveAmmo: 420, maxReserve: 840, reloadTime: 1.15, fireCooldown: .055, speed: 780, spread: .135, pellets: 1, damage: .42, r: 3, type: "bullet", color: "#81ffed" },
    { name: "Revolver", ammo: 6, magSize: 6, reserveAmmo: 90, maxReserve: 180, reloadTime: 1.7, fireCooldown: .39, speed: 1100, spread: .025, pellets: 1, damage: 2.5, r: 5, type: "bullet", color: "#ffc66a" }
  ]
};

let pitch = 0, yaw = 0, playing = false;

let gameOver = false;
let heliCooldown = 0;
let heliActive = false;
let heliKillsLeft = 0;
let heliTarget = null;
let heliPos = { x: 0, y: 0 };
let heliRot = 0;

let yetiTimer = 30;
let yetiActive = false;
let yetiPos = { x: 0, y: 0 };
let yetiEating = 0;

let muzzleFlash = 0;
let wave = 1;
let waveDelay = 1.2;
let timeNow = 0;
const FINAL_WAVE = 50;
let victory = false;
let waveBanner = 0;
let waveTarget = 0;
let waveSpawned = 0;
let spawnBudget = 0;
let bossesLeft = 0;
let totalKills = 0;

const bullets = [];
const zombies = [];
const medipacks = [];
const buildings = [];
const cityObstacles = [];
const props = [];
const particles = [];

function addBuilding(x, y, w, h, tone = 0) {
  const b = { x, y, w, h, tone };
  buildings.push(b);

  // Perimeter-only colliders: solid walls with better performance.
  const step = 44;
  for (let xx = x + 20; xx < x + w; xx += step) {
    cityObstacles.push({ x: xx, y: y + 20, r: 16 });
    cityObstacles.push({ x: xx, y: y + h - 20, r: 16 });
  }
  for (let yy = y + 20; yy < y + h; yy += step) {
    cityObstacles.push({ x: x + 20, y: yy, r: 16 });
    cityObstacles.push({ x: x + w - 20, y: yy, r: 16 });
  }
}

function generateCity() {
  const cols = 5;
  const rows = 3;
  const blockW = 780;
  const blockH = 820;
  const startX = 190;
  const startY = 180;
  const gapX = 940;
  const gapY = 960;

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const bx = startX + gx * gapX;
      const by = startY + gy * gapY;

      addBuilding(bx + 36, by + 36, blockW - 72, 122, (gx + gy) % 3);
      addBuilding(bx + 36, by + blockH - 160, blockW - 72, 124, (gx + gy + 1) % 3);
      addBuilding(bx + 36, by + 200, 145, blockH - 400, (gx + gy + 2) % 3);
      addBuilding(bx + blockW - 181, by + 200, 145, blockH - 400, (gx + gy) % 3);

      props.push({ x: bx + blockW * 0.5, y: by + blockH * 0.5, r: 18 + ((gx + gy) % 2) * 4 });
      props.push({ x: bx + blockW * 0.5 - 54, y: by + blockH * 0.5 + 34, r: 12 });
      props.push({ x: bx + blockW * 0.5 + 66, y: by + blockH * 0.5 - 26, r: 13 });
    }
  }
}


function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function normalize(x, y) {
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

function circleHit(ax, ay, ar, bx, by, br) {
  const dx = bx - ax;
  const dy = by - ay;
  const rr = ar + br;
  return dx * dx + dy * dy <= rr * rr;
}

function resolveCollisions(entity, radius) {
  for (const b of buildings) {
    const closestX = clamp(entity.x, b.x, b.x + b.w);
    const closestY = clamp(entity.y, b.y, b.y + b.h);
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < radius * radius) {
      const dist = Math.hypot(dx, dy);
      if (dist === 0) {
        const dl = entity.x - b.x;
        const dr = (b.x + b.w) - entity.x;
        const dt = entity.y - b.y;
        const db = (b.y + b.h) - entity.y;
        const minP = Math.min(dl, dr, dt, db);
        if (minP === dl) entity.x = b.x - radius;
        else if (minP === dr) entity.x = b.x + b.w + radius;
        else if (minP === dt) entity.y = b.y - radius;
        else if (minP === db) entity.y = b.y + b.h + radius;
      } else {
        const push = radius - dist;
        entity.x += (dx / dist) * push;
        entity.y += (dy / dist) * push;
      }
    }
  }
}

function obstaclePush(entity, nx, ny, radius) {
  const startY = entity.y;

  // Move X axis first and resolve
  entity.x = nx;
  resolveCollisions(entity, radius);

  // Move Y axis second, taking into account any corner-slides from step 1
  entity.y += (ny - startY);
  resolveCollisions(entity, radius);

  entity.x = clamp(entity.x, radius, world.width - radius);
  entity.y = clamp(entity.y, radius, world.height - radius);
}

function aliveZombieCount() {
  let alive = 0;
  for (const z of zombies) {
    if (z.alive) alive += 1;
  }
  return alive;
}

function isInsideObstacle(x, y, radius) {
  for (const b of buildings) {
    if (x + radius > b.x && x - radius < b.x + b.w &&
      y + radius > b.y && y - radius < b.y + b.h) {
      return true;
    }
  }
  for (const o of cityObstacles) {
    if (Math.hypot(x - o.x, y - o.y) < o.r + radius + 8) return true;
  }
  return false;
}

function nearestAliveZombieDistance(x, y) {
  let best = Infinity;
  for (const z of zombies) {
    if (!z.alive) continue;
    const d = Math.hypot(x - z.x, y - z.y);
    if (d < best) best = d;
  }
  return best;
}

function spawnMedipack(x, y) {
  medipacks.push({
    x,
    y,
    r: 11,
    heal: 28,
    taken: false,
  });
}

// Prefer open approaches to prevent isolated enemies from blocking a wave.
function approach(radius) {
  let best = null, score = -Infinity;
  const offset = Math.random()*Math.PI*2;
  for (let i=0; i<48; i++) {
    const a = offset+i*2.4;
    const d = i<32 ? rand(525,840) : rand(300,520);
    const x = player.x+Math.cos(a)*d, y = player.y+Math.sin(a)*d;
    if (x<radius || y<radius || x>world.width-radius || y>world.height-radius) continue;
    if (isInsideObstacle(x,y,radius)) continue;
    const open = clearPath(player,{x,y});
    const rank = (open?2000:0) + (d>=525?500:0) + Math.min(200,nearestAliveZombieDistance(x,y));
    if(rank>score){score=rank;best={x,y};}
    if(score>=2610) break;
  }
  return best;
}

function spawnZombie(forcedType = null) {
  let type = forcedType;
  if (!type) {
    const heavyChance = clamp(0.08 + wave * 0.005, 0.08, 0.32);
    type = Math.random() < heavyChance ? "heavy" : "normal";
  }

  let hp = 2 + Math.floor(wave / 10);
  let speed = rand(70, 105) + wave * 2;
  let radius = 18;
  let attackDamage = 8;
  let scoreValue = 45;

  if (type === "heavy") {
    hp = 5 + Math.floor(wave / 5);
    speed = rand(56, 82) + wave * 1.25;
    radius = 23;
    attackDamage = 13;
    scoreValue = 110;
  } else if (type === "boss") {
    hp = 24 + wave * 1.5;
    speed = 44 + wave * 0.9;
    radius = 34;
    attackDamage = 22;
    scoreValue = 680;
  }

  const spot = approach(radius);
  if(!spot) return false;
  zombies.push({
    ...spot,
    stalled: 0,
    lastDistance: Infinity,
    r: radius,
    speed,
    hp,
    maxHp: hp,
    type,
    alive: true,
    attackCd: 0,
    attackDamage: attackDamage + Math.floor(wave/6),
    scoreValue,
    wander: Math.random() * Math.PI * 2,
    dirX: 1,
    dirY: 0,
  });
  return true;
}

function feedWave(dt) {
  if (waveSpawned >= waveTarget) return;
  spawnBudget += (1.7 + wave*.095)*dt;
  let alive = aliveZombieCount();
  while (spawnBudget >= 1 && waveSpawned < waveTarget && alive < 8+wave) {
    if (!spawnZombie(bossesLeft ? 'boss' : null)) break;
    if (bossesLeft) bossesLeft--;
    waveSpawned++;
    spawnBudget--;
    alive++;
  }
}

function startWave(level) {
  waveTarget = 10 + 2*level;
  waveSpawned = 0;
  waveBanner = 2;
  spawnBudget = 4 + Math.floor(level/3);
  bossesLeft = level === FINAL_WAVE ? 3 : Number(level%5===0);
  feedWave(0);
}

function maybeStartNextWave(dt) {
  if (gameOver || player.health<=0) return;
  waveBanner = Math.max(0,waveBanner-dt);
  feedWave(dt);
  if (waveSpawned < waveTarget || aliveZombieCount()) return;
  if (wave === FINAL_WAVE) {
    victory = gameOver = true;
    player.score += 5000;
    if(document.pointerLockElement) document.exitPointerLock();
    return;
  }
  waveDelay -= dt;
  if (waveDelay <= 0) {
    zombies.length = 0;
    waveDelay = 1.5;
    player.score += 120;
    for (const w of player.weapons) {
      if(Number.isFinite(w.reserveAmmo)) w.reserveAmmo=Math.min(w.maxReserve,w.reserveAmmo+2*w.magSize);
    }
    startWave(++wave);
  }
}

function switchWeapon(index) {
  if (index >= 0 && index < player.weapons.length && player.currentWeapon !== index) {
    player.currentWeapon = index;
    player.equip = 0.25;
    player.shotAge = 1;
    muzzleFlash = 0;
    player.reloadTime = 0;
    player.fireCooldown = 0.25; // short delay after switching
  }
}

function reload() {
  const w = player.weapons[player.currentWeapon];
  if (w.unlimited || player.reloadTime > 0 || w.ammo === w.magSize || w.reserveAmmo <= 0) return;
  player.reloadTime = w.reloadTime;
}

function fire() {
  if(inLobby) return;
  if (gameOver) return;
  const w = player.weapons[player.currentWeapon];
  if (player.reloadTime > 0 || player.fireCooldown > 0) return;
  if (w.ammo <= 0) {
    reload();
    return;
  }

  player.fireCooldown = w.fireCooldown;
  if (!w.unlimited) w.ammo -= 1;
  muzzleFlash = w.type === "flame" ? 0.075 : 0.06;
  player.shotAge = 0;

  if (w.type !== "flame") {
    particles.push({
      x: player.x + player.dirX * 10,
      y: player.y + player.dirY * 10,
      vx: (player.dirY + (Math.random() - 0.5) * 0.5) * 120,
      vy: (-player.dirX + (Math.random() - 0.5) * 0.5) * 120,
      life: 1.5 + Math.random(),
      type: "shell"
    });
  }

  for (let i = 0; i < w.pellets; i++) {
    const spread = (Math.random() - 0.5) * w.spread * (1 - player.zoom * (player.currentWeapon === 3 ? .98 : .5));
    const c = Math.cos(spread);
    const s = Math.sin(spread);
    const sx = player.dirX * c - player.dirY * s;
    const sy = player.dirX * s + player.dirY * c;

    // add some random speed variation for flamethrower and shotgun
    const varSpeed = w.speed * (1 + (Math.random() - 0.5) * 0.15);

    bullets.push({
      x: player.x, height: player.height, rise: Math.tan(pitch) * varSpeed,
      y: player.y,
      fast: varSpeed > 1200, vx: sx * varSpeed,
      vy: sy * varSpeed,
      life: w.type === "flame" ? flameLife : 0.95,
      r: w.type === "flame" ? (8 + Math.random() * 6) : w.r,
      damage: w.damage,
      type: w.type,
      color: w.color
    });
  }
}

window.addEventListener("keydown", (e) => {
  if (e.key in keys) {
    keys[e.key] = true;
    e.preventDefault();
  }
  if (e.code === "Space") {
    keys.Space = true;
    e.preventDefault();
  }
  if (e.key === "r" || e.key === "R") {
    keys.R = true;
    e.preventDefault();
  }
  if (/^[1-6]$/.test(e.key)) switchWeapon(Number(e.key)-1);
  if (e.code === "KeyV" && !e.repeat) cycleFinish();
  if (e.key === "h" || e.key === "H") callHelicopter();

  if ((e.key === "n" || e.key === "N") && gameOver) {
    window.location.reload();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key in keys) {
    keys[e.key] = false;
    e.preventDefault();
  }
  if (e.code === "Space") {
    keys.Space = false;
    e.preventDefault();
  }
  if (e.key === "r" || e.key === "R") {
    keys.R = false;
    e.preventDefault();
  }
});

// Mobile Controls handling
document.querySelectorAll(".mob-btn").forEach((btn) => {
  const tKey = btn.dataset.key;
  if (!tKey) return;

  const press = (e) => {
    e.preventDefault();
    if(inLobby && tKey==='Fire'){interact();return;}
    if (tKey === 'N' && gameOver) {
      window.location.reload();
      return;
    }
    if (tKey === "Switch") {
      switchWeapon((player.currentWeapon + 1) % player.weapons.length);
      return;
    }
    if (tKey === "H") {
      callHelicopter();
      return;
    }
    keys[tKey] = true;
  };

  const release = (e) => {
    e.preventDefault();
    keys[tKey] = false;
  };

  btn.addEventListener("touchstart", press, { passive: false });
  btn.addEventListener("touchcancel", release);
  btn.addEventListener("touchend", release, { passive: false });
  btn.addEventListener("mousedown", press);
  btn.addEventListener("mouseup", release);
  btn.addEventListener("mouseleave", release);
});

const slideDuration = 0.89;
function updatePlayer(dt) {
  muzzleFlash = Math.max(0, muzzleFlash - dt);
  const forward = Number(keys.W || keys.ArrowUp) - Number(keys.S || keys.ArrowDown);
  const right = Number(keys.D || keys.ArrowRight) - Number(keys.A || keys.ArrowLeft);
  let {x: mx, y: my} = normalize(forward * player.dirX - right * player.dirY,
                                  forward * player.dirY + right * player.dirX);
  const moving = mx !== 0 || my !== 0;
  const aim = (keys.Aim || keys.E) && !player.reloadTime;
  player.zoom += (Number(aim) - player.zoom) * (1 - Math.exp(-18 * dt));
  const sprinting = moving && keys.Shift && !aim && player.stamina > 1;
  player.slideCooldown = Math.max(0, player.slideCooldown - dt);
  if (keys.slideTap && moving && !player.lift && !player.slideCooldown) {
    player.slide = slideDuration;
    player.slideBoost = sprinting ? 3.35 : 2.5;
    player.slideCooldown = 1;
    player.slideX = mx;
    player.slideY = my;
  }
  keys.slideTap = false;
  if (keys.Space && !player.wasJump && !player.lift) {
    player.verticalSpeed = 260;
    player.slide = 0;
  }
  player.wasJump = keys.Space;
  player.verticalSpeed -= 850 * dt;
  player.lift = Math.max(0, player.lift + player.verticalSpeed * dt);
  if (!player.lift) player.verticalSpeed = 0;
  player.slide = Math.max(0, player.slide - dt);
  const low = !player.lift && (keys.C || player.slide > 0);
  const sliding = player.slide > 0;
  const damp = 1 - Math.exp(-16 * dt);
  player.lean += (Number(sliding) - player.lean) * damp;
  player.stance += ((sliding ? 23 : low ? 32 : 52) - player.stance) * damp;
  player.height = player.stance + player.lift;
  player.stride += dt * (sprinting ? 15 : 10);
  const gait = moving && !sliding && !player.lift ? (sprinting ? 1.5 : 0.8) : 0;
  player.gait += (gait - player.gait) * damp;
  let speed = player.baseSpeed * (low ? 0.48 : aim ? 0.68 : sprinting ? player.sprintBoost : 1);
  if (player.slide > 0) {
    mx = player.slideX;
    my = player.slideY;
    speed = player.baseSpeed * (0.65 + (player.slideBoost - 0.65) * player.slide / slideDuration);
  }

  if (sprinting && (!low || player.slide)) player.stamina = clamp(player.stamina - 35 * dt, 0, player.maxStamina);
  else player.stamina = clamp(player.stamina + 22 * dt, 0, player.maxStamina);

  if (moving || player.slide > 0) {
    const nx = player.x + mx * speed * dt;
    const ny = player.y + my * speed * dt;
    const oldX = player.x, oldY = player.y;
    if(inLobby){
      player.x=clamp(nx,-70,396);
      player.y=clamp(ny,-146,146);
    }else obstaclePush(player, nx, ny, player.r);
    if (sliding && Math.hypot(player.x-oldX, player.y-oldY) < speed*dt*0.25) player.slide = 0;
  }

  player.shotAge += dt;
  player.equip = Math.max(0, player.equip - dt);
  if (keys.Fire) fire();
  if (keys.R) reload();

  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if (player.hitCooldown > 0) player.hitCooldown -= dt;


  if (player.reloadTime > 0) {
    player.reloadTime -= dt;
    if (player.reloadTime <= 0) {
      const w = player.weapons[player.currentWeapon];
      const needed = w.magSize - w.ammo;
      const amount = Math.min(needed, w.reserveAmmo);
      w.ammo += amount;
      w.reserveAmmo -= amount;
      player.reloadTime = 0;
    }
  }
}

function updateBullets(dt, fastOnly = false) {
  // Bound travel per collision check for high-speed rounds.
  const split = !fastOnly && dt > .011 && bullets.some(b => b.fast);
  if (split) {
    const steps = Math.ceil(dt/.01);
    for (let n=0; n<steps; n++) updateBullets(dt/steps, true);
  }
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (fastOnly ? !b.fast : split && b.fast) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.height += b.rise * dt;
    b.life -= dt;

    if (b.height < 0 || b.life <= 0 || b.x < 0 || b.y < 0 || b.x > world.width || b.y > world.height) {
      bullets.splice(i, 1);
      continue;
    }

    let consumed = false;
    for (const bldg of buildings) {
      if (b.height > 160 + bldg.tone * 80) continue;
      const closestX = clamp(b.x, bldg.x, bldg.x + bldg.w);
      const closestY = clamp(b.y, bldg.y, bldg.y + bldg.h);
      const dx = b.x - closestX;
      const dy = b.y - closestY;
      if (dx * dx + dy * dy < b.r * b.r) {
        bullets.splice(i, 1);
        consumed = true;
        break;
      }
    }
    if (consumed) continue;

    if (b.height <= 92 && yetiActive && yetiEating <= 0 && circleHit(b.x, b.y, b.r, yetiPos.x, yetiPos.y, 23)) {
      yetiPos.hp -= b.damage;

      if (b.type !== "flame") {
        bullets.splice(i, 1);
      }

      for (let p = 0; p < (b.type === "flame" ? 1 : 3); p++) {
        particles.push({
          x: b.x,
          y: b.y,
          vx: (b.vx * 0.1) + (Math.random() - 0.5) * 100,
          vy: (b.vy * 0.1) + (Math.random() - 0.5) * 100,
          life: 0.3 + Math.random() * 0.3,
          type: "blood"
        });
      }

      if (yetiPos.hp <= 0) {
        yetiActive = false;
        yetiTimer = 30;
        player.score += 2500;
        for (let p = 0; p < 25; p++) {
          particles.push({
            x: yetiPos.x, y: yetiPos.y,
            vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
            life: 0.5 + Math.random(), type: "blood"
          });
        }
      }
      if (b.type !== "flame") continue;
    }

    for (const z of zombies) {
      if (!z.alive) continue;
      if (b.height <= z.r * 4 && circleHit(b.x, b.y, b.r, z.x, z.y, z.r)) {
        z.hp -= b.damage;

        if (b.type !== "flame") {
          bullets.splice(i, 1);
        }

        for (let p = 0; p < (b.type === "flame" ? 1 : 3); p++) {
          particles.push({
            x: b.x,
            y: b.y,
            vx: (b.vx * 0.1) + (Math.random() - 0.5) * 100,
            vy: (b.vy * 0.1) + (Math.random() - 0.5) * 100,
            life: 0.3 + Math.random() * 0.3,
            type: "blood"
          });
        }

        if (z.hp <= 0) {
          z.alive = false;
          player.score += z.scoreValue;
          totalKills += 1;
          if (totalKills % 20 === 0) {
            spawnMedipack(z.x, z.y);
          }
        }
        break;
      }
    }
  }
}

function updateMedipacks() {
  for (const m of medipacks) {
    if (m.taken) continue;
    if (circleHit(player.x, player.y, player.r, m.x, m.y, m.r + 2)) {
      m.taken = true;
      player.health = clamp(player.health + m.heal, 0, 100);
      player.score += 35;
    }
  }
}

function updateZombies(dt) {
  for (const z of zombies) {
    if (!z.alive) continue;

    const dx = player.x - z.x;
    const dy = player.y - z.y;
    const dist = Math.hypot(dx, dy);
    let vx = 0;
    let vy = 0;

    if (dist < z.lastDistance-12 || dist<60) {
      z.lastDistance = dist;
      z.stalled = 0;
    } else if ((z.stalled+=dt)>5) {
      z.stalled = 0;
      z.lastDistance = Infinity;
      if (!clearPath(player,z) || dist>1100) {
        const spot=approach(z.r);
        if (spot) Object.assign(z,spot);
        continue;
      }
    }
    vx = dx / Math.max(dist,.001) * z.speed;
    vy = dy / Math.max(dist,.001) * z.speed;

    const vlen = Math.hypot(vx, vy);
    if (vlen > 1) {
      z.dirX = vx / vlen;
      z.dirY = vy / vlen;
    }

    const nx = z.x + vx * dt;
    const ny = z.y + vy * dt;
    obstaclePush(z, nx, ny, z.r);

    if (dist < z.r + 15 && dist > 0) {
      obstaclePush(z, player.x - dx/dist*(z.r+15), player.y - dy/dist*(z.r+15), z.r);
    }
    if (z.attackCd > 0) z.attackCd -= dt;
    if (circleHit(player.x, player.y, player.r, z.x, z.y, z.r) && z.attackCd <= 0 && player.hitCooldown <= 0) {
      player.health = clamp(player.health - z.attackDamage, 0, 100);
      z.attackCd = z.type === "boss" ? 0.68 : 0.55;
      player.hitCooldown = 0.25;
    }
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function callHelicopter() {
  if(inLobby) return;
  if (heliCooldown <= 0 && !heliActive && !gameOver) {
    heliActive = true;
    heliCooldown = 120; // 2 minutes
    heliKillsLeft = 5;
    heliPos = { x: player.x, y: player.y + 1200 };
    heliTarget = null;
  }
}

function updateHelicopter(dt) {
  if (!heliActive) {
    if (heliCooldown > 0) heliCooldown -= dt;
    if (heliCooldown < 0) heliCooldown = 0;
    return;
  }

  heliRot += dt * 30;

  if (heliKillsLeft <= 0) {
    heliPos.y -= 300 * dt;
    heliPos.x += 100 * dt;
    if (heliPos.y < player.y - 1110) {
      heliActive = false;
    }
    return;
  }

  if (!heliTarget || !heliTarget.alive) {
    heliTarget = null;
    let bestScore = -1;
    for (const z of zombies) {
      if (z.alive) {
        const d = Math.hypot(z.x - player.x, z.y - player.y);
        const score = (z.type === 'boss' ? 5000 : (z.type === 'heavy' ? 1000 : 0)) + Math.max(0, 1500 - d);
        if (score > bestScore) {
          bestScore = score;
          heliTarget = z;
        }
      }
    }
  }

  if (heliTarget) {
    const dx = heliTarget.x - heliPos.x;
    const dy = heliTarget.y - heliPos.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 150) {
      heliPos.x += (dx / dist) * 450 * dt;
      heliPos.y += (dy / dist) * 450 * dt;
    } else {
      heliTarget.hp -= 9999;
      if (heliTarget.hp <= 0) {
        heliTarget.alive = false;
        player.score += heliTarget.scoreValue;
        totalKills += 1;

        for (let p = 0; p < 15; p++) {
          particles.push({
            x: heliTarget.x, y: heliTarget.y,
            vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300,
            life: 0.5 + Math.random() * 0.5, type: "blood"
          });
        }
      }
      heliKillsLeft -= 1;
      heliTarget = null;

      for (let i = 0; i < 8; i++) {
        particles.push({
          x: heliPos.x, y: heliPos.y,
          vx: dx * 0.5 + (Math.random() - 0.5) * 150, vy: dy * 0.5 + (Math.random() - 0.5) * 150,
          life: 0.3, type: "shell"
        });
      }
    }
  } else {
    const dx = player.x - heliPos.x;
    const dy = player.y - 300 - heliPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 20) {
      heliPos.x += (dx / dist) * 200 * dt;
      heliPos.y += (dy / dist) * 200 * dt;
    }
  }
}

function updateYeti(dt) {
  if (gameOver && yetiEating <= 0) return;

  if (!yetiActive) {
    yetiTimer -= dt;
    if (yetiTimer <= 0) {
      yetiActive = true;
      yetiEating = 0;
      yetiPos.hp = (2 + Math.floor(wave / 3)) * 3;
      yetiPos.maxHp = yetiPos.hp;
      let validSpawn = false;
      for (let attempts = 0; attempts < 32; attempts++) {
        const angle = Math.random() * Math.PI * 2;
        const tx = player.x + Math.cos(angle) * 1200;
        const ty = player.y + Math.sin(angle) * 1200;
        if (!isInsideObstacle(tx, ty, 23)) {
          yetiPos.x = tx;
          yetiPos.y = ty;
          validSpawn = true;
          break;
        }
      }
      // Fallback if no valid spot found
      if (!validSpawn) {
        yetiPos.x = player.x;
        yetiPos.y = player.y - 1200;
      }
    }
    return;
  }

  if (yetiEating > 0) {
    yetiEating += dt;
    return;
  }

  const dx = player.x - yetiPos.x;
  const dy = player.y - yetiPos.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 15) {
    const yetiSpeed = 410;
    const mx = dx / dist;
    const my = dy / dist;

    const nx = yetiPos.x + mx * yetiSpeed * dt;
    const ny = yetiPos.y + my * yetiSpeed * dt;
    obstaclePush(yetiPos, nx, ny, 23);
  } else {
    yetiEating = 0.01;
    player.health = 0;
    gameOver = true;
    for (let p = 0; p < 40; p++) {
      particles.push({
        x: player.x, y: player.y,
        vx: (Math.random() - 0.5) * 400, vy: (Math.random() - 0.5) * 400,
        life: 1 + Math.random(), type: "blood"
      });
    }
  }
}

function drawOverlay() {
  ctx.fillStyle = "rgba(12, 16, 10, 0.56)";
  ctx.fillRect(16, canvas.height - 84, 240, 14);
  ctx.fillRect(16, canvas.height - 60, 240, 14);

  ctx.fillStyle = "#ea6666";
  ctx.fillRect(16, canvas.height - 84, 240 * (player.health / 100), 14);
  ctx.fillStyle = "#79f7a8";
  ctx.fillRect(16, canvas.height - 60, 240 * (player.stamina / player.maxStamina), 14);

  ctx.fillStyle = "#ffffff";
  ctx.font = "13px Segoe UI";
  ctx.fillText("Leben", 16, canvas.height - 89);
  ctx.fillText("Ausdauer", 16, canvas.height - 65);

  ctx.fillStyle = "rgba(12, 16, 10, 0.56)";
  ctx.fillRect(16, canvas.height - 36, 120, 14);

  if (heliCooldown <= 0) {
    ctx.fillStyle = "#44aaff";
    ctx.fillRect(16, canvas.height - 36, 120, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Heli BEREIT (H)", 16, canvas.height - 41);
  } else {
    const ratio = 1 - (heliCooldown / 120);
    ctx.fillStyle = "rgba(68, 170, 255, 0.4)";
    ctx.fillRect(16, canvas.height - 36, 120 * ratio, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`Heli: ${Math.ceil(heliCooldown)}s`, 16, canvas.height - 41);
  }

  // Yeti Ladebalken
  ctx.fillStyle = "rgba(12, 16, 10, 0.56)";
  ctx.fillRect(146, canvas.height - 36, 120, 14);

  if (yetiActive) {
    ctx.fillStyle = "#ff2222";
    ctx.fillRect(146, canvas.height - 36, 120, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("YETI IST HIER!", 146, canvas.height - 41);
  } else {
    const ratio = 1 - (yetiTimer / 30);
    ctx.fillStyle = "rgba(255, 60, 60, 0.4)";
    ctx.fillRect(146, canvas.height - 36, 120 * ratio, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`Yeti in: ${Math.ceil(yetiTimer)}s`, 146, canvas.height - 41);
  }

  const w = player.weapons[player.currentWeapon];
  let resText = w.reserveAmmo === Infinity ? "∞" : w.reserveAmmo;
  const ammoText = w.unlimited ? w.name + ": ∞" : player.reloadTime > 0
    ? `Nachladen... ${Math.ceil(player.reloadTime * 10) / 10}s`
    : `${w.name}: ${w.ammo}/${resText}`;

  ctx.fillStyle = "rgba(12,16,10,0.62)";
  ctx.fillRect(canvas.width - 250, canvas.height - 52, 234, 36);
  ctx.fillStyle = "#f2f2f2";
  ctx.font = "700 18px Segoe UI";
  ctx.fillText(ammoText, canvas.width - 240, canvas.height - 28);

  if (player.hitCooldown > 0) {
    ctx.fillStyle = `rgba(255,50,50,${player.hitCooldown * 0.38})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function drawMinimap() {
  const w = 174;
  const h = 108;
  const x = canvas.width - w - 14;
  const y = 14;

  const sx = w / world.width;
  const sy = h / world.height;

  ctx.fillStyle = "rgba(12,16,10,0.74)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = "#4a525a";
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

  ctx.fillStyle = "#202630";
  for (const b of buildings) {
    ctx.fillRect(x + b.x * sx, y + b.y * sy, Math.max(1, b.w * sx), Math.max(1, b.h * sy));
  }

  ctx.fillStyle = "#d84d4d";
  for (const z of zombies) {
    if (!z.alive) continue;
    if (z.type === "boss") {
      ctx.fillStyle = "#b45aff";
      ctx.fillRect(x + z.x * sx - 2, y + z.y * sy - 2, 5, 5);
      ctx.fillStyle = "#d84d4d";
    } else {
      ctx.fillRect(x + z.x * sx - 1, y + z.y * sy - 1, 3, 3);
    }
  }

  ctx.fillStyle = "#f3f3f3";
  for (const m of medipacks) if (!m.taken) ctx.fillRect(x + m.x * sx - 1, y + m.y * sy - 1, 2, 2);

  ctx.beginPath();
  ctx.moveTo(x + player.x*sx,y + player.y*sy);
  ctx.arc(x + player.x*sx,y + player.y*sy,24,yaw-.8,yaw+.8);
  ctx.fillStyle = "#62ffdb88";
  ctx.fill();
  for(const guard of guards){
    ctx.fillStyle='#'+guard.color.toString(16);
    ctx.fillRect(x+guard.x*sx-1.5,y+guard.y*sy-1.5,3,3);
  }
  ctx.fillStyle = "#f5f7ff";
  ctx.fillRect(x + player.x * sx - 2, y + player.y * sy - 2, 4, 4);
}

function drawGameOver() {
  ctx.fillStyle = "rgba(0,0,0,0.52)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 54px Segoe UI";
  ctx.textAlign = "center";
  const gameOverText = victory ? "SIEG · 50 WELLEN GESCHAFFT!" : yetiEating > 0 ? "VOM YETI GEFRESSEN!" : "DU BIST GEFALLEN";
  ctx.fillText(gameOverText, canvas.width / 2, canvas.height / 2 - 18);
  ctx.font = "600 24px Segoe UI";
  ctx.fillText(`Welle ${wave}/50  ·  ${player.score} Punkte  ·  N für Neustart`, canvas.width / 2, canvas.height / 2 + 22);
  ctx.textAlign = "left";

  const restartBtn = document.getElementById("btnRestart");
  if (restartBtn && restartBtn.style.display === "none") {
    restartBtn.style.display = "flex";
  }
}

function updateStats() {
  const alive = zombies.filter((z) => z.alive).length;
  const remaining = Math.max(waveTarget - waveSpawned, 0) + alive;
  const bossAlive = zombies.some((z) => z.alive && z.type === "boss") ? " | Boss: Ja" : "";
  stats.textContent = activeMap.name+" | "+`Leben: ${Math.round(player.health)} | Welle: ${wave}/50 | Zombies: ${alive}/${remaining}${bossAlive} | Score: ${player.score}`;
}

function spawnPatrol(){
startWave(wave);
// First patrol in the starting street.
for (let i = 0; i < 4; i++) Object.assign(zombies[i], { x: 2770 + 95*i, y: 1960 + (i%3)*56 });

}
let prev = performance.now();
function loop(ts) {
  const dt = Math.min((ts - prev) / 1000, 0.033);
  prev = ts;
  if (!playing && !gameOver) { requestAnimationFrame(loop); return; }
  timeNow = ts;
  if(inLobby){
    updatePlayer(dt);
    renderLobby();
    requestAnimationFrame(loop);
    return;
  }

  if (playing && !gameOver) {
    updatePlayer(dt);
    updateGuard(dt);
    updateBullets(dt);
    updateParticles(dt);
    updateMedipacks();
    updateZombies(dt);
    updateHelicopter(dt);
    updateYeti(dt);
    maybeStartNextWave(dt);

    if (player.health <= 0) gameOver = true;
  } else if (gameOver) {
    updateYeti(dt);

  }

  renderFPS();
  drawOverlay();
  drawMinimap();
  guardStatus();
  if (!gameOver && waveBanner>0) {
    ctx.save();
    ctx.fillStyle='#0c1423db';
    ctx.fillRect(350,16,400,46);
    ctx.fillStyle=wave%5===0?'#ffad57':'#fff';
    ctx.textAlign='center';ctx.font='bold 23px Segoe UI';
    const title=wave===FINAL_WAVE?'FINALE · 3 BOSSE':wave%5===0?'BOSSWELLE':'WELLE';
    ctx.fillText(title+'   '+wave+' / 50',550,47);
    ctx.restore();
  }
  if (gameOver) drawGameOver();
  updateStats();


  requestAnimationFrame(loop);
}
