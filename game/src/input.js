// Ember Moth — input: keyboard, mouse and pointer, reduced to one small object
// the world understands. WASD or arrows move, the mouse aims, click or Space fires.
import { FIELD } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mx: FIELD.width / 2,
    my: FIELD.height / 2 - 220,
    mouseDown: false,
    mouseMove: false,
    // Edge-triggered presses the main loop consumes once.
    pressed: new Set(),
  };

  function keyOf(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(keyOf(e)));
  window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });

  function point(e) {
    const rect = canvas.getBoundingClientRect();
    input.mx = ((e.clientX - rect.left) / rect.width) * FIELD.width;
    input.my = ((e.clientY - rect.top) / rect.height) * FIELD.height;
    input.mouseMove = true;
  }
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', (e) => {
    point(e);
    input.mouseDown = true;
    input.pressed.add('click');
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  /** The frame's movement + firing, in the world's own shape. */
  input.frame = () => {
    const k = input.keys;
    const moveX = (k.has('d') || k.has('ArrowRight') ? 1 : 0) - (k.has('a') || k.has('ArrowLeft') ? 1 : 0);
    const moveY = (k.has('s') || k.has('ArrowDown') ? 1 : 0) - (k.has('w') || k.has('ArrowUp') ? 1 : 0);
    return {
      mx: input.mx, my: input.my,
      mouseMove: input.mouseMove,
      moveX, moveY,
      firing: input.mouseDown || k.has(' '),
      autoAim: k.has(' '),
    };
  };

  /** True once if the key was pressed since the last check. */
  input.wasPressed = (name) => {
    if (!input.pressed.has(name)) return false;
    input.pressed.delete(name);
    return true;
  };
  input.consumeAll = () => input.pressed.clear();

  return input;
}
