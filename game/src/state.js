// Run state and simulation: the timed, counted run itself.
// Movement is cell to cell with smooth interpolation, so holding a key flows
// around corners and a mouse click walks the shortest known route.

import { LEVELS, DIFFICULTIES, SCORE } from "./config.js";
import { generateMaze, layoutLevel, bfsPath, bfsDistances, openNeighbours, cellKey, DIRS } from "./maze.js";
import { makeRng, rngInt } from "./random.js";

export function createGame() {
  return {
    screen: "menu", // menu | playing | paused | complete | atlas
    difficultyIndex: 1,
    levelIndex: 0,
    unlocked: loadNumber("lantern-hedge-unlocked", 1),
    best: loadJson("lantern-hedge-best", {}),
    totalScore: 0,
    buttons: [],
    message: "",
    messageUntil: 0,
    flashUntil: 0,
    shotMode: null,
    run: null,
  };
}

function loadNumber(key, fallback) {
  try { return Math.max(1, Number(localStorage.getItem(key)) || fallback); } catch { return fallback; }
}
function loadJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}
export function saveProgress(game) {
  try {
    localStorage.setItem("lantern-hedge-unlocked", String(game.unlocked));
    localStorage.setItem("lantern-hedge-best", JSON.stringify(game.best));
  } catch { /* private mode: the run still plays */ }
}

export function difficultyOf(game) { return DIFFICULTIES[game.difficultyIndex]; }

export function startLevel(game, levelIndex, seedOverride = null) {
  const level = LEVELS[levelIndex];
  const diff = difficultyOf(game);
  const cols = Math.max(11, level.cols + diff.sizeDelta);
  const rows = Math.max(9, level.rows + Math.round(diff.sizeDelta / 2));
  const seed = seedOverride ?? (20261212 + levelIndex * 7919 + game.difficultyIndex * 104729
    + Math.floor(Math.random() * 100000));
  const maze = generateMaze(cols, rows, seed);
  const layout = layoutLevel(maze, level, seed);
  const wardenCount = Math.max(0, level.wardens + diff.wardenDelta);
  const run = {
    levelIndex, level, seed, maze, ...layout,
    par: Math.round(level.par * diff.parScale),
    time: 0, penalty: 0, moves: 0, score: 0, coinsTaken: 0,
    hasKey: false, gateOpen: false, hintsLeft: diff.hints, hintPath: null, hintUntil: 0,
    lanternBonusUntil: 0, invulnerableUntil: 0, slowUntil: 0,
    explored: new Set(), trail: [],
    player: makeWalker(layout.start.x, layout.start.y),
    heldDir: null, queuedDir: null, clickPath: [],
    wardens: spawnWardens(maze, layout, wardenCount, seed),
    finished: null,
  };
  game.levelIndex = levelIndex;
  game.run = run;
  game.screen = "playing";
  revealAround(game, run.player.cx, run.player.cy);
  say(game, level.note, 4.5);
  return run;
}

function makeWalker(x, y) {
  return { cx: x, cy: y, px: x, py: y, tx: x, ty: y, progress: 1, facing: 1, moving: false };
}

function spawnWardens(maze, layout, count, seed) {
  const rng = makeRng(seed ^ 0x51ab);
  const dist = bfsDistances(maze, layout.start.x, layout.start.y);
  const spots = maze.cells
    .filter((c) => (dist.get(cellKey(c.x, c.y)) || 0) > maze.cols * 0.55)
    .filter((c) => !(c.x === layout.exit.x && c.y === layout.exit.y));
  const wardens = [];
  for (let i = 0; i < count && spots.length; i++) {
    const spot = spots.splice(rngInt(rng, spots.length), 1)[0];
    wardens.push({ ...makeWalker(spot.x, spot.y), wait: rng() * 0.8, alert: false, home: { x: spot.x, y: spot.y } });
  }
  return wardens;
}

export function say(game, text, seconds = 3) {
  game.message = text;
  game.messageUntil = performance.now() / 1000 + seconds;
}

export function blockedCells(run) {
  return run.gateOpen ? null : new Set([cellKey(run.gate.x, run.gate.y)]);
}

export function revealAround(game, cx, cy) {
  const run = game.run;
  const radius = difficultyOf(game).lantern + (run.time < run.lanternBonusUntil ? 1.3 : 0);
  const r = Math.ceil(radius);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= run.maze.cols || y >= run.maze.rows) continue;
      if (Math.hypot(x - cx, y - cy) <= radius) run.explored.add(cellKey(x, y));
    }
  }
}

export function exploredShare(run) {
  return run.explored.size / (run.maze.cols * run.maze.rows);
}

function tryStep(game, dir) {
  const run = game.run;
  const p = run.player;
  const nx = p.cx + dir.dx, ny = p.cy + dir.dy;
  const neighbours = openNeighbours(run.maze, p.cx, p.cy, blockedCells(run));
  if (!neighbours.some((n) => n.x === nx && n.y === ny)) {
    if (nx === run.gate.x && ny === run.gate.y && !run.gateOpen) {
      say(game, run.hasKey ? "The gate needs the brass key turned. Walk into it." : "Locked. The brass key is somewhere in the hedge.", 2.4);
      if (run.hasKey) openGate(game);
    }
    return false;
  }
  p.tx = nx; p.ty = ny; p.progress = 0; p.moving = true;
  if (dir.dx) p.facing = dir.dx;
  return true;
}

export function openGate(game) {
  const run = game.run;
  if (run.gateOpen) return;
  run.gateOpen = true;
  run.score += SCORE.gate;
  say(game, "The brass key turns. The iron gate swings open.", 3);
  game.sound?.gate();
}

export function useHint(game) {
  const run = game.run;
  if (!run || run.hintsLeft <= 0) { say(game, "No hints left. Trust the map you have drawn.", 2.4); return; }
  const target = run.hasKey || run.gateOpen ? run.exit : run.key;
  const path = bfsPath(run.maze, run.player.cx, run.player.cy, target.x, target.y,
    run.hasKey || run.gateOpen ? null : blockedCells(run));
  if (!path) { say(game, "The lantern gutters. No route shows itself.", 2.4); return; }
  run.hintsLeft -= 1;
  run.score = Math.max(0, run.score - SCORE.hintCost);
  run.hintPath = path;
  run.hintUntil = run.time + 4;
  say(game, run.hasKey || run.gateOpen ? "Golden crumbs to the moon gate. Minus 75." : "Golden crumbs to the brass key. Minus 75.", 2.6);
  game.sound?.hint();
}

export function walkTo(game, tx, ty) {
  const run = game.run;
  if (!run) return;
  if (tx === run.gate.x && ty === run.gate.y && run.hasKey && !run.gateOpen) openGate(game);
  const path = bfsPath(run.maze, run.player.cx, run.player.cy, tx, ty, blockedCells(run));
  if (!path || path.length < 2) return;
  run.clickPath = path.slice(1);
  run.heldDir = null;
}

function arrive(game) {
  const run = game.run;
  const p = run.player;
  p.cx = p.tx; p.cy = p.ty; p.px = p.cx; p.py = p.cy; p.moving = false; p.progress = 1;
  run.moves += 1;
  run.trail.push({ x: p.cx, y: p.cy });
  if (run.trail.length > 400) run.trail.shift();
  revealAround(game, p.cx, p.cy);
  game.sound?.step();

  for (const coin of run.coins) {
    if (!coin.taken && coin.x === p.cx && coin.y === p.cy) {
      coin.taken = true; run.coinsTaken += 1; run.score += SCORE.coin;
      game.sound?.coin();
    }
  }
  for (const oil of run.oils) {
    if (!oil.taken && oil.x === p.cx && oil.y === p.cy) {
      oil.taken = true; run.score += SCORE.oil; run.lanternBonusUntil = run.time + 25;
      say(game, "Lantern oil. Your light widens and the map fills faster.", 2.6);
      game.sound?.oil();
    }
  }
  if (!run.key.taken && run.key.x === p.cx && run.key.y === p.cy) {
    run.key.taken = true; run.hasKey = true; run.score += SCORE.key;
    say(game, "Brass key found. Now the iron gate, then the moon gate.", 3.2);
    game.sound?.key();
  }
  const thorn = run.thorns.find((t) => t.x === p.cx && t.y === p.cy);
  if (thorn && run.time >= run.slowUntil) {
    run.penalty += SCORE.thornPenalty;
    run.slowUntil = run.time + 1.6;
    say(game, `Thorns. Plus ${SCORE.thornPenalty} seconds and slow boots.`, 2.2);
    game.sound?.thorn();
  }
  if (p.cx === run.exit.x && p.cy === run.exit.y) finishLevel(game);
}

export function finishLevel(game) {
  const run = game.run;
  const totalTime = run.time + run.penalty;
  const timeBonus = Math.max(0, Math.round((run.par - totalTime) * 10));
  const mapBonus = Math.round(exploredShare(run) * 200);
  run.score += timeBonus + mapBonus;
  const stars = totalTime <= run.par && run.coinsTaken >= Math.ceil(run.coins.length / 2) ? 3
    : totalTime <= run.par * 1.5 ? 2 : 1;
  run.finished = { totalTime, timeBonus, mapBonus, stars, score: run.score };
  game.totalScore += run.score;
  game.unlocked = Math.max(game.unlocked, Math.min(LEVELS.length, run.levelIndex + 2));
  const bestKey = `${run.levelIndex}-${difficultyOf(game).id}`;
  if (!game.best[bestKey] || totalTime < game.best[bestKey]) game.best[bestKey] = Math.round(totalTime);
  saveProgress(game);
  game.screen = run.levelIndex === LEVELS.length - 1 ? "atlas" : "complete";
  game.sound?.win();
}

function updatePlayer(game, dt) {
  const run = game.run;
  const p = run.player;
  if (!p.moving) {
    let dir = run.queuedDir || run.heldDir;
    run.queuedDir = null;
    if (!dir && run.clickPath.length) {
      const next = run.clickPath[0];
      dir = DIRS.find((d) => p.cx + d.dx === next.x && p.cy + d.dy === next.y);
      if (dir) run.clickPath.shift();
    }
    if (dir && !tryStep(game, dir)) {
      run.clickPath = [];
      game.sound?.bump();
    }
  }
  if (p.moving) {
    const speed = (run.time < run.slowUntil ? 2.4 : 4.6) * (game.sprinting ? 1.45 : 1);
    p.progress += dt * speed;
    const t = Math.min(1, p.progress);
    p.px = p.cx + (p.tx - p.cx) * t;
    p.py = p.cy + (p.ty - p.cy) * t;
    if (p.progress >= 1) arrive(game);
  }
}

function updateWardens(game, dt) {
  const run = game.run;
  const p = run.player;
  for (const w of run.wardens) {
    if (w.moving) {
      w.progress += dt * (w.alert ? 2.5 : 1.7);
      const t = Math.min(1, w.progress);
      w.px = w.cx + (w.tx - w.cx) * t;
      w.py = w.cy + (w.ty - w.cy) * t;
      if (w.progress >= 1) { w.cx = w.tx; w.cy = w.ty; w.px = w.cx; w.py = w.cy; w.moving = false; w.wait = w.alert ? 0.05 : 0.35; }
    } else {
      w.wait -= dt;
      const distToPlayer = Math.abs(w.cx - p.cx) + Math.abs(w.cy - p.cy);
      w.alert = distToPlayer <= 4;
      if (w.wait <= 0) {
        let next = null;
        if (w.alert) {
          const path = bfsPath(run.maze, w.cx, w.cy, p.cx, p.cy, blockedCells(run));
          if (path && path.length > 1) next = path[1];
        }
        if (!next) {
          const options = openNeighbours(run.maze, w.cx, w.cy, blockedCells(run));
          if (options.length) next = options[Math.floor(Math.random() * options.length)];
        }
        if (next) { w.tx = next.x; w.ty = next.y; w.progress = 0; w.moving = true; if (next.x !== w.cx) w.facing = Math.sign(next.x - w.cx); }
      }
    }
    const touching = Math.hypot(w.px - p.px, w.py - p.py) < 0.45;
    if (touching && run.time >= run.invulnerableUntil && game.screen === "playing") {
      run.penalty += SCORE.wardenPenalty;
      run.invulnerableUntil = run.time + 2.5;
      game.flashUntil = performance.now() / 1000 + 0.45;
      say(game, `A warden catches your sleeve. Plus ${SCORE.wardenPenalty} seconds. Run.`, 2.6);
      game.sound?.warden();
    }
  }
}

export function updateRun(game, dt) {
  if (game.screen !== "playing" || !game.run) return;
  game.run.time += dt;
  updatePlayer(game, dt);
  if (game.screen === "playing") updateWardens(game, dt);
}

export function objectiveText(run) {
  if (!run.hasKey && !run.gateOpen) return "Find the brass key";
  if (!run.gateOpen) return "Open the iron gate";
  return "Reach the moon gate";
}
