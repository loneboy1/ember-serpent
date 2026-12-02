// render.js — everything the player sees: the nebula, the serpent, the
// motes and shards, the HUD (score top, lives in a corner, wave number),
// the title screen and the game-over screen with the final score.
import { CONFIG } from './config.js';
import { TAU } from './entities.js';

const MOTECOLOR = {
  amber: CONFIG.colors.moteAmber,
  cyan: CONFIG.colors.moteCyan,
  magenta: CONFIG.colors.moteMagenta,
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = CONFIG.width;
    canvas.height = CONFIG.height;
    this.shakeUntil = 0;
    this.shakePower = 0;
  }

  shake(seconds, power) {
    this.shakeUntil = performance.now() / 1000 + seconds;
    this.shakePower = power;
  }

  clear() {
    const { ctx } = this;
    ctx.save();
    const now = performance.now() / 1000;
    if (now < this.shakeUntil) {
      const p = this.shakePower;
      ctx.translate((Math.random() - 0.5) * p, (Math.random() - 0.5) * p);
    }
    const grad = ctx.createLinearGradient(0, 0, CONFIG.width, CONFIG.height);
    grad.addColorStop(0, CONFIG.colors.background);
    grad.addColorStop(0.5, '#12082e');
    grad.addColorStop(1, CONFIG.colors.background);
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);
    ctx.restore();
    return ctx;
  }

  drawNebula(ctx, stars, time) {
    // Two soft nebula clouds, then the twinkling starfield.
    for (const [x, y, r, color] of [
      [190, 150, 240, 'rgba(90, 20, 140, 0.20)'],
      [760, 430, 280, 'rgba(10, 90, 110, 0.18)'],
      [620, 120, 170, 'rgba(160, 40, 90, 0.12)'],
    ]) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let layer = 0; layer < stars.length; layer++) {
      for (const s of stars[layer]) {
        const tw = 0.45 + 0.55 * Math.sin(time * 1.4 + s.twinkle);
        ctx.globalAlpha = tw * (0.35 + layer * 0.25);
        ctx.fillStyle = '#dfe8ff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawMote(ctx, mote, time) {
    const color = MOTECOLOR[mote.color];
    const pulse = 1 + 0.18 * Math.sin(time * 3 + mote.phase);
    const r = mote.radius * pulse;
    const glow = ctx.createRadialGradient(mote.x, mote.y, 0, mote.x, mote.y, r * 2.6);
    glow.addColorStop(0, color);
    glow.addColorStop(0.35, color + '55');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r * 2.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r * 0.55, 0, TAU);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(mote.x - r * 0.3, mote.y - r * 0.3, r * 0.28, 0, TAU);
    ctx.fill();
  }

  drawSupernova(ctx, nova, time) {
    const remain = nova.expiresAt - performance.now() / 1000;
    const urgent = remain < 2;
    const pulse = 1 + 0.25 * Math.sin(time * (urgent ? 10 : 5));
    const r = nova.radius * pulse;
    const color = CONFIG.colors.supernova;
    const glow = ctx.createRadialGradient(nova.x, nova.y, 0, nova.x, nova.y, r * 3.2);
    glow.addColorStop(0, '#fff3b0');
    glow.addColorStop(0.4, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(nova.x, nova.y, r * 3.2, 0, TAU);
    ctx.fill();
    // Eight-pointed star.
    ctx.fillStyle = '#fffbe8';
    ctx.save();
    ctx.translate(nova.x, nova.y);
    ctx.rotate(time * 0.8);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.5);
      ctx.lineTo(r * 0.28, -r * 0.28);
      ctx.lineTo(r * 1.5, 0);
      ctx.lineTo(r * 0.28, r * 0.28);
      ctx.lineTo(0, r * 1.5);
      ctx.lineTo(-r * 0.28, r * 0.28);
      ctx.lineTo(-r * 1.5, 0);
      ctx.lineTo(-r * 0.28, -r * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Countdown ring: the gold fades as its seconds run out.
    ctx.strokeStyle = urgent ? CONFIG.colors.danger : '#fff3b0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(nova.x, nova.y, r + 9, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, remain / CONFIG.supernova.lifetimeSeconds));
    ctx.stroke();
  }

  drawShard(ctx, shard) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.rotation);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, shard.radius * 2);
    glow.addColorStop(0, 'rgba(255,46,99,0.35)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, shard.radius * 2, 0, TAU);
    ctx.fill();
    // Crystalline polygon.
    ctx.beginPath();
    for (let i = 0; i < shard.points; i++) {
      const a = (i / shard.points) * TAU;
      const rr = i % 2 === 0 ? shard.radius : shard.radius * 0.62;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = CONFIG.colors.shard;
    ctx.fill();
    ctx.strokeStyle = '#8a5cff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = CONFIG.colors.shardCore;
    ctx.beginPath();
    ctx.arc(0, 0, shard.radius * 0.32, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawSerpent(ctx, serpent, time) {
    const segs = serpent.segments;
    const blink = serpent.invulnerable && Math.floor(time * 12) % 2 === 0;
    // Body: fat glowing ribbon, tail tapering to a point.
    for (let i = segs.length - 1; i >= 1; i--) {
      const s = segs[i];
      const t = i / segs.length; // 0 head-side, 1 tail
      const r = 11 * (1 - t * 0.62);
      const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 1.9);
      grad.addColorStop(0, CONFIG.colors.serpentBody);
      grad.addColorStop(0.55, CONFIG.colors.serpentBody + '44');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = blink ? 0.35 : 0.9;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 1.9, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = blink ? 0.4 : 1;
      ctx.fillStyle = i % 2 === 0 ? CONFIG.colors.serpentBody : '#ff9d3d';
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = CONFIG.colors.serpentBelly;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 0.45, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Head: bright, with eyes that look where it steers.
    const head = segs[0];
    const hx = head.x;
    const hy = head.y;
    const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 34);
    glow.addColorStop(0, CONFIG.colors.serpentHead);
    glow.addColorStop(0.5, 'rgba(255,140,30,0.35)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hx, hy, 34, 0, TAU);
    ctx.fill();
    ctx.fillStyle = CONFIG.colors.serpentHead;
    ctx.beginPath();
    ctx.arc(hx, hy, 14, 0, TAU);
    ctx.fill();
    const ex = Math.cos(serpent.angle);
    const ey = Math.sin(serpent.angle);
    const px = -ey;
    const py = ex;
    for (const side of [-1, 1]) {
      const eyeX = hx + ex * 5 + px * 6 * side;
      const eyeY = hy + ey * 5 + py * 6 * side;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 4.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1a0b2e';
      ctx.beginPath();
      ctx.arc(eyeX + ex * 1.8, eyeY + ey * 1.8, 2.4, 0, TAU);
      ctx.fill();
    }
    // Dash flame: a short comet tail while dashing.
    if (serpent.dashing) {
      ctx.strokeStyle = 'rgba(255,217,74,0.8)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(hx - ex * 16, hy - ey * 16);
      ctx.lineTo(hx - ex * 46, hy - ey * 46);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawSparks(ctx, sparks) {
    for (const p of sparks.list) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Floating score popups: "+30", "SHATTER +25", "NOVA +750".
  drawPopups(ctx, popups) {
    ctx.textAlign = 'center';
    for (const p of popups) {
      const age = performance.now() / 1000 - p.bornAt;
      if (age > 1.1) continue;
      ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
      ctx.font = `bold ${p.big ? 26 : 19}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y - age * 46);
    }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------ HUD
  drawHud(ctx, state) {
    const { width } = CONFIG;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Top strip.
    ctx.fillStyle = 'rgba(7,3,18,0.72)';
    ctx.fillRect(0, 0, width, CONFIG.hudHeight);
    ctx.strokeStyle = 'rgba(185,168,216,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, CONFIG.hudHeight + 0.5);
    ctx.lineTo(width, CONFIG.hudHeight + 0.5);
    ctx.stroke();

    // Lives, top-left: little serpent heads, one per life.
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('LIVES', 16, 20);
    for (let i = 0; i < state.lives; i++) {
      const x = 24 + i * 26;
      const y = 36;
      ctx.fillStyle = CONFIG.colors.serpentHead;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1a0b2e';
      ctx.beginPath();
      ctx.arc(x - 3, y - 1, 1.8, 0, TAU);
      ctx.arc(x + 3, y - 1, 1.8, 0, TAU);
      ctx.fill();
    }
    for (let i = state.lives; i < CONFIG.lives; i++) {
      const x = 24 + i * 26;
      ctx.strokeStyle = 'rgba(185,168,216,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, 36, 8, 0, TAU);
      ctx.stroke();
    }

    // Score, top-centre, big.
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), width / 2, 34);
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.fillText('SCORE', width / 2, 50);

    // Chain meter just below the strip, so it never collides with SCORE.
    if (state.chain > 1) {
      const color = MOTECOLOR[state.chainColor] || '#ffffff';
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(`CHAIN x${Math.min(state.chain, CONFIG.motes.chainCap)}`, width / 2, 78);
    }

    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, width - 16, 32);
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.fillText(`${state.motesEaten} MOTES EATEN`, width - 16, 49);

    // Dash cooldown, bottom-left.
    const barW = 130;
    const barH = 8;
    const bx = 16;
    const by = CONFIG.height - 22;
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.fillText(state.dashReady ? 'DASH READY  [SPACE]' : 'DASH…', bx, by - 5);
    ctx.fillStyle = 'rgba(185,168,216,0.25)';
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = state.dashReady ? CONFIG.colors.moteCyan : CONFIG.colors.moteAmber;
    ctx.fillRect(bx, by, barW * state.dashFraction, barH);

    // Controls hint, bottom-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.font = '11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('ARROWS / WASD steer · SPACE dash · P pause · M mute', width - 16, CONFIG.height - 12);
  }

  drawWaveBanner(ctx, text) {
    if (!text) return;
    const { width } = CONFIG;
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(7,3,18,0.6)';
    const w = ctx.measureText(text).width + 48;
    ctx.fillRect(width / 2 - w / 2, 210, w, 52);
    ctx.fillStyle = CONFIG.colors.serpentHead;
    ctx.fillText(text, width / 2, 247);
  }

  // --------------------------------------------------------- screens
  drawTitle(ctx, state, time) {
    const { width, height } = CONFIG;
    ctx.fillStyle = 'rgba(7,3,18,0.55)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.colors.serpentHead;
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('EMBER SERPENT', width / 2, 190);
    ctx.fillStyle = CONFIG.colors.moteCyan;
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('— a neon serpent in a hungry nebula —', width / 2, 226);
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Eat star-motes. Chain one colour to multiply your score.', width / 2, 300);
    ctx.fillText('Dodge the void-shards — or dash straight through them.', width / 2, 328);
    ctx.fillText('Catch the golden supernova mote before it burns out.', width / 2, 356);
    const blink = Math.sin(time * 4) > -0.2;
    if (blink) {
      ctx.fillStyle = CONFIG.colors.serpentHead;
      ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO PLAY', width / 2, 430);
    }
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('ARROWS / WASD steer · SPACE dash · P pause · M mute', width / 2, 480);
    if (state.best > 0) {
      ctx.fillStyle = CONFIG.colors.text;
      ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`BEST SCORE  ${state.best}`, width / 2, 516);
    }
  }

  drawPaused(ctx) {
    const { width, height } = CONFIG;
    ctx.fillStyle = 'rgba(7,3,18,0.62)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', width / 2, 290);
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.fillText('Press P to keep playing', width / 2, 326);
  }

  drawGameOver(ctx, state) {
    const { width, height } = CONFIG;
    ctx.fillStyle = 'rgba(7,3,18,0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.colors.danger;
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('GAME OVER', width / 2, 168);
    ctx.fillStyle = CONFIG.colors.textDim;
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', width / 2, 214);
    ctx.fillStyle = CONFIG.colors.serpentHead;
    ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(state.score).padStart(6, '0'), width / 2, 278);
    ctx.fillStyle = CONFIG.colors.text;
    ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Waves cleared: ${Math.max(0, state.wave - 1)}    ·    Motes eaten: ${state.motesEaten}`, width / 2, 326);
    ctx.fillText(`Best chain: x${state.bestChain}    ·    Shards shattered: ${state.shattered}`, width / 2, 356);
    if (state.score >= state.best && state.score > 0) {
      ctx.fillStyle = CONFIG.colors.moteCyan;
      ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('★ NEW BEST SCORE ★', width / 2, 400);
    } else if (state.best > 0) {
      ctx.fillStyle = CONFIG.colors.textDim;
      ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`Best score: ${state.best}`, width / 2, 400);
    }
    ctx.fillStyle = CONFIG.colors.serpentHead;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R TO PLAY AGAIN', width / 2, 462);
  }
}
