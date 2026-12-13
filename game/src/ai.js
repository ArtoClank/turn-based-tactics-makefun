// Ashgrove Banner — husk AI: pick the best reachable shot, else advance
// toward the weakest warden while preferring forest cover and hills.

import { reachableTiles, pathTo, terrainAt, manhattan, inRange } from './board.js';
import { previewStrike } from './combat.js';

// Decide one enemy activation: { path:[{x,y}...], target|null }.
// Scores every reachable tile × every warden it could strike from there
// by expected damage, kill bonus, cover, and counterattack risk.
export function planEnemyTurn(map, enemy, units) {
  const wardens = units.filter(u => u.alive && u.side === 'player');
  if (!wardens.length) return { path: [{ x: enemy.x, y: enemy.y }], target: null };
  const seen = reachableTiles(map, enemy, units, enemy.move);
  let best = null;
  for (const node of seen.values()) {
    const ghost = { ...enemy, x: node.x, y: node.y };
    const tile = terrainAt(map, node.x, node.y);
    for (const w of wardens) {
      if (!inRange(ghost, w)) continue;
      const p = previewStrike(map, ghost, w, false);
      let score = (p.hit / 100) * p.dmg * 10;
      if (p.kills) score += 60;
      score += (1 - w.hp / w.maxHp) * 18;          // finish the wounded
      score += tile.cover * 0.35 + tile.aim * 0.5; // stand smart
      if (p.counter) score -= (p.counter.hit / 100) * p.counter.dmg * 4;
      if (enemy.hp <= 6 && p.counter && p.counter.dmg >= enemy.hp) score -= 35; // don't trade its life cheaply
      score -= node.cost * 0.4;
      if (!best || score > best.score) {
        best = { score, path: pathTo(seen, node.x, node.y), target: w };
      }
    }
  }
  if (best) return best;
  // No shot in reach: advance on the nearest warden, ending in cover
  // or on a hill when the route allows it.
  let bestAdvance = null;
  for (const node of seen.values()) {
    const tile = terrainAt(map, node.x, node.y);
    const nearest = Math.min(...wardens.map(w => manhattan(node, w)));
    const score = -nearest * 10 + tile.cover * 0.3 + tile.aim * 0.4 - node.cost * 0.2;
    if (!bestAdvance || score > bestAdvance.score) {
      bestAdvance = { score, path: pathTo(seen, node.x, node.y), target: null };
    }
  }
  return bestAdvance || { path: [{ x: enemy.x, y: enemy.y }], target: null };
}
