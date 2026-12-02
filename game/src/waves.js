// waves.js — the wave director: how fast the serpent gets, how many
// shards hunt it, and when the golden supernova mote shows up.
import { CONFIG } from './config.js';
import { spawnShard, spawnSupernova } from './entities.js';

export class WaveDirector {
  constructor() {
    this.wave = 1;
    this.motesEatenThisWave = 0;
    this.nextSupernovaAt = CONFIG.supernova.everySeconds;
    this.bannerText = '';
    this.bannerUntil = 0;
    this.elapsed = 0;
  }

  get serpentSpeed() {
    return CONFIG.serpent.baseSpeed + (this.wave - 1) * CONFIG.serpent.speedPerWave;
  }

  get shardTarget() {
    return Math.min(
      CONFIG.shards.startCount + (this.wave - 1) * CONFIG.shards.perWave,
      CONFIG.shards.maxCount,
    );
  }

  get banner() {
    const now = performance.now() / 1000;
    return now < this.bannerUntil ? this.bannerText : '';
  }

  startRun() {
    this.wave = 1;
    this.motesEatenThisWave = 0;
    this.nextSupernovaAt = performance.now() / 1000 + CONFIG.supernova.everySeconds;
    this.elapsed = 0;
    this.showBanner('WAVE 1 — FEED THE EMBER');
  }

  showBanner(text) {
    this.bannerText = text;
    this.bannerUntil = performance.now() / 1000 + CONFIG.wave.bannerSeconds;
  }

  // Returns 'wave-up' when the wave turns, so the game can fanfare it.
  onMoteEaten() {
    this.motesEatenThisWave += 1;
    if (this.motesEatenThisWave < CONFIG.wave.motesPerWave) return null;
    this.motesEatenThisWave = 0;
    this.wave += 1;
    this.showBanner(`WAVE ${this.wave} — FASTER! MORE SHARDS!`);
    return 'wave-up';
  }

  // Keep the shard count at the wave's target; returns shards to add.
  topUpShards(rng, serpent, shards) {
    const missing = this.shardTarget - shards.length;
    for (let i = 0; i < missing; i++) shards.push(spawnShard(rng, serpent));
  }

  // Maybe spawn the golden supernova mote; returns it or null.
  maybeSupernova(rng, existing) {
    if (existing) return null;
    const now = performance.now() / 1000;
    if (now < this.nextSupernovaAt) return null;
    this.nextSupernovaAt = now + CONFIG.supernova.everySeconds;
    return spawnSupernova(rng);
  }

  tick(dt) {
    this.elapsed += dt;
  }
}
