// Ember Moth — the screenshot scenes. Each one plays the real rules
// forward from a fresh arena for a fixed number of steps, driven by a
// simple autopilot, so the frame is a genuine game state and the same seed
// always renders the same frame. The driver loads the page with
// ?shot=title|play|combo|end&seed=20261201 and waits for window.__shotReady.

import { STAGE, FOES, SHOT_SEED } from './config.js';
import { newArena, beginPlay, advance } from './world.js';

const STEP = 1 / 60;
const TAU = Math.PI * 2;

function idleOrders() {
  return { mx: 0, my: 0, aimX: STAGE.centreX, aimY: STAGE.centreY - 160, firing: false };
}

// The autopilot: chase the nearest hostile, keep a little distance, and
// keep firing at it. Good enough to banish gloom and build a chain.
function autopilotOrders(arena) {
  const keeper = arena.keeper;
  let nearest = null;
  let nearestD = Infinity;
  for (const hostile of arena.hostiles) {
    const d = Math.hypot(hostile.x - keeper.x, hostile.y - keeper.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = hostile;
    }
  }
  if (!nearest) return idleOrders();
  let mx = 0;
  let my = 0;
  if (nearestD > 170) {
    mx = (nearest.x - keeper.x) / nearestD;
    my = (nearest.y - keeper.y) / nearestD;
  } else if (nearestD < 110) {
    mx = (keeper.x - nearest.x) / nearestD;
    my = (keeper.y - nearest.y) / nearestD;
  }
  return { mx, my, aimX: nearest.x, aimY: nearest.y, firing: true };
}

function placeHostile(arena, kind, x, y) {
  const spec = FOES[kind];
  arena.hostiles.push({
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
  });
}

function titleScene(seed) {
  const arena = newArena(seed);
  // A few wanderers drifting in the dark behind the title card.
  const kinds = ['mote', 'mote', 'darter', 'mote', 'splitter', 'mote'];
  for (let i = 0; i < kinds.length; i++) {
    const angle = (i / kinds.length) * TAU + arena.rand() * 0.5;
    const radius = 260 + arena.rand() * 160;
    placeHostile(
      arena,
      kinds[i],
      STAGE.centreX + Math.cos(angle) * radius,
      STAGE.centreY + Math.sin(angle) * radius * 0.7,
    );
  }
  for (let i = 0; i < 100; i++) advance(arena, STEP, idleOrders());
  return arena;
}

function playScene(seed) {
  const arena = newArena(seed);
  beginPlay(arena);
  for (let i = 0; i < 60 * 8; i++) {
    if (arena.over) break;
    advance(arena, STEP, autopilotOrders(arena));
  }
  return arena;
}

function comboScene(seed) {
  const arena = newArena(seed);
  beginPlay(arena);
  // Play on until a real chain is live, then freeze the moment while the
  // meter still has time on it.
  for (let i = 0; i < 60 * 45; i++) {
    if (arena.over) break;
    advance(arena, STEP, autopilotOrders(arena));
    if (arena.chain >= 3 && arena.chainLeft > 0.6) break;
  }
  return arena;
}

function endScene(seed) {
  const arena = newArena(seed);
  beginPlay(arena);
  // Nobody flies, nobody shoots: the gloom reaches the lantern.
  for (let i = 0; i < 60 * 90; i++) {
    if (arena.over) break;
    advance(arena, STEP, idleOrders());
  }
  return arena;
}

export function stageScene(name, seed) {
  const s = seed === undefined ? SHOT_SEED : seed;
  if (name === 'title') return titleScene(s);
  if (name === 'play') return playScene(s);
  if (name === 'combo') return comboScene(s);
  if (name === 'end') return endScene(s);
  return titleScene(s);
}
