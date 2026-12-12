// Heads-up display: the parchment map that fills as you go, the timed and
// counted run panel, objectives, buttons, menu and finish screens.

import { VIEW, SIDE_BOX, COLORS, LEVELS, DIFFICULTIES, formatTime, formatClock } from "./config.js";
import { roundRect, glow } from "./render.js";
import { cellKey } from "./maze.js";
import { exploredShare, objectiveText, difficultyOf } from "./state.js";

function text(ctx, value, x, y, { size = 16, color = COLORS.parchment, align = "left", bold = false, font = "Georgia, serif" } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? "bold " : ""}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(value, x, y);
}

export function drawButton(ctx, game, id, x, y, w, h, label, { primary = false, small = false } = {}) {
  game.buttons.push({ id, x, y, w, h });
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = primary ? COLORS.gold : "rgba(243,229,195,0.12)";
  ctx.fill();
  ctx.strokeStyle = primary ? "#b9821e" : "rgba(246,196,83,0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (small ? 5 : 7), {
    size: small ? 15 : 19, bold: true, align: "center",
    color: primary ? COLORS.ink : COLORS.parchment,
  });
  ctx.restore();
}

export function drawTopBar(ctx, game) {
  text(ctx, "THE LANTERN HEDGE", 30, 46, { size: 34, bold: true, color: COLORS.goldSoft });
  text(ctx, "Map five moonlit mazes. Every run is timed and counted.", 32, 74, { size: 16, color: "#c9d4f2" });
  if (game.run) {
    const run = game.run;
    text(ctx, `Level ${run.levelIndex + 1} of ${LEVELS.length}: ${run.level.name}`, 1250, 42,
      { size: 21, bold: true, align: "right", color: COLORS.parchment });
    text(ctx, `${difficultyOf(game).label}  ·  par ${formatClock(run.par)}  ·  seed ${run.seed}`, 1250, 70,
      { size: 15, align: "right", color: "#c9d4f2" });
  }
}

// The parchment map: only explored corridors ink themselves in, so the map
// visibly fills as the cartographer walks. The moon gate is always marked.
export function drawMinimap(ctx, game, x, y, w, h) {
  const run = game.run;
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = COLORS.parchment;
  ctx.fill();
  ctx.strokeStyle = COLORS.parchmentDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.clip();
  const cell = Math.min((w - 24) / run.maze.cols, (h - 58) / run.maze.rows);
  const ox = x + (w - cell * run.maze.cols) / 2;
  const oy = y + 44 + (h - 58 - cell * run.maze.rows) / 2;
  for (let cy = 0; cy < run.maze.rows; cy++) {
    for (let cx = 0; cx < run.maze.cols; cx++) {
      if (!run.explored.has(cellKey(cx, cy))) continue;
      ctx.fillStyle = "#e7d3a1";
      ctx.fillRect(ox + cx * cell, oy + cy * cell, cell + 1, cell + 1);
      const cellData = run.maze.cells[cy * run.maze.cols + cx];
      ctx.strokeStyle = "#5a4632";
      ctx.lineWidth = Math.max(1.4, cell * 0.16);
      ctx.lineCap = "round";
      const left = ox + cx * cell, top = oy + cy * cell;
      ctx.beginPath();
      if (cellData.walls[0]) { ctx.moveTo(left, top); ctx.lineTo(left + cell, top); }
      if (cellData.walls[3]) { ctx.moveTo(left, top); ctx.lineTo(left, top + cell); }
      if (cy === run.maze.rows - 1 && cellData.walls[2]) { ctx.moveTo(left, top + cell); ctx.lineTo(left + cell, top + cell); }
      if (cx === run.maze.cols - 1 && cellData.walls[1]) { ctx.moveTo(left + cell, top); ctx.lineTo(left + cell, top + cell); }
      ctx.stroke();
    }
  }
  ctx.fillStyle = "rgba(246,196,83,0.85)";
  for (const step of run.trail) {
    ctx.beginPath();
    ctx.arc(ox + (step.x + 0.5) * cell, oy + (step.y + 0.5) * cell, Math.max(1.6, cell * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }
  const mark = (cx, cy, glyph, color, size = 15) => {
    text(ctx, glyph, ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell + size * 0.36,
      { size, bold: true, align: "center", color });
  };
  if (!run.key.taken && run.explored.has(cellKey(run.key.x, run.key.y))) mark(run.key.x, run.key.y, "⚷", "#b9821e", 17);
  if (!run.gateOpen) mark(run.gate.x, run.gate.y, "▦", "#39435f", 15);
  mark(run.exit.x, run.exit.y, "☾", "#7c3f21", 20);
  mark(run.start.x, run.start.y, "S", COLORS.teal, 13);
  const px = ox + (run.player.px + 0.5) * cell;
  const py = oy + (run.player.py + 0.5) * cell;
  glow(ctx, px, py, 18, "rgba(246,196,83,0.55)");
  ctx.fillStyle = COLORS.danger;
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, "MAP FILLS AS YOU GO", x + 16, y + 28, { size: 16, bold: true, color: "#5a4632" });
  text(ctx, `${Math.round(exploredShare(run) * 100)}% mapped`, x + w - 14, y + 28,
    { size: 14, bold: true, align: "right", color: "#7c5a2e" });
}

function statBox(ctx, x, y, w, label, value, accent = COLORS.goldSoft) {
  roundRect(ctx, x, y, w, 62, 12);
  ctx.fillStyle = "rgba(11,18,38,0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(246,196,83,0.4)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + 22, { size: 12, bold: true, align: "center", color: "#aebadd" });
  text(ctx, value, x + w / 2, y + 50, { size: 25, bold: true, align: "center", color: accent });
}

export function drawSidebar(ctx, game) {
  const run = game.run;
  if (!run) return;
  const { x, y, w } = SIDE_BOX;
  drawMinimap(ctx, game, x, y, w, 252);

  const totalTime = run.time + run.penalty;
  const overPar = totalTime > run.par;
  statBox(ctx, x, y + 266, 158, "TIME (TIMED RUN)", formatTime(totalTime), overPar ? "#ff9e7a" : COLORS.goldSoft);
  statBox(ctx, x + 174, y + 266, 158, "MOVES (COUNTED)", String(run.moves));
  statBox(ctx, x, y + 340, 102, "SCORE", String(run.score));
  statBox(ctx, x + 115, y + 340, 102, "COINS", `${run.coinsTaken}/${run.coins.length}`);
  statBox(ctx, x + 230, y + 340, 102, "HINTS", String(run.hintsLeft));

  const oy = y + 424;
  roundRect(ctx, x, oy, w, 104, 12);
  ctx.fillStyle = "rgba(243,229,195,0.1)";
  ctx.fill();
  ctx.strokeStyle = "rgba(246,196,83,0.4)";
  ctx.stroke();
  text(ctx, "OBJECTIVE", x + 16, oy + 26, { size: 13, bold: true, color: "#aebadd" });
  text(ctx, objectiveText(run), x + 16, oy + 54, { size: 21, bold: true, color: COLORS.parchment });
  const checklist = [
    [run.hasKey || run.gateOpen, "Brass key"],
    [run.gateOpen, "Iron gate open"],
    [false, "Moon gate ☾"],
  ];
  checklist.forEach(([done, label], i) => {
    text(ctx, `${done ? "✓" : "○"} ${label}`, x + 14 + i * 108, oy + 86,
      { size: 13.5, bold: done, color: done ? COLORS.teal : "#c9d4f2" });
  });

  drawButton(ctx, game, "hint", x, y + 542, 102, 44, "Hint  H", { small: true });
  drawButton(ctx, game, "pause", x + 115, y + 542, 102, 44, game.screen === "paused" ? "Resume" : "Pause  P", { small: true });
  drawButton(ctx, game, "restart", x + 230, y + 542, 102, 44, "Restart  R", { small: true });
  drawButton(ctx, game, "menu", x, y + 598, 158, 44, "Menu  Esc", { small: true });
  drawButton(ctx, game, "sound", x + 174, y + 598, 158, 44, game.sound?.muted ? "Sound off  M" : "Sound on  M", { small: true });

  // Level pips under the map panel title area of the sidebar foot.
  for (let i = 0; i < LEVELS.length; i++) {
    const cx = x + w / 2 + (i - 2) * 34;
    ctx.fillStyle = i === run.levelIndex ? COLORS.gold : i < run.levelIndex ? COLORS.teal : "rgba(243,229,195,0.3)";
    ctx.beginPath(); ctx.arc(cx, y + 660, i === run.levelIndex ? 8 : 6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawMessage(ctx, game, now) {
  if (!game.message || now > game.messageUntil) return;
  const w = Math.min(820, 40 + game.message.length * 8.4);
  const x = 28 + (868 - w) / 2;
  ctx.save();
  roundRect(ctx, x, 706, w, 42, 21);
  ctx.fillStyle = "rgba(11,18,38,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(246,196,83,0.7)";
  ctx.stroke();
  text(ctx, game.message, x + w / 2, 733, { size: 16, bold: true, align: "center", color: COLORS.goldSoft });
  ctx.restore();
}

export function drawTouchPad(ctx, game) {
  // On-screen arrows: mouse and touch players steer without a keyboard.
  const bx = 52, by = 612;
  const pads = [["up", 56, 0, "▲"], ["left", 0, 56, "◀"], ["down", 56, 56, "▼"], ["right", 112, 56, "▶"]];
  ctx.save();
  ctx.globalAlpha = 0.82;
  for (const [id, dx, dy, glyph] of pads) {
    game.buttons.push({ id: `pad-${id}`, x: bx + dx, y: by + dy, w: 52, h: 52 });
    roundRect(ctx, bx + dx, by + dy, 52, 52, 14);
    ctx.fillStyle = "rgba(11,18,38,0.66)";
    ctx.fill();
    ctx.strokeStyle = "rgba(246,196,83,0.65)";
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, glyph, bx + dx + 26, by + dy + 36, { size: 22, bold: true, align: "center", color: COLORS.goldSoft });
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 28;
  roundRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = "rgba(13,22,48,0.94)";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(246,196,83,0.75)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function drawMenu(ctx, game, now) {
  ctx.fillStyle = "rgba(8,13,30,0.45)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 250, 92, 780, 616);
  text(ctx, "☾", 640, 168, { size: 54, bold: true, align: "center", color: COLORS.moon });
  text(ctx, "THE LANTERN HEDGE", 640, 228, { size: 52, bold: true, align: "center", color: COLORS.goldSoft });
  text(ctx, "You are the cartographer. Five hedge mazes, one brass lantern,", 640, 264,
    { size: 19, align: "center", color: COLORS.parchment });
  text(ctx, "and a map that only fills where your boots have been.", 640, 290,
    { size: 19, align: "center", color: COLORS.parchment });

  DIFFICULTIES.forEach((diff, i) => {
    const x = 310 + i * 232;
    const chosen = i === game.difficultyIndex;
    game.buttons.push({ id: `difficulty-${i}`, x, y: 322, w: 212, h: 104 });
    roundRect(ctx, x, 322, 212, 104, 16);
    ctx.fillStyle = chosen ? "rgba(246,196,83,0.92)" : "rgba(243,229,195,0.1)";
    ctx.fill();
    ctx.strokeStyle = chosen ? "#b9821e" : "rgba(246,196,83,0.55)";
    ctx.lineWidth = chosen ? 3 : 2;
    ctx.stroke();
    text(ctx, `${diff.key}  ${diff.label}`, x + 106, 356,
      { size: 23, bold: true, align: "center", color: chosen ? COLORS.ink : COLORS.parchment });
    wrapText(ctx, diff.blurb, x + 106, 384, 188, 17, chosen ? "#4a3410" : "#c9d4f2");
  });

  const how = [
    "WASD / arrows move · Shift sprints · click a corridor to walk there",
    "Find the brass key ⚷, open the iron gate ▦, escape at the moon gate ☾",
    "Coins, oil and a full map raise your score. Wardens and thorns add seconds.",
    "H spends a hint on golden crumbs. Your time and moves are always counted.",
  ];
  how.forEach((line, i) => text(ctx, line, 640, 470 + i * 28, { size: 16.5, align: "center", color: "#dbe4fb" }));

  // Level select: unlocked hedges are buttons, locked ones are dim moons.
  LEVELS.forEach((level, i) => {
    const x = 360 + i * 116;
    const unlocked = i < game.unlocked;
    if (unlocked) game.buttons.push({ id: `level-${i}`, x, y: 592, w: 100, h: 46 });
    roundRect(ctx, x, 592, 100, 46, 12);
    ctx.fillStyle = i === game.levelIndex ? COLORS.teal : unlocked ? "rgba(243,229,195,0.14)" : "rgba(243,229,195,0.05)";
    ctx.fill();
    ctx.strokeStyle = "rgba(246,196,83,0.5)";
    ctx.stroke();
    text(ctx, unlocked ? `Hedge ${i + 1}` : `☾ ${i + 1}`, x + 50, 622,
      { size: 16, bold: true, align: "center", color: i === game.levelIndex ? COLORS.ink : COLORS.parchment });
  });

  drawButton(ctx, game, "start", 500, 652, 280, 48, "Light the lantern  Enter", { primary: true });
  if (Math.sin(now * 2.4) > 0) {
    text(ctx, "✦", 462, 686, { size: 22, align: "center", color: COLORS.gold });
    text(ctx, "✦", 818, 686, { size: 22, align: "center", color: COLORS.gold });
  }
}

function wrapText(ctx, value, cx, y, maxWidth, lineHeight, color) {
  const words = value.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    ctx.font = "15px Georgia, serif";
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, cx, yy, { size: 15, align: "center", color });
      line = word; yy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, cx, yy, { size: 15, align: "center", color });
}

export function drawComplete(ctx, game) {
  const run = game.run;
  const done = run.finished;
  ctx.fillStyle = "rgba(8,13,30,0.5)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 360, 150, 560, 500);
  const atlas = game.screen === "atlas";
  text(ctx, atlas ? "THE ATLAS IS COMPLETE" : "MOON GATE REACHED", 640, 222,
    { size: 36, bold: true, align: "center", color: COLORS.goldSoft });
  text(ctx, atlas ? "Every hedge mapped. The cartographer rests." : `${run.level.name} is inked into the atlas.`,
    640, 256, { size: 18, align: "center", color: COLORS.parchment });
  const stars = "★".repeat(done.stars) + "☆".repeat(3 - done.stars);
  text(ctx, stars, 640, 322, { size: 58, align: "center", color: COLORS.gold });

  const rows = [
    ["Time (with penalties)", formatTime(done.totalTime)],
    ["Par for this hedge", formatClock(run.par)],
    ["Moves counted", String(run.moves)],
    ["Coins gathered", `${run.coinsTaken} of ${run.coins.length}`],
    ["Map filled", `${Math.round(exploredShare(run) * 100)}%  (+${done.mapBonus})`],
    ["Time bonus", `+${done.timeBonus}`],
    ["Level score", String(done.score)],
    ["Atlas total", String(game.totalScore)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 358 + i * 29;
    text(ctx, label, 440, y, { size: 17, color: "#c9d4f2" });
    text(ctx, value, 840, y, { size: 17, bold: true, align: "right", color: COLORS.parchment });
  });

  if (atlas) {
    drawButton(ctx, game, "menu", 500, 632 - 54, 280, 48, "Back to the menu", { primary: true });
  } else {
    drawButton(ctx, game, "next", 430, 586, 200, 48, "Next hedge  Enter", { primary: true });
    drawButton(ctx, game, "replay", 650, 586, 200, 48, "Replay  R");
  }
}

export function drawPaused(ctx, game) {
  ctx.fillStyle = "rgba(8,13,30,0.55)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 440, 270, 400, 260);
  text(ctx, "THE LANTERN RESTS", 640, 340, { size: 32, bold: true, align: "center", color: COLORS.goldSoft });
  text(ctx, "Paused. The wardens wait with you.", 640, 374, { size: 17, align: "center", color: COLORS.parchment });
  drawButton(ctx, game, "pause", 520, 404, 240, 48, "Resume  P", { primary: true });
  drawButton(ctx, game, "menu", 520, 464, 240, 44, "Menu  Esc");
}
