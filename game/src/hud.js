// Ashgrove Banner — HUD: title/objective bar, the initiative turn-order
// strip, unit card, damage-preview panel, battle log, and buttons.

import { LAYOUT, drawClassIcon } from './render.js';
import { terrainAt } from './board.js';

export const BUTTONS = [
  { id: 'ability', label: '★ Ability (Q)', x: 840, y: 636, w: 196, h: 42 },
  { id: 'wait', label: 'Wait / End (Space)', x: 1052, y: 636, w: 212, h: 42 },
  { id: 'restart', label: 'Restart (R)', x: 840, y: 690, w: 128, h: 36 },
  { id: 'map', label: 'Map 1 ⇄ 2 (N)', x: 980, y: 690, w: 140, h: 36 },
  { id: 'mute', label: 'Sound (M)', x: 1132, y: 690, w: 132, h: 36 },
];

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(34,28,20,.92)';
  ctx.strokeStyle = '#8a6f3e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = '#241c12';
  ctx.fillRect(0, 0, LAYOUT.W, 104);
  ctx.fillStyle = '#3a2d1a';
  ctx.fillRect(0, 100, LAYOUT.W, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText('⚑ ASHGROVE BANNER', 24, 38);
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText(`${state.map.name} — ${state.map.objective}`, 24, 64);
  ctx.fillStyle = '#cbb98f';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Click a blue tile to move · click a husk to preview, click again to strike · Q ability · Tab next warden', 24, 88);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 24px Georgia, serif';
  ctx.fillText(`ROUND ${state.round}`, 1256, 38);
  const left = state.units.filter(u => u.alive && u.side === 'enemy').length;
  const ours = state.units.filter(u => u.alive && u.side === 'player').length;
  ctx.fillStyle = '#f3e6c8';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText(`Wardens ${ours}  ·  Husks left ${left}`, 1256, 64);
  ctx.fillStyle = state.phase === 'enemy' ? '#ff9a7a' : '#9ad1ff';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(state.phase === 'enemy' ? '— HUSK TURN —' : state.outcome ? '' : '— YOUR MOVE —', 1256, 88);
}

// Initiative strip under the board: who acts, in what order, right now.
export function drawTurnOrder(ctx, state) {
  const y = LAYOUT.boardY + LAYOUT.boardH + 14;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText('TURN ORDER', 24, y + 16);
  let x = 24;
  const chipW = 68;
  for (const u of state.order) {
    if (!u.alive) continue;
    const isCurrent = state.current === u;
    ctx.globalAlpha = u.acted ? 0.42 : 1;
    ctx.fillStyle = isCurrent ? '#5a451f' : '#2e2618';
    ctx.strokeStyle = isCurrent ? '#ffd76a' : u.side === 'player' ? '#57b8ff' : '#ff5c4a';
    ctx.lineWidth = isCurrent ? 3.4 : 2;
    ctx.beginPath(); ctx.roundRect(x, y + 24, chipW - 6, 52, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(x + 17, y + 44, 13, 0, 7); ctx.fill();
    ctx.save();
    ctx.translate(x + 17, y + 44); ctx.scale(0.72, 0.72); ctx.translate(-x - 17, -y - 44);
    drawClassIcon(ctx, u, x + 17, y + 44);
    ctx.restore();
    ctx.fillStyle = '#fff8e6';
    ctx.font = '700 12.5px Georgia, serif';
    ctx.fillText(u.name.split(' ')[0].slice(0, 7), x + 33, y + 42);
    ctx.fillStyle = '#cbb98f';
    ctx.font = '11px Georgia, serif';
    ctx.fillText(u.stunned ? 'STUNNED' : `${u.hp} HP`, x + 33, y + 58);
    if (isCurrent) {
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(x + 24, y + 18); ctx.lineTo(x + 34, y + 18); ctx.lineTo(x + 29, y + 25);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    x += chipW;
    if (x > 780) break;
  }
}

export function drawSidePanel(ctx, state) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  panel(ctx, x, 118, w, 506);
  const u = state.preview ? state.preview.attacker : (state.hoverUnit || state.current);
  let y = 118;
  if (u) y = drawUnitCard(ctx, state, u, x, y, w);
  if (state.preview) y = drawPreview(ctx, state, x, y, w);
  else y = drawHints(ctx, state, x, y, w);
  drawLog(ctx, state, x, state.preview ? 492 : 470, w);
  drawButtons(ctx, state);
}

function drawUnitCard(ctx, state, u, x, y, w) {
  ctx.fillStyle = u.color;
  ctx.beginPath(); ctx.arc(x + 44, y + 46, 30, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#57b8ff' : '#ff5c4a';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(x + 44, y + 46, 30, 0, 7); ctx.stroke();
  ctx.save();
  ctx.translate(x + 44, y + 46); ctx.scale(1.5, 1.5); ctx.translate(-x - 44, -y - 46);
  drawClassIcon(ctx, u, x + 44, y + 46);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff8e6';
  ctx.font = '800 24px Georgia, serif';
  ctx.fillText(u.name, x + 88, y + 40);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(u.label + (u.side === 'enemy' ? ' · husk' : ' · warden'), x + 88, y + 62);
  // HP bar
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = '#191410';
  ctx.fillRect(x + 88, y + 72, w - 112, 15);
  ctx.fillStyle = frac > 0.5 ? '#6fce62' : frac > 0.25 ? '#ffb35c' : '#ff5c4a';
  ctx.fillRect(x + 89, y + 73, (w - 114) * frac, 13);
  ctx.fillStyle = '#fff8e6';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(`HP ${u.hp} / ${u.maxHp}`, x + 94, y + 84);
  ctx.font = '600 16.5px Georgia, serif';
  ctx.fillStyle = '#f3e6c8';
  const range = u.rangeMin === u.rangeMax ? `${u.rangeMax}` : `${u.rangeMin}–${u.rangeMax}`;
  ctx.fillText(`Move ${u.move}    Range ${range}    Damage ${u.dmg}    Speed ${u.speed}`, x + 22, y + 116);
  const tile = terrainAt(state.map, u.x, u.y);
  ctx.fillStyle = '#9ad1ff';
  ctx.font = '600 15.5px Georgia, serif';
  const tileNote = tile.cover ? `on ${tile.name} (+${tile.cover}% cover)`
    : tile.aim ? `on ${tile.name} (+${tile.aim}% aim)` : `on ${tile.name}`;
  ctx.fillText(tileNote + (u.stunned ? ' · STUNNED' : ''), x + 22, y + 140);
  if (u.ability !== '—') {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 15.5px Georgia, serif';
    ctx.fillText(`★ ${u.ability}: `, x + 22, y + 164);
    const aw = ctx.measureText(`★ ${u.ability}: `).width;
    ctx.fillStyle = '#f3e6c8';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(u.abilityText, x + 22 + aw, y + 164);
  }
  return y + 182;
}

function drawPreview(ctx, state, x, y, w) {
  const p = state.preview;
  ctx.fillStyle = 'rgba(90,40,26,.55)';
  ctx.strokeStyle = '#ff8a5c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 14, y, w - 28, 176, 9); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb35c';
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText(state.abilityArmed ? '★ ABILITY PREVIEW' : '⚔ STRIKE PREVIEW', x + 28, y + 28);
  ctx.fillStyle = '#fff8e6';
  ctx.font = '800 21px Georgia, serif';
  const verb = p.heal ? 'mends' : 'strikes';
  ctx.fillText(`${p.attacker.name} ${verb} ${p.defender.name}`, x + 28, y + 56);
  ctx.font = '700 19px Georgia, serif';
  if (p.heal) {
    ctx.fillStyle = '#8fe388';
    ctx.fillText(`Heal +9 HP   ·   always lands`, x + 28, y + 86);
  } else {
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`Damage ${p.dmg}${p.kills ? ' — KILLS!' : ''}    Hit ${p.hit}%`, x + 28, y + 86);
  }
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#f3e6c8';
  const notes = [...p.lines];
  if (p.splash) notes.push('Splash 3 to husks beside the target');
  if (p.stun) notes.push('Stuns: target skips its next turn');
  if (!p.heal) notes.push(`${p.defender.name}: ${p.defender.hp} HP → ${Math.max(0, p.defender.hp - p.dmg)} HP if it lands`);
  let ly = y + 108;
  for (const line of notes.slice(0, 3)) { ctx.fillText('· ' + line, x + 28, ly); ly += 19; }
  ctx.fillStyle = p.counter ? '#ff9a7a' : '#9ad1ff';
  ctx.font = '700 15.5px Georgia, serif';
  ctx.fillText(p.counter
    ? `Counterattack: ${p.counter.dmg} dmg at ${p.counter.hit}%`
    : 'No counterattack — out of their reach', x + 28, y + 164);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 14.5px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('click again = strike', x + w - 28, y + 28);
  ctx.textAlign = 'left';
  return y + 180;
}

function drawHints(ctx, state, x, y, w) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 16px Georgia, serif';
  ctx.fillText('TERRAIN IS THE PLAN', x + 22, y + 24);
  const rows = [
    ['🌲 Ashwood', 'cover −25% to be hit, costs 2 to enter'],
    ['▲ High ground', '+12% aim for the unit standing there'],
    ['≈ River / ▦ Ruin', 'impassable — funnel through the bridge'],
    ['═ Old road', 'fast ground, no cover: a killing lane'],
  ];
  ctx.font = '15px Georgia, serif';
  let ly = y + 50;
  for (const [a, b] of rows) {
    ctx.fillStyle = '#fff8e6'; ctx.font = '700 15px Georgia, serif';
    ctx.fillText(a, x + 22, ly);
    ctx.fillStyle = '#d8c9a3'; ctx.font = '15px Georgia, serif';
    ctx.fillText(b, x + 150, ly);
    ly += 24;
  }
  ctx.fillStyle = '#9ad1ff';
  ctx.font = '600 15px Georgia, serif';
  const cur = state.current;
  const prompt = state.outcome ? ''
    : state.phase === 'enemy' ? 'The husks are moving… watch the log.'
    : cur ? `${cur.name} to act: blue = move, red frame = strike range.`
    : '';
  ctx.fillText(prompt, x + 22, ly + 8);
  return y + 180;
}

function drawLog(ctx, state, x, y, w) {
  ctx.strokeStyle = 'rgba(138,111,62,.6)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 16, y - 8); ctx.lineTo(x + w - 16, y - 8); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 14px Georgia, serif';
  ctx.fillText('BATTLE LOG', x + 22, y + 14);
  ctx.font = '14.5px Georgia, serif';
  let ly = y + 38;
  for (const line of state.log.slice(state.preview ? -4 : -6)) {
    ctx.fillStyle = line.color || '#e8dcc0';
    ctx.fillText(line.text, x + 22, ly);
    ly += 21;
  }
}

function drawButtons(ctx, state) {
  for (const b of BUTTONS) {
    const active = (b.id === 'ability' && state.abilityArmed)
      || (b.id === 'mute' && state.muted);
    const disabled = (b.id === 'ability' || b.id === 'wait')
      && (state.phase !== 'player' || !!state.outcome);
    ctx.globalAlpha = disabled ? 0.45 : 1;
    ctx.fillStyle = active ? '#7a5a1f' : '#3a2d1a';
    ctx.strokeStyle = active ? '#ffd76a' : '#8a6f3e';
    ctx.lineWidth = active ? 3 : 2;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3d0';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.id === 'mute' && state.muted ? 'Muted (M)' : b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
    ctx.globalAlpha = 1;
  }
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  // A strip across the top of the board — dramatic, but it never
  // hides the units the player is watching.
  ctx.fillStyle = 'rgba(20,14,8,.78)';
  ctx.fillRect(LAYOUT.boardX, LAYOUT.boardY, LAYOUT.boardW, 52);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner, LAYOUT.boardX + LAYOUT.boardW / 2, LAYOUT.boardY + 37);
}

export function drawOutcome(ctx, state) {
  if (!state.outcome) return;
  const cx = LAYOUT.boardX + LAYOUT.boardW / 2;
  ctx.fillStyle = 'rgba(16,12,7,.62)';
  ctx.fillRect(LAYOUT.boardX, LAYOUT.boardY, LAYOUT.boardW, LAYOUT.boardH);
  const win = state.outcome === 'victory';
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? '#ffd76a' : '#ff8a7a';
  ctx.font = '800 68px Georgia, serif';
  ctx.fillText(win ? '⚑ VICTORY' : 'THE BANNER FALLS', cx, 330);
  ctx.fillStyle = '#fff8e6';
  ctx.font = '600 21px Georgia, serif';
  const survivors = state.units.filter(u => u.alive && u.side === 'player')
    .map(u => `${u.name} ${u.hp}`).join(' · ');
  ctx.fillText(win
    ? `${state.map.name} is clear in ${state.round} rounds!`
    : 'The husks hold the ford. Use the ashwood, try again.', cx, 372);
  if (win) {
    ctx.font = '600 18px Georgia, serif';
    ctx.fillStyle = '#cbb98f';
    ctx.fillText(`Standing (HP): ${survivors}`, cx, 402);
  }
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = '#9ad1ff';
  ctx.fillText(win && state.mapIndex === 0
    ? 'Press N for Map 2 · The Sunken Court (harder) · R replay'
    : 'Press R to play again · N switches map', cx, 442);
}
