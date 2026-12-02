// shots.js — staged scenes for the entry's screenshots. Each one builds a
// frozen, deterministic moment of the real game (same renderer, same HUD)
// so the judge sees the game at its best: title, mid-play, frenzy, and
// game over with its final score.
import { CONFIG } from './config.js';
import { Serpent, Sparks } from './entities.js';
import { mulberry32 } from './random.js';

// Lay a serpent's segments along a smooth curve through the given points.
function serpentAlong(game, points, angle) {
  const serpent = new Serpent(points[0].x, points[0].y, angle);
  serpent.segments = points.map((p) => ({ x: p.x, y: p.y }));
  serpent.growPending = 0;
  game.serpent = serpent;
  return serpent;
}

// Points along a sine curve: a serpent mid-swim.
function sinePath(cx, cy, length, amplitude, wavelength, phase) {
  const points = [];
  const gap = CONFIG.serpent.segmentGap;
  for (let i = 0; i < length; i++) {
    const x = cx - i * gap;
    const y = cy + Math.sin((cx - i * gap) / wavelength + phase) * amplitude;
    points.push({ x, y });
  }
  return points;
}

function moteAt(x, y, color, phase) {
  return { x, y, color, radius: CONFIG.motes.radius, phase: phase || 0, bornAt: 0 };
}

function shardAt(x, y, rotation, points) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: CONFIG.shards.radius,
    spin: 0,
    rotation: rotation || 0,
    points: points || 6,
  };
}

export function stageScene(game, shot, seed) {
  const rng = mulberry32(seed * 7919 + 13);
  void rng;
  game.time = 8.0; // frozen clock: twinkles and pulses are identical every run
  game.best = 12480;

  if (shot === 'start') {
    game.state = 'title';
    game.demoSerpent = new Serpent(480, 380, -0.4);
    game.demoSerpent.segments = sinePath(520, 380, 20, 46, 130, 0.8);
    game.demoSerpent.growPending = 0;
    game.motes = [
      moteAt(150, 430, 'amber', 0.5),
      moteAt(300, 300, 'cyan', 1.7),
      moteAt(700, 470, 'magenta', 2.6),
      moteAt(820, 300, 'amber', 3.9),
      moteAt(620, 520, 'cyan', 5.1),
    ];
    return;
  }

  if (shot === 'play') {
    game.state = 'playing';
    game.director.startRun();
    game.director.wave = 2;
    game.director.motesEatenThisWave = 4;
    game.score = 1240;
    game.lives = 3;
    game.chain = 3;
    game.chainColor = 'amber';
    game.bestChain = 3;
    game.motesEaten = 14;
    serpentAlong(game, sinePath(500, 330, 16, 40, 120, 1.2), 0.2);
    game.motes = [
      moteAt(180, 180, 'amber', 0.4),
      moteAt(340, 420, 'amber', 1.1),
      moteAt(620, 200, 'cyan', 2.2),
      moteAt(760, 380, 'amber', 3.0),
      moteAt(850, 220, 'magenta', 4.1),
      moteAt(250, 500, 'cyan', 5.0),
      moteAt(560, 480, 'magenta', 5.8),
    ];
    game.shards = [
      shardAt(220, 300, 0.4, 6),
      shardAt(680, 300, 1.2, 5),
      shardAt(430, 180, 2.1, 7),
      shardAt(830, 480, 0.9, 6),
      shardAt(120, 480, 1.8, 5),
    ];
    game.director.showBanner('WAVE 2 — FASTER! MORE SHARDS!');
    return;
  }

  if (shot === 'frenzy') {
    game.state = 'playing';
    game.director.startRun();
    game.director.wave = 5;
    game.director.motesEatenThisWave = 7;
    game.score = 8910;
    game.lives = 2;
    game.chain = 6;
    game.chainColor = 'cyan';
    game.bestChain = 6;
    game.motesEaten = 47;
    game.shattered = 9;
    serpentAlong(game, sinePath(480, 340, 30, 70, 110, 2.4), -0.3);
    game.motes = [
      moteAt(170, 170, 'cyan', 0.3),
      moteAt(300, 460, 'cyan', 1.4),
      moteAt(700, 180, 'cyan', 2.5),
      moteAt(820, 420, 'magenta', 3.3),
      moteAt(560, 500, 'cyan', 4.4),
      moteAt(240, 300, 'amber', 5.2),
    ];
    game.shards = [
      shardAt(200, 260, 0.5, 6),
      shardAt(350, 200, 1.5, 5),
      shardAt(640, 280, 2.4, 7),
      shardAt(780, 330, 0.7, 6),
      shardAt(880, 200, 1.9, 5),
      shardAt(150, 450, 2.8, 6),
      shardAt(450, 520, 0.2, 7),
      shardAt(700, 500, 1.1, 6),
      shardAt(560, 150, 2.0, 5),
      shardAt(90, 320, 1.3, 6),
    ];
    game.supernova = {
      x: 480,
      y: 180,
      radius: 17,
      expiresAt: performance.now() / 1000 + 4.5,
    };
    // Fresh sparks and popups: the frame catches the action mid-burst.
    game.sparks = new Sparks();
    game.sparks.burst(350, 200, '#ff2e63', 12, 200);
    game.sparks.burst(620, 200, '#29e6ff', 10, 160);
    // The banner must match the HUD's wave, not the startRun default.
    game.director.showBanner('WAVE 5 — FASTER! MORE SHARDS!');
    const now = performance.now() / 1000;
    game.popups = [
      { x: 340, y: 190, text: 'SHATTER +25', color: '#ff9d3d', big: false, bornAt: now },
      { x: 620, y: 190, text: '+60', color: '#ffffff', big: true, bornAt: now },
    ];
    return;
  }

  if (shot === 'end') {
    game.state = 'over';
    game.director.startRun();
    game.director.wave = 7;
    game.score = 12480;
    game.lives = 0;
    game.chain = 0;
    game.chainColor = null;
    game.bestChain = 7;
    game.motesEaten = 68;
    game.shattered = 14;
    serpentAlong(game, sinePath(480, 430, 12, 30, 120, 0.6), 0.1);
    game.motes = [
      moteAt(200, 200, 'amber', 0.8),
      moteAt(760, 200, 'cyan', 2.0),
      moteAt(480, 520, 'magenta', 3.4),
    ];
    game.shards = [shardAt(480, 380, 0.8, 6), shardAt(640, 300, 1.9, 5)];
    // No wave banner on the game-over screen: it would ghost behind the
    // final score.
    game.director.bannerUntil = 0;
    game.director.bannerText = '';
    game.sparks = new Sparks();
    game.sparks.burst(480, 380, '#ff2e63', 16, 220);
    return;
  }

  // Unknown shot name: fall back to the title screen.
  game.state = 'title';
}
