// Keyboard and pointer input. Held keys give a turning direction; one-shot presses (begin,
// restart, mute) are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. Dragging across the canvas turns the ring by
// hand, a little at a time — the slow way, on purpose.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);

/** Radians of ring turn per pixel of horizontal drag. */
const DRAG_SCALE = 0.0022;

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  let drag = 0;
  let dragging = false;
  let lastX = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  function pointerX(event) {
    const rect = target.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * FIELD.width;
  }

  target.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = pointerX(event);
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const x = pointerX(event);
    drag += (x - lastX) * DRAG_SCALE;
    lastX = x;
  });
  const endDrag = () => {
    dragging = false;
  };
  target.addEventListener('pointerup', endDrag);
  target.addEventListener('pointercancel', endDrag);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The ring turn the pointer drag asked for since the last call, in radians. */
    takeDrag() {
      const taken = drag;
      drag = 0;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
