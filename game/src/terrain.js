// Terrain: every tile changes the plan — cover, height, water, healing forts, ember vents.
export const TERRAIN = {
  '.': { name: 'Meadow', moveCost: 1, defense: 0, avoid: 0, blurb: 'Open ground.' },
  'F': { name: 'Pine Forest', moveCost: 2, defense: 2, avoid: 15, blurb: '+2 DEF, +15 avoid. Costs 2 move.' },
  'H': { name: 'High Hill', moveCost: 2, defense: 1, avoid: 10, attackBonus: 2, blurb: '+2 ATK, +1 DEF, +10 avoid.' },
  '~': { name: 'River', moveCost: 3, defense: -1, avoid: 0, blurb: 'Slow to cross, -1 DEF in the water.' },
  '=': { name: 'Stone Bridge', moveCost: 1, defense: 1, avoid: 0, blurb: 'Dry feet, +1 DEF.' },
  'R': { name: 'Old Ruins', moveCost: 2, defense: 3, avoid: 10, blurb: 'Broken walls: +3 DEF, +10 avoid.' },
  'V': { name: 'Ember Vent', moveCost: 1, defense: 0, avoid: 0, ventDamage: 3, blurb: 'Burns 3/turn. Ranged units: +1 range.' },
  'K': { name: 'Banner Fort', moveCost: 1, defense: 2, avoid: 10, heal: 4, blurb: 'Heals 4 HP each turn, +2 DEF.' },
  '#': { name: 'Cliff Rock', moveCost: 99, defense: 0, avoid: 0, blocked: true, blurb: 'Impassable.' },
};
export function terrainOf(mapRows, col, row) {
  const ch = mapRows[row] && mapRows[row][col];
  return TERRAIN[ch] || TERRAIN['.'];
}
export function terrainChar(mapRows, col, row) {
  return (mapRows[row] && mapRows[row][col]) || '.';
}
export function isBlocked(mapRows, col, row) { return !!terrainOf(mapRows, col, row).blocked; }
export function moveCostInto(mapRows, col, row, unitClass) {
  const t = terrainOf(mapRows, col, row);
  if (t.blocked) return 99;
  if (unitClass && unitClass.flying) return 1;
  if (unitClass && unitClass.id === 'lancer' && terrainChar(mapRows, col, row) === '.') return 1;
  return t.moveCost;
}
export function defenseBonus(mapRows, unit) { return terrainOf(mapRows, unit.col, unit.row).defense; }
export function avoidBonus(mapRows, unit) { return terrainOf(mapRows, unit.col, unit.row).avoid; }
export function attackBonus(mapRows, unit) { return terrainOf(mapRows, unit.col, unit.row).attackBonus || 0; }
export function rangeBonus(mapRows, unit) {
  return terrainChar(mapRows, unit.col, unit.row) === 'V' && unit.rangeMax >= 2 ? 1 : 0;
}
export function applyTerrainTurnStart(mapRows, unit, log) {
  const t = terrainOf(mapRows, unit.col, unit.row);
  if (t.heal && unit.hp > 0 && unit.hp < unit.maxHp) {
    const healed = Math.min(t.heal, unit.maxHp - unit.hp);
    unit.hp += healed;
    log.push(`${unit.name} rests at the Banner Fort (+${healed} HP).`);
    return { kind: 'heal', amount: healed };
  }
  if (t.ventDamage && unit.hp > 0) {
    unit.hp = Math.max(1, unit.hp - t.ventDamage);
    log.push(`${unit.name} is scorched by the Ember Vent (-${t.ventDamage} HP).`);
    return { kind: 'burn', amount: t.ventDamage };
  }
  return null;
}
