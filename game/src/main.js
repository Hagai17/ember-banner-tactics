// Ember Banner Tactics — game state, turn flow, input, enemy phase, campaign screens.
// A complete turn-based tactics game: grid movement with terrain costs, attack ranges with a
// damage forecast, five hero abilities that combine, enemy AI, five missions, XP and upgrades.
import { BOARD_X, BOARD_Y, COLS, PALETTE, ROWS, TILE, VIEW_H, VIEW_W, manhattan, tileAtPixel, tileCenter } from './config.js';
import { terrainOf, applyTerrainTurnStart } from './terrain.js';
import { HERO_ROSTER, makeUnit, resetUnitIds } from './units.js';
import { MISSIONS, missionById } from './missions.js';
import { attackRangeTiles, canAttackFrom, reachableTiles, threatTiles, unitAt } from './pathfinding.js';
import { applyAreaDamage, areaTiles, forecastAttack, healAlly, knockback, makeRng, resolveAttack } from './combat.js';
import { chooseEnemyAction, enemyTurnOrder } from './enemy-ai.js';
import { applyUpgrades, buyUpgrade, grantXp, missionRewards, newCampaign, xpForKill } from './progression.js';
import { drawBoardFrame, drawCursor, drawRangeOverlay, drawTerrainTile, drawUnitSprite } from './render-board.js';
import {
  drawActionBar, drawBackdrop, drawBattleLog, drawCampaignMap, drawDefeatScreen, drawForecastPanel,
  drawTopBanner, drawTurnOrderStrip, drawUnitCard, drawUpgradeShop, drawVictoryScreen, panel, text,
} from './render-hud.js';
import { sfxHeal, sfxHit, sfxKo, sfxMiss, sfxMove, sfxSelect, sfxTurn, sfxVictory, unlockAudio } from './audio.js';
import { stageScreenshot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = {
  screen: 'campaign', missions: MISSIONS, campaign: newCampaign(),
  mission: MISSIONS[0], mapRows: MISSIONS[0].map, units: [], turn: 1, phase: 'hero',
  selected: null, reachable: null, mode: 'idle', hover: null, cursor: { col: 5, row: 4 },
  log: [], floaters: [], buttons: [], enemyQueue: [], nextEnemyAt: 0,
  rng: makeRng(20261213), rewards: null, showThreat: false, frozen: false, timeMs: 0,
  preMove: null, knownDead: new Set(), rosterPreview: [], campaignNodes: [],
};

function refreshRosterPreview() {
  resetUnitIds();
  state.rosterPreview = HERO_ROSTER.map((h) =>
    makeUnit(h.classId, h.name, 'hero', 0, 0, state.campaign.heroLevels[h.classId]));
}
export function startMission(id) {
  const mission = missionById(id);
  state.mission = mission; state.mapRows = mission.map;
  state.turn = 1; state.phase = 'hero'; state.selected = null; state.reachable = null;
  state.mode = 'idle'; state.floaters = []; state.enemyQueue = []; state.rewards = null;
  state.knownDead = new Set(); state.preMove = null; state.showThreat = false;
  state.rng = makeRng(20261213 + id * 7919);
  resetUnitIds();
  const heroes = HERO_ROSTER.map((h, i) => makeUnit(h.classId, h.name, 'hero',
    mission.heroes[i][0], mission.heroes[i][1], state.campaign.heroLevels[h.classId]));
  applyUpgrades(state.campaign, heroes);
  const foeLevel = Math.ceil(id / 2);
  const foes = mission.enemies.map(([classId, name, col, row]) =>
    makeUnit(classId, name, 'foe', col, row, classId === 'warlord' ? 1 : foeLevel));
  state.units = [...heroes, ...foes];
  state.log = [
    `Mission ${mission.id}: ${mission.name}.`,
    mission.objective + '.',
    'Select a hero — blue tiles move, red tiles strike.',
    'Hover a foe in range to preview damage, hit and counter.',
  ];
  state.screen = 'battle';
  announce(`Mission ${mission.id}, ${mission.name}. Your phase.`);
}
function announce(msg) { if (statusEl) statusEl.textContent = msg; }
function heroes() { return state.units.filter((u) => u.side === 'hero'); }
function foes() { return state.units.filter((u) => u.side === 'foe'); }
function addFloaters(events) {
  for (const e of events) {
    if (!e.unit) continue;
    state.floaters.push({
      col: e.unit.col, row: e.unit.row, text: e.text,
      color: e.kind === 'heal' || e.kind === 'levelup' ? '#7dff9a'
        : e.kind === 'crit' ? '#ffd94d' : e.kind === 'miss' ? '#cfd8e3' : '#ff8a7a',
      born: state.timeMs, dy: -50,
    });
    if (e.kind === 'ko') sfxKo(); else if (e.kind === 'miss') sfxMiss();
    else if (e.kind === 'heal') sfxHeal(); else sfxHit(e.kind === 'crit');
  }
}
function awardKills(actor) {
  for (const foe of foes()) {
    if (foe.hp <= 0 && !state.knownDead.has(foe.id)) {
      state.knownDead.add(foe.id);
      state.campaign.totalKills += 1;
      if (actor && actor.side === 'hero') {
        const events = [];
        grantXp(state.campaign, actor, xpForKill(foe), events);
        addFloaters(events);
        state.log.push(`${actor.name} gains ${xpForKill(foe)} XP.`);
      }
    }
  }
}
function checkBattleEnd() {
  if (state.screen !== 'battle') return true;
  if (foes().every((u) => u.hp <= 0)) {
    state.rewards = missionRewards(state.mission, state);
    state.campaign.gold += state.rewards.gold;
    state.campaign.cleared = Math.max(state.campaign.cleared, state.mission.id);
    state.campaign.unlocked = Math.min(5, Math.max(state.campaign.unlocked, state.mission.id + 1));
    state.campaign.totalTurns += state.turn;
    state.screen = 'victory'; sfxVictory();
    announce('Victory!');
    return true;
  }
  if (heroes().every((u) => u.hp <= 0)) {
    state.screen = 'defeat'; announce('Defeat.');
    return true;
  }
  return false;
}
function selectUnit(unit, opts = {}) {
  state.selected = unit;
  state.mode = 'move';
  state.preMove = opts.keepPosition ? null : { col: unit.col, row: unit.row };
  state.reachable = reachableTiles(state.mapRows, state.units, unit);
  state.cursor = { col: unit.col, row: unit.row };
  sfxSelect();
}
function deselect() { state.selected = null; state.reachable = null; state.mode = 'idle'; state.preMove = null; }
function finishHeroAction(unit) {
  unit.acted = true; unit.movedTiles = 0;
  deselect();
  if (checkBattleEnd()) return;
  if (heroes().filter((u) => u.hp > 0).every((u) => u.acted)) endHeroPhase();
}
function chargeBonusFor(unit) {
  return unit.classId === 'lancer' && unit.movedTiles >= 3 ? 5 : 0;
}
function heroAttack(attacker, defender) {
  const charge = chargeBonusFor(attacker);
  const { events } = resolveAttack(state, attacker, defender, { chargeBonus: charge });
  if (charge && defender.hp > 0) knockback(state, attacker, defender);
  addFloaters(events);
  awardKills(attacker);
  finishHeroAction(attacker);
}
function useAbilityAt(unit, tile) {
  const ability = unit.ability;
  if (!ability || unit.cooldown > 0) return false;
  if (ability.id === 'shieldwall') {
    let covered = 0;
    for (const ally of heroes()) {
      if (ally !== unit && ally.hp > 0 && manhattan(unit, ally) === 1) { ally.shielded = 1; covered++; }
    }
    unit.shielded = 1;
    state.log.push(`${unit.name} raises Shield Wall — ${covered} allies covered (-4 damage).`);
    addFloaters([{ kind: 'heal', unit, text: 'SHIELD WALL' }]);
  } else if (ability.id === 'volley') {
    const d = manhattan(unit, tile);
    if (d < 2 || d > 4) { state.log.push('Ember Volley needs a target 2-4 tiles away.'); return false; }
    addFloaters(applyAreaDamage(state, unit, tile, 'box', 6, 'Ember Volley'));
  } else if (ability.id === 'fireball') {
    const d = manhattan(unit, tile);
    if (d < 1 || d > 2) { state.log.push('Rune Fireball reaches 2 tiles.'); return false; }
    addFloaters(applyAreaDamage(state, unit, tile, 'plus', 9, 'Rune Fireball'));
  } else if (ability.id === 'tide') {
    const target = unitAt(state.units, tile.col, tile.row);
    if (!target || target.side !== 'hero' || manhattan(unit, target) > 3) {
      state.log.push('Mending Tide: pick an ally within 3 tiles.'); return false;
    }
    addFloaters([healAlly(state, unit, target, 12)]);
  } else if (ability.id === 'charge') {
    state.log.push(unit.movedTiles >= 3
      ? 'Gale Charge is live: your next strike deals +5 and knocks back. Click a foe!'
      : 'Gale Charge needs 3+ tiles moved first — ride, then strike.');
    state.mode = 'action';
    return false;
  }
  unit.cooldown = ability.cooldown;
  awardKills(unit);
  finishHeroAction(unit);
  return true;
}
function startHeroPhase() {
  state.phase = 'hero';
  for (const hero of heroes()) {
    hero.acted = false; hero.movedTiles = 0; hero.shielded = 0;
    if (hero.cooldown > 0) hero.cooldown -= 1;
    if (hero.hp > 0 && hero.burn > 0) {
      hero.hp = Math.max(1, hero.hp - 2); hero.burn -= 1;
      state.log.push(`${hero.name} burns (-2 HP).`);
      addFloaters([{ kind: 'hit', unit: hero, text: 'burn -2' }]);
    }
    if (hero.hp > 0) {
      const t = applyTerrainTurnStart(state.mapRows, hero, state.log);
      if (t) addFloaters([{ kind: t.kind, unit: hero, text: (t.kind === 'heal' ? '+' : '-') + t.amount }]);
    }
  }
  sfxTurn();
  announce(`Turn ${state.turn}. Your phase.`);
}
function endHeroPhase() {
  if (checkBattleEnd()) return;
  deselect();
  state.phase = 'foe';
  for (const foe of foes()) {
    if (foe.hp > 0 && foe.burn > 0) {
      foe.hp = Math.max(0, foe.hp - 2); foe.burn -= 1;
      state.log.push(`${foe.name} burns (-2 HP).`);
      addFloaters([{ kind: 'hit', unit: foe, text: 'burn -2' }]);
      if (foe.hp <= 0) awardKills(null);
    }
  }
  if (checkBattleEnd()) return;
  state.enemyQueue = enemyTurnOrder(state);
  state.nextEnemyAt = state.timeMs + 550;
  state.log.push('— Enemy phase —');
  announce('Enemy phase.');
}
function stepEnemyPhase() {
  const enemy = state.enemyQueue.shift();
  if (!enemy) {
    state.turn += 1;
    startHeroPhase();
    return;
  }
  if (enemy.hp <= 0) { state.nextEnemyAt = state.timeMs + 120; return; }
  const action = chooseEnemyAction(state, enemy);
  if (action) {
    enemy.col = action.dest.col; enemy.row = action.dest.row;
    if (action.target && action.target.hp > 0) {
      const { events } = resolveAttack(state, enemy, action.target);
      addFloaters(events);
    } else {
      state.log.push(`${enemy.name} advances.`);
    }
  }
  if (checkBattleEnd()) return;
  state.nextEnemyAt = state.timeMs + 620;
}
function handleBattleClick(tile) {
  if (state.phase !== 'hero' || !tile) return;
  const clicked = unitAt(state.units, tile.col, tile.row);
  const sel = state.selected;
  if (sel && state.mode === 'ability') { useAbilityAt(sel, tile); return; }
  if (sel && clicked && clicked.side === 'foe'
      && canAttackFrom(state.mapRows, sel, sel.col, sel.row, clicked)) {
    heroAttack(sel, clicked); return;
  }
  if (sel && state.mode === 'move' && state.reachable && state.reachable.has(tile.col + ',' + tile.row)
      && !(tile.col === sel.col && tile.row === sel.row)) {
    const dest = state.reachable.get(tile.col + ',' + tile.row);
    sel.movedTiles = dest.cost;
    sel.col = tile.col; sel.row = tile.row;
    state.mode = 'action';
    state.reachable = null;
    sfxMove();
    const t = terrainOf(state.mapRows, tile.col, tile.row);
    state.log.push(`${sel.name} moves to ${t.name}. Click a foe in red range, Q for ${sel.ability.name}, or Wait.`);
    return;
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted && clicked.hp > 0) { selectUnit(clicked); return; }
  if (clicked) { state.selected = clicked; state.mode = 'inspect'; state.reachable = null; return; }
  if (sel && state.mode === 'action') return; // stay ready to strike
  deselect();
}
function currentButtons() {
  const sel = state.selected;
  const canAct = state.phase === 'hero' && sel && sel.side === 'hero' && !sel.acted;
  return [
    {
      id: 'ability', label: sel && sel.ability ? '✦ ' + sel.ability.name : '✦ Ability',
      sub: sel && sel.ability ? (sel.cooldown > 0 ? `cooldown ${sel.cooldown}` : 'Q · ready') : 'select a hero',
      disabled: !canAct || !sel.ability || sel.cooldown > 0,
    },
    {
      id: 'wait', label: state.preMove && sel && (sel.col !== state.preMove.col || sel.row !== state.preMove.row) ? '↩ Undo move' : 'Wait',
      sub: 'finish this hero', disabled: !canAct,
    },
    { id: 'end', label: 'End Turn ⏭', sub: 'E · enemy phase', disabled: state.phase !== 'hero', primary: true },
  ];
}
function pressButton(id) {
  const sel = state.selected;
  if (id === 'end' && state.phase === 'hero') { endHeroPhase(); return; }
  if (!sel) return;
  if (id === 'ability' && sel.ability && sel.cooldown <= 0) {
    if (sel.ability.id === 'shieldwall') useAbilityAt(sel, sel);
    else if (sel.ability.id === 'charge') useAbilityAt(sel, sel);
    else { state.mode = 'ability'; state.log.push(`${sel.ability.name}: click a target tile. Esc cancels.`); }
  }
  if (id === 'wait') {
    if (state.preMove && (sel.col !== state.preMove.col || sel.row !== state.preMove.row) && state.mode === 'action') {
      sel.col = state.preMove.col; sel.row = state.preMove.row; sel.movedTiles = 0;
      selectUnit(sel);
    } else {
      state.log.push(`${sel.name} waits.`);
      finishHeroAction(sel);
    }
  }
}
function hoverForecast() {
  const sel = state.selected;
  if (!sel || sel.side !== 'hero' || !state.hover) return null;
  const target = unitAt(state.units, state.hover.col, state.hover.row);
  if (!target || target.side !== 'foe') return null;
  if (!canAttackFrom(state.mapRows, sel, sel.col, sel.row, target)) return null;
  return { attacker: sel, defender: target, fc: forecastAttack(state.mapRows, sel, target, { chargeBonus: chargeBonusFor(sel) }) };
}
function drawAbilityPanel() {
  const sel = state.selected;
  const x = 782, y = BOARD_Y + 206;
  panel(ctx, x, y, 480, 158);
  if (sel && sel.ability) {
    text(ctx, `✦ ${sel.ability.name}${sel.cooldown > 0 ? ` (cooldown ${sel.cooldown})` : ' — READY'}`, x + 20, y + 36, 21, '#9fe8a8', 'left', true);
    wrapText(sel.ability.blurb, x + 20, y + 66, 440, 17, PALETTE.parchment);
    text(ctx, sel.side === 'hero'
      ? (state.mode === 'ability' ? 'Orange tiles: blast area. Click to unleash — Esc cancels.'
        : state.mode === 'move' ? 'Blue tiles: move. Red ring: foe already in range.'
        : 'Click a foe in range to strike — forecast on hover.')
      : 'Enemy — watch its range with T (threat overlay).', x + 20, y + 132, 15, PALETTE.parchmentDim);
  } else if (sel) {
    text(ctx, sel.title, x + 20, y + 36, 21, '#ffb59a', 'left', true);
    wrapText((sel.boss ? 'Boss. Below half HP he enrages: +3 ATK, +1 move. ' : '')
      + 'Enemies focus wounded heroes and your cleric. Bait them onto rivers, hold forests and ruins.',
      x + 20, y + 66, 440, 17, PALETTE.parchment);
  } else {
    text(ctx, 'Terrain wins battles', x + 20, y + 36, 21, PALETTE.gold, 'left', true);
    wrapText('Forest +2 DEF · Ruins +3 DEF · Hill +2 ATK · River -1 DEF · Ember Vent +1 archer range but burns · Banner Fort heals 4.',
      x + 20, y + 66, 440, 17, PALETTE.parchment);
    text(ctx, 'Press T to see every tile the enemy can strike.', x + 20, y + 132, 15, PALETTE.parchmentDim);
  }
}
function wrapText(str, x, y, maxW, size, color) {
  ctx.font = `${size}px Georgia`; ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = str.split(' '); let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, ly); ly += size + 6; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, ly);
  return ly;
}
function drawBattle() {
  drawBackdrop(ctx, state.timeMs);
  drawTopBanner(ctx, state);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTerrainTile(ctx, state.mapRows, c, r, state.timeMs);
  if (state.showThreat) {
    drawRangeOverlay(ctx, [...threatTiles(state.mapRows, state.units, 'foe')]
      .map((k) => { const [col, row] = k.split(',').map(Number); return { col, row }; }),
      'rgba(160,80,220,0.20)', 'rgba(190,120,255,0.5)');
  }
  const sel = state.selected;
  if (sel && state.mode === 'move' && state.reachable) {
    drawRangeOverlay(ctx, [...state.reachable.values()], PALETTE.moveBlue, 'rgba(140,190,255,0.95)');
    // foes already in strike range from here get a red ring
    for (const foe of foes().filter((u) => u.hp > 0 && canAttackFrom(state.mapRows, sel, sel.col, sel.row, u))) {
      drawRangeOverlay(ctx, [foe], PALETTE.attackRed, '#ff6b57');
    }
  }
  if (sel && (state.mode === 'action')) {
    drawRangeOverlay(ctx, attackRangeTiles(state.mapRows, sel), PALETTE.attackRed, 'rgba(255,110,90,0.9)');
  }
  if (sel && state.mode === 'ability' && state.hover) {
    const shape = sel.ability.id === 'volley' ? 'box' : sel.ability.id === 'fireball' ? 'plus' : null;
    if (shape) drawRangeOverlay(ctx, areaTiles(state.hover, shape), 'rgba(255,140,40,0.5)', '#ffb347');
    else drawRangeOverlay(ctx, [state.hover], PALETTE.healGreen, '#57c84e');
  }
  // units sorted by row so lower units overlap naturally
  const sorted = [...state.units].filter((u) => u.hp > 0).sort((a, b) => a.row - b.row);
  for (const unit of sorted) {
    const bob = state.frozen ? 0 : Math.sin(state.timeMs / 420 + unit.id * 1.7) * 1.6;
    drawUnitSprite(ctx, unit, { bob });
    if (unit === sel) drawCursor(ctx, unit.col, unit.row);
  }
  if (state.hover && state.phase === 'hero') drawCursor(ctx, state.hover.col, state.hover.row, 'rgba(255,255,255,0.75)');
  drawBoardFrame(ctx);
  // floating combat text
  for (const f of state.floaters) {
    const age = state.frozen ? 260 : state.timeMs - (f.born ?? state.timeMs);
    if (age > 1500) continue;
    const { x, y } = tileCenter(f.col, f.row);
    ctx.font = 'bold 19px Georgia'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,8,0.85)';
    const fy = y + (f.dy ?? -50) - age / 28;
    ctx.strokeText(f.text, x, fy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, x, fy);
  }
  drawTurnOrderStrip(ctx, state);
  const hoverUnit = state.hover ? unitAt(state.units, state.hover.col, state.hover.row) : null;
  drawUnitCard(ctx, state, sel || hoverUnit);
  const fc = hoverForecast();
  if (fc) drawForecastPanel(ctx, state, fc.attacker, fc.defender, fc.fc);
  else drawAbilityPanel();
  state.buttons = currentButtons();
  drawActionBar(ctx, state, state.buttons);
  drawBattleLog(ctx, state);
}
function draw() {
  if (state.screen === 'campaign') state.campaignNodes = drawCampaignMap(ctx, state, state.timeMs);
  else if (state.screen === 'shop') { drawCampaignMap(ctx, state, state.timeMs); drawUpgradeShop(ctx, state); }
  else if (state.screen === 'victory') { drawBackdrop(ctx, state.timeMs); drawVictoryScreen(ctx, state, state.rewards || { gold: 0 }); }
  else if (state.screen === 'defeat') { drawBackdrop(ctx, state.timeMs); drawDefeatScreen(ctx, state); }
  else drawBattle();
}
function frame(now) {
  if (!state.frozen) {
    state.timeMs = now;
    state.floaters = state.floaters.filter((f) => now - (f.born ?? now) < 1600);
    if (state.screen === 'battle' && state.phase === 'foe' && now >= state.nextEnemyAt) stepEnemyPhase();
  }
  draw();
  requestAnimationFrame(frame);
}
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}
canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  state.hover = tileAtPixel(p.x, p.y);
  if (state.hover) state.cursor = state.hover;
});
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  const p = canvasPoint(event);
  if (state.screen === 'campaign') {
    state.campaignNodes.forEach(([x, y], i) => {
      if (Math.hypot(p.x - x, p.y - y) < 70 && i + 1 <= state.campaign.unlocked) startMission(i + 1);
    });
    return;
  }
  if (state.screen === 'shop') return;
  if (state.screen === 'victory') { refreshRosterPreview(); state.screen = 'campaign'; return; }
  if (state.screen === 'defeat') { startMission(state.mission.id); return; }
  for (const b of state.buttons) {
    if (b.rect && p.x >= b.rect.x && p.x <= b.rect.x + b.rect.w && p.y >= b.rect.y && p.y <= b.rect.y + b.rect.h) {
      if (!b.disabled) pressButton(b.id);
      return;
    }
  }
  handleBattleClick(tileAtPixel(p.x, p.y));
});
window.addEventListener('keydown', (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (state.screen === 'campaign') {
    if (key >= '1' && key <= '5' && Number(key) <= state.campaign.unlocked) startMission(Number(key));
    if (key === 'u') state.screen = 'shop';
    return;
  }
  if (state.screen === 'shop') {
    if (key === 'escape' || key === 'u') state.screen = 'campaign';
    if (key >= '1' && key <= '4') buyUpgrade(state.campaign, ['whetstone', 'quilt', 'boots', 'tonic'][Number(key) - 1]);
    return;
  }
  if (state.screen === 'victory' && key === 'enter') { refreshRosterPreview(); state.screen = 'campaign'; return; }
  if (state.screen === 'defeat' && key === 'enter') { startMission(state.mission.id); return; }
  if (state.screen !== 'battle') return;
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[key]) {
    state.cursor = {
      col: Math.max(0, Math.min(COLS - 1, state.cursor.col + moves[key][0])),
      row: Math.max(0, Math.min(ROWS - 1, state.cursor.row + moves[key][1])),
    };
    state.hover = state.cursor;
    event.preventDefault();
  } else if (key === 'enter' || key === ' ') { handleBattleClick(state.cursor); event.preventDefault(); }
  else if (key === 'q') pressButton('ability');
  else if (key === 'e') pressButton('end');
  else if (key === 't') { state.showThreat = !state.showThreat; }
  else if (key === 'escape') {
    if (state.mode === 'ability') state.mode = state.reachable ? 'move' : 'action';
    else deselect();
  }
});
refreshRosterPreview();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageScreenshot(state, shot, { startMission, selectUnit, refreshRosterPreview });
requestAnimationFrame(frame);
