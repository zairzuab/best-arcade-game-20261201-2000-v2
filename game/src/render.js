// Ember Moth — everything the player sees. The renderer only reads the
// arena and a small `view` (pointer position, mute state, best score, and
// which screen is up); it never changes the simulation.

import { STAGE, LANTERN, FOES, GIFTS } from './config.js';

const TAU = Math.PI * 2;

// A small integer hash to scatter the stars. (The first version hashed i
// and i+500 with one multiply, which left the stars sitting on a diagonal.)
function hash01(n) {
  let s = Math.imul(n | 0, 2654435761);
  s = Math.imul(s ^ (s >>> 15), 2246822519);
  s = Math.imul(s ^ (s >>> 13), 3266489917);
  s ^= s >>> 16;
  return (s >>> 0) / 4294967296;
}

function drawFlame(ctx, x, y, scale, lit, flicker) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale * (1 + flicker * 0.08));
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.bezierCurveTo(7, -6, 9, 2, 6, 8);
  ctx.bezierCurveTo(4, 12, -4, 12, -6, 8);
  ctx.bezierCurveTo(-9, 2, -7, -6, 0, -14);
  ctx.closePath();
  if (lit) {
    ctx.fillStyle = '#ffb347';
    ctx.shadowColor = '#ff8c1a';
    ctx.shadowBlur = 14;
  } else {
    ctx.fillStyle = '#3a3348';
    ctx.shadowBlur = 0;
  }
  ctx.fill();
  if (lit) {
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.bezierCurveTo(3.5, -2, 4, 3, 2.5, 6);
    ctx.bezierCurveTo(1, 8.5, -1, 8.5, -2.5, 6);
    ctx.bezierCurveTo(-4, 3, -3.5, -2, 0, -7);
    ctx.closePath();
    ctx.fillStyle = '#fff3c4';
    ctx.shadowBlur = 0;
    ctx.fill();
  }
  ctx.restore();
}

function drawMoth(ctx, keeper, time) {
  const flap = Math.sin(keeper.wing);
  ctx.save();
  ctx.translate(keeper.x, keeper.y);
  ctx.rotate(keeper.facing + Math.PI / 2);
  if (keeper.grace > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  // Wings, flapping.
  ctx.fillStyle = '#e8b64c';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(flap * 0.5);
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.bezierCurveTo(16, -14, 26, -6, 20, 6);
    ctx.bezierCurveTo(14, 12, 6, 10, 2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, 4);
    ctx.bezierCurveTo(12, 8, 16, 16, 10, 20);
    ctx.bezierCurveTo(5, 22, 2, 16, 2, 10);
    ctx.closePath();
    ctx.fillStyle = '#c98f2e';
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#e8b64c';
  }
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 2, 6, 13, 0, 0, TAU);
  ctx.fillStyle = '#3d2b1f';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -8, 5, 6, 0, 0, TAU);
  ctx.fillStyle = '#5a4230';
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-3, -12);
  ctx.quadraticCurveTo(-8, -20, -12, -22);
  ctx.moveTo(3, -12);
  ctx.quadraticCurveTo(8, -20, 12, -22);
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(-2.5, -9, 1.6, 0, TAU);
  ctx.arc(2.5, -9, 1.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHostile(ctx, hostile, time) {
  const spec = FOES[hostile.kind];
  ctx.save();
  ctx.translate(hostile.x, hostile.y);
  if (hostile.flash > 0) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowColor = spec.hue;
    ctx.shadowBlur = 10;
  }
  ctx.fillStyle = hostile.flash > 0 ? '#ffffff' : spec.hue;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  if (hostile.kind === 'mote') {
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? hostile.radius : hostile.radius * 0.62;
      const a = (i / (spikes * 2)) * TAU + time * 0.6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hostile.kind === 'darter') {
    const aim = Math.atan2(STAGE.centreY - hostile.y, STAGE.centreX - hostile.x);
    ctx.rotate(aim);
    ctx.beginPath();
    ctx.moveTo(hostile.radius + 6, 0);
    ctx.lineTo(-hostile.radius, -hostile.radius * 0.8);
    ctx.lineTo(-hostile.radius * 0.5, 0);
    ctx.lineTo(-hostile.radius, hostile.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hostile.kind === 'splitter') {
    ctx.rotate(time * 0.8);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const px = Math.cos(a) * hostile.radius;
      const py = Math.sin(a) * hostile.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, hostile.radius * 0.42, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
  } else {
    // Brute: a heavy, cracked rock.
    ctx.rotate(Math.sin(time * 0.5 + hostile.wobble) * 0.15);
    ctx.beginPath();
    ctx.moveTo(-hostile.radius, -hostile.radius * 0.7);
    ctx.lineTo(hostile.radius * 0.8, -hostile.radius);
    ctx.lineTo(hostile.radius, hostile.radius * 0.6);
    ctx.lineTo(-hostile.radius * 0.6, hostile.radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-hostile.radius * 0.4, -hostile.radius * 0.5);
    ctx.lineTo(0, 0);
    ctx.lineTo(hostile.radius * 0.5, hostile.radius * 0.4);
    ctx.stroke();
  }
  // Health pips for anything tougher than one hit.
  if (hostile.maxHp > 1) {
    ctx.restore();
    ctx.save();
    ctx.translate(hostile.x, hostile.y - hostile.radius - 10);
    const w = 30;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-w / 2, -3, w, 5);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(-w / 2, -3, (w * hostile.hp) / hostile.maxHp, 5);
    ctx.restore();
    return;
  }
  ctx.restore();
}

function drawGift(ctx, gift, time) {
  const def = GIFTS[gift.kind];
  const bob = Math.sin(time * 3 + gift.bob) * 3;
  ctx.save();
  ctx.translate(gift.x, gift.y + bob);
  ctx.globalAlpha = gift.life < 2 ? 0.4 + 0.6 * Math.abs(Math.sin(time * 6)) : 1;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, TAU);
  ctx.fillStyle = 'rgba(20,16,32,0.85)';
  ctx.fill();
  ctx.strokeStyle = def.colour;
  ctx.lineWidth = 2;
  ctx.shadowColor = def.colour;
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.fillStyle = def.colour;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.glyph, 0, 1);
  ctx.restore();
}

function drawLantern(ctx, arena, time) {
  const cx = STAGE.centreX;
  const cy = STAGE.centreY;
  const pulse = 1 + Math.sin(time * 2.2) * 0.05;
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, LANTERN.glowRadius * pulse);
  const warmth = arena.flames > 0 ? '255,176,66' : '90,80,120';
  glow.addColorStop(0, `rgba(${warmth},0.55)`);
  glow.addColorStop(0.55, `rgba(${warmth},0.16)`);
  glow.addColorStop(1, `rgba(${warmth},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(cx - LANTERN.glowRadius * 1.1, cy - LANTERN.glowRadius * 1.1, LANTERN.glowRadius * 2.2, LANTERN.glowRadius * 2.2);
  // Post and cage.
  ctx.strokeStyle = '#6b5636';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + LANTERN.radius);
  ctx.lineTo(cx, cy + LANTERN.radius + 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + LANTERN.radius + 26);
  ctx.lineTo(cx + 16, cy + LANTERN.radius + 26);
  ctx.stroke();
  // Glass body.
  ctx.beginPath();
  ctx.ellipse(cx, cy, LANTERN.radius * 0.78, LANTERN.radius, 0, 0, TAU);
  const glass = ctx.createRadialGradient(cx - 10, cy - 14, 4, cx, cy, LANTERN.radius);
  glass.addColorStop(0, 'rgba(255,240,200,0.95)');
  glass.addColorStop(0.6, 'rgba(255,190,90,0.55)');
  glass.addColorStop(1, 'rgba(120,70,20,0.55)');
  ctx.fillStyle = arena.flames > 0 ? glass : 'rgba(70,64,90,0.7)';
  ctx.fill();
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Cap and ring.
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy - LANTERN.radius + 6);
  ctx.lineTo(cx + 26, cy - LANTERN.radius + 6);
  ctx.lineTo(cx + 18, cy - LANTERN.radius - 8);
  ctx.lineTo(cx - 18, cy - LANTERN.radius - 8);
  ctx.closePath();
  ctx.fillStyle = '#4a3520';
  ctx.fill();
  // The flame inside.
  if (arena.flames > 0) {
    drawFlame(ctx, cx, cy + 4, 1.5, true, Math.sin(time * 7));
  }
}

function drawHud(ctx, arena, view) {
  const time = view.time;
  ctx.textBaseline = 'alphabetic';
  // Score, top centre.
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ff8c1a';
  ctx.shadowBlur = 10;
  ctx.fillText(String(arena.score).padStart(6, '0'), STAGE.width / 2, 42);
  ctx.shadowBlur = 0;
  // Flames, top left.
  for (let i = 0; i < LANTERN.flamesAtStart; i++) {
    drawFlame(ctx, 34 + i * 30, 34, 1, i < arena.flames, Math.sin(time * 6 + i * 2));
  }
  // Wave, top right.
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cfc6f2';
  ctx.fillText(`WAVE ${arena.wave}`, STAGE.width - 28, 40);
  // Combo meter, under the score, only while a chain is live.
  if (arena.chain > 1 && arena.chainLeft > 0) {
    const mult = Math.min(5, arena.chain);
    const frac = arena.chainLeft / 2.0;
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = mult >= 5 ? '#ffd166' : '#ffb347';
    ctx.fillText(`COMBO x${mult}  ·  ${arena.chain} CHAIN`, STAGE.width / 2, 72);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(STAGE.width / 2 - 90, 82, 180, 6);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(STAGE.width / 2 - 90, 82, 180 * frac, 6);
  }
  // Active gifts, bottom left.
  let gy = STAGE.height - 26;
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px system-ui, sans-serif';
  for (const kind of Object.keys(arena.giftTimers)) {
    const left = arena.giftTimers[kind];
    if (left > 0) {
      ctx.fillStyle = GIFTS[kind].colour;
      ctx.fillText(`${GIFTS[kind].label} ${Math.ceil(left)}s`, 24, gy);
      gy -= 22;
    }
  }
  if (arena.giftTimers.shield > 0) {
    // Shield ring around the keeper is drawn with the keeper; the timer
    // line above already covers it.
  }
  // Centre announcements.
  if (arena.waveNoteLeft > 0) {
    ctx.globalAlpha = Math.min(1, arena.waveNoteLeft);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.shadowColor = '#ff8c1a';
    ctx.shadowBlur = 16;
    ctx.fillText(arena.waveNote, STAGE.width / 2, 150);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  if (arena.giftNoteLeft > 0 && arena.lastGift) {
    ctx.globalAlpha = Math.min(1, arena.giftNoteLeft);
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = GIFTS[arena.lastGift].colour;
    ctx.fillText(GIFTS[arena.lastGift].label, STAGE.width / 2, 186);
    ctx.globalAlpha = 1;
  }
  // Mute state, bottom right.
  ctx.textAlign = 'right';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(207,198,242,0.75)';
  ctx.fillText(view.muted ? 'M — SOUND OFF' : 'M — SOUND ON', STAGE.width - 24, STAGE.height - 22);
}

function overlay(ctx, lines, accent) {
  ctx.fillStyle = 'rgba(8,6,18,0.62)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  let y = 210;
  ctx.textAlign = 'center';
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.colour || '#f4efe2';
    ctx.shadowColor = accent || 'transparent';
    ctx.shadowBlur = line.glow ? 18 : 0;
    ctx.fillText(line.text, STAGE.width / 2, y);
    ctx.shadowBlur = 0;
    y += line.step;
  }
}

export function paint(ctx, arena, view) {
  const time = view.time;
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  sky.addColorStop(0, '#0d0a24');
  sky.addColorStop(0.55, '#171233');
  sky.addColorStop(1, '#241a3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 110; i++) {
    const sx = hash01(i * 2 + 1) * STAGE.width;
    const sy = hash01(i * 2 + 2) * STAGE.height;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Distant hills.
  ctx.fillStyle = '#120e26';
  ctx.beginPath();
  ctx.moveTo(0, STAGE.height);
  for (let x = 0; x <= STAGE.width; x += 64) {
    ctx.lineTo(x, STAGE.height - 60 - Math.sin(x * 0.006 + 2) * 34);
  }
  ctx.lineTo(STAGE.width, STAGE.height);
  ctx.closePath();
  ctx.fill();

  drawLantern(ctx, arena, time);

  for (const gift of arena.gifts) drawGift(ctx, gift, time);
  for (const hostile of arena.hostiles) drawHostile(ctx, hostile, time);

  // Bolts.
  for (const bolt of arena.bolts) {
    ctx.save();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ffcf5c';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(bolt.x - bolt.vx * 0.016, bolt.y - bolt.vy * 0.016);
    ctx.lineTo(bolt.x, bolt.y);
    ctx.stroke();
    ctx.restore();
  }

  // The keeper, with a shield ring while the gift holds.
  if (arena.giftTimers.shield > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(157,255,138,0.8)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#9dff8a';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(arena.keeper.x, arena.keeper.y, KEEPER_RADIUS_RING, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  drawMoth(ctx, arena.keeper, time);

  // Sparks.
  for (const spark of arena.sparks) {
    ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
    ctx.fillStyle = spark.colour;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score text.
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  for (const p of arena.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  // Aim reticle while playing.
  if (arena.screen === 'play' && view.pointer && !arena.paused) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,233,168,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(view.pointer.x, view.pointer.y, 11, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(view.pointer.x - 16, view.pointer.y);
    ctx.lineTo(view.pointer.x - 6, view.pointer.y);
    ctx.moveTo(view.pointer.x + 6, view.pointer.y);
    ctx.lineTo(view.pointer.x + 16, view.pointer.y);
    ctx.moveTo(view.pointer.x, view.pointer.y - 16);
    ctx.lineTo(view.pointer.x, view.pointer.y - 6);
    ctx.moveTo(view.pointer.x, view.pointer.y + 6);
    ctx.lineTo(view.pointer.x, view.pointer.y + 16);
    ctx.stroke();
    ctx.restore();
  }

  if (arena.screen !== 'title') drawHud(ctx, arena, view);

  if (arena.screen === 'title') {
    overlay(ctx, [
      { text: 'EMBER MOTH', font: 'bold 84px system-ui, sans-serif', step: 96, glow: true },
      { text: 'Guardian of the Last Lantern', font: 'italic 30px system-ui, sans-serif', colour: '#ffd166', step: 52 },
      { text: 'The gloom is coming for the lantern. You are the only light left.', font: '20px system-ui, sans-serif', colour: '#cfc6f2', step: 44 },
      { text: 'WASD / arrows — fly      Mouse — aim      Click / Space — shoot', font: '19px system-ui, sans-serif', colour: '#e8e2f5', step: 40 },
      { text: 'R — restart      P — pause      M — mute', font: '19px system-ui, sans-serif', colour: '#e8e2f5', step: 58 },
      { text: 'CLICK OR PRESS ENTER TO PLAY', font: 'bold 24px system-ui, sans-serif', colour: '#ffe9a8', step: 40, glow: true },
    ], '#ff8c1a');
    if (view.best > 0) {
      ctx.textAlign = 'center';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillStyle = '#cfc6f2';
      ctx.fillText(`Best score: ${view.best}`, STAGE.width / 2, 640);
    }
  }

  if (arena.screen === 'over') {
    overlay(ctx, [
      { text: 'THE LIGHT GOES OUT', font: 'bold 62px system-ui, sans-serif', step: 84, glow: true },
      { text: `Final score  ${arena.score}`, font: 'bold 30px system-ui, sans-serif', colour: '#ffe9a8', step: 52 },
      { text: `Gloom banished  ${arena.kills}      Best chain  x${Math.min(5, Math.max(1, arena.bestChain))}`, font: '22px system-ui, sans-serif', colour: '#cfc6f2', step: 44 },
      { text: `Best score  ${view.best}`, font: '22px system-ui, sans-serif', colour: '#cfc6f2', step: 62 },
      { text: 'PRESS R TO FLY AGAIN', font: 'bold 24px system-ui, sans-serif', colour: '#ffe9a8', step: 40, glow: true },
    ], '#ff6b6b');
  }

  if (arena.paused && arena.screen === 'play') {
    overlay(ctx, [
      { text: 'PAUSED', font: 'bold 56px system-ui, sans-serif', step: 70, glow: true },
      { text: 'Press P to keep flying', font: '22px system-ui, sans-serif', colour: '#cfc6f2', step: 40 },
    ], '#7fd4ff');
  }
}

// The shield ring radius is a module-level constant so the keeper drawing
// and the ring agree; it is defined after `paint` only to keep the drawing
// helpers together above.
const KEEPER_RADIUS_RING = 30;
