// Ember Banner Tactics — canvas, board geometry and the shared palette.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 12;
export const ROWS = 8;
export const TILE = 62;
export const BOARD_X = 18;
export const BOARD_Y = 74;
export const PANEL_X = 782;
export const PANEL_W = 480;

export const PALETTE = {
  ink: '#241a12', parchment: '#f3e3c2', parchmentDim: '#d9c49a',
  panel: '#2b1d16', panelEdge: '#8a5a33', gold: '#f2b544', ember: '#e4572e',
  heroBlue: '#2e6fd8', heroLight: '#7db4ff', foeRed: '#c73e3a', foeDark: '#7e2422',
  moveBlue: 'rgba(64,140,255,0.30)', attackRed: 'rgba(235,64,52,0.38)',
  healGreen: 'rgba(72,205,120,0.46)', cursor: '#ffd94d',
};

export function tileCenter(col, row) {
  return { x: BOARD_X + col * TILE + TILE / 2, y: BOARD_Y + row * TILE + TILE / 2 };
}
export function tileAtPixel(px, py) {
  const col = Math.floor((px - BOARD_X) / TILE);
  const row = Math.floor((py - BOARD_Y) / TILE);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return { col, row };
}
export function manhattan(a, b) { return Math.abs(a.col - b.col) + Math.abs(a.row - b.row); }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
// Deterministic per-tile hash so grass speckles and trees never flicker between frames.
export function tileHash(col, row, salt = 0) {
  let h = (col * 374761393 + row * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0; h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
