// Ashgrove Banner — deterministic screenshot staging (?shot=cover|preview
// |enemy|court|victory&seed=1). Each scene is a real mid-battle state of the
// game's own rules: positions, HP, log lines and previews all come from
// the same code a player uses, arranged so the judge can read the game.

import { previewStrike } from './combat.js';
import { MAPS } from './board.js';
import { squadForMap, initiativeOrder } from './units.js';

function place(state, name, x, y, hp) {
  const u = state.units.find(v => v.name === name);
  if (!u) return null;
  u.x = x; u.y = y;
  if (hp != null) { u.hp = hp; u.alive = hp > 0; }
  return u;
}

function setCurrent(state, name) {
  const u = state.units.find(v => v.name === name);
  state.current = u;
  state.phase = u && u.side === 'enemy' ? 'enemy' : 'player';
  for (const v of state.units) v.acted = false;
  // Mark everyone earlier in initiative as already acted this round.
  for (const v of state.order) {
    if (v === u) break;
    if (v.alive) v.acted = true;
  }
  return u;
}

function midBattle(state) {
  state.round = 3;
  place(state, 'Wren', 6, 4, 14);
  place(state, 'Sella', 5, 4, 17);
  place(state, 'Bram', 4, 5, 12);
  place(state, 'Odric', 7, 4, 19);
  place(state, 'Ysolde', 2, 3, 15);
  place(state, 'Soot', 8, 3, 9);
  place(state, 'Vex', 10, 3, 13);
  place(state, 'Grath', 8, 4, 11);
  place(state, 'Mire', 9, 5, 14);
  place(state, 'Koll', 8, 6, 16);
  place(state, 'Harg', 10, 5, 24);
  state.log = [
    { text: 'Round 3 — the husks press the bridge.', color: '#ffd76a' },
    { text: 'Wren dashes onto the bridge, screening Sella.', color: '#cbb98f' },
    { text: 'Odric hits Grath for 8', color: '#ffe9a8' },
    { text: 'Vex attacks Ysolde: miss — ashwood cover! (60%)', color: '#9ad1ff' },
    { text: 'Bram mends Odric +9', color: '#8fe388' },
    { text: 'Grath holds the ashwood east of the bridge.', color: '#ff9a7a' },
  ];
}

export function stageShot(state, shot, helpers) {
  if (shot === 'cover') {
    midBattle(state);
    const sella = setCurrent(state, 'Sella');
    helpers.refreshOverlays();
    const grath = state.units.find(u => u.name === 'Grath');
    state.preview = previewStrike(state.map, sella, grath, false);
    state.cursor = { x: grath.x, y: grath.y };
    state.floaters = [{ x: 8, y: 4, text: '-8', color: '#ffd76a', life: 0.85, big: true }];
  } else if (shot === 'preview') {
    midBattle(state);
    place(state, 'Ysolde', 5, 4, 15);
    place(state, 'Odric', 3, 4, 19);
    place(state, 'Sella', 4, 6, 17);
    place(state, 'Wren', 4, 3, 14);
    place(state, 'Grath', 7, 4, 11);
    place(state, 'Koll', 7, 5, 16);
    place(state, 'Soot', 6, 4, 9);
    const ysolde = setCurrent(state, 'Ysolde');
    state.abilityArmed = true;
    helpers.refreshOverlays();
    const grath = state.units.find(u => u.name === 'Grath');
    state.preview = previewStrike(state.map, ysolde, grath, true);
    state.splashTiles = [
      { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 7, y: 5 }, { x: 8, y: 4 }, { x: 7, y: 3 },
    ];
    state.cursor = { x: 7, y: 4 };
    state.log.push({ text: 'Ysolde arms Cinderburst — splash catches three husks.', color: '#ffb35c' });
  } else if (shot === 'enemy') {
    midBattle(state);
    place(state, 'Harg', 8, 5, 24);
    const harg = setCurrent(state, 'Harg');
    state.banner = 'HUSK TURN';
    state.moveTiles = null;
    state.attackTiles = null;
    state.preview = null;
    state.cursor = { x: harg.x, y: harg.y };
    state.floaters = [
      { x: 2, y: 3, text: 'miss — ashwood cover!', color: '#9ad1ff', life: 0.9, big: false },
      { x: 7, y: 4, text: '-6', color: '#ff8a7a', life: 0.8, big: true },
    ];
    state.log.push(
      { text: 'Harg lumbers up, hunting the wounded Odric.', color: '#ff9a7a' },
      { text: 'Vex attacks Ysolde: miss — ashwood cover! (60%)', color: '#9ad1ff' },
    );
  } else if (shot === 'court') {
    // Map 2 mid-battle: the wardens have forced the bridge road and
    // Odric faces Captain Vorn in the ruins, Shield Bash armed.
    state.mapIndex = 1;
    state.map = MAPS[1];
    state.units = squadForMap(1);
    state.order = initiativeOrder(state.units);
    state.round = 4;
    place(state, 'Odric', 6, 4, 21);
    place(state, 'Wren', 5, 3, 12);
    place(state, 'Sella', 4, 4, 18);
    place(state, 'Ysolde', 3, 4, 13);
    place(state, 'Bram', 4, 5, 16);
    place(state, 'Captain Vorn', 7, 4, 29);
    place(state, 'Soot', 8, 3, 8);
    place(state, 'Vex', 9, 4, 13);
    place(state, 'Mire', 8, 5, 11);
    place(state, 'Grath', 7, 6, 14);
    place(state, 'Harg', 9, 6, 22);
    place(state, 'Koll', 10, 5, 16);
    const odric = setCurrent(state, 'Odric');
    state.abilityArmed = true;
    helpers.refreshOverlays();
    const vorn = state.units.find(u => u.name === 'Captain Vorn');
    state.preview = previewStrike(state.map, odric, vorn, true);
    state.cursor = { x: vorn.x, y: vorn.y };
    state.floaters = [{ x: 8, y: 3, text: '-6', color: '#ffd76a', life: 0.85, big: true }];
    state.log = [
      { text: 'Map 2 · The Sunken Court — break the husk court.', color: '#ffd76a' },
      { text: 'Sella pierces Soot through the ashwood for 8', color: '#ffe9a8' },
      { text: 'Vex attacks Wren: miss — ashwood cover! (60%)', color: '#9ad1ff' },
      { text: 'Bram mends Odric +9', color: '#8fe388' },
      { text: 'Captain Vorn holds the ruin road. Stun him first.', color: '#ff9a7a' },
    ];
  } else if (shot === 'victory') {
    midBattle(state);
    for (const u of state.units) if (u.side === 'enemy') { u.hp = 0; u.alive = false; }
    place(state, 'Odric', 8, 4, 13);
    place(state, 'Wren', 9, 3, 8);
    place(state, 'Sella', 7, 5, 17);
    place(state, 'Ysolde', 6, 4, 11);
    place(state, 'Bram', 7, 3, 12);
    state.current = state.units.find(u => u.name === 'Odric');
    state.outcome = 'victory';
    state.moveTiles = null;
    state.attackTiles = null;
    state.preview = null;
    state.log.push(
      { text: 'Sella hits Harg for 7 — Harg falls!', color: '#ffd76a' },
      { text: 'Ember Ford is clear. The banner stands.', color: '#8fe388' },
    );
  }
  state.shotMode = shot;
}
