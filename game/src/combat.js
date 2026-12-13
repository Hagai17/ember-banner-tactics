// Combat: damage forecast before you commit, hit/crit, counterattacks, burn, knockback.
import { clamp, manhattan } from './config.js';
import { attackBonus, avoidBonus, defenseBonus, terrainOf } from './terrain.js';
import { effectiveAtk } from './units.js';
import { canAttackFrom } from './pathfinding.js';

// Fixed-seed RNG: battles are reproducible, screenshots never depend on the wall clock.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function forecastAttack(mapRows, attacker, defender, opts = {}) {
  const terrainDef = defenseBonus(mapRows, defender);
  const shield = defender.shielded > 0 ? 4 : 0;
  const charge = opts.chargeBonus || 0;
  const damage = Math.max(1, effectiveAtk(attacker) + attackBonus(mapRows, attacker) + charge
    - defender.def - terrainDef - shield);
  const hit = clamp(88 + (attacker.spd - defender.spd) * 3 - avoidBonus(mapRows, defender), 35, 100);
  const crit = clamp(5 + Math.max(0, attacker.spd - defender.spd) * 2, 0, 30);
  const counter = canAttackFrom(mapRows, defender, defender.col, defender.row, attacker)
    ? Math.max(1, effectiveAtk(defender) - attacker.def - defenseBonus(mapRows, attacker))
    : 0;
  const why = [];
  if (terrainDef > 0) why.push(`${terrainOf(mapRows, defender.col, defender.row).name} +${terrainDef} DEF`);
  if (terrainDef < 0) why.push('in the river: -1 DEF');
  if (avoidBonus(mapRows, defender) > 0) why.push(`cover: -${avoidBonus(mapRows, defender)} hit`);
  if (shield) why.push('Shield Wall -4');
  if (charge) why.push(`Gale Charge +${charge}`);
  if (attackBonus(mapRows, attacker)) why.push('high ground +2 ATK');
  return { damage, hit, crit, counter, lethal: damage >= defender.hp, why };
}
export function resolveAttack(state, attacker, defender, opts = {}) {
  const fc = forecastAttack(state.mapRows, attacker, defender, opts);
  const events = [];
  const roll = state.rng() * 100;
  if (roll > fc.hit) {
    events.push({ kind: 'miss', unit: defender, text: 'MISS', why: fc.why.join(', ') || 'dodged' });
    state.log.push(`${attacker.name} attacks ${defender.name} — miss (${fc.why.join(', ') || 'dodged'}).`);
  } else {
    const crit = state.rng() * 100 < fc.crit;
    const dmg = crit ? Math.round(fc.damage * 1.6) : fc.damage;
    defender.hp = Math.max(0, defender.hp - dmg);
    attacker.damageDealt += dmg;
    events.push({ kind: crit ? 'crit' : 'hit', unit: defender, text: (crit ? 'CRIT ' : '') + '-' + dmg });
    state.log.push(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (critical!)' : ''}.`);
    if (attacker.classId === 'sage' || attacker.classId === 'acolyte') defender.burn = 2;
    if (defender.hp <= 0) {
      attacker.kills += 1;
      events.push({ kind: 'ko', unit: defender, text: 'KO!' });
      state.log.push(`${defender.name} is down!`);
      return { events, forecast: fc, killed: true };
    }
  }
  // Counterattack if the defender survived and can reach the attacker.
  if (fc.counter > 0 && defender.hp > 0) {
    const cHit = clamp(85 + (defender.spd - attacker.spd) * 3 - avoidBonus(state.mapRows, attacker), 35, 100);
    if (state.rng() * 100 <= cHit) {
      attacker.hp = Math.max(0, attacker.hp - fc.counter);
      defender.damageDealt += fc.counter;
      events.push({ kind: 'counter', unit: attacker, text: '-' + fc.counter });
      state.log.push(`${defender.name} counters for ${fc.counter}.`);
      if (attacker.hp <= 0) { defender.kills += 1; events.push({ kind: 'ko', unit: attacker, text: 'KO!' }); }
    } else {
      events.push({ kind: 'miss', unit: attacker, text: 'MISS' });
      state.log.push(`${defender.name} counters — miss.`);
    }
  }
  return { events, forecast: fc, killed: defender.hp <= 0 };
}
export function areaTiles(center, shape) {
  const tiles = [];
  if (shape === 'plus') {
    for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) tiles.push({ col: center.col + dc, row: center.row + dr });
  } else { // 3x3 volley
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) tiles.push({ col: center.col + dc, row: center.row + dr });
  }
  return tiles.filter((t) => t.col >= 0 && t.row >= 0 && t.col < 12 && t.row < 8);
}
export function applyAreaDamage(state, caster, center, shape, amount, label) {
  const events = [];
  for (const t of areaTiles(center, shape)) {
    const victim = state.units.find((u) => u.hp > 0 && u.col === t.col && u.row === t.row && u.side !== caster.side);
    if (!victim) continue;
    const dmg = Math.max(1, amount - Math.floor(defenseBonus(state.mapRows, victim) / 2));
    victim.hp = Math.max(0, victim.hp - dmg);
    caster.damageDealt += dmg;
    if (shape === 'plus') victim.burn = 2;
    events.push({ kind: 'hit', unit: victim, text: '-' + dmg });
    state.log.push(`${label} scorches ${victim.name} for ${dmg}.`);
    if (victim.hp <= 0) { caster.kills += 1; events.push({ kind: 'ko', unit: victim, text: 'KO!' }); }
  }
  return events;
}
export function knockback(state, attacker, defender) {
  const dc = Math.sign(defender.col - attacker.col), dr = Math.sign(defender.row - attacker.row);
  const c = defender.col + dc, r = defender.row + dr;
  const occupied = state.units.some((u) => u.hp > 0 && u.col === c && u.row === r);
  if (c >= 0 && r >= 0 && c < 12 && r < 8 && !occupied
      && !terrainOf(state.mapRows, c, r).blocked && defender.hp > 0) {
    defender.col = c; defender.row = r;
    state.log.push(`${defender.name} is knocked back!`);
    return true;
  }
  return false;
}
export function healAlly(state, healer, target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed; target.burn = 0; healer.healed += healed;
  state.log.push(`${healer.name} mends ${target.name} (+${healed} HP, burn cleansed).`);
  return { kind: 'heal', unit: target, text: '+' + healed };
}
export function distanceBetween(a, b) { return manhattan(a, b); }
