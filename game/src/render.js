// Ashgrove Banner — drawing the board: terrain you can read at a glance,
// class silhouettes, translucent move/attack overlays that never hide
// the tiles beneath, HP bars, and floating combat feedback.

import { COLS, ROWS, tileChar, key } from './board.js';

export const LAYOUT = {
  W: 1280, H: 800,
  boardX: 24, boardY: 118, tile: 64,
  get boardW() { return COLS * this.tile; },
  get boardH() { return ROWS * this.tile; },
  panelX: 824, panelW: 432,
};
export const tileCenter = (x, y) => ({
  px: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
  py: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2,
});

const TILE_FILL = {
  '.': ['#7fae56', '#76a34f'], 'F': ['#5d8a4a', '#557f43'],
  'H': ['#b8a06a', '#ac945e'], 'R': ['#c9b083', '#bfa378'],
  'B': ['#a97c50', '#9d7349'], '~': ['#3f7fae', '#39739e'],
  '#': ['#8d8578', '#7f7769'],
};

export function drawBoard(ctx, state, time) {
  const { boardX, boardY, tile } = LAYOUT;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#2c2418';
  ctx.fillRect(boardX - 6, boardY - 6, COLS * tile + 12, ROWS * tile + 12);
  ctx.restore();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const ch = tileChar(state.map, x, y);
    const px = boardX + x * tile, py = boardY + y * tile;
    ctx.fillStyle = TILE_FILL[ch][(x + y) % 2];
    ctx.fillRect(px, py, tile, tile);
    drawTerrainDetail(ctx, ch, px, py, tile, x, y, time);
    ctx.strokeStyle = 'rgba(30,40,20,.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
  }
  // Coordinate letters/numbers along the edges, quiet but present.
  ctx.fillStyle = 'rgba(255,244,214,.75)';
  ctx.font = '600 11px Georgia, serif';
  ctx.textAlign = 'center';
  for (let x = 0; x < COLS; x++) ctx.fillText('ABCDEFGHIJKL'[x], boardX + x * tile + tile / 2, boardY - 12);
  for (let y = 0; y < ROWS; y++) ctx.fillText(String(y + 1), boardX - 14, boardY + y * tile + tile / 2 + 4);
}

function drawTerrainDetail(ctx, ch, px, py, t, x, y, time) {
  const cx = px + t / 2, cy = py + t / 2;
  if (ch === 'F') { // three ashwood pines
    for (const [ox, oy, s] of [[-14, 8, 1], [12, 4, 1.15], [0, -12, 0.9]]) {
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(cx + ox - 2, cy + oy + 8 * s, 4, 8);
      ctx.fillStyle = '#2e5d33';
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy - 18 * s);
      ctx.lineTo(cx + ox - 11 * s, cy + oy + 10 * s);
      ctx.lineTo(cx + ox + 11 * s, cy + oy + 10 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,170,90,.5)';
      ctx.beginPath(); ctx.arc(cx + ox + 4, cy + oy - 6, 2.2, 0, 7); ctx.fill();
    }
  } else if (ch === 'H') { // hill contour + peak
    ctx.strokeStyle = 'rgba(90,70,35,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 8, 24, 10, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#8a6f3e';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18); ctx.lineTo(cx - 16, cy + 10); ctx.lineTo(cx + 16, cy + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3e2b0';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18); ctx.lineTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy - 6);
    ctx.closePath(); ctx.fill();
  } else if (ch === '~') { // river waves
    ctx.strokeStyle = 'rgba(210,240,255,.65)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18 + Math.sin(time / 700 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + 22, wy - 6, px + 36, wy);
      ctx.quadraticCurveTo(px + 48, wy + 5, px + t - 8, wy);
      ctx.stroke();
    }
  } else if (ch === 'B') { // bridge planks
    ctx.fillStyle = '#8a6238';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 4, py + 6 + i * 15, t - 8, 9);
    ctx.fillStyle = '#6e4c2a';
    ctx.fillRect(px + 2, py + 2, t - 4, 5);
    ctx.fillRect(px + 2, py + t - 7, t - 4, 5);
  } else if (ch === 'R') { // road stones
    ctx.fillStyle = 'rgba(120,95,60,.5)';
    for (const [ox, oy] of [[-16, -10], [10, -16], [-4, 6], [16, 14], [-18, 16]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, 7, 4.5, 0.4, 0, 7); ctx.fill();
    }
  } else if (ch === '#') { // ruin wall blocks
    ctx.fillStyle = '#6f675a';
    ctx.fillRect(px + 6, py + 10, t - 12, t - 16);
    ctx.fillStyle = '#9a9182';
    ctx.fillRect(px + 6, py + 10, t - 12, 12);
    ctx.strokeStyle = 'rgba(40,35,28,.6)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 32); ctx.lineTo(px + t - 6, py + 32);
    ctx.moveTo(cx, py + 10); ctx.lineTo(cx, py + 32);
    ctx.moveTo(px + 20, py + 32); ctx.lineTo(px + 20, py + t - 6);
    ctx.moveTo(px + t - 20, py + 32); ctx.lineTo(px + t - 20, py + t - 6);
    ctx.stroke();
  } else { // meadow grass tufts
    ctx.strokeStyle = 'rgba(46,90,40,.55)'; ctx.lineWidth = 2;
    for (const [ox, oy] of [[-16, 14], [14, -12], [4, 18]]) {
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy); ctx.lineTo(cx + ox - 4, cy + oy - 9);
      ctx.moveTo(cx + ox + 4, cy + oy); ctx.lineTo(cx + ox + 7, cy + oy - 10);
      ctx.stroke();
    }
  }
}

// Translucent overlays: blue = can move there, red frame = can strike,
// gold = ability splash. Board art stays visible through all of them.
export function drawOverlays(ctx, state) {
  const { boardX, boardY, tile } = LAYOUT;
  if (state.moveTiles) {
    for (const node of state.moveTiles.values()) {
      if (node.cost === 0) continue;
      const px = boardX + node.x * tile, py = boardY + node.y * tile;
      ctx.fillStyle = 'rgba(80,170,255,.34)';
      ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
      ctx.fillStyle = 'rgba(230,246,255,.9)';
      ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, 4, 0, 7); ctx.fill();
    }
  }
  if (state.attackTiles) {
    for (const t of state.attackTiles) {
      const px = boardX + t.x * tile, py = boardY + t.y * tile;
      ctx.strokeStyle = 'rgba(255,90,70,.85)';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 4, py + 4, tile - 8, tile - 8);
    }
  }
  if (state.splashTiles) {
    for (const t of state.splashTiles) {
      const px = boardX + t.x * tile, py = boardY + t.y * tile;
      ctx.fillStyle = 'rgba(255,170,60,.4)';
      ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    }
  }
  if (state.cursor) {
    const px = boardX + state.cursor.x * tile, py = boardY + state.cursor.y * tile;
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
    const c = 13;
    for (const [sx, sy, dx, dy] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + sx * tile + dx * 3, py + sy * tile + dy * (3 + c));
      ctx.lineTo(px + sx * tile + dx * 3, py + sy * tile + dy * 3);
      ctx.lineTo(px + sx * tile + dx * (3 + c), py + sy * tile + dy * 3);
      ctx.stroke();
    }
  }
}

export function drawUnits(ctx, state, time) {
  const sorted = state.units.filter(u => u.alive).slice().sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, u, state, time);
}

function drawUnit(ctx, u, state, time) {
  const { px, py } = tileCenter(u.x, u.y);
  const bob = Math.sin(time / 480 + u.bobSeed) * 1.6;
  const isCurrent = state.current === u;
  const done = u.acted && state.phase === 'player';
  ctx.save();
  if (done && u.side === 'player') ctx.globalAlpha = 0.55;
  // ground shadow + team ring
  ctx.fillStyle = 'rgba(20,26,14,.35)';
  ctx.beginPath(); ctx.ellipse(px, py + 22, 20, 7, 0, 0, 7); ctx.fill();
  ctx.lineWidth = isCurrent ? 4.5 : 3;
  ctx.strokeStyle = isCurrent ? '#ffd76a' : u.side === 'player' ? '#57b8ff' : '#ff5c4a';
  if (isCurrent) { // pulsing halo so the acting unit reads at a glance
    ctx.strokeStyle = 'rgba(255,215,106,.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(px, py + 4 + bob, 27 + Math.sin(time / 240) * 2.4, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4.5;
  }
  if (isCurrent) { ctx.shadowColor = '#ffe9a8'; ctx.shadowBlur = 14; }
  ctx.beginPath(); ctx.arc(px, py + 4 + bob, 23, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  // body disc
  ctx.fillStyle = u.flash > 0 ? '#ffffff' : u.color;
  ctx.beginPath(); ctx.arc(px, py + 4 + bob, 20, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,10,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py + 4 + bob, 20, 0, 7); ctx.stroke();
  drawClassIcon(ctx, u, px, py + 4 + bob);
  if (u.stunned) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('✦ ✦', px, py - 24 + bob);
  }
  ctx.restore();
  // HP bar + name
  const w = 46, frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(18,18,18,.72)';
  ctx.fillRect(px - w / 2 - 1, py + 26, w + 2, 8);
  ctx.fillStyle = frac > 0.5 ? '#6fce62' : frac > 0.25 ? '#ffb35c' : '#ff5c4a';
  ctx.fillRect(px - w / 2, py + 27, w * frac, 6);
  ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e6';
  ctx.strokeStyle = 'rgba(20,16,10,.8)'; ctx.lineWidth = 3;
  const label = `${u.name} ${u.hp}`;
  ctx.strokeText(label, px, py + 45);
  ctx.fillText(label, px, py + 45);
}

// One silhouette per class, drawn big enough to tell apart when shrunk.
export function drawClassIcon(ctx, u, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = u.trim; ctx.fillStyle = u.trim;
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (u.icon === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(10, -9); ctx.lineTo(10, 3);
    ctx.quadraticCurveTo(10, 11, 0, 15);
    ctx.quadraticCurveTo(-10, 11, -10, 3);
    ctx.lineTo(-10, -9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = u.color;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 11); ctx.stroke();
  } else if (u.icon === 'bow') {
    ctx.beginPath(); ctx.arc(-3, 0, 13, -1.15, 1.15); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3 + 13 * Math.cos(-1.15), 13 * Math.sin(-1.15));
    ctx.lineTo(-3 + 13 * Math.cos(1.15), 13 * Math.sin(1.15));
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(13, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(7, -4); ctx.lineTo(7, 4); ctx.closePath(); ctx.fill();
  } else if (u.icon === 'orb') {
    ctx.beginPath(); // pointed hat
    ctx.moveTo(0, -16); ctx.lineTo(9, -2); ctx.lineTo(-9, -2); ctx.closePath(); ctx.fill();
    ctx.fillRect(-12, -3, 24, 3.4);
    ctx.beginPath(); ctx.arc(7, 9, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.arc(5, 7, 2.2, 0, 7); ctx.fill();
  } else if (u.icon === 'cross') {
    ctx.fillRect(-3.4, -13, 6.8, 26);
    ctx.fillRect(-10, -6, 20, 6.8);
  } else if (u.icon === 'dagger') {
    ctx.beginPath();
    ctx.moveTo(9, -13); ctx.lineTo(12, -4); ctx.lineTo(-2, 9); ctx.lineTo(-6, 5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = u.trim;
    ctx.beginPath(); ctx.moveTo(-4, 3); ctx.lineTo(3, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 13); ctx.lineTo(-4, 8); ctx.stroke();
  } else if (u.icon === 'claw') {
    for (const ox of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(ox - 3, -12);
      ctx.quadraticCurveTo(ox + 5, 0, ox - 2, 13);
      ctx.quadraticCurveTo(ox - 6, 0, ox - 3, -12);
      ctx.fill();
    }
  } else if (u.icon === 'spit') {
    ctx.beginPath(); ctx.arc(-4, 4, 9, 0, 7); ctx.fill();
    for (const [ox, oy, r] of [[8, -8, 4], [13, -2, 3], [6, -14, 2.6]]) {
      ctx.beginPath(); ctx.arc(ox, oy, r, 0, 7); ctx.fill();
    }
  } else if (u.icon === 'maul') {
    ctx.fillRect(-11, -14, 22, 11);
    ctx.fillRect(-2.4, -4, 4.8, 18);
  }
  ctx.restore();
}

export function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const { px, py } = tileCenter(f.x, f.y);
    const rise = (1 - f.life) * 34;
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `800 ${f.big ? 25 : 19}px Georgia, serif`;
    ctx.strokeStyle = 'rgba(24,16,8,.9)'; ctx.lineWidth = 4.5;
    ctx.strokeText(f.text, px, py - 26 - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, px, py - 26 - rise);
  }
  ctx.globalAlpha = 1;
}
