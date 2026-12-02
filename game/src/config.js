// config.js — every tuning number for EMBER SERPENT lives here, so the
// rest of the game reads intent, not magic numbers.
export const CONFIG = {
  // Logical playfield. The canvas is always this size internally and CSS
  // scales it to the window, so screenshots and play look identical.
  width: 960,
  height: 600,
  hudHeight: 56,

  // The serpent.
  serpent: {
    startLength: 6, // segments
    segmentGap: 13, // px between segment centres
    baseSpeed: 175, // px per second
    speedPerWave: 9, // extra px/s each wave
    turnRate: 5.4, // radians per second of steering
    maxLength: 90,
    shrinkOnHit: 5, // segments lost when a shard bites
    invulnerableSeconds: 2.0,
    dashSeconds: 0.32, // dash length
    dashCooldownSeconds: 2.2,
    dashSpeedMultiplier: 2.1,
    dashSmashRadius: 30,
  },

  // Star-motes: the food. Three colours; chaining one colour pays.
  motes: {
    count: 7, // on the field at once
    radius: 11,
    basePoints: 10,
    chainCap: 8, // highest chain multiplier
    spawnMargin: 70,
  },

  // Void-shards: the hazard.
  shards: {
    startCount: 4,
    perWave: 1,
    maxCount: 14,
    radius: 15,
    minSpeed: 34,
    maxSpeed: 88,
    shatterPoints: 25,
  },

  // The golden supernova mote: rare, timed, worth the risk.
  supernova: {
    everySeconds: 19, // first appears this far into a wave run
    lifetimeSeconds: 6,
    points: 250,
    clearBonusPerShard: 50,
  },

  // Waves: eat this many motes and the wave turns.
  wave: {
    motesPerWave: 10,
    bannerSeconds: 1.6,
  },

  lives: 3,

  // Colours. One palette, used by the renderer and the HUD alike.
  colors: {
    background: '#070312',
    nebulaA: '#2a0a4a',
    nebulaB: '#062a3a',
    serpentHead: '#ffd94a',
    serpentBody: '#ff8a1e',
    serpentBelly: '#ffe9a8',
    moteAmber: '#ffb020',
    moteCyan: '#29e6ff',
    moteMagenta: '#ff4fd8',
    shard: '#3b1d5e',
    shardCore: '#ff2e63',
    supernova: '#ffd94a',
    text: '#f5f0ff',
    textDim: '#b9a8d8',
    danger: '#ff2e63',
  },

  moteColors: ['amber', 'cyan', 'magenta'],
};

// Points for eating a mote at a given chain length (chain 1 pays base).
export function motePoints(chain) {
  return CONFIG.motes.basePoints * Math.min(chain, CONFIG.motes.chainCap);
}
