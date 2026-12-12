# The Lantern Hedge

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/TonyWanders/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/TonyWanders/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A complete original maze game that plays offline in a desktop browser.
You are the cartographer, mapping five moonlit hedge mazes with one brass
lantern. Entered in the make.fun bounty "Make the best maze game":
https://make.fun/bounty/best-maze-game-20261212-1200

## How to play

Serve the game folder and open it in Chrome:

    node serve.ts

Then open http://localhost:8080. Pick a difficulty (Stroll, Classic or
Nightmare, keys 1 to 3 or a mouse click), pick an unlocked hedge, and press
Enter or click "Light the lantern".

- WASD or arrow keys: walk the corridors, hold to flow around corners
- Shift: sprint
- Mouse click on a corridor: walk the shortest route there
- On-screen arrows: steer with mouse or touch
- H: spend a hint on golden crumbs toward the key or the exit
- P: pause, R: restart the hedge, M: sound on or off, Esc: menu

## The run

Every hedge is a fresh procedural maze with loops, not one true path.
Find the brass key in a dead end, open the locked iron gate that blocks
the true route, then escape through the glowing moon gate. The parchment
map in the sidebar only inks in corridors you have actually explored, so
the map fills as you go, and the exit stays marked with a crescent moon.

Every run is timed and counted: the clock, your moves, coins, score and
hints are always on screen, against a par time for each hedge. Coins in
dead ends reward detours, lantern oil widens your light and reveals more
map, thorn beds add five seconds and slow your boots, and wardens with
red lanterns patrol the deeper hedges and add ten seconds if they catch
your sleeve. Finish under par with a pocket of coins for three stars,
unlock the next hedge, and complete the atlas of all five.

## Features

- Five named hedges that grow from 15 by 11 to 31 by 19 cells, with more
  wardens, thorns and coins as the atlas deepens, plus three difficulties
  that resize the maze, dim the lantern and tighten par.
- Seeded procedural generation with braided loops; the gate always sits on
  the true route and the key is always reachable before it.
- Smooth cell-to-cell movement with queued turns, click-to-walk pathfinding,
  sprinting, and touch arrows.
- A filling parchment minimap with your golden trail, the key, the gate,
  the start and the moon-marked exit.
- Hand-drawn-in-code art: layered hedges with flowers, stone paths, a
  hooded cartographer with a glowing lantern, shadow wardens, fireflies,
  a crescent moon and a beacon-lit exit. No images, no network requests.
- Synthesized WebAudio sound: leaf footsteps, coin and key chimes, a gate
  groan, a warden warning, a night pad and a moonrise arpeggio.
- Best times and unlocked hedges saved locally; pause, restart and a
  finish screen with stars, bonuses and the running atlas total.

## Layout

- `game/index.html` and `game/src/`: the playable game, static files split
  by job (config, random, maze, state, render, hud, input, audio, shots, main)
- `main.ts`: hands the game and screenshots in and writes the dossier
- `vendor/makefun-game.ts`: the make.fun kit library, copied unchanged
- `screenshots/`: four real renders of the game
- `serve.ts`: a tiny local server for playing the game
- `shots.json`: the screenshot scenes the game renders for its dossier
