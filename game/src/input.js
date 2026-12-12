// Keyboard, mouse and touch input. Held keys flow around corners, a queued
// turn is remembered for the next junction, and clicks walk to a corridor.

import { DIRS } from "./maze.js";

export const KEY_DIRS = {
  ArrowUp: DIRS[0], KeyW: DIRS[0],
  ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2],
  ArrowLeft: DIRS[3], KeyA: DIRS[3],
};

export function attachInput(canvas, game, handlers) {
  const held = new Set();

  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
    handlers.anyGesture();
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") game.sprinting = true;
    const dir = KEY_DIRS[event.code];
    if (dir && game.run) {
      held.add(event.code);
      game.run.heldDir = dir;
      game.run.queuedDir = dir;
      game.run.clickPath = [];
    }
    if (!event.repeat) handlers.key(event.code);
  });

  window.addEventListener("keyup", (event) => {
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") game.sprinting = false;
    held.delete(event.code);
    if (game.run && held.size === 0) game.run.heldDir = null;
    else if (game.run) game.run.heldDir = KEY_DIRS[[...held].pop()] || null;
  });

  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    const source = event.touches?.[0] || event.changedTouches?.[0] || event;
    return {
      x: (source.clientX - rect.left) * (canvas.width / rect.width),
      y: (source.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener("pointerdown", (event) => {
    handlers.anyGesture();
    const point = toGameCoords(event);
    handlers.pointer(point.x, point.y);
  });

  canvas.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false });
}
