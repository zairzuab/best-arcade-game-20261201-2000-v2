// Ember Moth — every tunable number lives here, in one place, so the
// simulation, the renderer and the screenshot scenes all agree on them.
// Nothing in this file touches the DOM or the canvas; it is pure data.

export const STAGE = Object.freeze({
  width: 1280,
  height: 720,
  centreX: 640,
  centreY: 360,
});

export const KEEPER = Object.freeze({
  radius: 16,
  topSpeed: 330,
  accel: 1500,
  drag: 3.2,
  fireGap: 0.22,
  rapidGap: 0.12,
  boltSpeed: 620,
  boltRadius: 5,
  boltLife: 1.6,
  graceAfterHit: 1.6,
  startY: 200,
});

export const LANTERN = Object.freeze({
  radius: 46,
  glowRadius: 190,
  flamesAtStart: 3,
});

export const COMBAT = Object.freeze({
  comboWindow: 2.0,
  comboCeiling: 5,
  waveClearBonus: 150,
  nearLanternRange: 260,
  nearLanternBonus: 25,
  giftChance: 0.16,
  giftLifetime: 8,
  spawnGapStart: 1.05,
  spawnGapFloor: 0.32,
  spawnGapPerWave: 0.055,
});

// One entry per hostile kind. `split` says what a dying splitter becomes;
// `score` is the base award before the combo multiplier.
export const FOES = Object.freeze({
  mote: Object.freeze({ radius: 18, speed: 62, health: 1, score: 50, hue: '#8b7fd4', split: null }),
  darter: Object.freeze({ radius: 14, speed: 150, health: 1, score: 80, hue: '#e26d9c', split: null }),
  splitter: Object.freeze({ radius: 25, speed: 46, health: 2, score: 120, hue: '#7fc4a8', split: 'mote' }),
  brute: Object.freeze({ radius: 34, speed: 34, health: 4, score: 300, hue: '#d4a24a', split: null }),
});

// Which kinds a wave may field. Darters join at wave 2, splitters at
// wave 3, brutes at wave 5; the counts grow with the wave number.
export function kindsForWave(wave) {
  const kinds = ['mote'];
  if (wave >= 2) kinds.push('darter');
  if (wave >= 3) kinds.push('splitter');
  if (wave >= 5) kinds.push('brute');
  return kinds;
}

export function waveRoster(wave) {
  const roster = [];
  const motes = 5 + wave * 2;
  for (let i = 0; i < motes; i++) roster.push('mote');
  if (wave >= 2) for (let i = 0; i < 1 + wave; i++) roster.push('darter');
  if (wave >= 3) for (let i = 0; i < wave; i++) roster.push('splitter');
  if (wave >= 5) for (let i = 0; i < Math.floor(wave / 2); i++) roster.push('brute');
  return roster;
}

export const GIFTS = Object.freeze({
  rapid: Object.freeze({ label: 'RAPID GLOW', colour: '#ffd166', glyph: 'R' }),
  triple: Object.freeze({ label: 'TRIPLE BLOOM', colour: '#7fd4ff', glyph: 'T' }),
  shield: Object.freeze({ label: 'EMBER SHIELD', colour: '#9dff8a', glyph: 'S' }),
});

export const GIFT_KINDS = ['rapid', 'triple', 'shield'];

export const SHOT_SEED = 20261201;
