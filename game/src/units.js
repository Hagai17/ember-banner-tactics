// Unit classes: five heroes with combining abilities, five enemy kinds, one Warlord boss.
export const HERO_CLASSES = {
  knight: {
    id: 'knight', title: 'Banner Knight', weapon: 'sword', move: 4, rangeMin: 1, rangeMax: 1,
    hp: 30, atk: 11, def: 7, spd: 5, color: '#2e6fd8', accent: '#f2b544',
    ability: { id: 'shieldwall', name: 'Shield Wall', cooldown: 3, blurb: 'Adjacent allies take -4 damage until your next turn.' },
    blurb: 'Front line. Holds bridges and chokes.',
  },
  archer: {
    id: 'archer', title: 'Ember Archer', weapon: 'bow', move: 5, rangeMin: 2, rangeMax: 3,
    hp: 21, atk: 10, def: 3, spd: 8, color: '#2f9e63', accent: '#ffb347',
    ability: { id: 'volley', name: 'Ember Volley', cooldown: 3, blurb: 'Rain arrows on a 3x3 area at range 2-4 for 6 damage.' },
    blurb: 'Long range. Weak if cornered.',
  },
  lancer: {
    id: 'lancer', title: 'Gale Lancer', weapon: 'lance', move: 6, rangeMin: 1, rangeMax: 1,
    hp: 25, atk: 10, def: 5, spd: 9, color: '#7a4fd0', accent: '#c9b8ff',
    ability: { id: 'charge', name: 'Gale Charge', cooldown: 2, blurb: 'After moving 3+ tiles, strike for +5 and knock the foe back.' },
    blurb: 'Fast flanker. Momentum is damage.',
  },
  cleric: {
    id: 'cleric', title: 'Tide Cleric', weapon: 'staff', move: 4, rangeMin: 1, rangeMax: 2,
    hp: 22, atk: 8, def: 4, spd: 6, color: '#e8e3d5', accent: '#39b5c9', healer: true,
    ability: { id: 'tide', name: 'Mending Tide', cooldown: 2, blurb: 'Heal an ally in range 3 for 12 HP and cleanse burn.' },
    blurb: 'Heals and pokes from range 2.',
  },
  sage: {
    id: 'sage', title: 'Rune Sage', weapon: 'tome', move: 4, rangeMin: 1, rangeMax: 2,
    hp: 20, atk: 12, def: 2, spd: 6, color: '#c94f7c', accent: '#ffd1e3',
    ability: { id: 'fireball', name: 'Rune Fireball', cooldown: 3, blurb: 'Blast a plus-shaped area at range 2 for 9, leaving burn.' },
    blurb: 'Glass cannon. Area damage + burn.',
  },
};
export const ENEMY_CLASSES = {
  husk: { id: 'husk', title: 'Husk Brute', weapon: 'club', move: 4, rangeMin: 1, rangeMax: 1, hp: 26, atk: 10, def: 5, spd: 4, color: '#6b4a3a', accent: '#d8c9a3', blurb: 'Slow, sturdy, hits hard.' },
  thorn: { id: 'thorn', title: 'Thorn Archer', weapon: 'bow', move: 5, rangeMin: 2, rangeMax: 3, hp: 19, atk: 9, def: 3, spd: 7, color: '#4a5d23', accent: '#b7d977', blurb: 'Shoots over the front line.' },
  acolyte: { id: 'acolyte', title: 'Grave Acolyte', weapon: 'tome', move: 4, rangeMin: 1, rangeMax: 2, hp: 19, atk: 11, def: 2, spd: 6, color: '#3d3654', accent: '#9d8cff', blurb: 'Dark bolts, leaves burn.' },
  hound: { id: 'hound', title: 'Ash Hound', weapon: 'fangs', move: 7, rangeMin: 1, rangeMax: 1, hp: 18, atk: 9, def: 3, spd: 10, color: '#8a3324', accent: '#ffb347', blurb: 'Very fast. Hunts your back line.' },
  warlord: { id: 'warlord', title: 'Warlord Vex', weapon: 'greatsword', move: 4, rangeMin: 1, rangeMax: 1, hp: 46, atk: 14, def: 8, spd: 7, color: '#7e2422', accent: '#f2b544', boss: true, blurb: 'Boss. Below half HP he enrages: +3 ATK, +1 move.' },
};
export const HERO_ROSTER = [
  { classId: 'knight', name: 'Bram' }, { classId: 'archer', name: 'Sella' },
  { classId: 'lancer', name: 'Yuna' }, { classId: 'cleric', name: 'Miren' },
  { classId: 'sage', name: 'Orin' },
];
let nextUnitId = 1;
export function makeUnit(classId, name, side, col, row, level = 1) {
  const cls = HERO_CLASSES[classId] || ENEMY_CLASSES[classId];
  const bonus = level - 1;
  return {
    id: nextUnitId++, classId, name, side, col, row, level,
    title: cls.title, weapon: cls.weapon, move: cls.move,
    rangeMin: cls.rangeMin, rangeMax: cls.rangeMax,
    maxHp: cls.hp + bonus * 3, hp: cls.hp + bonus * 3,
    atk: cls.atk + bonus, def: cls.def + Math.floor(bonus / 2), spd: cls.spd + Math.floor(bonus / 2),
    color: cls.color, accent: cls.accent, boss: !!cls.boss, healer: !!cls.healer,
    ability: cls.ability || null, cooldown: 0, acted: false, movedTiles: 0,
    burn: 0, shielded: 0, xp: 0, kills: 0, damageDealt: 0, healed: 0,
  };
}
export function resetUnitIds() { nextUnitId = 1; }
export function classOf(unit) { return HERO_CLASSES[unit.classId] || ENEMY_CLASSES[unit.classId]; }
export function isAlive(unit) { return unit.hp > 0; }
export function effectiveMove(unit) {
  return unit.move + (unit.boss && unit.hp <= unit.maxHp / 2 ? 1 : 0);
}
export function effectiveAtk(unit) {
  return unit.atk + (unit.boss && unit.hp <= unit.maxHp / 2 ? 3 : 0);
}
