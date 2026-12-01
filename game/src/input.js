// Ember Moth — keyboard and mouse, kept in one place. The rest of the game
// never touches a DOM event directly; it reads the state this module keeps
// and consumes one-shot presses (restart, pause, mute) through `takePress`.

const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function bindControls(canvas) {
  const controls = {
    held: new Set(),
    pressed: [],
    pointer: { x: 640, y: 200, inside: false, down: false },
    steerTarget: null,
    steerUntil: 0,
  };

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      controls.pressed.push(event.code);
    }
    controls.held.add(event.code);
  }

  function onKeyUp(event) {
    controls.held.delete(event.code);
  }

  function trackPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    controls.pointer.x = (event.clientX - rect.left) * scaleX;
    controls.pointer.y = (event.clientY - rect.top) * scaleY;
    controls.pointer.inside = true;
    controls.steerTarget = { x: controls.pointer.x, y: controls.pointer.y };
    controls.steerUntil = performance.now() + 900;
  }

  function onPointerDown(event) {
    trackPointer(event);
    controls.pointer.down = true;
  }

  function onPointerUp() {
    controls.pointer.down = false;
  }

  function onBlur() {
    controls.held.clear();
    controls.pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  controls.detach = function () {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', trackPointer);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
  };

  // True once for a key pressed since the last call, then forgotten.
  controls.takePress = function (code) {
    const at = controls.pressed.indexOf(code);
    if (at < 0) return false;
    controls.pressed.splice(at, 1);
    return true;
  };

  controls.drainPresses = function () {
    controls.pressed.length = 0;
  };

  // The movement orders for one simulation step, from the keys held now.
  // With no key held and a fresh pointer position, the moth steers toward
  // the pointer instead, so the game is playable mouse-only too.
  controls.ordersFor = function (keeper, aimFallback) {
    let mx = 0;
    let my = 0;
    for (const code of controls.held) {
      const dir = MOVE_KEYS[code];
      if (dir) {
        mx += dir[0];
        my += dir[1];
      }
    }
    if (mx === 0 && my === 0 && controls.steerTarget && performance.now() < controls.steerUntil) {
      const dx = controls.steerTarget.x - keeper.x;
      const dy = controls.steerTarget.y - keeper.y;
      const d = Math.hypot(dx, dy);
      if (d > 26) {
        mx = dx / d;
        my = dy / d;
      }
    }
    const firing = controls.held.has('Space') || controls.pointer.down;
    const aim = controls.pointer.inside
      ? { x: controls.pointer.x, y: controls.pointer.y }
      : aimFallback;
    return { mx, my, aimX: aim.x, aimY: aim.y, firing };
  };

  return controls;
}
