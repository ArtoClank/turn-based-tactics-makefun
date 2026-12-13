// Ashgrove Banner — the two battle maps and their terrain rules.
// Terrain is the plan: forest hides, hills aim, water and walls block,
// roads and bridges are fast. Every rule the combat code needs lives here.

export const COLS = 12;
export const ROWS = 9;

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, cover: 0, aim: 0, pass: true },
  'F': { name: 'Ashwood', cost: 2, cover: 25, aim: 0, pass: true },
  'H': { name: 'High ground', cost: 2, cover: 0, aim: 12, pass: true },
  'R': { name: 'Old road', cost: 1, cover: 0, aim: 0, pass: true },
  'B': { name: 'Bridge', cost: 1, cover: 0, aim: 0, pass: true },
  '~': { name: 'River', cost: 99, cover: 0, aim: 0, pass: false },
  '#': { name: 'Ruin wall', cost: 99, cover: 0, aim: 0, pass: false },
};

export const MAPS = [
  {
    name: 'Map 1 · Ember Ford',
    objective: 'Defeat the Cinder husks at Ember Ford',
    rows: [
      '....FF...H..',
      '.F......F...',
      '...H.~~..F..',
      '..F..~~.#F..',
      '.RRRRBBRF...',
      '..F..~~..H..',
      '....F~~.....',
      '.H....F..F..',
      '....FF....#.',
    ],
  },
  {
    name: 'Map 2 · The Sunken Court',
    objective: 'Break the husk court — their captain holds the ruins',
    rows: [
      '.F..#....F..',
      '...F..HH....',
      '..~~..##..F.',
      '.F~~.F......',
      '..BRRRRR..H.',
      '....F~~..F..',
      '.H...~~.#...',
      '...F....F...',
      '..F..H....F.',
    ],
  },
];

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TERRAIN['#'];
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}

export function tileChar(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
  return map.rows[y][x];
}

export const key = (x, y) => x + ',' + y;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Dijkstra over terrain costs. Occupied tiles block passage and landing;
// the mover's own tile is free. Returns Map key -> {x,y,cost,from}.
export function reachableTiles(map, unit, units, budget) {
  const blocked = new Set();
  for (const u of units) if (u.alive && u !== unit) blocked.add(key(u.x, u.y));
  const seen = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, from: null };
  seen.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (blocked.has(key(nx, ny))) continue;
      const t = terrainAt(map, nx, ny);
      if (!t.pass) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      const old = seen.get(key(nx, ny));
      if (!old || cost < old.cost) {
        const node = { x: nx, y: ny, cost, from: key(cur.x, cur.y) };
        seen.set(key(nx, ny), node);
        queue.push(node);
      }
    }
  }
  return seen;
}

export function pathTo(seen, x, y) {
  const path = [];
  let node = seen.get(key(x, y));
  while (node) {
    path.unshift({ x: node.x, y: node.y });
    node = node.from ? seen.get(node.from) : null;
  }
  return path;
}

// Tiles a unit could strike from where it stands (Manhattan ring).
export function attackRing(unit, extraRange = 0) {
  const tiles = [];
  const max = unit.rangeMax + extraRange;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= unit.rangeMin && d <= max) tiles.push({ x, y });
  }
  return tiles;
}

// True when standing here protects a unit (ashwood) — used by the AI
// and by hints that explain why a shot missed.
export function isCoverTile(map, x, y) {
  return terrainAt(map, x, y).cover > 0;
}

export function inRange(attacker, target, extraRange = 0) {
  const d = manhattan(attacker, target);
  return d >= attacker.rangeMin && d <= attacker.rangeMax + extraRange;
}
