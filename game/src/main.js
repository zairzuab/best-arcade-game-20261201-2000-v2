// Ember Moth — the entrypoint: the game loop, the screens, and the ?shot= scenes.
// A tiny moth guards the last lantern against the gloom. WASD or arrows to fly,
// mouse to aim, click or Space to shoot. Three flames; when the last one dies the
// lantern fades and the night wins. R restarts instantly, P pauses, M mutes.
import { FIELD, STEP } from './config.js';
import { createWorld, stepWorld, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_WAVE } from './world.js';
import { createInput } from './input.js';
import { createSound } from './audio.js';
import { drawWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 20261201;

const world = createWorld(seed);
const input = createInput(canvas);
const sound = createSound();

let screen = SCREEN_TITLE;
let best = 0;
try { best = Number(window.localStorage.getItem('ember-moth-best')) || 0; } catch { best = 0; }
let paused = false;
let accumulator = 0;
let lastTime = 0;
let announced = '';

function setStatus(text) {
  if (text === announced) return;
  announced = text;
  status.textContent = text;
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  input.consumeAll();
  sound.unlock();
  sound.start();
  setStatus('Wave 1. Defend the lantern!');
}

function gameOver() {
  screen = SCREEN_OVER;
  best = Math.max(best, world.state.score);
  try { window.localStorage.setItem('ember-moth-best', String(best)); } catch { /* private mode */ }
  sound.over();
  setStatus('Game over. Final score ' + world.state.score + '. Press R to fly again.');
}

// Keep the canvas at the game's own 1280x720, scaled to the window. Size it before
// any drawing happens, so a ?shot= render lands on the full frame.
function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = Math.floor(FIELD.width * scale) + 'px';
  canvas.style.height = Math.floor(FIELD.height * scale) + 'px';
}
window.addEventListener('resize', resize);
resize();

// A ?shot= URL renders one frozen scene for screenshots, no interaction needed.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  drawWorld(ctx, world, screen, best);
  setStatus(screen === SCREEN_OVER ? 'Game over. Final score ' + world.state.score : 'Ember Moth');
  // Screenshot drivers wait on this flag: the frozen scene is drawn and ready.
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;

  if (input.wasPressed('m')) sound.muted = !sound.muted;
  if (input.wasPressed('p') && screen === SCREEN_PLAY) paused = !paused;

  if (screen === SCREEN_TITLE) {
    if (input.wasPressed('Enter') || input.wasPressed('click') || input.wasPressed(' ')) startGame();
    // Attract mode: the night drifts behind the title while nobody plays. When the
    // gloom finally eats the lantern, the night resets so the title stays lit.
    stepWorld(world, dt, { mx: FIELD.width / 2, my: FIELD.height / 2 - 200, mouseMove: false, moveX: 0, moveY: 0, firing: false, autoAim: false });
    if (world.state.flames <= 0) world.reset();
    drawWorld(ctx, world, screen, best);
    return;
  }

  if (screen === SCREEN_OVER) {
    if (input.wasPressed('r') || input.wasPressed('Enter') || input.wasPressed('click')) startGame();
    drawWorld(ctx, world, screen, best);
    return;
  }

  if (paused) {
    drawWorld(ctx, world, screen, best);
    ctx.fillStyle = 'rgba(5,7,20,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', FIELD.width / 2, FIELD.height / 2);
    return;
  }

  sound.music(dt);
  accumulator += dt;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    const events = stepWorld(world, STEP, input.frame());
    if (events & EVENT_HIT) sound.hurt();
    if (events & EVENT_PICKUP) sound.pickup();
    if (events & EVENT_WAVE) sound.wave();
    if (events & EVENT_OVER) { gameOver(); break; }
  }
  drawWorld(ctx, world, screen, best);
  setStatus('Score ' + world.state.score + '. Wave ' + world.state.wave + '. Flames ' + world.state.flames + '.');
}
