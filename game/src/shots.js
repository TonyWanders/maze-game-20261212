// Deterministic screenshot scenes (?shot=cover|deep|win|menu).
// Each scene is the real game in a real state: a run part-walked along its
// true route, the map part-filled, the clock and move counter mid-run.

import { startLevel, revealAround, finishLevel } from "./state.js";
import { bfsPath, cellKey } from "./maze.js";

function walkRoute(game, fraction, { takeKey = false, openGate = false } = {}) {
  const run = game.run;
  const route = [];
  const toKey = bfsPath(run.maze, run.start.x, run.start.y, run.key.x, run.key.y,
    new Set([cellKey(run.gate.x, run.gate.y)])) || [];
  const keyToExit = bfsPath(run.maze, run.key.x, run.key.y, run.exit.x, run.exit.y) || [];
  route.push(...toKey, ...keyToExit.slice(1));
  const steps = Math.max(4, Math.floor(route.length * fraction));
  for (let i = 0; i < steps; i++) {
    const cell = route[i];
    run.trail.push({ x: cell.x, y: cell.y });
    revealAround(game, cell.x, cell.y);
    for (const coin of run.coins) {
      if (!coin.taken && coin.x === cell.x && coin.y === cell.y) {
        coin.taken = true; run.coinsTaken += 1; run.score += 50;
      }
    }
  }
  const here = route[Math.min(steps - 1, route.length - 1)];
  run.player.cx = here.x; run.player.cy = here.y;
  run.player.px = here.x; run.player.py = here.y;
  run.player.tx = here.x; run.player.ty = here.y;
  run.moves = steps + 14; // a few honest wrong turns on top of the true route
  if (takeKey) { run.key.taken = true; run.hasKey = true; run.score += 150; }
  if (openGate) { run.gateOpen = true; run.score += 100; }
  return route;
}

export function applyShotScene(game, name) {
  game.shotMode = name;
  game.unlocked = 5;
  if (name === "menu") {
    game.difficultyIndex = 1;
    game.levelIndex = 1;
    startLevel(game, 1, 20261212);
    game.screen = "menu";
    return;
  }
  if (name === "deep") {
    game.difficultyIndex = 1;
    startLevel(game, 3, 20261215);
    const run = game.run;
    walkRoute(game, 0.42);
    run.time = 96.4; run.penalty = 5; run.score += 180;
    run.hintsLeft = 2;
    run.hintPath = bfsPath(run.maze, run.player.cx, run.player.cy, run.key.x, run.key.y,
      new Set([cellKey(run.gate.x, run.gate.y)]));
    run.hintUntil = run.time + 99;
    game.message = "Thorns. Plus 5 seconds and slow boots.";
    game.messageUntil = performance.now() / 1000 + 99;
    return;
  }
  if (name === "win") {
    game.difficultyIndex = 1;
    startLevel(game, 1, 20261213);
    const run = game.run;
    walkRoute(game, 0.97, { takeKey: true, openGate: true });
    run.player.cx = run.exit.x; run.player.cy = run.exit.y;
    run.player.px = run.exit.x; run.player.py = run.exit.y;
    run.time = 88.2; run.penalty = 0; run.score += 320;
    run.moves = 121;
    finishLevel(game);
    return;
  }
  // Cover: mid-run in Firefly Rows, key in hand, gate open, map half inked,
  // golden hint crumbs showing, a warden in view. Everything at a glance.
  game.difficultyIndex = 1;
  startLevel(game, 1, 20261212);
  const run = game.run;
  walkRoute(game, 0.68, { takeKey: true, openGate: true });
  run.time = 84.6; run.penalty = 0; run.score += 260;
  run.coinsTaken = Math.max(run.coinsTaken, 6);
  run.hintsLeft = 2;
  run.hintPath = bfsPath(run.maze, run.player.cx, run.player.cy, run.exit.x, run.exit.y);
  run.hintUntil = run.time + 99;
  if (run.wardens[0]) {
    const w = run.wardens[0];
    const near = run.hintPath?.[Math.min(6, run.hintPath.length - 1)] || run.exit;
    w.cx = near.x; w.cy = near.y; w.px = near.x; w.py = near.y; w.tx = near.x; w.ty = near.y;
    w.alert = true;
  }
  game.message = "Golden crumbs to the moon gate. The map fills as you go.";
  game.messageUntil = performance.now() / 1000 + 99;
}
