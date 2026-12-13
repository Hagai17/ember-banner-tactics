// Movement ranges: Dijkstra over terrain costs, blocked by cliffs and enemy bodies.
import { COLS, ROWS, manhattan } from './config.js';
import { moveCostInto, rangeBonus } from './terrain.js';
import { classOf, effectiveMove } from './units.js';

export function unitAt(units, col, row) {
  return units.find((u) => u.hp > 0 && u.col === col && u.row === row) || null;
}
export function reachableTiles(mapRows, units, unit) {
  const budget = effectiveMove(unit);
  const cls = classOf(unit);
  const best = new Map();
  const key = (c, r) => c + ',' + r;
  best.set(key(unit.col, unit.row), { col: unit.col, row: unit.row, cost: 0, from: null });
  const queue = [{ col: unit.col, row: unit.row, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.col, cur.row)).cost) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = cur.col + dc, r = cur.row + dr;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
      const occupant = unitAt(units, c, r);
      if (occupant && occupant.side !== unit.side) continue; // cannot pass through foes
      const cost = cur.cost + moveCostInto(mapRows, c, r, cls);
      if (cost > budget) continue;
      const old = best.get(key(c, r));
      if (!old || cost < old.cost) {
        best.set(key(c, r), { col: c, row: r, cost, from: key(cur.col, cur.row) });
        queue.push({ col: c, row: r, cost });
      }
    }
  }
  // Tiles occupied by allies can be passed through but not stopped on.
  const stoppable = new Map();
  for (const [k, tile] of best) {
    const occ = unitAt(units, tile.col, tile.row);
    if (!occ || occ === unit) stoppable.set(k, tile);
  }
  return stoppable;
}
export function pathTo(reachable, unit, col, row) {
  const path = [];
  let k = col + ',' + row;
  while (k && reachable.has(k)) {
    const t = reachable.get(k);
    path.unshift({ col: t.col, row: t.row });
    if (t.col === unit.col && t.row === unit.row) break;
    k = t.from;
  }
  return path;
}
export function attackRangeTiles(mapRows, unit, fromCol = unit.col, fromRow = unit.row) {
  const max = unit.rangeMax + rangeBonus(mapRows, { ...unit, col: fromCol, row: fromRow });
  const tiles = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const d = Math.abs(c - fromCol) + Math.abs(r - fromRow);
    if (d >= unit.rangeMin && d <= max) tiles.push({ col: c, row: r });
  }
  return tiles;
}
export function canAttackFrom(mapRows, unit, fromCol, fromRow, target) {
  const d = manhattan({ col: fromCol, row: fromRow }, target);
  const max = unit.rangeMax + rangeBonus(mapRows, { ...unit, col: fromCol, row: fromRow });
  return d >= unit.rangeMin && d <= max;
}
export function threatTiles(mapRows, units, side) {
  const set = new Set();
  for (const u of units.filter((x) => x.side === side && x.hp > 0)) {
    for (const dest of reachableTiles(mapRows, units, u).values()) {
      for (const t of attackRangeTiles(mapRows, u, dest.col, dest.row)) set.add(t.col + ',' + t.row);
    }
  }
  return set;
}
