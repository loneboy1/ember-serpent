// entities.js — the things that live in the arena: the ember serpent, the
// star-motes it eats, the void-shards it dodges, the golden supernova mote,
// and the sparks that fly when anything happens.
import { CONFIG } from './config.js';
import { range, rangeInt, pick } from './random.js';

export const TAU = Math.PI * 2;

export function wrap(value, max) {
  if (value < 0) return value + max;
  if (value >= max) return value - max;
  return value;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// ---------------------------------------------------------------- serpent
export class Serpent {
  constructor(x, y, angle) {
    this.angle = angle;
    this.speed = CONFIG.serpent.baseSpeed;
    // Segments trail the head; each remembers where it was.
    this.segments = [];
    for (let i = 0; i < CONFIG.serpent.startLength; i++) {
      this.segments.push({
        x: x - Math.cos(angle) * CONFIG.serpent.segmentGap * i,
        y: y - Math.sin(angle) * CONFIG.serpent.segmentGap * i,
      });
    }
    this.invulnerableUntil = 0;
    this.dashUntil = 0;
    this.dashReadyAt = 0;
    this.growPending = 0;
  }

  get head() {
    return this.segments[0];
  }

  get length() {
    return this.segments.length;
  }

  get dashing() {
    return performance.now() / 1000 < this.dashUntil;
  }

  get invulnerable() {
    return performance.now() / 1000 < this.invulnerableUntil;
  }

  get dashFraction() {
    // 1 when the dash is ready, 0 just after dashing.
    const now = performance.now() / 1000;
    if (now >= this.dashReadyAt) return 1;
    const total = CONFIG.serpent.dashCooldownSeconds;
    return Math.min(1, Math.max(0, 1 - (this.dashReadyAt - now) / total));
  }

  tryDash() {
    const now = performance.now() / 1000;
    if (now < this.dashReadyAt) return false;
    this.dashUntil = now + CONFIG.serpent.dashSeconds;
    this.dashReadyAt = now + CONFIG.serpent.dashCooldownSeconds;
    return true;
  }

  steer(dt, turnInput, pointer, canvasRect) {
    // Pointer steering: turn toward the pointer when it is held down.
    if (pointer && pointer.active && canvasRect) {
      const scaleX = CONFIG.width / canvasRect.width;
      const scaleY = CONFIG.height / canvasRect.height;
      const tx = pointer.x * scaleX;
      const ty = pointer.y * scaleY;
      const target = Math.atan2(ty - this.head.y, tx - this.head.x);
      let diff = target - this.angle;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      const maxTurn = CONFIG.serpent.turnRate * dt;
      this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
    } else {
      this.angle += turnInput * CONFIG.serpent.turnRate * dt;
    }
  }

  move(dt, speed) {
    const dashing = this.dashing;
    const step = speed * (dashing ? CONFIG.serpent.dashSpeedMultiplier : 1) * dt;
    const nx = wrap(this.head.x + Math.cos(this.angle) * step, CONFIG.width);
    const ny = wrap(this.head.y + Math.sin(this.angle) * step, CONFIG.height);
    // The head moves; every segment follows the trail left behind it.
    this.segments.unshift({ x: nx, y: ny });
    if (this.growPending > 0) {
      this.growPending -= 1;
    } else {
      this.segments.pop();
    }
    while (this.segments.length > CONFIG.serpent.maxLength) this.segments.pop();
  }

  grow(by) {
    this.growPending += by;
  }

  shrink(by) {
    for (let i = 0; i < by && this.segments.length > 4; i++) this.segments.pop();
    this.growPending = 0;
  }
}

// ------------------------------------------------------------------- motes
export function spawnMote(rng, serpent, motes, shards) {
  const margin = CONFIG.motes.spawnMargin;
  for (let tries = 0; tries < 40; tries++) {
    const x = range(rng, margin, CONFIG.width - margin);
    const y = range(rng, CONFIG.hudHeight + margin, CONFIG.height - margin);
    if (distance(x, y, serpent.head.x, serpent.head.y) < 120) continue;
    if (motes.some((m) => distance(x, y, m.x, m.y) < 50)) continue;
    if (shards.some((s) => distance(x, y, s.x, s.y) < 60)) continue;
    return {
      x,
      y,
      color: pick(rng, CONFIG.moteColors),
      radius: CONFIG.motes.radius,
      phase: rng() * TAU,
      bornAt: performance.now() / 1000,
    };
  }
  return {
    x: range(rng, margin, CONFIG.width - margin),
    y: range(rng, CONFIG.hudHeight + margin, CONFIG.height - margin),
    color: pick(rng, CONFIG.moteColors),
    radius: CONFIG.motes.radius,
    phase: 0,
    bornAt: performance.now() / 1000,
  };
}

// ------------------------------------------------------------------ shards
export function spawnShard(rng, serpent) {
  const angle = rng() * TAU;
  const speed = range(rng, CONFIG.shards.minSpeed, CONFIG.shards.maxSpeed);
  // Spawn away from the serpent's head so a new shard never ambushes it.
  let x;
  let y;
  for (let tries = 0; tries < 30; tries++) {
    x = range(rng, 40, CONFIG.width - 40);
    y = range(rng, CONFIG.hudHeight + 40, CONFIG.height - 40);
    if (distance(x, y, serpent.head.x, serpent.head.y) > 200) break;
  }
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: CONFIG.shards.radius,
    spin: range(rng, -2.4, 2.4),
    rotation: rng() * TAU,
    points: rangeInt(rng, 5, 7), // crystalline corners
  };
}

export function moveShard(shard, dt) {
  shard.x = wrap(shard.x + shard.vx * dt, CONFIG.width);
  shard.y = wrap(shard.y + shard.vy * dt, CONFIG.height);
  shard.rotation += shard.spin * dt;
}

// --------------------------------------------------------------- supernova
export function spawnSupernova(rng) {
  return {
    x: range(rng, 90, CONFIG.width - 90),
    y: range(rng, CONFIG.hudHeight + 90, CONFIG.height - 90),
    radius: 17,
    expiresAt: performance.now() / 1000 + CONFIG.supernova.lifetimeSeconds,
  };
}

// --------------------------------------------------------------- particles
export class Sparks {
  constructor() {
    this.list = [];
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.list.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.5 + Math.random() * 0.4,
        age: 0,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }
}

// A drifting starfield for the background: three parallax layers.
export function makeStars(rng) {
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = 34 + layer * 22;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * CONFIG.width,
        y: rng() * CONFIG.height,
        size: 0.6 + layer * 0.55 + rng() * 0.8,
        twinkle: rng() * TAU,
        speed: 0.25 + layer * 0.3,
      });
    }
    layers.push(stars);
  }
  return layers;
}
