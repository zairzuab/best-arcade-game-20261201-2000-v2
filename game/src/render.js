// Ember Moth — rendering: the whole look lives here, drawn on one canvas.
// Night-indigo sky, a warm lantern at the centre, neon gloom closing in, and a HUD
// the judge can read at a glance: score on top, flames in a corner, the wave number.
import { FIELD, LANTERN, PLAYER, TAU } from './config.js';
import { KIND_DARTER, KIND_SPLITTER, KIND_BRUTE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const BG_TOP = '#0b1030';
const BG_BOTTOM = '#1a0f38';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawFlame(ctx, x, y, s, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.bezierCurveTo(6, -2, 8, 3, 5, 7);
  ctx.bezierCurveTo(3, 10, -3, 10, -5, 7);
  ctx.bezierCurveTo(-8, 3, -6, -2, 0, -10);
  ctx.fillStyle = lit ? '#ffb020' : '#3a3450';
  ctx.fill();
  if (lit) {
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.bezierCurveTo(3, 1, 3, 4, 0, 6);
    ctx.bezierCurveTo(-3, 4, -3, 1, 0, -3);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  }
  ctx.restore();
}

function drawMoth(ctx, p, time) {
  const blink = p.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.35;
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(125,249,255,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26 + Math.sin(time * 5) * 2, 0, TAU);
    ctx.stroke();
  }
  // Wings: two amber petals that beat with the flap clock, angled toward flight.
  ctx.rotate(p.angle);
  const flap = Math.sin(p.flap) * 0.55;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.55 + flap * 0.5));
    ctx.fillStyle = side < 0 ? '#ffb020' : '#ffcf5c';
    ctx.beginPath();
    ctx.ellipse(-4, side * 13, 15, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,40,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(-8, side * 13, 5, 3.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // Body and head, facing the aim.
  ctx.fillStyle = '#7a4a12';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 6.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#2a1a05';
  ctx.beginPath();
  ctx.arc(12, 0, 5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(13.5, -2, 1.8, 0, TAU);
  ctx.arc(13.5, 2, 1.8, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffcf5c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(14, -3);
  ctx.quadraticCurveTo(22, -10, 26, -8);
  ctx.moveTo(14, 3);
  ctx.quadraticCurveTo(22, 10, 26, 8);
  ctx.stroke();
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.flash > 0.4;
  const body = flash ? '#ffffff' : e.color;
  if (e.kind === KIND_DARTER) {
    ctx.rotate(e.angle);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0f38';
    ctx.beginPath();
    ctx.arc(6, 0, 3, 0, TAU);
    ctx.fill();
  } else if (e.kind === KIND_SPLITTER) {
    ctx.rotate(Math.sin(e.wobble) * 0.3);
    ctx.fillStyle = body;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      const x = Math.cos(a) * e.radius;
      const y = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(26,15,56,0.85)';
    ctx.beginPath();
    ctx.arc(-5, -3, 3.5, 0, TAU);
    ctx.arc(6, 4, 3.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4, -4, 1.4, 0, TAU);
    ctx.arc(7, 3, 1.4, 0, TAU);
    ctx.fill();
  } else if (e.kind === KIND_BRUTE) {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius - 6, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-9, -6, 4, 0, TAU);
    ctx.arc(9, -6, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1a0f38';
    ctx.beginPath();
    ctx.arc(-9, -6, 1.8, 0, TAU);
    ctx.arc(9, -6, 1.8, 0, TAU);
    ctx.fill();
    // Health pips above the brute.
    for (let i = 0; i < e.maxHp; i += 1) {
      ctx.fillStyle = i < e.hp ? '#ffffff' : 'rgba(255,255,255,0.25)';
      ctx.fillRect(-14 + i * 8, -e.radius - 12, 6, 4);
    }
  } else {
    // Mote: a spiky gloom orb.
    ctx.fillStyle = body;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * TAU + time * 0.6;
      const r = i % 2 === 0 ? e.radius + 4 : e.radius - 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0f38';
    ctx.beginPath();
    ctx.arc(-4, -2, 3, 0, TAU);
    ctx.arc(5, 2, 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, -3, 1.2, 0, TAU);
    ctx.arc(6, 1, 1.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawLantern(ctx, s, time) {
  const flicker = 1 + Math.sin(time * 7) * 0.05 + Math.sin(time * 13) * 0.03 - (s.lanternFlicker > 0 ? 0.25 : 0);
  const glowR = LANTERN.glow * flicker * (0.55 + s.flames * 0.15);
  glowCircle(ctx, LANTERN.x, LANTERN.y, glowR, 'rgba(255,176,32,0.55)', 0.5);
  glowCircle(ctx, LANTERN.x, LANTERN.y, LANTERN.radius + 26, 'rgba(255,209,102,0.8)', 0.8);
  // Post and cap.
  ctx.fillStyle = '#3a2a12';
  ctx.fillRect(LANTERN.x - 4, LANTERN.y + 26, 8, 26);
  ctx.fillStyle = '#ffb020';
  ctx.beginPath();
  ctx.moveTo(LANTERN.x - 26, LANTERN.y - 30);
  ctx.lineTo(LANTERN.x + 26, LANTERN.y - 30);
  ctx.lineTo(LANTERN.x + 16, LANTERN.y - 44);
  ctx.lineTo(LANTERN.x - 16, LANTERN.y - 44);
  ctx.closePath();
  ctx.fill();
  // Glass body, warm when flames remain, cold when the last one is gone.
  const warm = s.flames > 0;
  ctx.fillStyle = warm ? '#ffd166' : '#4a4468';
  roundRect(ctx, LANTERN.x - 24, LANTERN.y - 30, 48, 58, 8);
  ctx.fill();
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 3;
  roundRect(ctx, LANTERN.x - 24, LANTERN.y - 30, 48, 58, 8);
  ctx.stroke();
  ctx.fillStyle = warm ? '#fff3c4' : '#2e2a4a';
  ctx.beginPath();
  ctx.arc(LANTERN.x, LANTERN.y - 2, 11 + Math.sin(time * 9) * 1.5, 0, TAU);
  ctx.fill();
  if (warm) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KEEP THE LIGHT', LANTERN.x, LANTERN.y + 68);
  }
}

function drawHud(ctx, s) {
  // Top bar: a dark ribbon the score, flames and wave all sit on.
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = '#ffb020';
  ctx.fillRect(0, 64, FIELD.width, 3);

  // Lives: lantern flames, top-left corner.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FLAMES', 22, 26);
  for (let i = 0; i < 3; i += 1) drawFlame(ctx, 40 + i * 30, 46, 1, i < s.flames);

  // Score: big, top-centre.
  ctx.fillStyle = '#8fa3ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', FIELD.width / 2, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(s.score).padStart(6, '0'), FIELD.width / 2, 56);

  // Combo meter under the score.
  if (s.combo >= 2) {
    const w = 130;
    const frac = s.comboTimer / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, FIELD.width / 2 - w / 2, 70, w, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = s.combo >= 4 ? '#ff5d8f' : '#ffd166';
    roundRect(ctx, FIELD.width / 2 - w / 2, 70, w * frac, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('COMBO x' + s.multiplier, FIELD.width / 2, 96);
  }

  // Wave: top-right corner.
  ctx.fillStyle = '#8fa3ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WAVE', FIELD.width - 22, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(s.wave), FIELD.width - 22, 56);

  // Active power-up timers, bottom-left.
  let py = FIELD.height - 22;
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px system-ui, sans-serif';
  if (s.rapidTimer > 0) { ctx.fillStyle = '#7df9ff'; ctx.fillText('RAPID GLOW ' + Math.ceil(s.rapidTimer) + 's', 22, py); py -= 20; }
  if (s.spreadTimer > 0) { ctx.fillStyle = '#7df9ff'; ctx.fillText('TRIPLE BLOOM ' + Math.ceil(s.spreadTimer) + 's', 22, py); py -= 20; }
  if (s.player.shield > 0) { ctx.fillStyle = '#7df9ff'; ctx.fillText('EMBER SHIELD ' + Math.ceil(s.player.shield) + 's', 22, py); }
}

function drawFloaters(ctx, s) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  for (const f of s.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / f.max + 0.2);
    ctx.fillStyle = f.color;
    // Keep score popups on screen instead of bleeding off the edges or under the HUD.
    ctx.fillText(f.text, Math.min(FIELD.width - 80, Math.max(80, f.x)), Math.max(110, f.y));
  }
  ctx.globalAlpha = 1;
}

function centerPanel(ctx, y, w, h) {
  ctx.fillStyle = 'rgba(8,10,28,0.82)';
  roundRect(ctx, FIELD.width / 2 - w / 2, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,32,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, FIELD.width / 2 - w / 2, y, w, h, 18);
  ctx.stroke();
}

export function drawWorld(ctx, world, screen, best) {
  const s = world.state;
  const time = s.time;
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

  // Night sky.
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, BG_TOP);
  bg.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);

  // Stars.
  for (const st of s.stars) {
    ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(time * st.sp + st.tw));
    ctx.fillStyle = '#cdd8ff';
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Drifting pollen-fireflies, warm gold against the indigo.
  for (const a of s.ambients) {
    ctx.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(time * 0.9 + a.phase));
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawLantern(ctx, s, time);

  // Pickups.
  for (const pk of s.pickups) {
    const pulse = 1 + Math.sin(time * 6) * 0.12;
    glowCircle(ctx, pk.x, pk.y, 26 * pulse, 'rgba(125,249,255,0.5)', 0.7);
    ctx.fillStyle = '#0b1030';
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, 13 * pulse, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, 13 * pulse, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pk.kind === 'rapid' ? 'R' : pk.kind === 'spread' ? 'T' : 'S', pk.x, pk.y + 4.5);
  }

  // Enemies, then bullets, then the moth.
  for (const e of s.enemies) drawEnemy(ctx, e, time);
  for (const b of s.bullets) {
    glowCircle(ctx, b.x, b.y, 14, 'rgba(255,209,102,0.7)', 0.9);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fill();
  }
  drawMoth(ctx, s.player, time);

  // Particles.
  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawFloaters(ctx, s);
  drawHud(ctx, s);

  // Wave banner.
  if (s.waveBanner > 0 && screen === SCREEN_PLAY) {
    ctx.globalAlpha = Math.min(1, s.waveBanner);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.waveState === 'between' ? 'WAVE ' + s.wave + ' CLEAR!' : 'WAVE ' + s.wave, FIELD.width / 2, 210);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(s.waveState === 'between' ? 'the gloom gathers again…' : 'defend the lantern!', FIELD.width / 2, 244);
    ctx.globalAlpha = 1;
  }

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(5,7,20,0.45)';
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    centerPanel(ctx, 150, 640, 330);
    ctx.fillStyle = '#ffb020';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A TINY MOTH. ONE LANTERN. ENDLESS NIGHT.', FIELD.width / 2, 196);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('EMBER MOTH', FIELD.width / 2, 276);
    ctx.fillStyle = '#cdd8ff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('The gloom wants your lantern. Fly, shoot, and keep the light alive.', FIELD.width / 2, 316);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS move  •  MOUSE aims  •  CLICK or SPACE shoots', FIELD.width / 2, 356);
    ctx.fillText('Close kills pay double  •  Chain kills to raise your combo', FIELD.width / 2, 384);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('— press ENTER or CLICK to begin —', FIELD.width / 2, 440);
    if (best > 0) {
      ctx.fillStyle = '#8fa3ff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText('BEST SCORE  ' + best, FIELD.width / 2, 470);
    }
  }

  if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(5,7,20,0.55)';
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    centerPanel(ctx, 170, 620, 330);
    ctx.fillStyle = '#ff5d8f';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE LANTERN FADES…', FIELD.width / 2, 246);
    ctx.fillStyle = '#cdd8ff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('The gloom swallowed the last flame on wave ' + s.wave + '.', FIELD.width / 2, 288);
    ctx.fillStyle = '#8fa3ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 330);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 62px system-ui, sans-serif';
    ctx.fillText(String(s.score).padStart(6, '0'), FIELD.width / 2, 396);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('GLOOM VANQUISHED  ' + s.kills + '    •    BEST  ' + Math.max(best, s.score), FIELD.width / 2, 436);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.fillText('— press R or CLICK to fly again —', FIELD.width / 2, 474);
  }

  ctx.restore();
}
