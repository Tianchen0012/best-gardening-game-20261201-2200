// Keyboard and mouse input: arrows/WASD move the gardener, 1-5 pick a tool,
// Space/Enter uses it, P pauses, R restarts, E ends the day, F refills the can.
// A mouse click on a bed uses the selected tool there; clicks on the shop, the
// well and the End Day button are hit-tested by the renderer’s layout helpers.

import { TOOLS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_END_DAY = 8;

const KEY_ACTIONS = {
  ' ': ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  r: ACTION_RESTART,
  R: ACTION_RESTART,
  e: ACTION_END_DAY,
  E: ACTION_END_DAY,
};

const KEY_MOVES = {
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
};

export function createInput(canvas, toLogical) {
  let queuedActions = 0;
  let queuedMove = [0, 0];
  let queuedClick = null;
  const held = new Set();

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const action = KEY_ACTIONS[event.key];
    if (action !== undefined) {
      queuedActions |= action;
      event.preventDefault();
    }
    const move = KEY_MOVES[event.key];
    if (move) {
      queuedMove = move;
      held.add(event.key);
      event.preventDefault();
    }
    if (event.key >= '1' && event.key <= '5') {
      queuedActions |= 16 << (Number.parseInt(event.key, 10) - 1);
      event.preventDefault();
    }
    if (event.key === 'f' || event.key === 'F') {
      queuedActions |= 512;
      event.preventDefault();
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    queuedClick = toLogical(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
  });

  return {
    /** Actions queued since the last call, as a bitmask (consumed). */
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
    /** The latest queued move (consumed), or [0, 0]. */
    takeMove() {
      const move = queuedMove;
      queuedMove = [0, 0];
      return move;
    },
    /** The latest queued click in logical coordinates (consumed), or null. */
    takeClick() {
      const click = queuedClick;
      queuedClick = null;
      return click;
    },
    /** Tool number (0-4) queued by a 1-5 key, or -1. */
    takeTool(actions) {
      for (let index = 0; index < TOOLS.length; index += 1) {
        if (actions & (16 << index)) return index;
      }
      return -1;
    },
  };
}
