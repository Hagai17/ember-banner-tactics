// Board rendering: hand-drawn terrain, distinct unit silhouettes, range overlays that keep the board readable.
import { BOARD_X, BOARD_Y, COLS, PALETTE, ROWS, TILE, tileCenter, tileHash } from './config.js';
import { terrainChar } from './terrain.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawPine(ctx, x, y, s, dark) {
  ctx.fillStyle = '#5a3d22'; ctx.fillRect(x - 2 * s, y + 8 * s, 4 * s, 7 * s);
  ctx.fillStyle = dark ? '#1f4d2e' : '#2a6b3f';
  for (let i = 0; i < 3; i++) {
    const w = (15 - i * 3.4) * s, ty = y + 10 * s - i * 9 * s;
    ctx.beginPath(); ctx.moveTo(x - w, ty); ctx.lineTo(x + w, ty); ctx.lineTo(x, ty - 13 * s); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.moveTo(x, y - 18 * s); ctx.lineTo(x + 5 * s, y - 6 * s); ctx.lineTo(x, y - 6 * s); ctx.closePath(); ctx.fill();
}
export function drawTerrainTile(ctx, mapRows, col, row, timeMs) {
  const x = BOARD_X + col * TILE, y = BOARD_Y + row * TILE;
  const ch = terrainChar(mapRows, col, row);
  const alt = (col + row) % 2 === 0;
  const grass = ch === '~' ? '#2f7fa8' : ch === 'V' ? '#6e3a26' : ch === '#' ? '#5c554e'
    : alt ? '#79a84f' : '#6f9c47';
  ctx.fillStyle = grass; ctx.fillRect(x, y, TILE, TILE);
  // deterministic speckles / grass tufts
  for (let i = 0; i < 5; i++) {
    const hx = x + 6 + tileHash(col, row, i) * (TILE - 12);
    const hy = y + 6 + tileHash(col, row, i + 9) * (TILE - 12);
    ctx.fillStyle = ch === '~' ? 'rgba(255,255,255,0.35)' : 'rgba(40,80,30,0.35)';
    if (ch === '~') ctx.fillRect(hx - 5, hy, 10, 2);
    else { ctx.fillRect(hx, hy, 2, 5); ctx.fillRect(hx + 3, hy + 1, 2, 4); }
    if (ch === '.' && tileHash(col, row, i + 30) > 0.82) {
      ctx.fillStyle = ['#ffd94d', '#ff9ecb', '#ffffff'][i % 3];
      ctx.beginPath(); ctx.arc(hx + 8, hy + 4, 2.4, 0, 7); ctx.fill();
    }
  }
  if (ch === 'F') { drawPine(ctx, x + 18, y + 26, 0.95, false); drawPine(ctx, x + 43, y + 36, 1.15, true); drawPine(ctx, x + 30, y + 48, 0.8, false); }
  if (ch === 'H') {
    ctx.fillStyle = '#9a8a68';
    ctx.beginPath(); ctx.moveTo(x + 4, y + TILE - 6); ctx.lineTo(x + TILE / 2, y + 10); ctx.lineTo(x + TILE - 4, y + TILE - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9b98d';
    ctx.beginPath(); ctx.moveTo(x + TILE / 2, y + 10); ctx.lineTo(x + TILE - 4, y + TILE - 6); ctx.lineTo(x + TILE / 2 + 8, y + TILE - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7e0'; ctx.beginPath(); ctx.moveTo(x + TILE / 2 - 8, y + 22); ctx.lineTo(x + TILE / 2, y + 10); ctx.lineTo(x + TILE / 2 + 8, y + 22); ctx.lineTo(x + TILE / 2, y + 27); ctx.closePath(); ctx.fill();
  }
  if (ch === '=') {
    ctx.fillStyle = '#a9805a'; ctx.fillRect(x, y + 8, TILE, TILE - 16);
    ctx.fillStyle = '#8a6742';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * 15, y + 8, 3, TILE - 16);
    ctx.fillStyle = '#6e4f30'; ctx.fillRect(x, y + 5, TILE, 5); ctx.fillRect(x, y + TILE - 10, TILE, 5);
  }
  if (ch === 'R') {
    ctx.fillStyle = '#b8ab90'; ctx.fillRect(x + 8, y + 14, 14, 40); ctx.fillRect(x + 38, y + 8, 14, 46);
    ctx.fillStyle = '#978a6e'; ctx.fillRect(x + 8, y + 14, 14, 7); ctx.fillRect(x + 38, y + 8, 14, 7);
    ctx.fillRect(x + 22, y + 42, 20, 10);
    ctx.strokeStyle = 'rgba(60,50,35,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 24); ctx.lineTo(x + 18, y + 38); ctx.lineTo(x + 13, y + 50); ctx.stroke();
  }
  if (ch === 'V') {
    const flicker = 0.75 + 0.25 * Math.sin(timeMs / 180 + col * 2 + row);
    ctx.fillStyle = '#3a241a'; ctx.beginPath(); ctx.ellipse(x + TILE / 2, y + TILE / 2 + 8, 20, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(255,${Math.round(120 * flicker)},40,0.95)`;
    ctx.beginPath(); ctx.ellipse(x + TILE / 2, y + TILE / 2 + 8, 14 * flicker, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.ellipse(x + TILE / 2, y + TILE / 2 + 8, 7, 3.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,60,0.8)';
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 16 + tileHash(col, row, i + 20) * 30, y + 10 + ((timeMs / 30 + i * 17) % 22), 3, 3);
  }
  if (ch === 'K') {
    ctx.fillStyle = '#cbb98f'; ctx.fillRect(x + 7, y + 16, TILE - 14, TILE - 22);
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(x + 7, y + 16, TILE - 14, 7);
    ctx.fillStyle = '#5a3d22'; ctx.fillRect(x + TILE / 2 - 2, y + 2, 4, 30);
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath(); ctx.moveTo(x + TILE / 2 + 2, y + 3); ctx.lineTo(x + TILE / 2 + 24, y + 9); ctx.lineTo(x + TILE / 2 + 2, y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('+', x + TILE / 2, y + TILE - 12);
  }
  if (ch === '#') {
    ctx.fillStyle = '#6e665c';
    ctx.beginPath(); ctx.moveTo(x + 3, y + TILE - 4); ctx.lineTo(x + 16, y + 14); ctx.lineTo(x + 34, y + 4); ctx.lineTo(x + TILE - 4, y + 26); ctx.lineTo(x + TILE - 6, y + TILE - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8d8478';
    ctx.beginPath(); ctx.moveTo(x + 34, y + 4); ctx.lineTo(x + TILE - 4, y + 26); ctx.lineTo(x + 38, y + TILE - 4); ctx.lineTo(x + 26, y + 30); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,45,20,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
}
export function drawRangeOverlay(ctx, tiles, fill, edge) {
  for (const t of tiles) {
    const x = BOARD_X + t.col * TILE, y = BOARD_Y + t.row * TILE;
    ctx.fillStyle = fill; ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.strokeRect(x + 2.5, y + 2.5, TILE - 5, TILE - 5);
  }
}
export function drawCursor(ctx, col, row, color = PALETTE.cursor) {
  const x = BOARD_X + col * TILE, y = BOARD_Y + row * TILE, L = 15;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const [cx, cy, dx, dy] of [[x + 3, y + 3, 1, 1], [x + TILE - 3, y + 3, -1, 1], [x + 3, y + TILE - 3, 1, -1], [x + TILE - 3, y + TILE - 3, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L); ctx.stroke();
  }
}
function drawWeapon(ctx, unit, x, y, s) {
  ctx.lineCap = 'round';
  if (unit.weapon === 'sword' || unit.weapon === 'greatsword') {
    const big = unit.weapon === 'greatsword' ? 1.35 : 1;
    ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 4.5 * s * big;
    ctx.beginPath(); ctx.moveTo(x + 13 * s, y + 4 * s); ctx.lineTo(x + 24 * s * big, y - 20 * s * big); ctx.stroke();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(x + 9 * s, y + 1 * s); ctx.lineTo(x + 17 * s, y + 8 * s); ctx.stroke();
    // shield on the other arm for the knight
    if (unit.classId === 'knight' || unit.boss) {
      ctx.fillStyle = unit.boss ? '#4a2c2c' : '#274b8f';
      ctx.beginPath(); ctx.moveTo(x - 20 * s, y - 4 * s); ctx.lineTo(x - 6 * s, y - 8 * s); ctx.lineTo(x - 6 * s, y + 12 * s);
      ctx.lineTo(x - 13 * s, y + 20 * s); ctx.lineTo(x - 20 * s, y + 12 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.gold; ctx.font = `bold ${13 * s}px Georgia`; ctx.textAlign = 'center';
      ctx.fillText(unit.boss ? 'V' : '✦', x - 13 * s, y + 8 * s);
    }
  } else if (unit.weapon === 'bow') {
    ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.arc(x + 15 * s, y - 2 * s, 17 * s, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f3e3c2'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(x + 20.5 * s, y - 18 * s); ctx.lineTo(x + 20.5 * s, y + 14 * s); ctx.stroke();
    ctx.strokeStyle = '#e8e3d5'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(x + 4 * s, y - 2 * s); ctx.lineTo(x + 26 * s, y - 2 * s); ctx.stroke();
    ctx.fillStyle = PALETTE.ember; ctx.beginPath(); ctx.moveTo(x + 26 * s, y - 2 * s); ctx.lineTo(x + 20 * s, y - 6 * s); ctx.lineTo(x + 20 * s, y + 2 * s); ctx.closePath(); ctx.fill();
  } else if (unit.weapon === 'lance') {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(x - 4 * s, y + 16 * s); ctx.lineTo(x + 22 * s, y - 26 * s); ctx.stroke();
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath(); ctx.moveTo(x + 22 * s, y - 26 * s); ctx.lineTo(x + 15 * s, y - 22 * s); ctx.lineTo(x + 20 * s, y - 15 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = unit.accent;
    ctx.beginPath(); ctx.moveTo(x + 17 * s, y - 18 * s); ctx.lineTo(x + 30 * s, y - 13 * s); ctx.lineTo(x + 16 * s, y - 9 * s); ctx.closePath(); ctx.fill();
  } else if (unit.weapon === 'staff') {
    ctx.strokeStyle = '#8a6742'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(x + 15 * s, y + 18 * s); ctx.lineTo(x + 18 * s, y - 22 * s); ctx.stroke();
    ctx.fillStyle = '#39b5c9'; ctx.beginPath(); ctx.arc(x + 18 * s, y - 25 * s, 6.5 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9f2fa'; ctx.beginPath(); ctx.arc(x + 16 * s, y - 27 * s, 2.4 * s, 0, 7); ctx.fill();
  } else if (unit.weapon === 'tome') {
    ctx.fillStyle = unit.side === 'hero' ? '#7c2d4e' : '#2c2745';
    ctx.save(); ctx.translate(x + 15 * s, y + 4 * s); ctx.rotate(-0.25);
    ctx.fillRect(-8 * s, -10 * s, 17 * s, 21 * s);
    ctx.fillStyle = '#f3e3c2'; ctx.fillRect(-5 * s, -7 * s, 12 * s, 15 * s);
    ctx.fillStyle = PALETTE.ember; ctx.font = `bold ${12 * s}px Georgia`; ctx.textAlign = 'center';
    ctx.fillText('✦', 0, 4 * s); ctx.restore();
    ctx.fillStyle = 'rgba(255,140,60,0.85)';
    ctx.beginPath(); ctx.arc(x - 14 * s, y - 14 * s, 4.5 * s, 0, 7); ctx.fill();
  } else if (unit.weapon === 'club') {
    ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(x + 12 * s, y + 6 * s); ctx.lineTo(x + 23 * s, y - 16 * s); ctx.stroke();
    ctx.fillStyle = '#8a6742'; ctx.beginPath(); ctx.arc(x + 24 * s, y - 18 * s, 6 * s, 0, 7); ctx.fill();
  } else if (unit.weapon === 'fangs') {
    // drawn as the hound body itself in drawUnitSprite
  }
}
export function drawUnitSprite(ctx, unit, opts = {}) {
  const { x, y } = opts.at || tileCenter(unit.col, unit.row);
  const s = opts.scale || 1;
  const bob = opts.bob || 0;
  ctx.save();
  if (unit.acted && unit.side === 'hero') ctx.globalAlpha = 0.55;
  // ground shadow + side ring
  ctx.fillStyle = 'rgba(20,30,15,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 24 * s, 19 * s, 6 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? PALETTE.heroLight : '#ff8a7a'; ctx.lineWidth = 2.5 * s;
  ctx.beginPath(); ctx.ellipse(x, y + 24 * s, 19 * s, 6 * s, 0, 0, 7); ctx.stroke();
  if (unit.classId === 'hound') {
    ctx.fillStyle = unit.color;
    ctx.beginPath(); ctx.ellipse(x, y + 8 * s + bob, 21 * s, 12 * s, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 19 * s, y - 2 * s + bob, 10 * s, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 13 * s, y - 10 * s + bob); ctx.lineTo(x + 17 * s, y - 20 * s + bob); ctx.lineTo(x + 21 * s, y - 10 * s + bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = unit.color; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 20 * s, y + 2 * s + bob); ctx.quadraticCurveTo(x - 30 * s, y - 8 * s + bob, x - 26 * s, y - 16 * s + bob); ctx.stroke();
    for (const lx of [-13, -4, 8, 16]) { ctx.beginPath(); ctx.moveTo(x + lx * s, y + 16 * s); ctx.lineTo(x + lx * s, y + 24 * s); ctx.stroke(); }
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x + 22 * s, y - 4 * s + bob, 2.2 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 26 * s, y + 3 * s + bob); ctx.lineTo(x + 29 * s, y + 3 * s + bob); ctx.lineTo(x + 27 * s, y + 8 * s + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.ember; ctx.fillRect(x + 10 * s, y - 8 * s + bob, 5 * s, 12 * s);
  } else {
    const big = unit.boss ? 1.22 : 1;
    // cloak / robe body
    ctx.fillStyle = unit.color;
    ctx.beginPath();
    ctx.moveTo(x - 14 * s * big, y + 23 * s);
    ctx.quadraticCurveTo(x - 15 * s * big, y - 4 * s, x - 7 * s, y - 12 * s);
    ctx.lineTo(x + 7 * s, y - 12 * s);
    ctx.quadraticCurveTo(x + 15 * s * big, y - 4 * s, x + 14 * s * big, y + 23 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.moveTo(x, y - 12 * s); ctx.lineTo(x + 7 * s, y - 12 * s);
    ctx.quadraticCurveTo(x + 15 * s * big, y - 4 * s, x + 14 * s * big, y + 23 * s); ctx.lineTo(x, y + 23 * s); ctx.closePath(); ctx.fill();
    // belt + accent sash
    ctx.fillStyle = unit.accent; ctx.fillRect(x - 12 * s, y + 8 * s, 24 * s, 4.5 * s);
    // head
    ctx.fillStyle = unit.side === 'foe' ? '#c9a189' : '#f2c79b';
    ctx.beginPath(); ctx.arc(x, y - 19 * s + bob, 10.5 * s * big, 0, 7); ctx.fill();
    // hair / hood / helmet per class
    if (unit.classId === 'knight' || unit.boss) {
      ctx.fillStyle = unit.boss ? '#3a3a42' : '#b9c4d4';
      ctx.beginPath(); ctx.arc(x, y - 21 * s + bob, 11 * s * big, Math.PI, 0); ctx.fill();
      ctx.fillRect(x - 11 * s * big, y - 22 * s + bob, 22 * s * big, 4 * s);
      ctx.fillStyle = unit.boss ? PALETTE.ember : PALETTE.gold;
      ctx.beginPath(); ctx.moveTo(x, y - 34 * s + bob); ctx.quadraticCurveTo(x + 12 * s, y - 30 * s + bob, x + 9 * s, y - 20 * s + bob);
      ctx.quadraticCurveTo(x + 3 * s, y - 26 * s + bob, x, y - 26 * s + bob); ctx.closePath(); ctx.fill();
    } else if (unit.classId === 'archer' || unit.classId === 'thorn') {
      ctx.fillStyle = unit.classId === 'archer' ? '#6e3a1e' : '#2c3a18';
      ctx.beginPath(); ctx.arc(x, y - 22 * s + bob, 11 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 20 * s + bob); ctx.lineTo(x - 14 * s, y - 2 * s); ctx.lineTo(x - 6 * s, y - 6 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.ember; ctx.beginPath(); ctx.arc(x + 8 * s, y - 28 * s + bob, 3 * s, 0, 7); ctx.fill();
    } else if (unit.classId === 'lancer') {
      ctx.fillStyle = '#3a2a5e';
      ctx.beginPath(); ctx.arc(x, y - 22 * s + bob, 11 * s, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 9 * s, y - 24 * s + bob); ctx.quadraticCurveTo(x + 20 * s, y - 14 * s + bob, x + 13 * s, y - 2 * s); ctx.lineTo(x + 8 * s, y - 12 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = unit.accent; ctx.fillRect(x - 11 * s, y - 24 * s + bob, 22 * s, 3.5 * s);
    } else if (unit.classId === 'cleric') {
      ctx.fillStyle = '#e8e3d5';
      ctx.beginPath(); ctx.arc(x, y - 20 * s + bob, 12.5 * s, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 18 * s + bob); ctx.lineTo(x - 13 * s, y + 2 * s); ctx.lineTo(x - 7 * s, y - 4 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 12 * s, y - 18 * s + bob); ctx.lineTo(x + 13 * s, y + 2 * s); ctx.lineTo(x + 7 * s, y - 4 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#39b5c9'; ctx.lineWidth = 2.4 * s;
      ctx.beginPath(); ctx.arc(x, y - 20 * s + bob, 12.5 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    } else { // sage / acolyte pointed hat
      ctx.fillStyle = unit.side === 'hero' ? '#7c2d4e' : '#2c2745';
      ctx.beginPath(); ctx.moveTo(x - 13 * s, y - 24 * s + bob); ctx.lineTo(x + 13 * s, y - 24 * s + bob);
      ctx.lineTo(x + 3 * s, y - 46 * s + bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle = unit.accent; ctx.fillRect(x - 13 * s, y - 27 * s + bob, 26 * s, 4 * s);
      ctx.font = `bold ${11 * s}px Georgia`; ctx.textAlign = 'center'; ctx.fillText('✦', x + 2 * s, y - 32 * s + bob);
    }
    // eyes
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.arc(x - 3.6 * s, y - 18 * s + bob, 1.5 * s, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 3.6 * s, y - 18 * s + bob, 1.5 * s, 0, 7); ctx.fill();
    drawWeapon(ctx, unit, x, y + bob, s * big);
  }
  ctx.restore();
  if (opts.hpBar !== false) drawHpBar(ctx, unit, x, y);
  if (unit.burn > 0) {
    ctx.fillStyle = '#ff8c3a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('♨', x + 20 * s, y - 26 * s);
  }
  if (unit.shielded > 0) {
    ctx.strokeStyle = 'rgba(125,180,255,0.9)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y - 2 * s, 27 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
}
export function drawHpBar(ctx, unit, x, y) {
  const w = 46, frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(20,14,10,0.78)'; roundRect(ctx, x - w / 2 - 1, y + 27, w + 2, 9, 3); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#57c84e' : frac > 0.25 ? '#f2b544' : '#e4572e';
  if (frac > 0) { roundRect(ctx, x - w / 2, y + 28, w * frac, 7, 3); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9.5px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}/${unit.maxHp}`, x, y + 34.5);
}
export function drawBoardFrame(ctx) {
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5;
  ctx.strokeRect(BOARD_X - 3, BOARD_Y - 3, COLS * TILE + 6, ROWS * TILE + 6);
  ctx.strokeStyle = 'rgba(242,181,68,0.55)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(BOARD_X - 7, BOARD_Y - 7, COLS * TILE + 14, ROWS * TILE + 14);
}
