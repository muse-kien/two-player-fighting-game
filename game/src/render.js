// Ember Clash — everything the eye sees.
// One job: draw the stage, the two fighters, the HUD and every screen on
// one canvas. All art is code: gradients, shapes and a little parallax, so
// the game ships no image files at all.

import { FIGHTER, MATCH, STAGE } from './config.js';

const W = STAGE.width;
const H = STAGE.height;
const GROUND = STAGE.groundY;

export function drawStage(ctx, time, shakeX, shakeY) {
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.55, '#5b2350');
  sky.addColorStop(1, '#c65a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, GROUND + 20);

  // Low sun and drifting clouds.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(1040, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,179,71,0.25)';
  ctx.beginPath();
  ctx.arc(1040, 150, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 0.12) % (W + 240)) - 120;
    ctx.beginPath();
    ctx.ellipse(cx, 90 + i * 36, 90, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far mountains, slow parallax.
  ctx.fillStyle = '#3a2050';
  ctx.beginPath();
  ctx.moveTo(-20, GROUND);
  for (let x = -20; x <= W + 20; x += 80) {
    const px = x - (time * 0.05) % 80;
    ctx.lineTo(px, GROUND - 150 - ((x * 37) % 90));
  }
  ctx.lineTo(W + 20, GROUND);
  ctx.closePath();
  ctx.fill();

  // Near rooftops and banners, faster parallax.
  ctx.fillStyle = '#241533';
  for (let i = 0; i < 7; i++) {
    const bx = i * 200 - (time * 0.15) % 200;
    ctx.fillRect(bx, GROUND - 120, 130, 120);
    ctx.beginPath();
    ctx.moveTo(bx, GROUND - 120);
    ctx.lineTo(bx + 65, GROUND - 168);
    ctx.lineTo(bx + 130, GROUND - 120);
    ctx.closePath();
    ctx.fill();
  }
  // Hanging banners.
  for (let i = 0; i < 5; i++) {
    const bx = 120 + i * 260;
    ctx.fillStyle = i % 2 ? '#ff5a2a' : '#2ec4e6';
    ctx.fillRect(bx, GROUND - 190, 46, 110);
    ctx.beginPath();
    ctx.moveTo(bx, GROUND - 80);
    ctx.lineTo(bx + 23, GROUND - 58);
    ctx.lineTo(bx + 46, GROUND - 80);
    ctx.closePath();
    ctx.fill();
  }

  // Stone floor.
  const floor = ctx.createLinearGradient(0, GROUND, 0, H);
  floor.addColorStop(0, '#4a3b52');
  floor.addColorStop(1, '#241a2e');
  ctx.fillStyle = floor;
  ctx.fillRect(-20, GROUND, W + 40, H - GROUND);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 160 - 40, GROUND);
    ctx.lineTo(i * 160 - 120, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-20, GROUND + 34);
  ctx.lineTo(W + 20, GROUND + 34);
  ctx.stroke();

  // Torches at the stage edges, flickering.
  for (const tx of [90, W - 90]) {
    const flick = Math.sin(time * 0.3 + tx) * 4;
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(tx - 4, GROUND - 70, 8, 70);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(tx, GROUND - 82 + flick, 12, 20 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a2a';
    ctx.beginPath();
    ctx.ellipse(tx, GROUND - 78 + flick, 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// A fighter drawn from its state: idle sway, walk cycle, crouch, jump,
// attack poses, guard, hit recoil and lying flat on a KO. Kira fights with
// a blade, Bram with heavy fists; their palettes never overlap.
export function drawFighter(ctx, f, time) {
  const d = f.def;
  const dir = f.facing;
  const h = f.heightNow();
  const top = f.y - h;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 2 : 0;
  const cx = f.x;
  const cy = top + bob;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, f.y - cy + 6, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat on the floor, stars circling the head.
    ctx.translate(0, f.y - cy);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 56, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs sticking out to the right.
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(48, -14);
    ctx.lineTo(76, -22);
    ctx.moveTo(48, -6);
    ctx.lineTo(74, -2);
    ctx.stroke();
    // Body, flat on the ground in the fighter's own colour.
    ctx.fillStyle = d.primary;
    ctx.beginPath();
    ctx.roundRect(-62, -26, 112, 26, 12);
    ctx.fill();
    ctx.fillStyle = d.secondary;
    ctx.fillRect(-62, -26, 112, 7);
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(-6, -13, 7, 0, Math.PI * 2);
    ctx.fill();
    // Head at the left end.
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(-64, -26, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-80, -42, 32, 6);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(-56, -30, 5, 4);
    // Dizzy stars.
    ctx.fillStyle = d.accent;
    for (let i = 0; i < 3; i++) {
      const a = time * 0.06 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(-64 + Math.cos(a) * 28, -44 + Math.sin(a) * 9, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const crouch = f.crouching || f.state === 'crouch';
  const legSpread = f.state === 'walk' ? Math.sin(f.walkFrame * 0.35) * 14 : 6;
  const torsoH = crouch ? 52 : 72;
  const hipY = torsoH + (crouch ? 26 : 0);
  const headY = crouch ? 8 : -6;

  // Legs.
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-10 - legSpread, h - 6);
  ctx.moveTo(0, hipY);
  ctx.lineTo(12 + legSpread, h - 6);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = d.primary;
  ctx.beginPath();
  ctx.roundRect(-20, 6, 40, torsoH, 10);
  ctx.fill();
  ctx.fillStyle = d.secondary;
  ctx.fillRect(-20, 6, 40, 8);

  // Belt and emblem.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-20, torsoH - 2, 40, 8);
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  ctx.arc(0, torsoH / 2 + 4, 7, 0, Math.PI * 2);
  ctx.fill();

  // Head with headband / mohawk.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(6, headY - 14, 15, 0, Math.PI * 2);
  ctx.fill();
  if (d.stance === 'blade') {
    ctx.fillStyle = d.accent;
    ctx.fillRect(-10, headY - 30, 32, 6);
    ctx.fillRect(28, headY - 30, 6, 16);
  } else {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 26);
    ctx.lineTo(20, headY - 26);
    ctx.lineTo(6, headY - 42);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(14, headY - 18, 5, 4);

  // Arms depend on the pose.
  ctx.strokeStyle = d.primary;
  ctx.lineWidth = 11;
  const guard = f.blocking || f.state === 'block';
  const hit = f.state === 'hit';
  if (f.state === 'attack' && f.move) {
    drawAttackArms(ctx, f, d, hipY);
  } else if (guard) {
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(26, 8);
    ctx.moveTo(6, 26);
    ctx.lineTo(28, 30);
    ctx.stroke();
    ctx.fillStyle = d.secondary;
    ctx.beginPath();
    ctx.arc(28, 8, 9, 0, Math.PI * 2);
    ctx.arc(30, 30, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (hit) {
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(-26, 2);
    ctx.moveTo(6, 26);
    ctx.lineTo(-22, 34);
    ctx.stroke();
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkFrame * 0.35) * 10 : Math.sin(time * 0.08) * 3;
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(14 + swing, 44);
    ctx.moveTo(6, 26);
    ctx.lineTo(24 - swing, 46);
    ctx.stroke();
    if (d.stance === 'blade') {
      // Sheathed blade on the back.
      ctx.strokeStyle = '#cfd6e4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, 10);
      ctx.lineTo(-30, -26);
      ctx.stroke();
    } else {
      ctx.fillStyle = d.secondary;
      ctx.beginPath();
      ctx.arc(14 + swing, 46, 9, 0, Math.PI * 2);
      ctx.arc(24 - swing, 48, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAttackArms(ctx, f, d, hipY) {
  const m = f.move;
  const progress = Math.min(1, f.moveFrame / Math.max(1, m.startup));
  const extend = m.name === 'heavy' ? 62 + progress * 10 : 44 + progress * 8;
  ctx.strokeStyle = d.primary;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  if (m.name === 'jumpKick') {
    // Leg out, body tucked.
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(extend, hipY + 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(-14, hipY + 22);
    ctx.stroke();
    ctx.strokeStyle = d.primary;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(-24, 40);
    ctx.stroke();
    return;
  }
  if (d.stance === 'blade') {
    // A slashing blade.
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(extend - 18, 18);
    ctx.stroke();
    ctx.strokeStyle = '#eef2ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(extend - 20, 16);
    ctx.lineTo(extend + 26, 4);
    ctx.stroke();
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(extend + 26, 4);
    ctx.lineTo(extend + 44, -8);
    ctx.stroke();
  } else {
    // A heavy haymaker fist.
    ctx.beginPath();
    ctx.moveTo(-6, 22);
    ctx.lineTo(extend - 8, 22);
    ctx.stroke();
    ctx.fillStyle = d.secondary;
    ctx.beginPath();
    ctx.arc(extend, 22, m.name === 'heavy' ? 16 : 11, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rear arm tucked.
  ctx.strokeStyle = d.primary;
  ctx.beginPath();
  ctx.moveTo(6, 26);
  ctx.lineTo(-8, 46);
  ctx.stroke();
}

export function drawFireball(ctx, ball, time) {
  ctx.save();
  ctx.translate(ball.x, ball.y);
  const pulse = 1 + Math.sin(time * 0.4) * 0.12;
  ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  g.addColorStop(0, '#fff7ae');
  g.addColorStop(0.45, '#ff9a2a');
  g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(-ball.vx * 1.4, 0, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    const a = s.life / 14;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.big ? 5 : 3;
    const r = (14 - s.life) * (s.big ? 5 : 3.5);
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 + s.life * 0.2;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(ang) * r * 0.4, s.y + Math.sin(ang) * r * 0.4);
      ctx.lineTo(s.x + Math.cos(ang) * r, s.y + Math.sin(ang) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5 * a + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  const inner = Math.max(0, (w - 6) * frac);
  const bx = flip ? x + w - 3 - inner : x + 3;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe08a');
  ctx.fillStyle = frac > 0.25 ? grad : '#ff3b30';
  ctx.beginPath();
  ctx.roundRect(bx, y + 3, inner, h - 6, 4);
  ctx.fill();
}

export function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.save();
  // Names and health.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.name, 40, 34);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, W - 40, 34);
  healthBar(ctx, 40, 44, 480, 22, p1.health / 100, '#ff5a2a', false);
  healthBar(ctx, W - 520, 44, 480, 22, p2.health / 100, '#2ec4e6', true);

  // Round timer.
  ctx.fillStyle = '#1b1035';
  ctx.beginPath();
  ctx.arc(W / 2, 56, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timeLeft)), W / 2, 65);

  // Round pips.
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(120 + i * 26, 86, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(W - 120 - i * 26, 86, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Meter bars.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('METER — R / Slash = fireball (30)', 40, H - 44);
  ctx.textAlign = 'right';
  ctx.fillText('METER — R / Slash = fireball (30)', W - 40, H - 44);
  healthBar(ctx, 40, H - 36, 220, 10, p1.meter / 100, '#ffd23f', false);
  healthBar(ctx, W - 260, H - 36, 220, 10, p2.meter / 100, '#ffd23f', true);
  ctx.restore();
}

export function banner(ctx, big, small, color = '#ffd23f') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 250, W, 120);
  ctx.fillStyle = color;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(big, W / 2, 320);
  if (small) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(small, W / 2, 356);
  }
  ctx.restore();
}

export function drawTitle(ctx, time, selected) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('EMBER CLASH', W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('A two-player fighting game — best of 3 rounds', W / 2, 232);

  const modes = [
    { key: '1', label: 'SOLO — fight the CPU (P1 vs Bram)' },
    { key: '2', label: 'VERSUS — two players, one keyboard' },
  ];
  modes.forEach((m, i) => {
    const y = 320 + i * 56;
    const active = selected === i;
    ctx.fillStyle = active ? 'rgba(255,210,63,0.25)' : 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 320, y - 34, 640, 46, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#ffd23f' : '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`${m.key}  ${m.label}`, W / 2, y);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press 1 or 2 to start — 1 solo vs CPU, 2 two-player versus', W / 2, 470);

  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('P1 — KIRA (ember blade)', 320, 530);
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('P2 — BRAM (storm fist)', 960, 530);
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('A/D move · W jump · S crouch/block · F light · G heavy · R fireball', 320, 560);
  ctx.fillText('←/→ move · ↑ jump · ↓ crouch/block · K light · L heavy · / fireball', 960, 560);
  ctx.fillText('Hold away from your opponent to block · M mute · P pause', W / 2, 610);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Original game — no assets, no network. Every pixel is drawn, every sound synthesized.', W / 2, 660);
  ctx.restore();
}
