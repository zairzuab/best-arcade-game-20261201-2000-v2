// Ember Moth — the world: lantern, moth, enemies, bullets, pickups and the score.
// Pure simulation, no drawing and no DOM: given a fixed step and an input it advances
// the state, so the live game and the screenshot scenes run exactly the same rules.
import { FIELD, LANTERN, PLAYER, GAME, ENEMIES, WAVES, TAU } from './config.js';

export const KIND_MOTE = 'mote';
export const KIND_DARTER = 'darter';
export const KIND_SPLITTER = 'splitter';
export const KIND_BRUTE = 'brute';
export const KIND_RAPID = 'rapid';
export const KIND_SPREAD = 'spread';
export const KIND_SHIELD = 'shield';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_PICKUP = 8;

/** Deterministic random source: the same seed always deals the same night. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickSpawnEdge(rand) {
  const side = Math.floor(rand() * 4);
  const m = 30;
  if (side === 0) return { x: m + rand() * (FIELD.width - 2 * m), y: -m };
  if (side === 1) return { x: m + rand() * (FIELD.width - 2 * m), y: FIELD.height + m };
  if (side === 2) return { x: -m, y: m + rand() * (FIELD.height - 2 * m) };
  return { x: FIELD.width + m, y: m + rand() * (FIELD.height - 2 * m) };
}

function waveRoster(wave, rand) {
  const roster = [];
  const count = WAVES.baseCount + (wave - 1) * WAVES.perWave;
  for (let i = 0; i < count; i += 1) {
    let kind = KIND_MOTE;
    const roll = rand();
    if (wave >= 5 && roll < 0.10) kind = KIND_BRUTE;
    else if (wave >= 3 && roll < 0.28) kind = KIND_SPLITTER;
    else if (wave >= 2 && roll < 0.55) kind = KIND_DARTER;
    roster.push(kind);
  }
  return roster;
}

export function createWorld(seed = 20261201) {
  const world = {
    rand: mulberry32(seed),
    state: null,
  };
  world.reset = () => {
    world.state = {
      time: 0,
      score: 0,
      best: 0,
      flames: GAME.startFlames,
      wave: 1,
      combo: 0,
      comboTimer: 0,
      multiplier: 1,
      kills: 0,
      shots: 0,
      waveState: 'fighting',
      waveBanner: 0,
      betweenTimer: 0,
      rapidTimer: 0,
      spreadTimer: 0,
      spawnQueue: [],
      spawnTimer: 0,
      surgeTimer: 5,
      lanternFlicker: 0,
      shake: 0,
      player: {
        x: FIELD.width / 2, y: FIELD.height / 2 + 170,
        vx: 0, vy: 0, angle: -Math.PI / 2, flap: 0,
        fireTimer: 0, invulnerable: 0, shield: 0,
      },
      bullets: [],
      enemies: [],
      particles: [],
      pickups: [],
      floaters: [],
      stars: [],
      // Drifting pollen-fireflies: pure ambience, they fill the night and never collide.
      ambients: [],
    };
    const s = world.state;
    for (let i = 0; i < 90; i += 1) {
      s.stars.push({
        x: world.rand() * FIELD.width, y: world.rand() * FIELD.height,
        r: 0.6 + world.rand() * 1.8, tw: world.rand() * TAU, sp: 0.4 + world.rand() * 1.4,
      });
    }
    for (let i = 0; i < 42; i += 1) {
      s.ambients.push({
        x: world.rand() * FIELD.width, y: world.rand() * FIELD.height,
        r: 1.5 + world.rand() * 2.2, phase: world.rand() * TAU,
        rise: 5 + world.rand() * 11,
      });
    }
    world.startWave(1);
  };
  world.startWave = (wave) => {
    const s = world.state;
    s.wave = wave;
    s.waveState = 'fighting';
    s.waveBanner = 2.2;
    s.spawnQueue = waveRoster(wave, world.rand);
    s.spawnTimer = 0.6;
  };
  world.reset();
  return world;
}

function spawnEnemy(world, kind) {
  const s = world.state;
  const def = ENEMIES[kind];
  const at = pickSpawnEdge(world.rand);
  const speed = def.speed * Math.pow(WAVES.speedGrowth, s.wave - 1);
  s.enemies.push({
    kind, x: at.x, y: at.y, radius: def.radius, hp: def.hp, maxHp: def.hp,
    speed, score: def.score, color: def.color,
    angle: Math.atan2(LANTERN.y - at.y, LANTERN.x - at.x),
    wobble: world.rand() * TAU, wobbleSpeed: 1 + world.rand() * 2,
    dartTimer: 1 + world.rand() * 2, flash: 0, born: s.time,
  });
}

function burst(s, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * TAU;
    const v = speed * (0.3 + Math.random() * 0.7);
    s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.8 + Math.random() * 0.6, max: 1.4, color, r: 2 + Math.random() * 3 });
  }
}

function addFloater(s, x, y, text, color) {
  s.floaters.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

function dropPickup(world, x, y) {
  const s = world.state;
  if (world.rand() > GAME.powerUpChance) return;
  const kinds = [KIND_RAPID, KIND_SPREAD, KIND_SHIELD];
  const kind = kinds[Math.floor(world.rand() * kinds.length)];
  s.pickups.push({ kind, x, y, vx: (world.rand() - 0.5) * 40, vy: 30 + world.rand() * 30, life: GAME.powerUpSeconds, r: 13 });
}

function hurtLantern(world, reason) {
  const s = world.state;
  if (s.flames <= 0) return EVENT_NONE;
  s.flames -= 1;
  s.combo = 0;
  s.multiplier = 1;
  s.lanternFlicker = 0.9;
  s.shake = 10;
  burst(s, LANTERN.x, LANTERN.y, '#ffd166', 26, 260);
  addFloater(s, LANTERN.x, LANTERN.y - 70, reason, '#ff6b6b');
  if (s.flames <= 0) return EVENT_OVER;
  return EVENT_HIT;
}

/** Advance the world one fixed step. `input` is {mx, my, firing, moveX, moveY}. */
export function stepWorld(world, dt, input) {
  const s = world.state;
  let events = EVENT_NONE;
  s.time += dt;
  if (s.waveBanner > 0) s.waveBanner -= dt;
  if (s.lanternFlicker > 0) s.lanternFlicker -= dt;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 26);

  const p = s.player;
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.shield > 0) p.shield -= dt;

  // --- player movement: keyboard vector, or drift toward the mouse ---
  let mx = input.moveX || 0;
  let my = input.moveY || 0;
  if (mx === 0 && my === 0 && input.mouseMove) {
    const dx = input.mx - p.x;
    const dy = input.my - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) { mx = dx / d; my = dy / d; }
  }
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  p.vx = mx * PLAYER.speed;
  p.vy = my * PLAYER.speed;
  p.x = Math.min(FIELD.width - 24, Math.max(24, p.x + p.vx * dt));
  p.y = Math.min(FIELD.height - 24, Math.max(24, p.y + p.vy * dt));
  p.flap += dt * (len > 0.1 ? 26 : 12);
  p.angle = Math.atan2(input.my - p.y, input.mx - p.x);

  // --- firing: toward the mouse, or at the nearest gloom when Space is held ---
  p.fireTimer -= dt;
  let aimX = input.mx;
  let aimY = input.my;
  if (input.autoAim) {
    let best = null;
    let bestD = Infinity;
    for (const e of s.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best) { aimX = best.x; aimY = best.y; }
  }
  const wantFire = input.firing || input.autoAim;
  if (wantFire && p.fireTimer <= 0) {
    const interval = PLAYER.fireInterval * (s.rapidTimer > 0 ? 0.55 : 1);
    p.fireTimer = interval;
    s.shots += 1;
    const base = Math.atan2(aimY - p.y, aimX - p.x);
    const shots = s.spreadTimer > 0 ? [-0.16, 0, 0.16] : [0];
    for (const off of shots) {
      const a = base + off;
      s.bullets.push({
        x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 22,
        vx: Math.cos(a) * PLAYER.bulletSpeed, vy: Math.sin(a) * PLAYER.bulletSpeed,
        r: PLAYER.bulletRadius, life: 1.1,
      });
    }
  }
  if (s.rapidTimer > 0) s.rapidTimer -= dt;
  if (s.spreadTimer > 0) s.spreadTimer -= dt;

  // --- spawning: a steady trickle, plus a surge of two at once every few seconds ---
  if (s.spawnQueue.length > 0) {
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      const interval = Math.max(WAVES.spawnIntervalMin, WAVES.spawnIntervalStart - s.wave * 0.07);
      s.spawnTimer = interval;
      spawnEnemy(world, s.spawnQueue.shift());
    }
    s.surgeTimer -= dt;
    if (s.surgeTimer <= 0 && s.spawnQueue.length >= 2) {
      s.surgeTimer = 6 + world.rand() * 3;
      spawnEnemy(world, s.spawnQueue.shift());
      spawnEnemy(world, s.spawnQueue.shift());
      addFloater(s, LANTERN.x, LANTERN.y - 90, 'SURGE!', '#ff5d8f');
    }
  }

  // --- enemies drift toward the lantern, with their own wobble and darts ---
  for (const e of s.enemies) {
    e.flash = Math.max(0, e.flash - dt * 6);
    e.wobble += dt * e.wobbleSpeed;
    const toLantern = Math.atan2(LANTERN.y - e.y, LANTERN.x - e.x);
    let speed = e.speed;
    if (e.kind === KIND_DARTER) {
      e.dartTimer -= dt;
      if (e.dartTimer <= 0) { e.dartTimer = 1.6 + world.rand(); speed = e.speed * 2.1; }
    }
    const wob = e.kind === KIND_MOTE ? Math.sin(e.wobble) * 0.5 : Math.sin(e.wobble) * 0.18;
    const a = toLantern + wob;
    e.x += Math.cos(a) * speed * dt;
    e.y += Math.sin(a) * speed * dt;
    e.angle = toLantern;
  }

  // --- bullets fly ---
  for (const b of s.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  s.bullets = s.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20);

  // --- bullets vs enemies: risk pays — close kills and chains multiply the score ---
  for (const b of s.bullets) {
    for (const e of s.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.radius + b.r) {
        b.life = 0;
        e.hp -= 1;
        e.flash = 1;
        if (e.hp <= 0) {
          s.kills += 1;
          const distToLantern = Math.hypot(e.x - LANTERN.x, e.y - LANTERN.y);
          let gained = e.score;
          if (distToLantern < GAME.closeCallDistance) {
            gained += GAME.closeCallBonus;
            addFloater(s, e.x, e.y - 18, 'CLOSE CALL! +' + GAME.closeCallBonus, '#ffd166');
          }
          if (s.comboTimer > 0) s.combo = Math.min(GAME.maxCombo, s.combo + 1);
          else s.combo = 1;
          s.comboTimer = GAME.comboWindowSeconds;
          s.multiplier = s.combo;
          gained *= s.multiplier;
          s.score += gained;
          addFloater(s, e.x, e.y, '+' + gained, '#ffffff');
          burst(s, e.x, e.y, e.color, e.kind === KIND_BRUTE ? 30 : 14, 220);
          if (e.kind === KIND_SPLITTER) {
            for (let i = 0; i < 2; i += 1) {
              s.enemies.push({
                kind: KIND_MOTE, x: e.x + (i === 0 ? -14 : 14), y: e.y,
                radius: ENEMIES.mote.radius, hp: 1, maxHp: 1,
                speed: ENEMIES.mote.speed * 1.25, score: ENEMIES.mote.score, color: ENEMIES.mote.color,
                angle: 0, wobble: world.rand() * TAU, wobbleSpeed: 2, dartTimer: 0, flash: 0, born: s.time,
              });
            }
          }
          dropPickup(world, e.x, e.y);
        }
        break;
      }
    }
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0);

  // --- combo clock ---
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) { s.combo = 0; s.multiplier = 1; }
  }

  // --- enemies reach the lantern: a flame dies ---
  for (const e of s.enemies) {
    const d = Math.hypot(e.x - LANTERN.x, e.y - LANTERN.y);
    if (d < LANTERN.radius + e.radius * 0.6) {
      e.hp = 0;
      const ev = hurtLantern(world, 'THE LANTERN DIMS!');
      events |= ev;
      if (ev & EVENT_OVER) return events;
    }
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0);

  // --- enemies touch the moth: a flame dies, unless the shield eats it ---
  if (p.invulnerable <= 0) {
    for (const e of s.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < e.radius + PLAYER.radius * 0.8) {
        e.hp = 0;
        burst(s, p.x, p.y, '#ffb020', 18, 240);
        if (p.shield > 0) {
          p.shield = 0;
          addFloater(s, p.x, p.y - 24, 'SHIELD HELD!', '#7df9ff');
          p.invulnerable = PLAYER.invulnerableSeconds;
        } else {
          const ev = hurtLantern(world, 'LUMA IS STRUCK!');
          events |= ev;
          p.invulnerable = PLAYER.invulnerableSeconds;
          if (ev & EVENT_OVER) return events;
        }
        break;
      }
    }
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0);

  // --- pickups drift and get collected ---
  for (const pk of s.pickups) {
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    pk.life -= dt;
    const d = Math.hypot(pk.x - p.x, pk.y - p.y);
    if (d < pk.r + PLAYER.radius) {
      pk.life = 0;
      events |= EVENT_PICKUP;
      if (pk.kind === KIND_RAPID) { s.rapidTimer = GAME.powerUpSeconds; addFloater(s, p.x, p.y - 24, 'RAPID GLOW!', '#7df9ff'); }
      if (pk.kind === KIND_SPREAD) { s.spreadTimer = GAME.powerUpSeconds; addFloater(s, p.x, p.y - 24, 'TRIPLE BLOOM!', '#7df9ff'); }
      if (pk.kind === KIND_SHIELD) { p.shield = GAME.powerUpSeconds; addFloater(s, p.x, p.y - 24, 'EMBER SHIELD!', '#7df9ff'); }
      s.score += 25;
    }
  }
  s.pickups = s.pickups.filter((pk) => pk.life > 0);

  // --- ambient pollen drifts upward and wraps, forever ---
  for (const a of s.ambients) {
    a.y -= a.rise * dt;
    a.x += Math.sin(s.time * 0.7 + a.phase) * 9 * dt;
    if (a.y < -12) { a.y = FIELD.height + 12; a.x = world.rand() * FIELD.width; }
    if (a.x < -12) a.x = FIELD.width + 12;
    if (a.x > FIELD.width + 12) a.x = -12;
  }

  // --- particles and floaters fade ---
  for (const pt of s.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
  }
  s.particles = s.particles.filter((pt) => pt.life > 0);
  for (const f of s.floaters) { f.y -= 34 * dt; f.life -= dt; }
  s.floaters = s.floaters.filter((f) => f.life > 0);

  // --- wave cleared: bonus, then the next wave, harder ---
  if (s.spawnQueue.length === 0 && s.enemies.length === 0 && s.waveState === 'fighting') {
    s.waveState = 'cleared';
    const bonus = GAME.waveClearBonus + s.wave * 50;
    s.score += bonus;
    addFloater(s, LANTERN.x, LANTERN.y - 90, 'WAVE ' + s.wave + ' CLEAR! +' + bonus, '#ffd166');
    s.waveBanner = 2.2;
    s.waveState = 'between';
    s.betweenTimer = 1.6;
  }
  if (s.waveState === 'between') {
    s.betweenTimer -= dt;
    if (s.betweenTimer <= 0) {
      world.startWave(s.wave + 1);
      events |= EVENT_WAVE;
    }
  }

  return events;
}
