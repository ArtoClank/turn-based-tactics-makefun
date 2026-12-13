// Ashgrove Banner — hit maths, damage preview, and resolving a strike.
// The preview is the contract: what the panel promises (damage, hit %,
// cover and hill modifiers, counterattack) is exactly what resolve uses.

import { terrainAt, manhattan, inRange } from './board.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Full forecast for attacker -> defender. `ability` arms the class trick.
export function previewStrike(map, attacker, defender, ability = false) {
  const atkTile = terrainAt(map, attacker.x, attacker.y);
  const defTile = terrainAt(map, defender.x, defender.y);
  const piercing = ability && attacker.cls === 'archer';
  const cover = piercing ? 0 : defTile.cover;
  const aim = atkTile.aim;
  const hit = Math.max(30, Math.min(97, 85 + aim - cover));
  let dmg = attacker.dmg;
  if (ability && attacker.cls === 'knight') dmg += 1;
  if (ability && attacker.cls === 'mage') dmg += 2;
  const counter = defender.alive && inRange(defender, attacker)
    ? { dmg: Math.max(1, Math.round(defender.dmg / 2)), hit: Math.max(30, 80 - atkTile.cover) }
    : null;
  const lines = [`Base hit 85%`];
  if (aim) lines.push(`High ground +${aim}%`);
  if (cover) lines.push(`Ashwood cover −${cover}%`);
  if (piercing && defTile.cover) lines.push('Piercing: cover ignored');
  if (!aim && !cover && !piercing) lines.push('Open ground — no modifiers');
  return {
    attacker, defender, hit, dmg, cover, aim, counter, lines,
    kills: dmg >= defender.hp,
    splash: ability && attacker.cls === 'mage',
    stun: ability && attacker.cls === 'knight',
    heal: ability && attacker.cls === 'mender',
    distance: manhattan(attacker, defender),
  };
}

// Why a shot missed, in words the log and floater can show.
export function missReason(preview) {
  if (preview.cover >= 25) return 'miss — ashwood cover!';
  if (preview.hit < 70) return 'miss — poor odds';
  return 'miss — it ducked!';
}

// Apply a strike. Returns events for floaters/log/sound; mutates HP only.
export function resolveStrike(map, attacker, defender, ability, rng, units) {
  const p = previewStrike(map, attacker, defender, ability);
  const events = [];
  if (p.heal) {
    const healed = Math.min(9, defender.maxHp - defender.hp);
    defender.hp += healed;
    events.push({ type: 'heal', unit: defender, amount: healed,
      text: `${attacker.name} mends ${defender.name} +${healed}` });
    return { preview: p, events };
  }
  const roll = Math.floor(rng() * 100);
  if (roll < p.hit) {
    defender.hp -= p.dmg;
    defender.flash = 1;
    events.push({ type: 'hit', unit: defender, amount: p.dmg,
      text: `${attacker.name} hits ${defender.name} for ${p.dmg}` });
    if (p.stun && defender.hp > 0) {
      defender.stunned = true;
      events.push({ type: 'stun', unit: defender, text: `${defender.name} is stunned!` });
    }
    if (p.splash) {
      for (const u of units) {
        if (!u.alive || u === defender || u.side === attacker.side) continue;
        if (manhattan(u, defender) === 1) {
          u.hp -= 3; u.flash = 1;
          events.push({ type: 'splash', unit: u, amount: 3,
            text: `Cinderburst splashes ${u.name} for 3` });
        }
      }
    }
  } else {
    events.push({ type: 'miss', unit: defender, text: missReason(p),
      log: `${attacker.name} attacks ${defender.name}: ${missReason(p)} (${p.hit}% to hit)` });
  }
  for (const u of units) {
    if (u.alive && u.hp <= 0) {
      u.hp = 0; u.alive = false;
      events.push({ type: 'death', unit: u, text: `${u.name} falls!` });
    }
  }
  // Counterattack: only if the defender lived and can reach back.
  // It answers even a missed strike — closing to melee is a commitment.
  if (defender.alive && p.counter) {
    const cRoll = Math.floor(rng() * 100);
    if (cRoll < p.counter.hit) {
      attacker.hp -= p.counter.dmg;
      attacker.flash = 1;
      events.push({ type: 'counter', unit: attacker, amount: p.counter.dmg,
        text: `${defender.name} counters for ${p.counter.dmg}` });
      if (attacker.hp <= 0) {
        attacker.hp = 0; attacker.alive = false;
        events.push({ type: 'death', unit: attacker, text: `${attacker.name} falls!` });
      }
    } else {
      events.push({ type: 'miss', unit: attacker, text: 'counter misses!',
        log: `${defender.name}'s counterattack misses` });
    }
  }
  return { preview: p, events };
}

export function battleOutcome(units) {
  const players = units.some(u => u.alive && u.side === 'player');
  const enemies = units.some(u => u.alive && u.side === 'enemy');
  if (!enemies) return 'victory';
  if (!players) return 'defeat';
  return null;
}
