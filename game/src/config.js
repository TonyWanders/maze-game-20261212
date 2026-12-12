// The Lantern Hedge: level table, difficulties and palette.
// A cartographer with a brass lantern maps five moonlit hedge mazes.
// Every run is timed and counted: seconds, moves, coins and wrong turns.

export const VIEW = { width: 1280, height: 800 };
export const MAZE_BOX = { x: 28, y: 96, w: 868, h: 664 };
export const SIDE_BOX = { x: 920, y: 96, w: 332, h: 664 };

export const LEVELS = [
  { name: "The First Hedge", cols: 15, rows: 11, par: 50, wardens: 0, thorns: 0, coins: 8,
    note: "Learn the lantern. Find the brass key, open the gate, reach the moon gate." },
  { name: "Firefly Rows", cols: 19, rows: 13, par: 85, wardens: 1, thorns: 4, coins: 10,
    note: "A warden walks these rows. Its red lantern means run, or wait it out." },
  { name: "Where Thorns Grow", cols: 23, rows: 15, par: 115, wardens: 2, thorns: 10, coins: 12,
    note: "Thorn beds cost five seconds and slow your boots. The short way is rarely free." },
  { name: "The Deep Moon Gate", cols: 27, rows: 17, par: 155, wardens: 3, thorns: 14, coins: 14,
    note: "Oil flasks widen your lantern light and reveal more of the map at once." },
  { name: "The Cartographer's Crown", cols: 31, rows: 19, par: 200, wardens: 4, thorns: 18, coins: 16,
    note: "The last hedge. Map it clean, keep your nerve, and finish the atlas." },
];

export const DIFFICULTIES = [
  { id: "stroll", label: "Stroll", key: "1", sizeDelta: -2, wardenDelta: -1, parScale: 1.45,
    lantern: 3.4, hints: 5, blurb: "Smaller hedges, fewer wardens, generous par." },
  { id: "classic", label: "Classic", key: "2", sizeDelta: 0, wardenDelta: 0, parScale: 1,
    lantern: 2.8, hints: 3, blurb: "The hedge as the cartographer drew it." },
  { id: "nightmare", label: "Nightmare", key: "3", sizeDelta: 2, wardenDelta: 1, parScale: 0.78,
    lantern: 2.2, hints: 2, blurb: "Bigger mazes, more wardens, a dimmer lantern." },
];

export const COLORS = {
  nightTop: "#101b3a", nightBottom: "#1d2b52", ink: "#0b1226",
  parchment: "#f3e5c3", parchmentDark: "#d9c08d", gold: "#f6c453", goldSoft: "#ffe3a3",
  hedgeDark: "#17452e", hedge: "#1f6b3f", hedgeLight: "#37a35c", hedgeTip: "#7ed492",
  stoneA: "#cdbb96", stoneB: "#bfae87", stoneLine: "#9a8a68",
  explored: "#ffe9b8", trail: "#f6c453", danger: "#e4572e", warden: "#2b2140",
  cloak: "#7c3f21", cloakDark: "#5a2c15", skin: "#f2c79b", teal: "#2ec4b6",
  thorn: "#8e44ad", moon: "#fff6d8",
};

export const SCORE = { coin: 50, key: 150, gate: 100, oil: 25, hintCost: 75, wardenPenalty: 10, thornPenalty: 5 };

export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, "0")}:${rest.toFixed(1).padStart(4, "0")}`;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
