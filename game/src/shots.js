// Screenshot staging: deterministic scenes (?shot=cover|campaign|boss|victory) rendered by the
// game's own code, so the cover shows a real mid-battle moment with every system visible.
export function stageScreenshot(state, shot, api) {
  state.frozen = true;
  state.timeMs = 1200;
  if (shot === 'campaign') {
    state.campaign.gold = 340; state.campaign.cleared = 2; state.campaign.unlocked = 3;
    state.campaign.totalKills = 17;
    state.campaign.heroLevels = { knight: 3, archer: 3, lancer: 2, cleric: 3, sage: 2 };
    api.refreshRosterPreview();
    state.screen = 'campaign';
    return;
  }
  if (shot === 'victory') {
    state.campaign.cleared = 3; state.campaign.unlocked = 4; state.campaign.gold = 551;
    state.campaign.heroLevels = { knight: 3, archer: 4, lancer: 3, cleric: 3, sage: 3 };
    state.campaign.heroXp = { knight: 55, archer: 20, lancer: 80, cleric: 40, sage: 65 };
    api.startMission(3);
    state.turn = 6;
    const stats = [[3, 34, 0, 24], [2, 29, 0, 18], [2, 26, 0, 21], [0, 11, 24, 20], [1, 31, 0, 15]];
    state.units.filter((u) => u.side === 'hero').forEach((hero, i) => {
      hero.kills = stats[i][0]; hero.damageDealt = stats[i][1]; hero.healed = stats[i][2];
      hero.hp = Math.min(hero.maxHp, stats[i][3]);
    });
    state.rewards = { gold: 300, speedBonus: 40, flawless: 50 };
    state.screen = 'victory';
    return;
  }
  if (shot === 'boss') {
    state.campaign.heroLevels = { knight: 4, archer: 4, lancer: 4, cleric: 4, sage: 4 };
    state.campaign.upgrades = ['whetstone', 'quilt'];
    api.startMission(5);
    state.turn = 7;
    const place = (name, col, row, hp) => {
      const u = state.units.find((x) => x.name === name);
      if (u) { u.col = col; u.row = row; u.hp = hp; }
      return u;
    };
    place('Bram', 5, 3, 26); place('Sella', 3, 4, 17); place('Yuna', 8, 3, 19);
    place('Miren', 5, 5, 22); const orin = place('Orin', 6, 2, 16);
    const vex = place('Warlord Vex', 5, 1, 19); // enraged below half HP
    place('Banner Guard', 4, 2, 14);
    state.units.filter((u) => u.name === 'Banner Guard')[1].hp = 9;
    state.log = [
      'Warlord Vex is ENRAGED below half HP (+3 ATK)!',
      'Bram holds the ruins with Shield Wall up.',
      'Orin channels Rune Fireball — plus-shaped blast, leaves burn.',
      'Miren mended Yuna (+12 HP). Two hounds still prowl the flanks.',
    ];
    api.selectUnit(orin, { keepPosition: true });
    state.mode = 'ability';
    state.hover = { col: vex.col, row: vex.row };
    state.floaters = [
      { col: 5, row: 1, text: 'ENRAGED!', color: '#ff6b57', dy: -52 },
      { col: 5, row: 3, text: 'Shield Wall', color: '#7db4ff', dy: -52 },
    ];
    return;
  }
  // cover: mission 3 mid-battle, archer selected on an ember vent (+1 range)
  state.campaign.heroLevels = { knight: 3, archer: 3, lancer: 3, cleric: 3, sage: 3 };
  state.campaign.upgrades = ['whetstone'];
  state.campaign.gold = 285;
  api.startMission(3);
  state.turn = 4;
  const place = (name, col, row, hp) => {
    const u = state.units.find((x) => x.name === name);
    if (u) { u.col = col; u.row = row; u.hp = hp; }
    return u;
  };
  place('Bram', 5, 4, 27); const sella = place('Sella', 5, 2, 19);
  place('Yuna', 8, 5, 22); place('Miren', 4, 6, 24); place('Orin', 7, 6, 15);
  state.units.find((u) => u.name === 'Bram').shielded = 1;
  const guards = state.units.filter((u) => u.name === 'Court Guard');
  guards[0].col = 6; guards[0].row = 4; guards[0].hp = 13;
  guards[1].col = 4; guards[1].row = 3; guards[1].hp = 21;
  const thorns = state.units.filter((u) => u.name === 'Thorn');
  thorns[0].col = 3; thorns[0].row = 1; thorns[0].hp = 12;
  thorns[1].col = 8; thorns[1].row = 2; thorns[1].hp = 19;
  const acolytes = state.units.filter((u) => u.name === 'Acolyte');
  acolytes[0].col = 6; acolytes[0].row = 0; acolytes[0].hp = 16;
  acolytes[1].col = 9; acolytes[1].row = 4; acolytes[1].hp = 19; acolytes[1].burn = 2;
  const hounds = state.units.filter((u) => u.name === 'Ash Hound');
  hounds[0].col = 2; hounds[0].row = 4; hounds[0].hp = 9;
  hounds[1].col = 10; hounds[1].row = 5; hounds[1].hp = 18;
  state.log = [
    'Yuna charged 4 tiles — Gale Charge +5, foe knocked back!',
    'Sella stands on an Ember Vent: +1 bow range this turn.',
    'Orin’s fireball left the Acolyte burning (2/turn).',
    'Blue = move · Red = attack range · Forecast before you commit.',
  ];
  api.selectUnit(sella, { keepPosition: true });
  state.hover = { col: 8, row: 2 }; // Thorn in range: forecast panel shows
  state.floaters = [
    { col: 6, row: 4, text: 'CRIT -14', color: '#ffd94d', dy: -54 },
    { col: 4, row: 6, text: '+12 HP', color: '#7dff9a', dy: -54 },
    { col: 9, row: 4, text: 'burn -2', color: '#ff9a5c', dy: -54 },
  ];
}
