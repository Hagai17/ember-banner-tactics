// Enemy AI: scores every move+attack, hunts wounded heroes, uses cover, heals never, retreats never.
import { manhattan } from './config.js';
import { defenseBonus } from './terrain.js';
import { canAttackFrom, reachableTiles } from './pathfinding.js';
import { forecastAttack } from './combat.js';

export function scoreEnemyAction(state, enemy, dest, target) {
  const probe = { ...enemy, col: dest.col, row: dest.row };
  let score = defenseBonus(state.mapRows, probe) * 6 - dest.cost;
  if (target) {
    const fc = forecastAttack(state.mapRows, probe, target);
    score += 140 + fc.damage * (fc.hit / 100) * 10; // attacking always beats merely advancing
    if (fc.lethal) score += 260;                       // finish a hero
    if (target.hp <= target.maxHp * 0.4) score += 60;  // focus the wounded
    if (target.healer) score += 45;                    // kill the cleric first
    if (target.rangeMax >= 2) score += 20;             // then the back line
    score -= fc.counter * 4;                           // avoid painful counters
  } else {
    const heroes = state.units.filter((u) => u.side === 'hero' && u.hp > 0);
    const nearest = Math.min(...heroes.map((h) => manhattan(dest, h)));
    score += (14 - nearest) * 3;                       // advance on the party
    if (enemy.classId === 'hound') score += (14 - nearest) * 2;
  }
  return score;
}
export function chooseEnemyAction(state, enemy) {
  const heroes = state.units.filter((u) => u.side === 'hero' && u.hp > 0);
  let best = null;
  for (const dest of reachableTiles(state.mapRows, state.units, enemy).values()) {
    for (const target of heroes) {
      if (!canAttackFrom(state.mapRows, enemy, dest.col, dest.row, target)) continue;
      const score = scoreEnemyAction(state, enemy, dest, target);
      if (!best || score > best.score) best = { dest, target, score };
    }
    const advance = scoreEnemyAction(state, enemy, dest, null);
    if (!best || advance > best.score) best = { dest, target: null, score: advance };
  }
  return best;
}
export function enemyTurnOrder(state) {
  // Boss acts last so his enrage turn reads as a finale; hounds dart first.
  return state.units
    .filter((u) => u.side === 'foe' && u.hp > 0)
    .sort((a, b) => (a.boss ? 1 : 0) - (b.boss ? 1 : 0) || b.spd - a.spd);
}
export function heroTurnOrder(state) {
  return state.units.filter((u) => u.side === 'hero' && u.hp > 0).sort((a, b) => b.spd - a.spd);
}
