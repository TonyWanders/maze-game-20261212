// Rendering the moonlit hedge: stone paths, layered hedge walls, lantern
// light, fireflies, the cartographer, wardens and the glowing moon gate.

import { VIEW, MAZE_BOX, COLORS } from "./config.js";
import { cellHash } from "./random.js";
import { cellKey } from "./maze.js";

export function mazeGeometry(run) {
  const cell = Math.min(MAZE_BOX.w / run.maze.cols, MAZE_BOX.h / run.maze.rows);
  const w = cell * run.maze.cols;
  const h = cell * run.maze.rows;
  return { cell, x: MAZE_BOX.x + (MAZE_BOX.w - w) / 2, y: MAZE_BOX.y + (MAZE_BOX.h - h) / 2, w, h };
}

export function cellCenter(geo, x, y) {
  return { x: geo.x + (x + 0.5) * geo.cell, y: geo.y + (y + 0.5) * geo.cell };
}

export function drawBackdrop(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLORS.nightTop);
  grad.addColorStop(1, COLORS.nightBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 90; i++) {
    const x = cellHash(i, 3, 1) * VIEW.width;
    const y = cellHash(i, 7, 2) * 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.7 + i));
    ctx.fillStyle = `rgba(255,246,216,${0.25 * tw})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Crescent moon over the hedge.
  ctx.save();
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath(); ctx.arc(640, 40, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.nightTop;
  ctx.beginPath(); ctx.arc(630, 33, 17, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function drawStoneFloor(ctx, run, geo) {
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const explored = run.explored.has(cellKey(x, y));
      ctx.fillStyle = (x + y) % 2 ? COLORS.stoneA : COLORS.stoneB;
      ctx.fillRect(geo.x + x * geo.cell, geo.y + y * geo.cell, geo.cell + 1, geo.cell + 1);
      if (explored) {
        ctx.fillStyle = "rgba(255,233,184,0.35)";
        ctx.fillRect(geo.x + x * geo.cell, geo.y + y * geo.cell, geo.cell + 1, geo.cell + 1);
      } else {
        ctx.fillStyle = "rgba(16,27,58,0.42)";
        ctx.fillRect(geo.x + x * geo.cell, geo.y + y * geo.cell, geo.cell + 1, geo.cell + 1);
      }
      if (cellHash(x, y, 5) > 0.82) {
        ctx.fillStyle = "rgba(122,106,74,0.5)";
        const c = cellCenter(geo, x, y);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, geo.cell * 0.16, geo.cell * 0.08, cellHash(x, y, 6) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function hedgeSegment(ctx, x1, y1, x2, y2, thickness, seedA, seedB) {
  ctx.lineCap = "round";
  const layers = [
    [COLORS.hedgeDark, thickness, 0],
    [COLORS.hedge, thickness * 0.78, -thickness * 0.08],
    [COLORS.hedgeLight, thickness * 0.45, -thickness * 0.16],
  ];
  for (const [color, width, lift] of layers) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + lift);
    ctx.lineTo(x2, y2 + lift);
    ctx.stroke();
  }
  // Leaf speckles and the odd pale flower along the hedge top.
  const steps = Math.max(2, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 9));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const hx = x1 + (x2 - x1) * t + (cellHash(seedA, i, 11) - 0.5) * thickness * 0.5;
    const hy = y1 + (y2 - y1) * t - thickness * 0.18 + (cellHash(seedB, i, 12) - 0.5) * thickness * 0.4;
    ctx.fillStyle = cellHash(seedA, i, 13) > 0.9 ? "#f7d6e0" : COLORS.hedgeTip;
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(1.4, thickness * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHedges(ctx, run, geo) {
  const t = Math.max(7, geo.cell * 0.34);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const cell = run.maze.cells[y * run.maze.cols + x];
      const left = geo.x + x * geo.cell;
      const top = geo.y + y * geo.cell;
      if (cell.walls[0]) hedgeSegment(ctx, left, top, left + geo.cell, top, t, x * 3 + y, y * 5 + x);
      if (cell.walls[3]) hedgeSegment(ctx, left, top, left, top + geo.cell, t, x * 7 + y, y * 3 + x);
      if (y === run.maze.rows - 1 && cell.walls[2]) {
        hedgeSegment(ctx, left, top + geo.cell, left + geo.cell, top + geo.cell, t, x + 40, y + 9);
      }
      if (x === run.maze.cols - 1 && cell.walls[1]) {
        hedgeSegment(ctx, left + geo.cell, top, left + geo.cell, top + geo.cell, t, x + 80, y + 4);
      }
    }
  }
  ctx.restore();
}

function drawTrailAndHint(ctx, run, geo, now) {
  ctx.save();
  ctx.fillStyle = "rgba(246,196,83,0.55)";
  for (const step of run.trail) {
    const c = cellCenter(geo, step.x, step.y);
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(2, geo.cell * 0.07), 0, Math.PI * 2); ctx.fill();
  }
  if (run.hintPath && run.time < run.hintUntil) {
    // Golden crumbs: fat glowing dots a judge can see at a glance.
    run.hintPath.forEach((step, i) => {
      const c = cellCenter(geo, step.x, step.y);
      const pulse = 0.75 + 0.25 * Math.sin(now * 6 - i * 0.7);
      glow(ctx, c.x, c.y, geo.cell * 0.42, "rgba(246,196,83,0.45)");
      ctx.fillStyle = `rgba(255,227,163,${0.95 * pulse})`;
      ctx.strokeStyle = "#b9821e";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.max(3.5, geo.cell * 0.13), 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    });
  }
  ctx.restore();
}

function drawCoin(ctx, c, r, now, phase) {
  const squash = Math.abs(Math.cos(now * 3 + phase));
  ctx.save();
  ctx.translate(c.x, c.y + Math.sin(now * 2.4 + phase) * 2);
  ctx.scale(Math.max(0.58, squash), 1);
  ctx.fillStyle = COLORS.gold;
  ctx.strokeStyle = "#b9821e";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#b9821e";
  ctx.font = `bold ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("✦", 0, 1);
  ctx.restore();
}

function drawKey(ctx, c, r, now) {
  ctx.save();
  ctx.translate(c.x, c.y + Math.sin(now * 2.8) * 2.5);
  ctx.rotate(-0.6);
  ctx.strokeStyle = COLORS.gold;
  ctx.fillStyle = COLORS.gold;
  ctx.lineWidth = Math.max(3, r * 0.34);
  ctx.beginPath(); ctx.arc(-r * 0.55, 0, r * 0.52, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.1, 0); ctx.lineTo(r * 1.15, 0); ctx.stroke();
  ctx.fillRect(r * 0.72, 0, r * 0.24, r * 0.62);
  ctx.fillRect(r * 1.02, 0, r * 0.24, r * 0.85);
  ctx.restore();
  glow(ctx, c.x, c.y, r * 3.2, "rgba(246,196,83,0.30)");
}

function drawOil(ctx, c, r) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.fillStyle = "#2ec4b6";
  roundRect(ctx, -r * 0.55, -r * 0.45, r * 1.1, r * 1.25, r * 0.3); ctx.fill();
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(-r * 0.28, -r * 0.95, r * 0.56, r * 0.55);
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(-r * 0.35, -r * 0.25, r * 0.22, r * 0.75);
  ctx.restore();
}

function drawThorns(ctx, c, r) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.strokeStyle = COLORS.thorn;
  ctx.lineWidth = Math.max(2, r * 0.16);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.55);
    ctx.quadraticCurveTo(0, -r * 0.25, Math.cos(a + 2.4) * r * 0.75, Math.sin(a + 2.4) * r * 0.55);
    ctx.stroke();
  }
  ctx.fillStyle = "#c77dff";
  ctx.beginPath(); ctx.arc(0, -r * 0.15, r * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGate(ctx, run, geo) {
  const c = cellCenter(geo, run.gate.x, run.gate.y);
  const s = geo.cell;
  ctx.save();
  ctx.translate(c.x, c.y);
  if (run.gateOpen) {
    ctx.strokeStyle = "rgba(70,80,100,0.8)";
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(-s * 0.42, i * s * 0.16); ctx.lineTo(-s * 0.2, i * s * 0.2); ctx.stroke();
    }
    ctx.fillStyle = COLORS.gold;
    ctx.font = `bold ${Math.max(11, s * 0.34)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText("OPEN", 0, -s * 0.42);
  } else {
    ctx.fillStyle = "rgba(20,26,44,0.55)";
    ctx.fillRect(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92);
    ctx.strokeStyle = "#39435f";
    ctx.lineWidth = Math.max(3, s * 0.1);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * s * 0.13, -s * 0.46); ctx.lineTo(i * s * 0.13, s * 0.46); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-s * 0.46, -s * 0.2); ctx.lineTo(s * 0.46, -s * 0.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.46, s * 0.24); ctx.lineTo(s * 0.46, s * 0.24); ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, -s * 0.17, -s * 0.05, s * 0.34, s * 0.34, 4); ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = Math.max(3, s * 0.08);
    ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.13, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.055, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function glow(ctx, x, y, radius, color) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
}

function drawExit(ctx, run, geo, now) {
  const c = cellCenter(geo, run.exit.x, run.exit.y);
  const s = geo.cell;
  glow(ctx, c.x, c.y, s * 2.5, `rgba(255,246,216,${0.34 + 0.1 * Math.sin(now * 2.5)})`);
  ctx.save();
  ctx.translate(c.x, c.y);
  // Moon gate arch with a crescent keystone.
  ctx.strokeStyle = "#e8dcc0";
  ctx.lineWidth = Math.max(4, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.46);
  ctx.lineTo(-s * 0.34, -s * 0.08);
  ctx.arc(0, -s * 0.08, s * 0.34, Math.PI, 0);
  ctx.lineTo(s * 0.34, s * 0.46);
  ctx.stroke();
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath(); ctx.arc(0, -s * 0.44, s * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.nightTop;
  ctx.beginPath(); ctx.arc(-s * 0.07, -s * 0.5, s * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.goldSoft;
  ctx.font = `bold ${Math.max(10, s * 0.3)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("EXIT", 0, s * 0.34);
  ctx.restore();
  // Beacon sparkles so the way out is always worth finding.
  for (let i = 0; i < 6; i++) {
    const a = now * 1.6 + i * 1.05;
    ctx.fillStyle = "rgba(255,246,216,0.9)";
    ctx.beginPath();
    ctx.arc(c.x + Math.cos(a) * s * 0.62, c.y + Math.sin(a) * s * 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickups(ctx, run, geo, now) {
  run.coins.forEach((coin, i) => {
    if (!coin.taken) drawCoin(ctx, cellCenter(geo, coin.x, coin.y), geo.cell * 0.24, now, i * 1.3);
  });
  for (const oil of run.oils) if (!oil.taken) drawOil(ctx, cellCenter(geo, oil.x, oil.y), geo.cell * 0.3);
  for (const thorn of run.thorns) drawThorns(ctx, cellCenter(geo, thorn.x, thorn.y), geo.cell * 0.42);
  if (!run.key.taken) drawKey(ctx, cellCenter(geo, run.key.x, run.key.y), geo.cell * 0.34, now);
  const start = cellCenter(geo, run.start.x, run.start.y);
  ctx.fillStyle = COLORS.teal;
  ctx.font = `bold ${Math.max(10, geo.cell * 0.3)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("START", start.x, start.y + geo.cell * 0.44);
}

export function drawPlayer(ctx, run, geo, now) {
  const p = run.player;
  const c = cellCenter(geo, p.px, p.py);
  const s = geo.cell;
  glow(ctx, c.x, c.y, s * 3.1, "rgba(246,196,83,0.30)");
  const bob = p.moving ? Math.abs(Math.sin(now * 11)) * s * 0.06 : Math.sin(now * 2) * s * 0.02;
  ctx.save();
  ctx.translate(c.x, c.y - bob);
  ctx.scale(p.facing || 1, 1);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(0, s * 0.44 + bob, s * 0.3, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak, hood, face, scarf and the brass lantern held ahead.
  ctx.fillStyle = COLORS.cloak;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.46);
  ctx.quadraticCurveTo(s * 0.4, -s * 0.1, s * 0.32, s * 0.44);
  ctx.quadraticCurveTo(0, s * 0.34, -s * 0.32, s * 0.44);
  ctx.quadraticCurveTo(-s * 0.4, -s * 0.1, 0, -s * 0.46);
  ctx.fill();
  ctx.fillStyle = COLORS.cloakDark;
  ctx.beginPath(); ctx.arc(0, -s * 0.34, s * 0.27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.skin;
  ctx.beginPath(); ctx.arc(s * 0.04, -s * 0.31, s * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.33, Math.max(1.6, s * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.teal;
  ctx.fillRect(-s * 0.2, -s * 0.14, s * 0.42, s * 0.11);
  ctx.strokeStyle = COLORS.cloakDark;
  ctx.lineWidth = Math.max(3, s * 0.1);
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.02); ctx.lineTo(s * 0.42, s * 0.12); ctx.stroke();
  const lx = s * 0.48, ly = s * 0.2;
  glow(ctx, lx, ly, s * 0.85, "rgba(255,227,163,0.55)");
  ctx.fillStyle = "#3a2c14";
  roundRect(ctx, lx - s * 0.13, ly - s * 0.16, s * 0.26, s * 0.34, 3); ctx.fill();
  ctx.fillStyle = COLORS.goldSoft;
  roundRect(ctx, lx - s * 0.08, ly - s * 0.1, s * 0.16, s * 0.22, 2); ctx.fill();
  ctx.restore();
}

export function drawWarden(ctx, warden, geo, now) {
  const c = cellCenter(geo, warden.px, warden.py);
  const s = geo.cell;
  glow(ctx, c.x, c.y, s * 1.7, warden.alert ? "rgba(228,87,46,0.34)" : "rgba(120,90,200,0.22)");
  const sway = Math.sin(now * 3 + warden.home.x) * s * 0.04;
  ctx.save();
  ctx.translate(c.x + sway, c.y);
  ctx.scale(warden.facing || 1, 1);
  ctx.fillStyle = COLORS.warden;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.58);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.2, s * 0.28, s * 0.46);
  ctx.lineTo(s * 0.14, s * 0.36); ctx.lineTo(0, s * 0.48); ctx.lineTo(-s * 0.14, s * 0.36);
  ctx.lineTo(-s * 0.28, s * 0.46);
  ctx.quadraticCurveTo(-s * 0.34, -s * 0.2, 0, -s * 0.58);
  ctx.fill();
  ctx.fillStyle = warden.alert ? "#ffb703" : "#c77dff";
  const eye = Math.max(2, s * 0.05);
  ctx.beginPath(); ctx.arc(s * 0.09, -s * 0.36, eye, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.36, eye, 0, Math.PI * 2); ctx.fill();
  // Red warden lantern.
  const lx = s * 0.4, ly = s * 0.16;
  glow(ctx, lx, ly, s * 0.7, "rgba(228,87,46,0.5)");
  ctx.fillStyle = "#2b1408";
  roundRect(ctx, lx - s * 0.1, ly - s * 0.13, s * 0.2, s * 0.28, 3); ctx.fill();
  ctx.fillStyle = "#ff7b54";
  roundRect(ctx, lx - s * 0.06, ly - s * 0.08, s * 0.12, s * 0.18, 2); ctx.fill();
  ctx.restore();
  if (warden.alert) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = `bold ${Math.max(14, s * 0.5)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText("!", c.x, c.y - s * 0.72);
  }
}

function drawFireflies(ctx, run, geo, now) {
  for (let i = 0; i < 42; i++) {
    const baseX = geo.x + cellHash(i, 21, 3) * geo.w;
    const baseY = geo.y + cellHash(i, 22, 4) * geo.h;
    const x = baseX + Math.sin(now * 0.6 + i * 1.7) * 16;
    const y = baseY + Math.cos(now * 0.8 + i * 2.3) * 11;
    const pulse = 0.25 + 0.75 * Math.abs(Math.sin(now * 1.8 + i * 2.1));
    ctx.fillStyle = `rgba(255,240,170,${0.55 * pulse})`;
    ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawMazeScene(ctx, game, now) {
  const run = game.run;
  if (!run) return null;
  const geo = mazeGeometry(run);
  ctx.save();
  roundRect(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.w + 12, MAZE_BOX.h + 12, 18);
  ctx.fillStyle = "#0d1730";
  ctx.fill();
  ctx.strokeStyle = "rgba(246,196,83,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  drawStoneFloor(ctx, run, geo);
  drawTrailAndHint(ctx, run, geo, now);
  drawPickups(ctx, run, geo, now);
  drawHedges(ctx, run, geo);
  drawGate(ctx, run, geo);
  drawExit(ctx, run, geo, now);
  for (const warden of run.wardens) drawWarden(ctx, warden, geo, now);
  drawPlayer(ctx, run, geo, now);
  drawFireflies(ctx, run, geo, now);
  ctx.restore();
  return geo;
}
