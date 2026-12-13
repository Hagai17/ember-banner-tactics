// Progression: XP and levels between missions, gold, and a small upgrade shop.
export const UPGRADES = [
  { id: 'whetstone', name: 'Whetstone', cost: 90, blurb: '+1 ATK to every hero, forever.', icon: '⚔' },
  { id: 'quilt', name: 'Quilted Banner', cost: 90, blurb: '+4 max HP to every hero.', icon: '♥' },
  { id: 'boots', name: 'Gale Boots', cost: 120, blurb: '+1 MOVE to the Lancer and Archer.', icon: '»' },
  { id: 'tonic', name: 'Ember Tonic', cost: 70, blurb: 'Start each mission with cooldowns ready.', icon: '✦' },
];
export function newCampaign() {
  return {
    gold: 60, cleared: 0, unlocked: 1, upgrades: [],
    heroLevels: { knight: 1, archer: 1, lancer: 1, cleric: 1, sage: 1 },
    heroXp: { knight: 0, archer: 0, lancer: 0, cleric: 0, sage: 0 },
    totalKills: 0, totalTurns: 0,
  };
}
export function xpForKill(victim) { return victim.boss ? 60 : 26 + victim.level * 4; }
export function xpToNextLevel(level) { return 40 + level * 30; }
export function grantXp(campaign, hero, amount, events) {
  campaign.heroXp[hero.classId] += amount;
  hero.xp += amount;
  while (campaign.heroXp[hero.classId] >= xpToNextLevel(campaign.heroLevels[hero.classId])) {
    campaign.heroXp[hero.classId] -= xpToNextLevel(campaign.heroLevels[hero.classId]);
    campaign.heroLevels[hero.classId] += 1;
    hero.level = campaign.heroLevels[hero.classId];
    hero.maxHp += 3; hero.hp = Math.min(hero.maxHp, hero.hp + 3);
    hero.atk += 1;
    if (hero.level % 2 === 0) hero.def += 1;
    events.push({ kind: 'levelup', unit: hero, text: 'LEVEL ' + hero.level + '!' });
  }
}
export function applyUpgrades(campaign, heroes) {
  for (const hero of heroes) {
    if (campaign.upgrades.includes('whetstone')) hero.atk += 1;
    if (campaign.upgrades.includes('quilt')) { hero.maxHp += 4; hero.hp += 4; }
    if (campaign.upgrades.includes('boots') && (hero.classId === 'lancer' || hero.classId === 'archer')) hero.move += 1;
  }
}
export function missionRewards(mission, state) {
  const speedBonus = state.turn <= mission.parTurns ? 40 : 0;
  const flawless = state.units.filter((u) => u.side === 'hero').every((u) => u.hp > 0) ? 50 : 0;
  return { gold: mission.rewardGold + speedBonus + flawless, speedBonus, flawless };
}
export function buyUpgrade(campaign, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up || campaign.upgrades.includes(upgradeId) || campaign.gold < up.cost) return false;
  campaign.gold -= up.cost;
  campaign.upgrades.push(upgradeId);
  return true;
}
