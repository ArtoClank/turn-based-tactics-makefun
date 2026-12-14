// Ashgrove Banner — eleven unit classes: five wardens, six Cinder husks.
// Each class has a silhouette, a job, and one ability that combines with
// the others (stun sets up the archer, the mage splashes what the knight
// pins, the mender keeps the line standing, the scout finishes runners).

export const CLASSES = {
  knight: { label: 'Banner Knight', hp: 28, move: 4, rangeMin: 1, rangeMax: 1, dmg: 9, speed: 5,
    ability: 'Shield Bash', abilityText: 'Hit + stun: target skips its next turn',
    color: '#3f7fbf', trim: '#ffd76a', icon: 'shield' },
  archer: { label: 'Thorn Archer', hp: 18, move: 4, rangeMin: 2, rangeMax: 3, dmg: 8, speed: 7,
    ability: 'Piercing Shot', abilityText: 'Range +1, ignores forest cover',
    color: '#4da35a', trim: '#e8f3c8', icon: 'bow' },
  mage: { label: 'Pyre Sage', hp: 15, move: 3, rangeMin: 1, rangeMax: 2, dmg: 6, speed: 4,
    ability: 'Cinderburst', abilityText: 'Splash: target and neighbours take damage',
    color: '#9b59c9', trim: '#ffb35c', icon: 'orb' },
  mender: { label: 'Grove Mender', hp: 18, move: 4, rangeMin: 1, rangeMax: 2, dmg: 4, speed: 6,
    ability: 'Mend', abilityText: 'Heal an ally for 9 HP instead of attacking',
    color: '#e8e3d5', trim: '#57b8a2', icon: 'cross' },
  scout: { label: 'Ash Scout', hp: 18, move: 6, rangeMin: 1, rangeMax: 1, dmg: 6, speed: 9,
    ability: 'Smoke Dash', abilityText: '+2 move this turn, before you strike',
    color: '#c9853f', trim: '#5b3a1e', icon: 'dagger' },
  husk: { label: 'Cinder Husk', hp: 16, move: 4, rangeMin: 1, rangeMax: 1, dmg: 6, speed: 5,
    ability: '—', abilityText: '', color: '#8a4a3a', trim: '#ff8a5c', icon: 'claw' },
  spitter: { label: 'Ember Spitter', hp: 13, move: 3, rangeMin: 2, rangeMax: 3, dmg: 6, speed: 6,
    ability: '—', abilityText: '', color: '#a03d5c', trim: '#ffd76a', icon: 'spit' },
  brute: { label: 'Char Brute', hp: 26, move: 3, rangeMin: 1, rangeMax: 1, dmg: 8, speed: 3,
    ability: '—', abilityText: '', color: '#6e3b2e', trim: '#ff6a4a', icon: 'maul' },
  acolyte: { label: 'Ash Acolyte', hp: 14, move: 3, rangeMin: 1, rangeMax: 2, dmg: 6, speed: 4,
    ability: '—', abilityText: '', color: '#5c4a7a', trim: '#c9a7ff', icon: 'orb' },
  runner: { label: 'Soot Runner', hp: 14, move: 6, rangeMin: 1, rangeMax: 1, dmg: 5, speed: 8,
    ability: '—', abilityText: '', color: '#7a5a3a', trim: '#ffe9a8', icon: 'dagger' },
  // The Sunken Court's anchor: play-tested tougher than any Map 1 husk,
  // so Map 2 is the harder fight even before his extra husk counts.
  captain: { label: 'Husk Captain', hp: 36, move: 4, rangeMin: 1, rangeMax: 1, dmg: 10, speed: 6,
    ability: '—', abilityText: '', color: '#4a2e3a', trim: '#ff4a6a', icon: 'shield' },
};

let nextId = 1;
export function makeUnit(cls, name, side, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name, side, x, y,
    label: c.label, hp: c.hp, maxHp: c.hp, move: c.move,
    rangeMin: c.rangeMin, rangeMax: c.rangeMax, dmg: c.dmg, speed: c.speed,
    ability: c.ability, abilityText: c.abilityText,
    color: c.color, trim: c.trim, icon: c.icon,
    alive: true, acted: false, stunned: false, flash: 0, bobSeed: (x * 7 + y * 13) % 10,
  };
}

// Squads per map. Wardens start west, husks east; the river and bridge
// force both sides through the middle where forest and hills wait.
export function squadForMap(mapIndex) {
  nextId = 1;
  const wardens = [
    makeUnit('scout', 'Wren', 'player', 1, 3),
    makeUnit('archer', 'Sella', 'player', 0, 5),
    makeUnit('mender', 'Bram', 'player', 1, 5),
    makeUnit('knight', 'Odric', 'player', 2, 4),
    makeUnit('mage', 'Ysolde', 'player', 0, 3),
  ];
  const husks = mapIndex === 0 ? [
    makeUnit('runner', 'Soot', 'enemy', 9, 2),
    makeUnit('spitter', 'Vex', 'enemy', 11, 3),
    makeUnit('husk', 'Grath', 'enemy', 8, 4),
    makeUnit('acolyte', 'Mire', 'enemy', 10, 5),
    makeUnit('husk', 'Koll', 'enemy', 9, 6),
    makeUnit('brute', 'Harg', 'enemy', 11, 5),
  ] : [
    makeUnit('runner', 'Soot', 'enemy', 10, 1),
    makeUnit('spitter', 'Vex', 'enemy', 11, 4),
    makeUnit('acolyte', 'Mire', 'enemy', 9, 3),
    makeUnit('husk', 'Grath', 'enemy', 8, 5),
    makeUnit('brute', 'Harg', 'enemy', 10, 6),
    makeUnit('captain', 'Captain Vorn', 'enemy', 9, 4),
    makeUnit('husk', 'Koll', 'enemy', 11, 7),
  ];
  return [...wardens, ...husks];
}

// Initiative: fastest first; ties keep squad order. This strip is the
// turn order the player plans around — stun the husk that acts next.
export function initiativeOrder(units) {
  return units.filter(u => u.alive).slice().sort((a, b) => b.speed - a.speed || a.id - b.id);
}
