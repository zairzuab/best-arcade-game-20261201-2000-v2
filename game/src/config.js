// Ember Moth — tuning constants. One place for every number the game balances on,
// so a wave or a weapon can be retuned without touching the simulation or the renderer.
export const FIELD = { width: 1280, height: 720 };
export const LANTERN = { x: 640, y: 360, radius: 46, glow: 190 };
export const PLAYER = {
  radius: 16,
  speed: 330,
  fireInterval: 0.22,
  bulletSpeed: 620,
  bulletRadius: 5,
  invulnerableSeconds: 1.6,
};
export const GAME = {
  startFlames: 3,
  comboWindowSeconds: 2.0,
  maxCombo: 5,
  waveClearBonus: 150,
  closeCallDistance: 260,
  closeCallBonus: 25,
  powerUpChance: 0.16,
  powerUpSeconds: 8,
};
export const ENEMIES = {
  mote: { radius: 18, speed: 62, hp: 1, score: 50, color: '#ff5d8f' },
  darter: { radius: 14, speed: 150, hp: 1, score: 80, color: '#ffb020' },
  splitter: { radius: 25, speed: 46, hp: 2, score: 120, color: '#b678ff' },
  brute: { radius: 34, speed: 34, hp: 4, score: 300, color: '#ff3b30' },
};
export const WAVES = {
  // How many of each kind a wave throws at the lantern, and how fast they arrive.
  baseCount: 9,
  perWave: 4,
  spawnIntervalStart: 0.9,
  spawnIntervalMin: 0.32,
  speedGrowth: 1.06,
};
export const STEP = 1 / 60;
export const TAU = Math.PI * 2;
