// The Lantern Hedge: boot, frame loop and screen routing.
// A complete original maze game: five procedural hedges, a brass key and
// locked gate in each, wardens, thorns, coins, lantern oil, hints, a map
// that fills as you go, and every run timed and counted.

import { VIEW, LEVELS } from "./config.js";
import { createGame, startLevel, updateRun, useHint, walkTo, say } from "./state.js";
import { drawBackdrop, drawMazeScene, mazeGeometry } from "./render.js";
import { drawTopBar, drawSidebar, drawMessage, drawTouchPad, drawMenu, drawComplete, drawPaused } from "./hud.js";
import { attachInput } from "./input.js";
import { applyShotScene } from "./shots.js";
import { SoundBank } from "./audio.js";
import { DIRS } from "./maze.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const game = createGame();
game.sound = new SoundBank();
game.sprinting = false;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) {
  applyShotScene(game, shot);
} else {
  startLevel(game, 0);
  game.screen = "menu";
}

function beginRun(levelIndex = game.levelIndex) {
  game.sound.ensure();
  game.sound.startPad();
  startLevel(game, levelIndex);
}

function handleButton(id) {
  game.sound.ensure();
  game.sound.click();
  if (id === "start") beginRun(game.levelIndex);
  else if (id === "next") beginRun(Math.min(LEVELS.length - 1, game.levelIndex + 1));
  else if (id === "replay" || id === "restart") beginRun(game.levelIndex);
  else if (id === "menu") game.screen = "menu";
  else if (id === "pause") game.screen = game.screen === "paused" ? "playing" : "paused";
  else if (id === "hint" && game.screen === "playing") useHint(game);
  else if (id === "sound") say(game, game.sound.toggleMute() ? "Sound off." : "Sound on.", 1.6);
  else if (id.startsWith("difficulty-")) game.difficultyIndex = Number(id.split("-")[1]);
  else if (id.startsWith("level-")) game.levelIndex = Number(id.split("-")[1]);
  else if (id.startsWith("pad-") && game.run && game.screen === "playing") {
    const dir = DIRS.find((d) => d.name === id.slice(4));
    if (dir) { game.run.queuedDir = dir; game.run.heldDir = dir; game.run.clickPath = []; }
  }
}

function handleKey(code) {
  if (code === "KeyM") { game.sound.ensure(); say(game, game.sound.toggleMute() ? "Sound off." : "Sound on.", 1.6); return; }
  if (game.screen === "menu") {
    if (code === "Digit1") game.difficultyIndex = 0;
    if (code === "Digit2") game.difficultyIndex = 1;
    if (code === "Digit3") game.difficultyIndex = 2;
    if (code === "Enter" || code === "Space") beginRun(game.levelIndex);
    return;
  }
  if (game.screen === "complete" || game.screen === "atlas") {
    if (code === "Enter" && game.screen === "complete") beginRun(game.levelIndex + 1);
    if (code === "KeyR") beginRun(game.levelIndex);
    if (code === "Escape") game.screen = "menu";
    return;
  }
  if (code === "KeyP" || code === "Escape") {
    game.screen = game.screen === "paused" ? "playing" : code === "Escape" ? "menu" : "paused";
  }
  if (code === "KeyR") beginRun(game.levelIndex);
  if (code === "KeyH" && game.screen === "playing") useHint(game);
}

function handlePointer(x, y) {
  const button = [...game.buttons].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (button) { handleButton(button.id); return; }
  if (game.screen !== "playing" || !game.run) return;
  const geo = mazeGeometry(game.run);
  const cx = Math.floor((x - geo.x) / geo.cell);
  const cy = Math.floor((y - geo.y) / geo.cell);
  if (cx >= 0 && cy >= 0 && cx < game.run.maze.cols && cy < game.run.maze.rows) {
    walkTo(game, cx, cy);
  }
}

attachInput(canvas, game, {
  anyGesture: () => { game.sound.ensure(); game.sound.startPad(); },
  key: handleKey,
  pointer: handlePointer,
});

let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!game.shotMode) updateRun(game, dt);

  game.buttons = [];
  drawBackdrop(ctx, now);
  drawTopBar(ctx, game);
  drawMazeScene(ctx, game, now);
  drawSidebar(ctx, game);
  if (game.screen === "playing") drawTouchPad(ctx, game);
  drawMessage(ctx, game, now);
  if (now < game.flashUntil) {
    ctx.fillStyle = "rgba(228,87,46,0.22)";
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (game.screen === "menu") drawMenu(ctx, game, now);
  if (game.screen === "paused") drawPaused(ctx, game);
  if (game.screen === "complete" || game.screen === "atlas") drawComplete(ctx, game);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for headless play-tests; harmless in the browser.
window.__lanternHedge = game;
