// Ember Moth — the screenshot scenes behind ?shot=title|play|combo|end.
// Each one plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot, so the frame is what a real game looks like
// and the same seed always gives the same frame. No scene is staged or drawn by hand.
import { FIELD, LANTERN, STEP } from './config.js';
import { stepWorld, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 32;
const COMBO_SECONDS = 48;
const END_LIMIT_SECONDS = 300;

/** Steer the moth: guard the enemy nearest the lantern, intercepting it between
 *  the lantern and itself, and flinch away from anything about to touch the moth. */
function autopilot(state, firing) {
  const p = state.player;
  let target = null;
  let targetD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - LANTERN.x, e.y - LANTERN.y);
    if (d < targetD) { targetD = d; target = e; }
  }
  // No enemy yet: drift to a patrol point above the lantern.
  if (!target) {
    return { mx: LANTERN.x, my: LANTERN.y - 200, mouseMove: true, moveX: 0, moveY: 0, firing, autoAim: firing };
  }
  // Desired spot: on the lantern-to-enemy line, 200 px out from the enemy, so the
  // moth meets it head-on before it reaches the light.
  const dirX = (target.x - LANTERN.x) / (targetD || 1);
  const dirY = (target.y - LANTERN.y) / (targetD || 1);
  const standOff = Math.max(60, targetD - 200);
  let tx = LANTERN.x + dirX * standOff;
  let ty = LANTERN.y + dirY * standOff;
  // Flinch: anything about to touch the moth outranks the intercept.
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < 90) {
      tx = p.x + (p.x - e.x);
      ty = p.y + (p.y - e.y);
      break;
    }
  }
  tx = Math.min(FIELD.width - 40, Math.max(40, tx));
  ty = Math.min(FIELD.height - 40, Math.max(90, ty));
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    mx: target.x, my: target.y, mouseMove: true,
    moveX: d > 24 ? dx / d : 0, moveY: d > 24 ? dy / d : 0,
    firing, autoAim: firing,
  };
}

/** The moth that never moves and only shoots straight ahead: it scores a little,
 *  then the gloom closes in from the sides and eats the lantern. */
function passivePilot(state) {
  return {
    mx: state.player.x + 400, my: state.player.y, mouseMove: true,
    moveX: 0, moveY: 0, firing: true, autoAim: true,
  };
}

/** The title scene's pilot: the moth drifts lazily and never shoots. */
function titlePilot(state) {
  const p = state.player;
  const dx = LANTERN.x - p.x;
  const dy = LANTERN.y + 120 - p.y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    mx: LANTERN.x, my: LANTERN.y, mouseMove: true,
    moveX: d > 30 ? (dx / d) * 0.25 : 0, moveY: d > 30 ? (dy / d) * 0.25 : 0,
    firing: false, autoAim: false,
  };
}

function runFor(world, seconds, pilot) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = stepWorld(world, STEP, pilot(world.state));
    if (events & EVENT_OVER) return true;
  }
  return world.state.flames === 0;
}

/**
 * Play a scene forward, but keep the busiest honest frame: every quarter second the
 * frame is scored by how much of the game is on screen (enemies, bullets, particles,
 * combo, and the moth near the middle), and the best one is restored at the end.
 * Nothing is staged — the kept frame is one the real rules actually produced.
 */
function frameScore(s) {
  const centreD = Math.hypot(s.player.x - FIELD.width / 2, s.player.y - FIELD.height / 2);
  return (
    s.enemies.length * 100 +
    s.bullets.length * 12 +
    s.particles.length * 2 +
    Math.max(0, 100 - centreD / 8) +
    (s.combo >= 3 ? 60 : 0)
  );
}

function runForBest(world, seconds, pilot, skipSeconds = 0) {
  // Fast-forward past `skipSeconds` without keeping frames, then keep the busiest
  // frame of the rest — so a later scene shows a later wave, not the same frame.
  for (let i = 0; i < skipSeconds / STEP; i += 1) {
    const events = stepWorld(world, STEP, pilot(world.state));
    if (events & EVENT_OVER) return true;
  }
  let best = null;
  let bestScore = -1;
  const chunk = Math.round(0.25 / STEP);
  for (let i = 0; i < (seconds - skipSeconds) / STEP; i += 1) {
    const events = stepWorld(world, STEP, pilot(world.state));
    if (events & EVENT_OVER) return true;
    if (i % chunk === chunk - 1) {
      const score = frameScore(world.state);
      if (score > bestScore) {
        bestScore = score;
        best = structuredClone(world.state);
      }
    }
  }
  if (best) world.state = best;
  return world.state.flames === 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Unknown names fall back to the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    const over = runForBest(world, PLAY_SECONDS, (s) => autopilot(s, true));
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'combo') {
    const over = runForBest(world, COMBO_SECONDS, (s) => autopilot(s, true), PLAY_SECONDS);
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    runFor(world, END_LIMIT_SECONDS, passivePilot);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  runFor(world, TITLE_SECONDS, titlePilot);
  return { screen: SCREEN_TITLE, best: 0 };
}
