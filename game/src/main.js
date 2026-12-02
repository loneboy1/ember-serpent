// main.js — the game loop: states (title / playing / paused / game over),
// steering, eating, chaining, shattering, dying, and the score.
import { CONFIG, motePoints } from './config.js';
import { mulberry32 } from './random.js';
import { Serpent, Sparks, distance, spawnMote, spawnShard, moveShard, makeStars, TAU } from './entities.js';
import { WaveDirector } from './waves.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { stageScene } from './shots.js';

const BEST_KEY = 'ember-serpent-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.input.onFirstGesture = () => this.sounds.unlock();
    this.rng = mulberry32((Math.random() * 1e9) | 0);
    this.stars = makeStars(mulberry32(1337));
    this.sparks = new Sparks();
    this.director = new WaveDirector();
    this.state = 'title'; // title | playing | paused | over
    this.serpent = null;
    this.motes = [];
    this.shards = [];
    this.supernova = null;
    this.popups = [];
    this.score = 0;
    this.lives = CONFIG.lives;
    this.chain = 0;
    this.chainColor = null;
    this.bestChain = 0;
    this.motesEaten = 0;
    this.shattered = 0;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.lastTime = 0;
    this.attractAngle = 0;
    this.demoSerpent = new Serpent(CONFIG.width / 2, CONFIG.height / 2 + 60, -0.6);
    this.demoSerpent.grow(14);
    this.time = 0;
  }

  // ------------------------------------------------------------ lifecycle
  startRun() {
    this.serpent = new Serpent(CONFIG.width / 2, CONFIG.height - 160, -Math.PI / 2);
    this.motes = [];
    this.shards = [];
    this.supernova = null;
    this.popups = [];
    this.sparks = new Sparks();
    this.score = 0;
    this.lives = CONFIG.lives;
    this.chain = 0;
    this.chainColor = null;
    this.bestChain = 0;
    this.motesEaten = 0;
    this.shattered = 0;
    this.director.startRun();
    for (let i = 0; i < CONFIG.motes.count; i++) {
      this.motes.push(spawnMote(this.rng, this.serpent, this.motes, this.shards));
    }
    this.director.topUpShards(this.rng, this.serpent, this.shards);
    this.state = 'playing';
  }

  toTitle() {
    this.state = 'title';
    this.serpent = null;
  }

  gameOver() {
    this.state = 'over';
    this.sounds.gameOver();
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Storage may be unavailable; the score still shows.
      }
    }
  }

  popup(x, y, text, color, big) {
    this.popups.push({ x, y, text, color, big: !!big, bornAt: performance.now() / 1000 });
    if (this.popups.length > 12) this.popups.shift();
  }

  // -------------------------------------------------------------- update
  update(dt) {
    this.time += dt;
    this.director.tick(dt);
    this.sparks.update(dt);
    this.popups = this.popups.filter((p) => performance.now() / 1000 - p.bornAt < 1.1);

    if (this.state === 'title') {
      // Attract mode: the demo serpent swims in a lazy circle behind the
      // title, so the first screen already looks alive.
      this.attractAngle += dt * 0.55;
      this.demoSerpent.angle = this.attractAngle;
      this.demoSerpent.move(dt, 120);
      return;
    }
    if (this.state !== 'playing') return;

    const s = this.serpent;
    // Steering: arrows/WASD turn; pointer drag steers toward the pointer.
    let turn = 0;
    if (this.input.left) turn -= 1;
    if (this.input.right) turn += 1;
    const rect = this.canvas.getBoundingClientRect();
    s.steer(dt, turn, this.input.pointer, rect);
    if (this.input.dash) {
      if (s.tryDash()) this.sounds.dash();
    }
    s.move(dt, this.director.serpentSpeed);

    // The golden supernova mote, on its timer.
    const nova = this.director.maybeSupernova(this.rng, this.supernova);
    if (nova) this.supernova = nova;
    if (this.supernova && performance.now() / 1000 > this.supernova.expiresAt) {
      this.supernova = null;
    }

    this.eatMotes();
    this.hitShards();
    this.moveShards(dt);
    this.director.topUpShards(this.rng, s, this.shards);

    if (this.input.pause) {
      this.state = 'paused';
    }
    if (this.input.mute) {
      this.sounds.toggleMute();
    }
  }

  eatMotes() {
    const s = this.serpent;
    const head = s.head;
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const mote = this.motes[i];
      if (distance(head.x, head.y, mote.x, mote.y) > mote.radius + 13) continue;
      // Same colour as the last mote extends the chain; a new colour
      // restarts it at x1. Risk pays: wait for your colour.
      if (this.chainColor === mote.color) {
        this.chain += 1;
      } else {
        this.chain = 1;
        this.chainColor = mote.color;
      }
      this.bestChain = Math.max(this.bestChain, this.chain);
      const points = motePoints(this.chain);
      this.score += points;
      this.motesEaten += 1;
      s.grow(1);
      this.sparks.burst(mote.x, mote.y, mote.color === 'amber' ? '#ffb020' : mote.color === 'cyan' ? '#29e6ff' : '#ff4fd8', 12, 130);
      this.popup(mote.x, mote.y - 14, `+${points}`, '#ffffff', this.chain >= 3);
      this.sounds.eat(this.chain);
      this.motes.splice(i, 1);
      this.motes.push(spawnMote(this.rng, s, this.motes, this.shards));
      if (this.director.onMoteEaten() === 'wave-up') {
        this.sounds.waveUp();
        this.director.topUpShards(this.rng, s, this.shards);
      }
    }

    // The supernova mote: big points and it clears every shard.
    if (this.supernova) {
      const n = this.supernova;
      if (distance(head.x, head.y, n.x, n.y) <= n.radius + 13) {
        const points = CONFIG.supernova.points * this.director.wave;
        this.score += points;
        const cleared = this.shards.length;
        this.score += cleared * CONFIG.supernova.clearBonusPerShard;
        this.shattered += cleared;
        for (const shard of this.shards) {
          this.sparks.burst(shard.x, shard.y, '#ff2e63', 10, 160);
        }
        this.shards = [];
        this.sparks.burst(n.x, n.y, '#ffd94a', 30, 260);
        this.popup(n.x, n.y - 18, `NOVA +${points}`, '#ffd94a', true);
        if (cleared > 0) this.popup(n.x, n.y + 8, `CLEARED ${cleared} SHARDS`, '#ff9d3d', false);
        this.sounds.nova();
        this.supernova = null;
      }
    }
  }

  hitShards() {
    const s = this.serpent;
    if (s.invulnerable) return;
    const head = s.head;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const shard = this.shards[i];
      if (distance(head.x, head.y, shard.x, shard.y) > shard.radius + 12) continue;
      if (s.dashing) {
        // Dashing through a shard shatters it: the risk move pays.
        this.shards.splice(i, 1);
        this.shattered += 1;
        this.score += CONFIG.shards.shatterPoints;
        this.sparks.burst(shard.x, shard.y, '#ff2e63', 18, 220);
        this.popup(shard.x, shard.y - 12, `SHATTER +${CONFIG.shards.shatterPoints}`, '#ff9d3d', false);
        this.sounds.shatter();
        continue;
      }
      // A bite costs a life and five segments, then a short breather.
      this.lives -= 1;
      s.shrink(CONFIG.serpent.shrinkOnHit);
      s.invulnerableUntil = performance.now() / 1000 + CONFIG.serpent.invulnerableSeconds;
      this.chain = 0;
      this.chainColor = null;
      this.sparks.burst(head.x, head.y, '#ff2e63', 26, 240);
      this.renderer.shake(0.35, 9);
      this.sounds.hurt();
      if (this.lives <= 0) {
        this.gameOver();
        return;
      }
    }
  }

  moveShards(dt) {
    for (const shard of this.shards) moveShard(shard, dt);
  }

  // --------------------------------------------------------------- render
  hudState() {
    return {
      score: this.score,
      lives: Math.max(0, this.lives),
      wave: this.director.wave,
      chain: this.chain,
      chainColor: this.chainColor,
      motesEaten: this.motesEaten,
      dashReady: this.serpent ? this.serpent.dashFraction >= 1 : true,
      dashFraction: this.serpent ? this.serpent.dashFraction : 1,
      best: this.best,
    };
  }

  render() {
    const r = this.renderer;
    const ctx = r.clear();
    const time = this.time;
    r.drawNebula(ctx, this.stars, time);

    if (this.state === 'title') {
      r.drawSerpent(ctx, this.demoSerpent, time);
      for (const mote of this.motes) r.drawMote(ctx, mote, time);
      r.drawTitle(ctx, { best: this.best }, time);
      return;
    }

    for (const mote of this.motes) r.drawMote(ctx, mote, time);
    if (this.supernova) r.drawSupernova(ctx, this.supernova, time);
    for (const shard of this.shards) r.drawShard(ctx, shard);
    if (this.serpent) r.drawSerpent(ctx, this.serpent, time);
    r.drawSparks(ctx, this.sparks);
    r.drawPopups(ctx, this.popups);
    r.drawHud(ctx, this.hudState());
    r.drawWaveBanner(ctx, this.director.banner);

    if (this.state === 'paused') r.drawPaused(ctx);
    if (this.state === 'over') {
      r.drawGameOver(ctx, {
        score: this.score,
        wave: this.director.wave,
        motesEaten: this.motesEaten,
        bestChain: this.bestChain,
        shattered: this.shattered,
        best: this.best,
      });
    }
  }

  // ----------------------------------------------------------------- loop
  frame(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000 || 0.016);
    this.lastTime = now;
    if (this.state === 'title' && (this.input.restart || this.input.pointer.active)) {
      this.startRun();
    } else if (this.state === 'paused' && this.input.pause) {
      this.state = 'playing';
    } else if (this.state === 'over' && this.input.restart) {
      this.startRun();
    }
    if (this.input.mute) this.sounds.toggleMute();
    this.update(dt);
    this.render();
    this.input.endFrame();
  }

  run() {
    const loop = (now) => {
      this.frame(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// Boot: ?shot=<name>&seed=<n> stages one frozen scene for screenshots
// instead of starting the live game.
export function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const seed = Number(params.get('seed') || 1);
    stageScene(game, shot, seed);
    game.render();
    document.title = `EMBER SERPENT — ${shot}`;
    return game;
  }
  // Title screen gets a few ambient motes drifting behind it.
  for (let i = 0; i < 5; i++) {
    game.motes.push(spawnMote(game.rng, game.demoSerpent, game.motes, []));
  }
  game.run();
  return game;
}
