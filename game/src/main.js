// Ember Moth — the entry point: the frame loop, the screens, and the wiring
// between the simulation, the renderer, the controls and the soundboard.
// The game logic lives in world.js; this file only runs it.

import { STAGE } from './config.js';
import { newArena, beginPlay, advance } from './world.js';
import { paint } from './render.js';
import { bindControls } from './input.js';
import { buildSoundboard } from './audio.js';
import { stageScene } from './shots.js';

const BEST_KEY = 'ember-moth-best';

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode or no storage: the best score just does not persist.
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const status = document.getElementById('status');
  const controls = bindControls(canvas);
  const soundboard = buildSoundboard();
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);

  let best = readBest();

  // Screenshot mode: stage the scene, paint one frame, signal the driver.
  if (shotName) {
    const arena = stageScene(shotName, seed);
    if (arena.screen === 'over' && arena.score > best) best = arena.score;
    paint(ctx, arena, { time: arena.clock, pointer: null, muted: true, best });
    window.__shotReady = true;
    return;
  }

  const arena = newArena(seed);
  let last = performance.now();
  let wasDown = false;
  let prevKills = 0;
  let prevFlames = arena.flames;
  let prevWave = 1;
  let prevGiftNote = 0;
  let prevOver = false;

  function startGame() {
    beginPlay(arena);
    prevKills = 0;
    prevFlames = arena.flames;
    prevWave = 1;
    prevGiftNote = 0;
    prevOver = false;
    controls.drainPresses();
    soundboard.unlock();
    soundboard.start();
    status.textContent = 'The lantern is lit. Guard it.';
  }

  function frame(now) {
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;

    // One-shot keys.
    if (controls.takePress('KeyM')) {
      const muted = soundboard.toggleMute();
      status.textContent = muted ? 'Sound off.' : 'Sound on.';
    }
    if (controls.takePress('KeyR') && arena.screen !== 'title') {
      startGame();
    }
    if (controls.takePress('KeyP') && arena.screen === 'play') {
      arena.paused = !arena.paused;
      status.textContent = arena.paused ? 'Paused — press P to keep flying.' : 'Flying again.';
    }
    if (arena.screen === 'title' && (controls.takePress('Enter') || controls.takePress('Space'))) {
      startGame();
    }
    const downNow = controls.pointer.down;
    if (arena.screen === 'title' && downNow && !wasDown) {
      startGame();
    }
    if (arena.screen === 'over' && controls.takePress('Enter')) {
      startGame();
    }
    wasDown = downNow;

    if (arena.screen === 'play' && !arena.paused) {
      const orders = controls.ordersFor(arena.keeper, {
        x: arena.keeper.x,
        y: arena.keeper.y - 120,
      });
      advance(arena, dt, orders);
      if (arena.kills > prevKills) {
        soundboard.pop();
        prevKills = arena.kills;
      }
      if (arena.flames < prevFlames) {
        if (arena.giftTimers.shield > 0 || arena.keeper.grace > 0) soundboard.shieldSave();
        else soundboard.hurt();
        prevFlames = arena.flames;
        status.textContent = arena.flames > 0 ? `A flame dies — ${arena.flames} left.` : 'The last flame dies.';
      }
      if (arena.wave > prevWave) {
        soundboard.waveClear();
        prevWave = arena.wave;
      }
      if (arena.giftNoteLeft > 0 && prevGiftNote <= 0) soundboard.gift();
      prevGiftNote = arena.giftNoteLeft;
    } else if (arena.screen === 'title') {
      advance(arena, dt, { mx: 0, my: 0, aimX: STAGE.centreX, aimY: STAGE.centreY, firing: false });
    } else {
      advance(arena, dt, { mx: 0, my: 0, aimX: STAGE.centreX, aimY: STAGE.centreY, firing: false });
    }

    if (arena.over && !prevOver) {
      prevOver = true;
      if (arena.score > best) {
        best = arena.score;
        writeBest(best);
      }
      soundboard.gameOver();
      status.textContent = `Game over — ${arena.score} points, ${arena.kills} gloom banished.`;
    }

    paint(ctx, arena, {
      time: now / 1000,
      pointer: controls.pointer.inside ? controls.pointer : null,
      muted: soundboard.muted,
      best,
    });
    window.requestAnimationFrame(frame);
  }

  status.textContent = 'Click or press Enter to play.';
  window.requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
