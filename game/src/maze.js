// Maze growing and route-finding.
// Cells hold four walls (N E S W). A recursive backtracker carves a perfect
// maze, then braiding knocks out extra walls so loops reward bold route choices.

import { makeRng, rngInt, shuffle } from "./random.js";

export const DIRS = [
  { name: "north", dx: 0, dy: -1, wall: 0, opposite: 2 },
  { name: "east", dx: 1, dy: 0, wall: 1, opposite: 3 },
  { name: "south", dx: 0, dy: 1, wall: 2, opposite: 0 },
  { name: "west", dx: -1, dy: 0, wall: 3, opposite: 1 },
];

export function cellKey(x, y) { return `${x},${y}`; }
export function inBounds(maze, x, y) { return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows; }
export function cellAt(maze, x, y) { return maze.cells[y * maze.cols + x]; }

export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
    }
  }
  const maze = { cols, rows, cells, seed };
  const stack = [cellAt(maze, 0, rows - 1)];
  stack[0].visited = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = current.x + d.dx, ny = current.y + d.dy;
      return inBounds(maze, nx, ny) && !cellAt(maze, nx, ny).visited;
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[rngInt(rng, options.length)];
    const next = cellAt(maze, current.x + dir.dx, current.y + dir.dy);
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  braidMaze(maze, rng, 0.13);
  return maze;
}

// Knock out some dead-end walls so the hedge has loops, not just one true path.
export function braidMaze(maze, rng, share) {
  for (const cell of shuffle(rng, maze.cells)) {
    const open = cell.walls.filter((w) => !w).length;
    if (open !== 1 || rng() > share * 3) continue;
    const closed = DIRS.filter((d) => cell.walls[d.wall] && inBounds(maze, cell.x + d.dx, cell.y + d.dy));
    if (!closed.length) continue;
    const dir = closed[rngInt(rng, closed.length)];
    cell.walls[dir.wall] = false;
    cellAt(maze, cell.x + dir.dx, cell.y + dir.dy).walls[dir.opposite] = false;
  }
}

export function openNeighbours(maze, x, y, blocked = null) {
  const cell = cellAt(maze, x, y);
  const out = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    const nx = x + dir.dx, ny = y + dir.dy;
    if (!inBounds(maze, nx, ny)) continue;
    if (blocked && blocked.has(cellKey(nx, ny))) continue;
    out.push({ x: nx, y: ny, dir });
  }
  return out;
}

export function bfsDistances(maze, sx, sy, blocked = null) {
  const dist = new Map([[cellKey(sx, sy), 0]]);
  const queue = [{ x: sx, y: sy }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const next of openNeighbours(maze, cur.x, cur.y, blocked)) {
      const key = cellKey(next.x, next.y);
      if (dist.has(key)) continue;
      dist.set(key, dist.get(cellKey(cur.x, cur.y)) + 1);
      queue.push(next);
    }
  }
  return dist;
}

export function bfsPath(maze, sx, sy, tx, ty, blocked = null) {
  if (sx === tx && sy === ty) return [{ x: sx, y: sy }];
  const prev = new Map([[cellKey(sx, sy), null]]);
  const queue = [{ x: sx, y: sy }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const next of openNeighbours(maze, cur.x, cur.y, blocked)) {
      const key = cellKey(next.x, next.y);
      if (prev.has(key)) continue;
      prev.set(key, cur);
      if (next.x === tx && next.y === ty) {
        const path = [next];
        let step = cur;
        while (step) { path.push(step); step = prev.get(cellKey(step.x, step.y)); }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}

export function deadEnds(maze) {
  return maze.cells.filter((c) => c.walls.filter((w) => !w).length === 1);
}

// Braided loops must not let a runner slip around the locked gate. Wall off
// one non-solution edge of each bypass route until the gate truly guards it.
export function sealGateBypasses(maze, solution, gate, start, exit) {
  const solutionEdges = new Set();
  for (let i = 0; i + 1 < solution.length; i++) {
    solutionEdges.add(`${cellKey(solution[i].x, solution[i].y)}>${cellKey(solution[i + 1].x, solution[i + 1].y)}`);
    solutionEdges.add(`${cellKey(solution[i + 1].x, solution[i + 1].y)}>${cellKey(solution[i].x, solution[i].y)}`);
  }
  const blocked = new Set([cellKey(gate.x, gate.y)]);
  for (let guard = 0; guard < 80; guard++) {
    const bypass = bfsPath(maze, start.x, start.y, exit.x, exit.y, blocked);
    if (!bypass) return;
    let sealed = false;
    for (let i = 0; i + 1 < bypass.length; i++) {
      const a = bypass[i], b = bypass[i + 1];
      if (solutionEdges.has(`${cellKey(a.x, a.y)}>${cellKey(b.x, b.y)}`)) continue;
      const dir = DIRS.find((d) => a.x + d.dx === b.x && a.y + d.dy === b.y);
      if (!dir) continue;
      cellAt(maze, a.x, a.y).walls[dir.wall] = true;
      cellAt(maze, b.x, b.y).walls[dir.opposite] = true;
      sealed = true;
      break;
    }
    if (!sealed) return;
  }
}

// Lay out one level: start bottom-left, exit at the farthest cell, a locked
// gate on the true route, and the brass key in a reachable dead end before it.
export function layoutLevel(maze, level, seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const start = { x: 0, y: maze.rows - 1 };
  const dist = bfsDistances(maze, start.x, start.y);
  let exit = start, best = -1;
  for (const cell of maze.cells) {
    const d = dist.get(cellKey(cell.x, cell.y)) ?? 0;
    const cornerBonus = (cell.x === maze.cols - 1 ? 6 : 0) + (cell.y === 0 ? 6 : 0);
    if (d + cornerBonus > best) { best = d + cornerBonus; exit = { x: cell.x, y: cell.y }; }
  }
  const solution = bfsPath(maze, start.x, start.y, exit.x, exit.y) || [start, exit];
  const gateIndex = Math.max(3, Math.floor(solution.length * 0.62));
  const gate = { ...solution[Math.min(gateIndex, solution.length - 2)] };
  sealGateBypasses(maze, solution, gate, start, exit);
  const blocked = new Set([cellKey(gate.x, gate.y)]);
  const reachable = bfsDistances(maze, start.x, start.y, blocked);

  const keySpots = deadEnds(maze)
    .filter((c) => reachable.has(cellKey(c.x, c.y)))
    .filter((c) => !(c.x === start.x && c.y === start.y))
    .sort((a, b) => (reachable.get(cellKey(b.x, b.y)) || 0) - (reachable.get(cellKey(a.x, a.y)) || 0));
  const keyCell = keySpots[Math.min(1, keySpots.length - 1)] || solution[2] || start;
  const key = { x: keyCell.x, y: keyCell.y, taken: false };

  const used = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y),
    cellKey(gate.x, gate.y), cellKey(key.x, key.y)]);
  const scatter = (count, preferDeadEnds) => {
    const pool = shuffle(rng, maze.cells.filter((c) => !used.has(cellKey(c.x, c.y))
      && (dist.get(cellKey(c.x, c.y)) || 0) > 3));
    pool.sort((a, b) => {
      const da = a.walls.filter((w) => !w).length === 1 ? 0 : 1;
      const db = b.walls.filter((w) => !w).length === 1 ? 0 : 1;
      return preferDeadEnds ? da - db : 0;
    });
    const chosen = [];
    for (const cell of pool) {
      if (chosen.length >= count) break;
      if (chosen.some((c) => Math.abs(c.x - cell.x) + Math.abs(c.y - cell.y) < 3)) continue;
      chosen.push({ x: cell.x, y: cell.y, taken: false });
      used.add(cellKey(cell.x, cell.y));
    }
    return chosen;
  };

  return {
    start, exit, gate, key, solution,
    coins: scatter(level.coins, true),
    oils: scatter(2, true),
    thorns: scatter(level.thorns, false),
  };
}
