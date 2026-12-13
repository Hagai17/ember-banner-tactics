// HUD: top banner, turn-order strip, unit card, damage forecast, campaign map, victory tally.
import { BOARD_X, BOARD_Y, COLS, PALETTE, PANEL_W, PANEL_X, TILE, VIEW_H, VIEW_W } from './config.js';
import { drawUnitSprite, roundRect } from './render-board.js';
import { rangeBonus, terrainOf } from './terrain.js';
import { UPGRADES, xpToNextLevel } from './progression.js';

export function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, x + 3, y + 4, w, h, 12); ctx.fill();
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2.4; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,181,68,0.35)'; ctx.lineWidth = 1; roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9); ctx.stroke();
}
export function text(ctx, str, x, y, size = 16, color = PALETTE.parchment, align = 'left', bold = false, font = 'Georgia') {
  ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`; ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
export function drawBackdrop(ctx, timeMs) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#241812'); g.addColorStop(0.55, '#332016'); g.addColorStop(1, '#1a120d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // drifting embers
  for (let i = 0; i < 42; i++) {
    const x = (i * 173 + timeMs / 26 * (1 + (i % 3) * 0.4)) % VIEW_W;
    const y = VIEW_H - ((i * 97 + timeMs / 17) % VIEW_H);
    ctx.fillStyle = `rgba(255,${140 + (i % 4) * 24},60,${0.16 + (i % 5) * 0.05})`;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
}
export function drawTopBanner(ctx, state) {
  panel(ctx, 12, 8, VIEW_W - 24, 56);
  // little banner flag
  ctx.fillStyle = '#5a3d22'; ctx.fillRect(30, 14, 4, 44);
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath(); ctx.moveTo(34, 15); ctx.lineTo(70, 22); ctx.lineTo(34, 32); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 14px Georgia'; ctx.textAlign = 'center'; ctx.fillText('✦', 45, 27);
  text(ctx, 'EMBER BANNER TACTICS', 82, 34, 25, PALETTE.gold, 'left', true);
  text(ctx, `Mission ${state.mission.id}: ${state.mission.name}`, 82, 55, 15, PALETTE.parchmentDim);
  const heroesAlive = state.units.filter((u) => u.side === 'hero' && u.hp > 0).length;
  const foesAlive = state.units.filter((u) => u.side === 'foe' && u.hp > 0).length;
  text(ctx, `TURN ${state.turn}`, 640, 38, 24, '#fff', 'center', true);
  text(ctx, state.phase === 'hero' ? '▶ YOUR PHASE' : state.phase === 'foe' ? '▶ ENEMY PHASE' : state.phase.toUpperCase(),
    640, 58, 14, state.phase === 'hero' ? PALETTE.heroLight : '#ff9a8a', 'center', true, 'Verdana');
  text(ctx, `Heroes ${heroesAlive}/5   ·   Foes ${foesAlive} left   ·   Gold ${state.campaign.gold}`, 1246, 36, 17, PALETTE.parchment, 'right', true);
  text(ctx, state.mission.objective, 1246, 57, 14.5, PALETTE.parchmentDim, 'right');
}
export function drawTurnOrderStrip(ctx, state) {
  const y = BOARD_Y + 8 * TILE + 14;
  panel(ctx, BOARD_X - 6, y, COLS * TILE + 12, 62);
  text(ctx, 'TURN ORDER', BOARD_X + 6, y + 22, 13, PALETTE.gold, 'left', true, 'Verdana');
  const order = [...state.units.filter((u) => u.hp > 0)]
    .sort((a, b) => (a.side === b.side ? b.spd - a.spd : a.side === 'hero' ? -1 : 1));
  order.forEach((u, i) => {
    const x = BOARD_X + 118 + i * 52;
    if (x > BOARD_X + COLS * TILE - 30) return;
    ctx.fillStyle = u.side === 'hero' ? 'rgba(46,111,216,0.30)' : 'rgba(199,62,58,0.30)';
    roundRect(ctx, x - 23, y + 6, 46, 50, 8); ctx.fill();
    if (state.selected === u) { ctx.strokeStyle = PALETTE.cursor; ctx.lineWidth = 2.6; roundRect(ctx, x - 23, y + 6, 46, 50, 8); ctx.stroke(); }
    drawUnitSprite(ctx, u, { at: { x, y: y + 26 }, scale: 0.52, hpBar: false });
    text(ctx, u.boss ? 'Vex' : u.name.split(' ')[0], x, y + 52, 10.5, u.acted && u.side === 'hero' ? '#9a8a72' : '#fff', 'center', true, 'Verdana');
  });
}
export function drawUnitCard(ctx, state, unit) {
  const x = PANEL_X, y = BOARD_Y;
  panel(ctx, x, y, PANEL_W, 196);
  if (!unit) {
    text(ctx, 'Select a hero', x + 22, y + 44, 24, PALETTE.gold, 'left', true);
    text(ctx, 'Click a blue-ringed hero to see movement (blue)', x + 22, y + 78, 16, PALETTE.parchment);
    text(ctx, 'and attack range (red). Hover a foe for the', x + 22, y + 102, 16, PALETTE.parchment);
    text(ctx, 'damage forecast before you commit.', x + 22, y + 126, 16, PALETTE.parchment);
    text(ctx, 'Keys: arrows/WASD cursor · Enter select ·', x + 22, y + 158, 14.5, PALETTE.parchmentDim);
    text(ctx, 'Q ability · E end turn · T threat range · Esc cancel', x + 22, y + 180, 14.5, PALETTE.parchmentDim);
    return;
  }
  ctx.fillStyle = unit.side === 'hero' ? 'rgba(46,111,216,0.35)' : 'rgba(199,62,58,0.35)';
  roundRect(ctx, x + 14, y + 14, 104, 122, 10); ctx.fill();
  drawUnitSprite(ctx, unit, { at: { x: x + 66, y: y + 66 }, scale: 1.25, hpBar: false });
  text(ctx, `${unit.name}`, x + 132, y + 42, 27, '#fff', 'left', true);
  text(ctx, `${unit.title} · Lv ${unit.level}${unit.boss ? ' · BOSS' : ''}`, x + 132, y + 66, 16, PALETTE.gold, 'left', true);
  const t = terrainOf(state.mapRows, unit.col, unit.row);
  text(ctx, `On ${t.name}: ${t.blurb}`, x + 132, y + 90, 13.5, PALETTE.parchmentDim);
  // HP bar big
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(ctx, x + 132, y + 102, 300, 20, 6); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#57c84e' : frac > 0.25 ? '#f2b544' : '#e4572e';
  if (frac > 0) { roundRect(ctx, x + 134, y + 104, 296 * frac, 16, 5); ctx.fill(); }
  text(ctx, `HP ${unit.hp} / ${unit.maxHp}`, x + 282, y + 117, 14, '#fff', 'center', true, 'Verdana');
  const maxRange = unit.rangeMax + rangeBonus(state.mapRows, unit);
  const stats = [['ATK', unit.atk], ['DEF', unit.def], ['SPD', unit.spd], ['MOVE', unit.move],
    ['RANGE', unit.rangeMin === maxRange ? maxRange : `${unit.rangeMin}-${maxRange}`]];
  stats.forEach(([label, val], i) => {
    const sx = x + 20 + i * 92;
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; roundRect(ctx, sx, y + 142, 82, 42, 8); ctx.fill();
    text(ctx, label, sx + 41, y + 160, 11.5, PALETTE.parchmentDim, 'center', true, 'Verdana');
    text(ctx, String(val), sx + 41, y + 180, 20, '#fff', 'center', true);
  });
  if (unit.ability) {
    const ready = unit.cooldown <= 0;
    text(ctx, `✦ ${unit.ability.name}${ready ? ' — READY (Q)' : ` — cooldown ${unit.cooldown}`}`,
      x + 22, y + 132, 0.1, 'rgba(0,0,0,0)');
  }
}
export function drawForecastPanel(ctx, state, attacker, defender, fc) {
  const x = PANEL_X, y = BOARD_Y + 206;
  panel(ctx, x, y, PANEL_W, 158, '#3a2118');
  text(ctx, '⚔ DAMAGE FORECAST', x + 20, y + 32, 19, PALETTE.gold, 'left', true);
  drawUnitSprite(ctx, attacker, { at: { x: x + 58, y: y + 84 }, scale: 0.95, hpBar: false });
  text(ctx, attacker.name, x + 58, y + 132, 15, '#fff', 'center', true);
  text(ctx, '➜', x + 128, y + 92, 30, PALETTE.ember, 'center', true);
  drawUnitSprite(ctx, defender, { at: { x: x + 198, y: y + 84 }, scale: 0.95, hpBar: false });
  text(ctx, defender.name, x + 198, y + 132, 15, '#fff', 'center', true);
  text(ctx, `${fc.damage} dmg`, x + 262, y + 62, 26, fc.lethal ? '#ff6b57' : '#fff', 'left', true);
  if (fc.lethal) text(ctx, 'LETHAL!', x + 262, y + 86, 16, '#ff6b57', 'left', true, 'Verdana');
  text(ctx, `Hit ${fc.hit}% · Crit ${fc.crit}%`, x + 262, y + 108, 16, PALETTE.parchment);
  text(ctx, fc.counter ? `Counter: ${fc.counter} dmg` : 'No counterattack', x + 262, y + 132, 16,
    fc.counter ? '#ffb59a' : '#9fe8a8');
  if (fc.why.length) text(ctx, fc.why.join(' · '), x + 20, y + 150, 13, PALETTE.parchmentDim);
}
export function drawActionBar(ctx, state, buttons) {
  const x = PANEL_X, y = BOARD_Y + 374;
  panel(ctx, x, y, PANEL_W, 86);
  buttons.forEach((b, i) => {
    const bx = x + 16 + i * 152, by = y + 14;
    b.rect = { x: bx, y: by, w: 140, h: 58 };
    ctx.fillStyle = b.disabled ? '#4a3a2e' : b.primary ? '#b84a1f' : '#4e5e8a';
    roundRect(ctx, bx, by, 140, 58, 10); ctx.fill();
    ctx.strokeStyle = b.disabled ? '#6e5a44' : PALETTE.gold; ctx.lineWidth = 2;
    roundRect(ctx, bx, by, 140, 58, 10); ctx.stroke();
    text(ctx, b.label, bx + 70, by + 26, 16.5, b.disabled ? '#a89478' : '#fff', 'center', true);
    text(ctx, b.sub || '', bx + 70, by + 47, 12, b.disabled ? '#8a7a62' : '#ffe2b0', 'center', false, 'Verdana');
  });
}
export function drawBattleLog(ctx, state) {
  const x = PANEL_X, y = BOARD_Y + 470;
  panel(ctx, x, y, PANEL_W, 102, '#241812');
  text(ctx, 'BATTLE LOG', x + 18, y + 24, 13, PALETTE.gold, 'left', true, 'Verdana');
  state.log.slice(-4).forEach((line, i) => {
    text(ctx, '• ' + line, x + 18, y + 48 + i * 16, 13.5, i === 3 ? '#fff' : PALETTE.parchmentDim);
  });
}
export function drawCampaignMap(ctx, state, timeMs) {
  drawBackdrop(ctx, timeMs);
  // painted scenery: moon, far hills, a river bend and pine silhouettes
  ctx.fillStyle = '#f7e7bd'; ctx.beginPath(); ctx.arc(1150, 84, 34, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(247,231,189,0.18)'; ctx.beginPath(); ctx.arc(1150, 84, 52, 0, 7); ctx.fill();
  ctx.fillStyle = '#2e2118';
  ctx.beginPath(); ctx.moveTo(0, 720); ctx.quadraticCurveTo(260, 540, 560, 660);
  ctx.quadraticCurveTo(880, 770, 1280, 600); ctx.lineTo(1280, 720); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,160,200,0.55)'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, 700); ctx.quadraticCurveTo(420, 620, 760, 690);
  ctx.quadraticCurveTo(1040, 745, 1300, 660); ctx.stroke();
  ctx.fillStyle = '#1d2b1a';
  for (let i = 0; i < 26; i++) {
    const px = 24 + i * 50 + (i % 3) * 9, ph = 34 + (i % 4) * 13, py = 716 - (i % 5) * 7;
    ctx.beginPath(); ctx.moveTo(px - 15, py); ctx.lineTo(px + 15, py); ctx.lineTo(px, py - ph); ctx.closePath(); ctx.fill();
  }
  text(ctx, 'EMBER BANNER', VIEW_W / 2, 66, 46, PALETTE.gold, 'center', true);
  text(ctx, 'A turn-based tactics campaign in five battles', VIEW_W / 2, 96, 19, PALETTE.parchmentDim, 'center');
  text(ctx, `Gold ${state.campaign.gold}   ·   ${state.campaign.cleared} / 5 missions cleared   ·   Kills ${state.campaign.totalKills}`,
    VIEW_W / 2, 126, 17, '#fff', 'center', true);
  // winding path of mission nodes
  const nodes = [[190, 470], [400, 330], [620, 460], [840, 320], [1060, 450]];
  ctx.strokeStyle = 'rgba(242,181,68,0.65)'; ctx.lineWidth = 5; ctx.setLineDash([12, 10]);
  ctx.beginPath(); nodes.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.setLineDash([]);
  state.missions.forEach((m, i) => {
    const [x, y] = nodes[i];
    const cleared = m.id <= state.campaign.cleared;
    const unlocked = m.id <= state.campaign.unlocked;
    ctx.fillStyle = cleared ? '#2f9e63' : unlocked ? PALETTE.ember : '#55463a';
    ctx.beginPath(); ctx.arc(x, y, 42, 0, 7); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3.5; ctx.stroke();
    text(ctx, cleared ? '✓' : String(m.id), x, y + 12, 34, '#fff', 'center', true);
    panel(ctx, x - 104, y + 54, 208, 74, unlocked ? PALETTE.panel : '#241c16');
    text(ctx, m.name, x, y + 80, 15.5, unlocked ? '#fff' : '#9a8a72', 'center', true);
    text(ctx, unlocked ? `Reward ${m.rewardGold}g · par ${m.parTurns} turns` : 'Locked — clear the road before',
      x, y + 103, 12.5, PALETTE.parchmentDim, 'center', false, 'Verdana');
    if (m.id === 5) text(ctx, '★ FINAL BATTLE ★', x, y - 56, 15, '#ff9a8a', 'center', true, 'Verdana');
  });
  // roster strip
  panel(ctx, 70, 150, 1140, 108);
  text(ctx, 'YOUR BANNER — five heroes, levels and abilities carry between battles', 92, 178, 15, PALETTE.gold, 'left', true, 'Verdana');
  state.rosterPreview.forEach((hero, i) => {
    const x = 170 + i * 225;
    drawUnitSprite(ctx, hero, { at: { x, y: 214 }, scale: 0.82, hpBar: false });
    text(ctx, `${hero.name} · Lv ${hero.level}`, x + 34, 208, 16, '#fff', 'left', true);
    text(ctx, hero.title, x + 34, 228, 13.5, PALETTE.parchmentDim);
    text(ctx, hero.ability.name, x + 34, 247, 13, '#9fe8a8');
  });
  text(ctx, 'Click an unlocked mission to march.  Keys 1-5 also work.  U: upgrade shop', VIEW_W / 2, 700, 16, PALETTE.parchmentDim, 'center');
  return nodes;
}
export function drawUpgradeShop(ctx, state) {
  panel(ctx, 240, 120, 800, 470);
  text(ctx, '⚒ CAMP UPGRADES', VIEW_W / 2, 172, 32, PALETTE.gold, 'center', true);
  text(ctx, `Gold ${state.campaign.gold} — permanent for the whole campaign`, VIEW_W / 2, 202, 17, PALETTE.parchment);
  UPGRADES.forEach((up, i) => {
    const y = 232 + i * 82;
    const owned = state.campaign.upgrades.includes(up.id);
    ctx.fillStyle = owned ? 'rgba(47,158,99,0.25)' : 'rgba(0,0,0,0.3)';
    roundRect(ctx, 290, y, 700, 68, 10); ctx.fill();
    ctx.strokeStyle = owned ? '#57c84e' : PALETTE.panelEdge; ctx.lineWidth = 2; roundRect(ctx, 290, y, 700, 68, 10); ctx.stroke();
    text(ctx, up.icon, 330, y + 44, 30, PALETTE.gold, 'center', true);
    text(ctx, up.name, 368, y + 30, 20, '#fff', 'left', true);
    text(ctx, up.blurb, 368, y + 54, 15, PALETTE.parchmentDim);
    text(ctx, owned ? 'OWNED ✓' : `${up.cost} gold  [${i + 1}]`, 962, y + 42, 18,
      owned ? '#9fe8a8' : state.campaign.gold >= up.cost ? PALETTE.gold : '#8a7a62', 'right', true);
  });
  text(ctx, 'Press 1-4 to buy · Esc / U to return to the campaign map', VIEW_W / 2, 566, 15, PALETTE.parchmentDim, 'center');
}
export function drawVictoryScreen(ctx, state, rewards) {
  const heroes = state.units.filter((u) => u.side === 'hero');
  panel(ctx, 190, 70, 900, 580);
  text(ctx, '★ VICTORY ★', VIEW_W / 2, 140, 54, PALETTE.gold, 'center', true);
  text(ctx, `${state.mission.name} — cleared in ${state.turn} turns (par ${state.mission.parTurns})`,
    VIEW_W / 2, 176, 20, '#fff', 'center');
  text(ctx, `Reward ${rewards.gold} gold${rewards.speedBonus ? '  ·  speed bonus +40' : ''}${rewards.flawless ? '  ·  flawless +50' : ''}`,
    VIEW_W / 2, 206, 18, '#9fe8a8', 'center', true);
  heroes.forEach((hero, i) => {
    const y = 246 + i * 66;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; roundRect(ctx, 260, y - 30, 760, 56, 10); ctx.fill();
    drawUnitSprite(ctx, hero, { at: { x: 310, y: y - 2 }, scale: 0.72, hpBar: false });
    text(ctx, `${hero.name} · ${hero.title} · Lv ${hero.level}`, 352, y - 4, 18, '#fff', 'left', true);
    text(ctx, `KOs ${hero.kills} · damage ${hero.damageDealt} · healed ${hero.healed} · HP ${hero.hp}/${hero.maxHp}`,
      352, y + 18, 14.5, PALETTE.parchmentDim);
    const xp = state.campaign.heroXp[hero.classId], need = xpToNextLevel(hero.level);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(ctx, 760, y - 12, 220, 14, 6); ctx.fill();
    ctx.fillStyle = '#7db4ff'; roundRect(ctx, 761, y - 11, 218 * Math.min(1, xp / need), 12, 6); ctx.fill();
    text(ctx, `XP ${xp}/${need}`, 870, y + 18, 13, PALETTE.parchment, 'center', false, 'Verdana');
  });
  text(ctx, state.campaign.cleared >= 5
    ? 'The Warlord’s banner is broken. The Ember Banner flies free — campaign complete!'
    : 'Press Enter / click to return to the campaign map and march on.',
    VIEW_W / 2, 616, 18, PALETTE.parchment, 'center', true);
}
export function drawDefeatScreen(ctx, state) {
  panel(ctx, 290, 190, 700, 320);
  text(ctx, 'THE BANNER FALLS', VIEW_W / 2, 280, 44, '#ff8a7a', 'center', true);
  text(ctx, `Your heroes were routed on turn ${state.turn} of ${state.mission.name}.`, VIEW_W / 2, 326, 19, '#fff', 'center');
  text(ctx, 'Use forests and ruins for cover, keep Miren behind Bram,', VIEW_W / 2, 366, 17, PALETTE.parchment);
  text(ctx, 'and check the damage forecast before you commit.', VIEW_W / 2, 392, 17, PALETTE.parchment);
  text(ctx, 'Press Enter / click to retry the mission.', VIEW_W / 2, 452, 18, PALETTE.gold, 'center', true);
}
