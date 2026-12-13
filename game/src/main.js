// Ashgrove Banner — game state, turn flow, input, and the frame loop.
// Five wardens hold a ford against Cinder husks: initiative order,
// terrain cover and high ground, abilities that combine, a damage
// preview before every strike, and a husk AI that hunts the wounded.

import { MAPS, reachableTiles, pathTo, attackRing, inRange, key } from './board.js';
import { squadForMap, initiativeOrder } from './units.js';
import { makeRng, previewStrike, resolveStrike, battleOutcome } from './combat.js';
import { planEnemyTurn } from './ai.js';
import { LAYOUT, drawBoard, drawOverlays, drawUnits, drawFloaters } from './render.js';
import { BUTTONS, drawTopBar, drawTurnOrder, drawSidePanel, drawBanner, drawOutcome } from './hud.js';
import * as sfx from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261213);

const state = {
  mapIndex: 0, map: MAPS[0], units: [], order: [], current: null,
  round: 1, phase: 'player', outcome: null, banner: null,
  moveTiles: null, attackTiles: null, splashTiles: null,
  cursor: null, hoverUnit: null, preview: null, pendingTarget: null,
  abilityArmed: false, movedThisTurn: false, dashUsed: false,
  log: [], floaters: [], busy: false, muted: false, shotMode: null,
  rng: makeRng(seed),
};
window.__ashgrove = state;

function log(text, color) {
  state.log.push({ text, color });
  if (state.log.length > 40) state.log.shift();
}

function startBattle(mapIndex) {
  state.mapIndex = mapIndex;
  state.map = MAPS[mapIndex];
  state.units = squadForMap(mapIndex);
  state.order = initiativeOrder(state.units);
  state.round = 1;
  state.outcome = null;
  state.banner = null;
  state.preview = null;
  state.pendingTarget = null;
  state.abilityArmed = false;
  state.floaters = [];
  state.busy = false;
  state.rng = makeRng(seed + mapIndex * 977);
  state.log = [];
  log(`${state.map.name}: ${state.map.objective}.`, '#ffd76a');
  log('Fastest acts first — watch the turn order below.', '#cbb98f');
  for (const u of state.units) { u.acted = false; u.stunned = false; }
  advanceTurn();
}

function refreshOverlays() {
  const u = state.current;
  state.splashTiles = null;
  if (!u || !u.alive || state.outcome || u.side !== 'player') {
    state.moveTiles = null;
    state.attackTiles = null;
    return;
  }
  const budget = state.movedThisTurn ? 0 : u.move + (state.dashUsed ? 2 : 0);
  state.moveTiles = budget > 0 ? reachableTiles(state.map, u, state.units, budget) : null;
  const extra = state.abilityArmed && u.cls === 'archer' ? 1 : 0;
  state.attackTiles = attackRing(u, extra);
}

function advanceTurn() {
  if (checkOutcome()) return;
  let next = state.order.find(u => u.alive && !u.acted);
  if (!next) {
    state.round++;
    for (const u of state.units) u.acted = false;
    state.order = initiativeOrder(state.units);
    log(`— Round ${state.round} —`, '#ffd76a');
    sfx.soundTurn();
    next = state.order.find(u => u.alive && !u.acted);
  }
  state.current = next;
  state.preview = null;
  state.pendingTarget = null;
  state.abilityArmed = false;
  state.movedThisTurn = false;
  state.dashUsed = false;
  state.cursor = next ? { x: next.x, y: next.y } : null;
  if (!next) return;
  if (next.stunned) {
    next.stunned = false;
    next.acted = true;
    log(`${next.name} is stunned and loses the turn!`, '#ffe9a8');
    addFloater(next, 'STUNNED', '#ffe9a8');
    state.phase = next.side === 'enemy' ? 'enemy' : 'player';
    refreshOverlays();
    setTimeout(advanceTurn, state.shotMode ? 100000 : 700);
    return;
  }
  if (next.side === 'enemy') {
    state.phase = 'enemy';
    state.banner = 'HUSK TURN';
    refreshOverlays();
    if (!state.shotMode) setTimeout(() => { state.banner = null; runEnemy(next); }, 620);
  } else {
    state.phase = 'player';
    state.banner = null;
    refreshOverlays();
  }
}

function checkOutcome() {
  const outcome = battleOutcome(state.units);
  if (outcome && !state.outcome) {
    state.outcome = outcome;
    state.preview = null;
    state.moveTiles = null;
    state.attackTiles = null;
    log(outcome === 'victory' ? 'Victory — the banner stands!' : 'Defeat — the banner falls.',
      outcome === 'victory' ? '#8fe388' : '#ff8a7a');
    if (outcome === 'victory') sfx.soundVictory(); else sfx.soundDefeat();
  }
  return !!state.outcome;
}

function addFloater(unit, text, color, big = false) {
  state.floaters.push({ x: unit.x, y: unit.y, text, color, life: 1, big });
}

function applyEvents(events) {
  for (const e of events) {
    if (e.type === 'hit' || e.type === 'splash' || e.type === 'counter') {
      addFloater(e.unit, `-${e.amount}`, e.unit.side === 'player' ? '#ff8a7a' : '#ffd76a', true);
      sfx.soundHit();
      log(e.text, e.unit.side === 'player' ? '#ff9a7a' : '#ffe9a8');
    } else if (e.type === 'heal') {
      addFloater(e.unit, `+${e.amount}`, '#8fe388', true);
      sfx.soundHeal();
      log(e.text, '#8fe388');
    } else if (e.type === 'miss') {
      addFloater(e.unit, e.text, '#9ad1ff');
      sfx.soundMiss();
      log(e.log || e.text, '#9ad1ff');
    } else if (e.type === 'stun') {
      addFloater(e.unit, 'STUNNED!', '#ffe9a8', true);
      log(e.text, '#ffe9a8');
    } else if (e.type === 'death') {
      addFloater(e.unit, 'FALLS!', '#ffffff', true);
      sfx.soundDeath();
      log(e.text, '#ffffff');
    }
  }
}

function animatePath(unit, path, done) {
  if (!path || path.length <= 1) { done(); return; }
  state.busy = true;
  let i = 1;
  const step = () => {
    unit.x = path[i].x;
    unit.y = path[i].y;
    sfx.soundMove();
    i++;
    if (i < path.length) setTimeout(step, 105);
    else { state.busy = false; done(); }
  };
  setTimeout(step, 105);
}

function endActivation() {
  if (state.current) state.current.acted = true;
  state.preview = null;
  state.pendingTarget = null;
  state.abilityArmed = false;
  if (!checkOutcome()) setTimeout(advanceTurn, state.shotMode ? 100000 : 480);
}

function confirmStrike(target) {
  const attacker = state.current;
  if (!attacker || state.busy) return;
  const { events } = resolveStrike(state.map, attacker, target, state.abilityArmed, state.rng, state.units);
  applyEvents(events);
  state.preview = null;
  state.pendingTarget = null;
  state.splashTiles = null;
  endActivation();
}

function runEnemy(enemy) {
  if (state.outcome || !enemy.alive) { advanceTurn(); return; }
  const plan = planEnemyTurn(state.map, enemy, state.units);
  animatePath(enemy, plan.path, () => {
    const target = plan.target;
    if (target && target.alive && inRange(enemy, target)) {
      const { events } = resolveStrike(state.map, enemy, target, false, state.rng, state.units);
      applyEvents(events);
    } else if (plan.path.length > 1) {
      log(`${enemy.name} advances, hunting the wardens.`, '#ff9a7a');
    } else {
      log(`${enemy.name} waits in the ash.`, '#cbb98f');
    }
    endActivation();
  });
}

function validTarget(attacker, target) {
  if (!attacker || !target || !target.alive || target === attacker) return false;
  const extra = state.abilityArmed && attacker.cls === 'archer' ? 1 : 0;
  if (state.abilityArmed && attacker.cls === 'mender') {
    return target.side === 'player' && inRange(attacker, target) && target.hp < target.maxHp;
  }
  return target.side === 'enemy' && inRange(attacker, target, extra);
}

function showPreviewFor(target) {
  const attacker = state.current;
  state.preview = previewStrike(state.map, attacker, target, state.abilityArmed);
  state.splashTiles = state.preview.splash
    ? [{ x: target.x, y: target.y },
       { x: target.x + 1, y: target.y }, { x: target.x - 1, y: target.y },
       { x: target.x, y: target.y + 1 }, { x: target.x, y: target.y - 1 }]
    : null;
}

function unitAt(x, y) {
  return state.units.find(u => u.alive && u.x === x && u.y === y) || null;
}

function handleTileClick(x, y) {
  if (state.busy || state.outcome || state.phase !== 'player' || !state.current) return;
  const current = state.current;
  const clicked = unitAt(x, y);
  if (clicked && validTarget(current, clicked)) {
    if (state.pendingTarget === clicked) { confirmStrike(clicked); return; }
    state.pendingTarget = clicked;
    showPreviewFor(clicked);
    sfx.soundSelect();
    return;
  }
  if (clicked) {
    state.hoverUnit = clicked;
    state.preview = null;
    state.pendingTarget = null;
    sfx.soundSelect();
    return;
  }
  state.preview = null;
  state.pendingTarget = null;
  state.splashTiles = null;
  if (!state.movedThisTurn && state.moveTiles && state.moveTiles.has(key(x, y))) {
    const path = pathTo(state.moveTiles, x, y);
    if (path.length > 1) {
      state.movedThisTurn = true;
      animatePath(current, path, () => {
        log(`${current.name} moves to ${'ABCDEFGHIJKL'[x]}${y + 1}.`, '#cbb98f');
        refreshOverlays();
      });
      state.moveTiles = null;
    }
  }
}

function toggleAbility() {
  const u = state.current;
  if (!u || state.phase !== 'player' || state.busy || state.outcome) return;
  if (u.cls === 'scout') {
    if (!state.movedThisTurn && !state.dashUsed) {
      state.dashUsed = true;
      log(`${u.name} dashes — +2 move this turn!`, '#ffd76a');
      addFloater(u, 'SMOKE DASH +2', '#ffd76a');
      sfx.soundMove();
      refreshOverlays();
    }
    return;
  }
  state.abilityArmed = !state.abilityArmed;
  state.preview = null;
  state.pendingTarget = null;
  log(state.abilityArmed ? `${u.name} arms ${u.ability}. Pick a target.` : `${u.name} lowers the ability.`,
    '#ffd76a');
  if (state.abilityArmed) sfx.soundAbility(); else sfx.soundSelect();
  refreshOverlays();
}

function handleButton(id) {
  if (id === 'ability') toggleAbility();
  else if (id === 'wait') {
    if (state.phase === 'player' && !state.busy && !state.outcome && state.current) {
      log(`${state.current.name} waits, holding the line.`, '#cbb98f');
      endActivation();
    }
  } else if (id === 'restart') startBattle(state.mapIndex);
  else if (id === 'map') startBattle(state.mapIndex === 0 ? 1 : 0);
  else if (id === 'mute') {
    state.muted = !state.muted;
    sfx.setMuted(state.muted);
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (LAYOUT.W / rect.width),
    y: (event.clientY - rect.top) * (LAYOUT.H / rect.height),
  };
}

canvas.addEventListener('mousemove', event => {
  const p = canvasPos(event);
  const tx = Math.floor((p.x - LAYOUT.boardX) / LAYOUT.tile);
  const ty = Math.floor((p.y - LAYOUT.boardY) / LAYOUT.tile);
  if (tx >= 0 && ty >= 0 && tx < 12 && ty < 9) {
    state.cursor = { x: tx, y: ty };
    state.hoverUnit = unitAt(tx, ty);
    if (state.phase === 'player' && state.current && !state.busy && !state.outcome
        && state.hoverUnit && validTarget(state.current, state.hoverUnit)
        && !state.pendingTarget) {
      showPreviewFor(state.hoverUnit);
    } else if (!state.pendingTarget && state.preview
        && (!state.hoverUnit || state.preview.defender !== state.hoverUnit)) {
      state.preview = null;
      state.splashTiles = null;
    }
  }
});

canvas.addEventListener('click', event => {
  const p = canvasPos(event);
  for (const b of BUTTONS) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  const tx = Math.floor((p.x - LAYOUT.boardX) / LAYOUT.tile);
  const ty = Math.floor((p.y - LAYOUT.boardY) / LAYOUT.tile);
  if (tx >= 0 && ty >= 0 && tx < 12 && ty < 9) handleTileClick(tx, ty);
});

window.addEventListener('keydown', event => {
  const k = event.key.toLowerCase();
  if (k === 'tab') {
    event.preventDefault();
    const wardens = state.units.filter(u => u.alive && u.side === 'player');
    const idx = wardens.indexOf(state.hoverUnit);
    const next = wardens[(idx + 1) % wardens.length];
    if (next) { state.hoverUnit = next; state.cursor = { x: next.x, y: next.y }; }
  } else if (k === 'q') toggleAbility();
  else if (k === ' ' || k === 'enter') {
    event.preventDefault();
    if (state.pendingTarget) confirmStrike(state.pendingTarget);
    else if (k === 'enter' && state.cursor) handleTileClick(state.cursor.x, state.cursor.y);
    else handleButton('wait');
  } else if (k === 'escape') {
    state.preview = null;
    state.pendingTarget = null;
    state.abilityArmed = false;
    state.splashTiles = null;
    refreshOverlays();
  } else if (k === 'r') startBattle(state.mapIndex);
  else if (k === 'n') startBattle(state.mapIndex === 0 ? 1 : 0);
  else if (k === 'm') handleButton('mute');
  else if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
    event.preventDefault();
    const cur = state.cursor || { x: 0, y: 0 };
    const dx = (k === 'arrowright' || k === 'd') ? 1 : (k === 'arrowleft' || k === 'a') ? -1 : 0;
    const dy = (k === 'arrowdown' || k === 's') ? 1 : (k === 'arrowup' || k === 'w') ? -1 : 0;
    state.cursor = {
      x: Math.max(0, Math.min(11, cur.x + dx)),
      y: Math.max(0, Math.min(8, cur.y + dy)),
    };
    state.hoverUnit = unitAt(state.cursor.x, state.cursor.y);
  }
});

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastTime);
  lastTime = now;
  for (const f of state.floaters) f.life -= dt / 1600;
  state.floaters = state.floaters.filter(f => f.life > 0);
  for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 260);
  ctx.fillStyle = '#1d1710';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  drawTopBar(ctx, state);
  drawBoard(ctx, state, now);
  drawOverlays(ctx, state);
  drawUnits(ctx, state, now);
  drawFloaters(ctx, state);
  drawTurnOrder(ctx, state);
  drawSidePanel(ctx, state);
  drawBanner(ctx, state);
  drawOutcome(ctx, state);
  requestAnimationFrame(frame);
}

startBattle(0);
const shot = params.get('shot');
if (shot) stageShot(state, shot, { refreshOverlays });
requestAnimationFrame(frame);
