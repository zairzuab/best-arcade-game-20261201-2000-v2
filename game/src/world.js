// Ember Moth — the pure simulation. No canvas, no DOM, no sound here:
// given an arena and a fixed time step, `advance` moves everything one
// step forward. The same code drives live play and the screenshot scenes,
// so a scene frame is always a real game state.

import { STAGE, KEEPER, LANTERN, COMBAT, FOES, GIFT_KINDS, waveRoster } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function shuffleInPlace(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

// A fresh arena. `seed` drives every random choice, so the same seed
// always replays the same game.
export function newArena(seed) {
  const rand = mulberry32(seed);
  const arena = {
    rand,
    clock: 0,
    screen: 'title', // 'title' | 'play' | 'over'
    attract: true,
    paused: false,
    over: false,
    keeper: {
      x: STAGE.centreX,
      y: KEEPER.startY,
      vx: 0,
      vy: 0,
      facing: -Math.PI / 2,
      cooldown: 0,
      grace: 0,
      wing: 0,
    },
    flames: LANTERN.flamesAtStart,
    score: 0,
    kills: 0,
    chain: 0,
    chainLeft: 0,
    bestChain: 0,
    wave: 1,
    roster: [],
    spawnIn: 1.2,
    surgeIn: 9,
    hostiles: [],
    bolts: [],
    gifts: [],
    sparks: [],
    popups: [],
    giftTimers: { rapid: 0, triple: 0, shield: 0 },
    lastGift: null,
    giftNoteLeft: 0,
    waveNote: '',
    waveNoteLeft: 0,
  };
  return arena;
}

export function beginPlay(arena) {
  arena.screen = 'play';
  arena.attract = false;
  arena.clock = 0;
  arena.flames = LANTERN.flamesAtStart;
  arena.score = 0;
  arena.kills = 0;
  arena.chain = 0;
  arena.chainLeft = 0;
  arena.bestChain = 0;
  arena.wave = 1;
  arena.hostiles = [];
  arena.bolts = [];
  arena.gifts = [];
  arena.sparks = [];
  arena.popups = [];
  arena.giftTimers = { rapid: 0, triple: 0, shield: 0 };
  arena.keeper.x = STAGE.centreX;
  arena.keeper.y = KEEPER.startY;
  arena.keeper.vx = 0;
  arena.keeper.vy = 0;
  arena.keeper.grace = 0;
  arena.keeper.cooldown = 0;
  arena.roster = shuffleInPlace(waveRoster(1), arena.rand);
  arena.spawnIn = 1.0;
  arena.surgeIn = 9;
  arena.waveNote = 'WAVE 1';
  arena.waveNoteLeft = 2.0;
  arena.over = false;
  arena.paused = false;
}

function edgeSpawn(arena, kind) {
  const edge = Math.floor(arena.rand() * 4);
  let x;
  let y;
  if (edge === 0) {
    x = arena.rand() * STAGE.width;
    y = -30;
  } else if (edge === 1) {
    x = STAGE.width + 30;
    y = arena.rand() * STAGE.height;
  } else if (edge === 2) {
    x = arena.rand() * STAGE.width;
    y = STAGE.height + 30;
  } else {
    x = -30;
    y = arena.rand() * STAGE.height;
  }
  const spec = FOES[kind];
  const hostile = {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: spec.health,
    maxHp: spec.health,
    radius: spec.radius,
    speed: spec.speed,
    wobble: arena.rand() * TAU,
    flash: 0,
  };
  arena.hostiles.push(hostile);
  return hostile;
}

function burst(arena, x, y, colour, count, power) {
  for (let i = 0; i < count; i++) {
    const angle = arena.rand() * TAU;
    const speed = (0.3 + arena.rand() * 0.7) * power;
    arena.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4 + arena.rand() * 0.4,
      maxLife: 0.8,
      size: 2 + arena.rand() * 3,
      colour,
    });
  }
}

function popup(arena, x, y, text, colour) {
  arena.popups.push({ x, y, text, colour: colour || '#ffe9a8', life: 1.1, maxLife: 1.1 });
}

function comboMultiplier(arena) {
  return Math.min(COMBAT.comboCeiling, Math.max(1, arena.chain));
}

function awardKill(arena, hostile) {
  const spec = FOES[hostile.kind];
  if (arena.chainLeft > 0) {
    arena.chain += 1;
  } else {
    arena.chain = 1;
  }
  arena.chainLeft = COMBAT.comboWindow;
  if (arena.chain > arena.bestChain) arena.bestChain = arena.chain;
  const mult = comboMultiplier(arena);
  let gained = spec.score * mult;
  let label = `+${gained}`;
  if (dist(hostile.x, hostile.y, STAGE.centreX, STAGE.centreY) < COMBAT.nearLanternRange) {
    gained += COMBAT.nearLanternBonus;
    label += ` CLOSE CALL +${COMBAT.nearLanternBonus}`;
  }
  if (mult > 1) label += ` x${mult}`;
  arena.score += gained;
  arena.kills += 1;
  popup(arena, hostile.x, hostile.y - hostile.radius - 6, label, '#ffe9a8');
  burst(arena, hostile.x, hostile.y, spec.hue, hostile.kind === 'brute' ? 26 : 14, 180);
  if (hostile.kind === 'splitter' && spec.split) {
    for (let i = 0; i < 2; i++) {
      const child = edgeSpawn(arena, spec.split);
      child.x = hostile.x + (i === 0 ? -22 : 22);
      child.y = hostile.y + (i === 0 ? -14 : 14);
    }
  }
  if (arena.rand() < COMBAT.giftChance) {
    const kind = GIFT_KINDS[Math.floor(arena.rand() * GIFT_KINDS.length)];
    arena.gifts.push({ kind, x: hostile.x, y: hostile.y, vx: 0, vy: -14, life: COMBAT.giftLifetime, bob: arena.rand() * TAU });
  }
}

function takeHit(arena, sourceX, sourceY) {
  const keeper = arena.keeper;
  if (keeper.grace > 0 || arena.over) return;
  if (arena.giftTimers.shield > 0) {
    arena.giftTimers.shield = 0;
    keeper.grace = KEEPER.graceAfterHit;
    burst(arena, keeper.x, keeper.y, '#9dff8a', 18, 200);
    popup(arena, keeper.x, keeper.y - 30, 'SHIELD HELD', '#9dff8a');
    return;
  }
  arena.flames -= 1;
  keeper.grace = KEEPER.graceAfterHit;
  burst(arena, keeper.x, keeper.y, '#ff9a5c', 22, 240);
  burst(arena, sourceX, sourceY, '#ff6b6b', 12, 160);
  if (arena.flames <= 0) {
    arena.flames = 0;
    arena.over = true;
    arena.screen = 'over';
    burst(arena, STAGE.centreX, STAGE.centreY, '#ffd166', 60, 320);
  }
}

function fireBolts(arena, orders) {
  const keeper = arena.keeper;
  const rapid = arena.giftTimers.rapid > 0;
  const gap = rapid ? KEEPER.rapidGap : KEEPER.fireGap;
  if (keeper.cooldown > 0) return;
  keeper.cooldown = gap;
  const base = Math.atan2(orders.aimY - keeper.y, orders.aimX - keeper.x);
  const angles = arena.giftTimers.triple > 0 ? [-0.22, 0, 0.22] : [0];
  for (const off of angles) {
    const a = base + off;
    arena.bolts.push({
      x: keeper.x + Math.cos(a) * (KEEPER.radius + 6),
      y: keeper.y + Math.sin(a) * (KEEPER.radius + 6),
      vx: Math.cos(a) * KEEPER.boltSpeed,
      vy: Math.sin(a) * KEEPER.boltSpeed,
      radius: KEEPER.boltRadius,
      life: KEEPER.boltLife,
    });
  }
}

function stepKeeper(arena, dt, orders) {
  const keeper = arena.keeper;
  const len = Math.hypot(orders.mx, orders.my);
  if (len > 0.01) {
    keeper.vx += (orders.mx / len) * KEEPER.accel * dt;
    keeper.vy += (orders.my / len) * KEEPER.accel * dt;
  }
  const damp = Math.max(0, 1 - KEEPER.drag * dt);
  keeper.vx *= damp;
  keeper.vy *= damp;
  const speed = Math.hypot(keeper.vx, keeper.vy);
  if (speed > KEEPER.topSpeed) {
    keeper.vx = (keeper.vx / speed) * KEEPER.topSpeed;
    keeper.vy = (keeper.vy / speed) * KEEPER.topSpeed;
  }
  keeper.x += keeper.vx * dt;
  keeper.y += keeper.vy * dt;
  keeper.x = Math.max(24, Math.min(STAGE.width - 24, keeper.x));
  keeper.y = Math.max(24, Math.min(STAGE.height - 24, keeper.y));
  keeper.facing = Math.atan2(orders.aimY - keeper.y, orders.aimX - keeper.x);
  keeper.wing += dt * (6 + speed / 40);
  if (keeper.cooldown > 0) keeper.cooldown -= dt;
  if (keeper.grace > 0) keeper.grace -= dt;
  if (orders.firing) fireBolts(arena, orders);
}

function stepHostiles(arena, dt) {
  for (const hostile of arena.hostiles) {
    const dx = STAGE.centreX - hostile.x;
    const dy = STAGE.centreY - hostile.y;
    const d = Math.hypot(dx, dy) || 1;
    let steerX = dx / d;
    let steerY = dy / d;
    if (hostile.kind === 'darter') {
      hostile.wobble += dt * 5;
      const px = -steerY;
      const py = steerX;
      const sway = Math.sin(hostile.wobble) * 0.55;
      steerX += px * sway;
      steerY += py * sway;
      const n = Math.hypot(steerX, steerY) || 1;
      steerX /= n;
      steerY /= n;
    }
    hostile.vx = steerX * hostile.speed;
    hostile.vy = steerY * hostile.speed;
    hostile.x += hostile.vx * dt;
    hostile.y += hostile.vy * dt;
    if (hostile.flash > 0) hostile.flash -= dt;
  }
}

function stepBolts(arena, dt) {
  for (const bolt of arena.bolts) {
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    bolt.life -= dt;
  }
  arena.bolts = arena.bolts.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < STAGE.width + 20 && b.y > -20 && b.y < STAGE.height + 20,
  );
}

function collide(arena) {
  // Bolts against hostiles.
  for (let bi = arena.bolts.length - 1; bi >= 0; bi--) {
    const bolt = arena.bolts[bi];
    let spent = false;
    for (let hi = arena.hostiles.length - 1; hi >= 0; hi--) {
      const hostile = arena.hostiles[hi];
      if (dist(bolt.x, bolt.y, hostile.x, hostile.y) < bolt.radius + hostile.radius) {
        hostile.hp -= 1;
        hostile.flash = 0.12;
        burst(arena, bolt.x, bolt.y, '#ffe9a8', 5, 120);
        spent = true;
        if (hostile.hp <= 0) {
          arena.hostiles.splice(hi, 1);
          awardKill(arena, hostile);
        }
        break;
      }
    }
    if (spent) arena.bolts.splice(bi, 1);
  }

  // Hostiles against the lantern and the keeper.
  for (let hi = arena.hostiles.length - 1; hi >= 0; hi--) {
    const hostile = arena.hostiles[hi];
    if (arena.attract) continue;
    if (dist(hostile.x, hostile.y, STAGE.centreX, STAGE.centreY) < LANTERN.radius + hostile.radius - 6) {
      arena.hostiles.splice(hi, 1);
      burst(arena, hostile.x, hostile.y, '#ff6b6b', 16, 200);
      takeHit(arena, hostile.x, hostile.y);
      continue;
    }
    const keeper = arena.keeper;
    if (dist(hostile.x, hostile.y, keeper.x, keeper.y) < hostile.radius + KEEPER.radius - 4) {
      arena.hostiles.splice(hi, 1);
      takeHit(arena, hostile.x, hostile.y);
    }
  }

  // The keeper sweeping up gifts.
  for (let gi = arena.gifts.length - 1; gi >= 0; gi--) {
    const gift = arena.gifts[gi];
    if (dist(gift.x, gift.y, arena.keeper.x, arena.keeper.y) < KEEPER.radius + 16) {
      arena.gifts.splice(gi, 1);
      arena.giftTimers[gift.kind] = COMBAT.giftLifetime;
      arena.lastGift = gift.kind;
      arena.giftNoteLeft = 2.0;
      burst(arena, gift.x, gift.y, '#ffd166', 12, 160);
    }
  }
}

function stepSpawning(arena, dt) {
  arena.spawnIn -= dt;
  arena.surgeIn -= dt;
  if (arena.roster.length === 0 && arena.hostiles.length === 0 && !arena.over) {
    arena.score += COMBAT.waveClearBonus;
    arena.wave += 1;
    arena.roster = shuffleInPlace(waveRoster(arena.wave), arena.rand);
    arena.spawnIn = 0.9;
    arena.surgeIn = 8 + arena.rand() * 4;
    arena.waveNote = `WAVE ${arena.wave} — CLEAR +${COMBAT.waveClearBonus}`;
    arena.waveNoteLeft = 2.2;
    return;
  }
  if (arena.spawnIn <= 0 && arena.roster.length > 0) {
    const gap = Math.max(
      COMBAT.spawnGapFloor,
      COMBAT.spawnGapStart - arena.wave * COMBAT.spawnGapPerWave,
    );
    arena.spawnIn = gap;
    edgeSpawn(arena, arena.roster.pop());
    if (arena.surgeIn <= 0 && arena.roster.length > 0) {
      arena.surgeIn = 8 + arena.rand() * 5;
      edgeSpawn(arena, arena.roster.pop());
      arena.waveNote = 'SURGE!';
      arena.waveNoteLeft = 1.4;
    }
  }
}

function stepFx(arena, dt) {
  for (const spark of arena.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 1 - 2.4 * dt;
    spark.vy *= 1 - 2.4 * dt;
    spark.life -= dt;
  }
  arena.sparks = arena.sparks.filter((s) => s.life > 0);
  for (const p of arena.popups) {
    p.y -= 34 * dt;
    p.life -= dt;
  }
  arena.popups = arena.popups.filter((p) => p.life > 0);
  for (const gift of arena.gifts) {
    gift.bob += dt * 2.4;
    gift.y += gift.vy * dt + Math.sin(gift.bob) * 12 * dt;
    gift.life -= dt;
  }
  arena.gifts = arena.gifts.filter((g) => g.life > 0);
  if (arena.chainLeft > 0) {
    arena.chainLeft -= dt;
    if (arena.chainLeft <= 0) arena.chain = 0;
  }
  for (const key of Object.keys(arena.giftTimers)) {
    if (arena.giftTimers[key] > 0) arena.giftTimers[key] -= dt;
  }
  if (arena.giftNoteLeft > 0) arena.giftNoteLeft -= dt;
  if (arena.waveNoteLeft > 0) arena.waveNoteLeft -= dt;
}

// One fixed step. `orders` carries the player's intent for this step:
// { mx, my, aimX, aimY, firing }. In attract mode the keeper drifts in a
// slow orbit and nothing can hurt the lantern.
export function advance(arena, dt, orders) {
  if (arena.paused || arena.over) {
    stepFx(arena, dt);
    return;
  }
  arena.clock += dt;
  if (arena.attract) {
    const t = arena.clock * 0.5;
    arena.keeper.x = STAGE.centreX + Math.cos(t) * 210;
    arena.keeper.y = STAGE.centreY + Math.sin(t * 1.3) * 130;
    arena.keeper.facing = Math.atan2(
      STAGE.centreY - arena.keeper.y,
      STAGE.centreX - arena.keeper.x,
    );
    arena.keeper.wing += dt * 8;
    stepHostiles(arena, dt);
    stepFx(arena, dt);
    return;
  }
  stepKeeper(arena, dt, orders);
  stepHostiles(arena, dt);
  stepBolts(arena, dt);
  collide(arena);
  stepSpawning(arena, dt);
  stepFx(arena, dt);
}
