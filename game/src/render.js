// Everything drawn on the canvas: the sunset sea-bridge arena, the two fighters
// (procedural poses per stance), the HUD, and every screen. No images anywhere —
// every pixel is drawn from code, so the game needs no assets at all.
import { ARENA, GROUND_Y, MAX_HP, MAX_METER, VIEW } from './config.js';
import { PHASE } from './engine.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function wrapText(ctx, s, cx, y, maxWidth, lineHeight, size, color) {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  const lines = [''];
  for (const w of words) {
    const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w;
    if (ctx.measureText(trial).width > maxWidth && lines[lines.length - 1]) lines.push(w);
    else lines[lines.length - 1] = trial;
  }
  lines.forEach((line, i) => ctx.fillText(line, cx, y + i * lineHeight));
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 800, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function outlinedText(ctx, s, x, y, size, color, stroke = '#1a0b2e', align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---------------------------------------------------------------- arena

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, '#1c0b3d');
  g.addColorStop(0.42, '#6d1e5e');
  g.addColorStop(0.62, '#c94b3a');
  g.addColorStop(0.78, '#ff8a3c');
  g.addColorStop(1, '#ffc46b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Low sun with a halo.
  const sg = ctx.createRadialGradient(640, 330, 10, 640, 330, 220);
  sg.addColorStop(0, 'rgba(255, 236, 160, 0.95)');
  sg.addColorStop(0.35, 'rgba(255, 190, 90, 0.55)');
  sg.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(380, 70, 520, 520);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(640, 330, 62, 0, TAU);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 190, 160, 0.28)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 317 + t * 12) % 1500) - 110;
    const cy = 70 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, TAU);
    ctx.ellipse(cx + 60, cy + 8, 60, 12, 0, 0, TAU);
    ctx.fill();
  }
  // Far mountains.
  ctx.fillStyle = '#3a1650';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, 430 - 60 - 70 * Math.abs(Math.sin(x * 0.011 + 2)));
  ctx.lineTo(1280, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a0f3e';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= 1280; x += 64) ctx.lineTo(x, 470 - 40 - 46 * Math.abs(Math.sin(x * 0.017 + 5)));
  ctx.lineTo(1280, 500);
  ctx.lineTo(0, 500);
  ctx.closePath();
  ctx.fill();
  // The sea, with a glittering sun path and slow wave lines.
  const sea = ctx.createLinearGradient(0, 470, 0, 620);
  sea.addColorStop(0, '#ff9a4d');
  sea.addColorStop(0.25, '#b34a6e');
  sea.addColorStop(1, '#3d1a5e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 470, 1280, 150);
  ctx.fillStyle = 'rgba(255, 220, 140, 0.5)';
  for (let i = 0; i < 9; i += 1) {
    const w = 60 + i * 26;
    const y = 486 + i * 14;
    const wob = Math.sin(t * 1.4 + i * 1.7) * 14;
    ctx.fillRect(640 - w / 2 + wob, y, w, 3);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 4; r += 1) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const y = 500 + r * 28 + Math.sin(x * 0.02 + t * 1.2 + r * 2) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawBridge(ctx, t, rngSeed) {
  // Stone bridge deck and its front face.
  const top = ctx.createLinearGradient(0, GROUND_Y, 0, 720);
  top.addColorStop(0, '#8a7a68');
  top.addColorStop(0.12, '#6e5f52');
  top.addColorStop(1, '#3a2f28');
  ctx.fillStyle = top;
  ctx.fillRect(0, GROUND_Y, 1280, 154);
  ctx.fillStyle = '#a89a86';
  ctx.fillRect(0, GROUND_Y, 1280, 6);
  // Flagstones.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i += 1) {
    const x = i * 80 + (i % 2) * 40;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 6);
    ctx.lineTo(x - 14, 720);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 62);
  ctx.lineTo(1280, GROUND_Y + 62);
  ctx.moveTo(0, GROUND_Y + 112);
  ctx.lineTo(1280, GROUND_Y + 112);
  ctx.stroke();
  // Arena edge markers.
  ctx.fillStyle = 'rgba(255, 210, 63, 0.85)';
  ctx.fillRect(ARENA.left - 3, GROUND_Y, 6, 10);
  ctx.fillRect(ARENA.right - 3, GROUND_Y, 6, 10);
  // Braziers at both ends, flames flickering.
  for (const bx of [70, 1210]) {
    ctx.fillStyle = '#4a3423';
    ctx.fillRect(bx - 16, GROUND_Y - 42, 32, 42);
    ctx.fillStyle = '#2c1c12';
    ctx.fillRect(bx - 22, GROUND_Y - 48, 44, 10);
    const fl = Math.sin(t * 9 + bx) * 4;
    const fg = ctx.createRadialGradient(bx, GROUND_Y - 62, 2, bx, GROUND_Y - 62, 34);
    fg.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 140, 40, 0.7)');
    fg.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(bx + fl * 0.3, GROUND_Y - 66, 16 + fl * 0.4, 26 + fl, 0, 0, TAU);
    ctx.fill();
  }
  // Hanging banners on the front face.
  for (const [bx, color, glyph] of [[300, '#e8491d', '🔥'], [980, '#1d9fd8', '🌊']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(bx - 26, GROUND_Y + 8);
    ctx.lineTo(bx + 26, GROUND_Y + 8);
    ctx.lineTo(bx + 26, GROUND_Y + 96);
    ctx.lineTo(bx, GROUND_Y + 78);
    ctx.lineTo(bx - 26, GROUND_Y + 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(glyph, bx, GROUND_Y + 52);
  }
  void rngSeed;
}

// ---------------------------------------------------------------- fighters

function fighterPose(f, t) {
  // Returns joint offsets for the current stance. Local space: feet at (0,0),
  // facing +x, heights in px before the fighter's own scale.
  const bob = Math.sin(t * 3.2 + f.x * 0.01) * 3;
  const p = {
    hipY: -92 + bob * 0.4, lean: 0.06, headX: 8, headY: -158 + bob,
    hipX: 0, crouch: 0,
    frontLeg: { hip: [-6, -92], knee: [-16, -46], foot: [-22, 0] },
    backLeg: { hip: [6, -92], knee: [18, -46], foot: [24, 0] },
    frontArm: { sh: [6, -138], el: [26, -118], hand: [34, -96] },
    backArm: { sh: [-4, -138], el: [-14, -116], hand: [-6, -94] },
    aura: 0,
  };
  const s = f.state;
  if (s === 'walk') {
    const ph = t * 11;
    const sw = Math.sin(ph) * 22;
    p.frontLeg.foot = [-22 + sw, -Math.max(0, Math.cos(ph)) * 10];
    p.backLeg.foot = [24 - sw, -Math.max(0, -Math.cos(ph)) * 10];
    p.hipY = -90;
  } else if (s === 'jump') {
    p.frontLeg = { hip: [-6, -92], knee: [-26, -60], foot: [-14, -26] };
    p.backLeg = { hip: [6, -92], knee: [22, -58], foot: [30, -30] };
    p.frontArm.hand = [40, -130];
    p.hipY = -88;
  } else if (s === 'crouch') {
    p.hipY = -62; p.headY = -118; p.lean = 0.18;
    p.frontLeg = { hip: [-6, -62], knee: [-26, -34], foot: [-30, 0] };
    p.backLeg = { hip: [6, -62], knee: [26, -34], foot: [30, 0] };
    p.frontArm.hand = [30, -70];
    p.backArm.hand = [-2, -66];
  } else if (s === 'block') {
    p.frontArm = { sh: [6, -138], el: [22, -128], hand: [38, -140] };
    p.backArm = { sh: [-4, -138], el: [16, -126], hand: [34, -132] };
    p.lean = -0.08;
  } else if (s === 'jab') {
    p.frontArm = { sh: [6, -138], el: [34, -134], hand: [66, -132] };
    p.backArm.hand = [0, -100];
    p.lean = 0.16;
  } else if (s === 'heavy') {
    const wind = f.moveTime * 60 < 11;
    if (wind) {
      p.frontArm = { sh: [6, -138], el: [-8, -160], hand: [-18, -186] };
      p.lean = -0.14;
    } else {
      p.frontArm = { sh: [6, -138], el: [40, -140], hand: [76, -138] };
      p.backArm = { sh: [-4, -138], el: [30, -128], hand: [60, -128] };
      p.lean = 0.3;
    }
  } else if (s === 'kick') {
    p.frontLeg = { hip: [-6, -92], knee: [30, -96], foot: [78, -96] };
    p.backLeg = { hip: [6, -92], knee: [14, -46], foot: [10, 0] };
    p.lean = 0.22; p.hipY = -88;
    p.frontArm.hand = [10, -120];
    p.backArm.hand = [-18, -110];
  } else if (s === 'sweep') {
    p.hipY = -58; p.headY = -112; p.lean = 0.2;
    p.frontLeg = { hip: [-6, -58], knee: [26, -40], foot: [72, -8] };
    p.backLeg = { hip: [6, -58], knee: [24, -30], foot: [30, 0] };
    p.frontArm.hand = [26, -66];
  } else if (s === 'special') {
    p.frontArm = { sh: [6, -138], el: [36, -136], hand: [62, -134] };
    p.backArm = { sh: [-4, -138], el: [28, -128], hand: [52, -126] };
    p.lean = 0.2;
    p.aura = 1;
  } else if (s === 'hit') {
    p.lean = -0.3; p.headX = -6;
    p.frontArm.hand = [14, -120];
    p.backArm.hand = [-22, -116];
  } else if (s === 'win') {
    p.frontArm = { sh: [6, -138], el: [22, -168], hand: [30, -196] };
    p.backArm.hand = [6, -110];
    p.lean = -0.06;
  }
  return p;
}

function drawFighter(ctx, f, t) {
  const d = f.def;
  const scale = d.height / 178;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing * scale, scale);
  const p = fighterPose(f, t);
  // Elemental aura while a special is going off.
  if (f.state === 'special') {
    const ag = ctx.createRadialGradient(20, -110, 4, 20, -110, 90);
    ag.addColorStop(0, d.aura);
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(20, -110, 90, 0, TAU);
    ctx.fill();
  }
  // Shadow on the deck.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 8, 0, 0, TAU);
  ctx.fill();
  if (f.state === 'ko') {
    // Lying flat on the deck.
    ctx.fillStyle = d.cloth;
    rr(ctx, -78, -26, 130, 30, 12);
    ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(58, -12, 15, 0, TAU);
    ctx.fill();
    drawHair(ctx, d, 58, -12, -1);
    limb(ctx, -70, -12, -96, -2, 11, d.dark);
    limb(ctx, -70, -12, -96, -22, 11, d.dark);
    ctx.restore();
    return;
  }
  // Legs (back leg dark, front leg cloth).
  limb(ctx, p.backLeg.hip[0], p.backLeg.hip[1], p.backLeg.knee[0], p.backLeg.knee[1], 13, d.dark);
  limb(ctx, p.backLeg.knee[0], p.backLeg.knee[1], p.backLeg.foot[0], p.backLeg.foot[1], 11, d.dark);
  limb(ctx, p.frontLeg.hip[0], p.frontLeg.hip[1], p.frontLeg.knee[0], p.frontLeg.knee[1], 13, d.cloth);
  limb(ctx, p.frontLeg.knee[0], p.frontLeg.knee[1], p.frontLeg.foot[0], p.frontLeg.foot[1], 11, d.cloth);
  // Torso: a tapered gi top, leaning with the pose.
  ctx.save();
  ctx.translate(p.hipX, p.hipY);
  ctx.rotate(p.lean);
  ctx.fillStyle = d.main;
  ctx.beginPath();
  ctx.moveTo(-20, 4);
  ctx.lineTo(20, 4);
  ctx.lineTo(14, -46);
  ctx.lineTo(-14, -46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = d.dark;
  ctx.fillRect(-20, -8, 40, 6);
  // Chest emblem: flame for Ember, wave for Tide.
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  if (d.element === 'fire') {
    ctx.moveTo(0, -40);
    ctx.quadraticCurveTo(10, -28, 6, -18);
    ctx.quadraticCurveTo(2, -24, 0, -18);
    ctx.quadraticCurveTo(-4, -26, -6, -20);
    ctx.quadraticCurveTo(-8, -30, 0, -40);
  } else {
    ctx.arc(0, -28, 7, 0, TAU);
  }
  ctx.fill();
  ctx.restore();
  // Belt sash.
  ctx.fillStyle = d.accent;
  ctx.fillRect(p.hipX - 20, p.hipY - 6, 44, 8);
  // Arms: sleeves in cloth/main, skin fists.
  limb(ctx, p.backArm.sh[0], p.backArm.sh[1], p.backArm.el[0], p.backArm.el[1], 11, d.dark);
  limb(ctx, p.backArm.el[0], p.backArm.el[1], p.backArm.hand[0], p.backArm.hand[1], 10, d.skin);
  limb(ctx, p.frontArm.sh[0], p.frontArm.sh[1], p.frontArm.el[0], p.frontArm.el[1], 11, d.main);
  limb(ctx, p.frontArm.el[0], p.frontArm.el[1], p.frontArm.hand[0], p.frontArm.hand[1], 10, d.skin);
  // Head + hair + eye.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(p.headX, p.headY, 16, 0, TAU);
  ctx.fill();
  drawHair(ctx, d, p.headX, p.headY, 1);
  ctx.fillStyle = '#1a0b2e';
  ctx.beginPath();
  ctx.arc(p.headX + 7, p.headY - 2, 2.4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawHair(ctx, d, hx, hy, dir) {
  ctx.fillStyle = d.element === 'fire' ? d.light : d.light;
  ctx.beginPath();
  if (d.element === 'fire') {
    // Spiked ember hair sweeping back and up.
    ctx.moveTo(hx - 14, hy - 4);
    ctx.lineTo(hx - 20, hy - 26);
    ctx.lineTo(hx - 8, hy - 20);
    ctx.lineTo(hx - 6, hy - 34);
    ctx.lineTo(hx + 2, hy - 20);
    ctx.lineTo(hx + 10, hy - 30);
    ctx.lineTo(hx + 12, hy - 16);
    ctx.lineTo(hx + 16, hy - 6);
    ctx.lineTo(hx + 12, hy + 2);
    ctx.lineTo(hx - 8, hy + 2);
    ctx.closePath();
  } else {
    // A wave crest sweeping back.
    ctx.moveTo(hx - 16, hy - 2);
    ctx.quadraticCurveTo(hx - 26, hy - 26, hx - 8, hy - 22);
    ctx.quadraticCurveTo(hx - 2, hy - 34, hx + 10, hy - 24);
    ctx.quadraticCurveTo(hx + 18, hy - 14, hx + 14, hy - 2);
    ctx.quadraticCurveTo(hx, hy - 10, hx - 16, hy - 2);
    ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = d.main;
  ctx.beginPath();
  ctx.arc(hx - 4, hy - 12, 5, 0, TAU);
  ctx.fill();
}

// ---------------------------------------------------------------- HUD

function healthBar(ctx, x, y, w, frac, chipFrac, color, flip) {
  ctx.fillStyle = 'rgba(10, 8, 24, 0.8)';
  rr(ctx, x - 3, y - 3, w + 6, 26, 6);
  ctx.fill();
  const cx = flip ? x + w * (1 - chipFrac) : x;
  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(cx, y, w * chipFrac, 20);
  const fx = flip ? x + w * (1 - frac) : x;
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, color);
  g.addColorStop(1, '#ffd23f');
  ctx.fillStyle = g;
  ctx.fillRect(fx, y, w * frac, 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, 20, 4);
  ctx.stroke();
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  // Names.
  text(ctx, p1.def.name, 64, 34, 24, '#fff', 'left');
  text(ctx, p2.def.name, 1216, 34, 24, '#fff', 'right');
  // Health bars.
  healthBar(ctx, 60, 52, 480, p1.hp / MAX_HP, p1.hp / MAX_HP, p1.def.main, false);
  healthBar(ctx, 740, 52, 480, p2.hp / MAX_HP, p2.hp / MAX_HP, p2.def.main, true);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.rounds ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(84 + i * 26, 92, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = i < p2.rounds ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1196 - i * 26, 92, 8, 0, TAU);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(10, 8, 24, 0.85)';
  ctx.beginPath();
  ctx.arc(640, 62, 34, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, String(Math.ceil(match.timer)), 640, 63, 30, '#fff');
  text(ctx, `ROUND ${match.round}`, 640, 112, 15, 'rgba(255,255,255,0.85)');
  // Meter bars.
  meterBar(ctx, 60, 690, 300, p1.meter / MAX_METER, p1.def.main, 'P1 METER — H: ' + p1.def.specialName);
  meterBar(ctx, 920, 690, 300, p2.meter / MAX_METER, p2.def.main, 'P2 METER — /: ' + p2.def.specialName);
  // Combo counters.
  if (p1.combo >= 2) outlinedText(ctx, `${p1.combo} HITS!`, 200, 180, 30, '#ffd23f', '#7a1d05', 'left');
  if (p2.combo >= 2) outlinedText(ctx, `${p2.combo} HITS!`, 1080, 180, 30, '#ffd23f', '#7a1d05', 'right');
}

function meterBar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = 'rgba(10, 8, 24, 0.7)';
  rr(ctx, x, y, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, 8, 4);
    ctx.fill();
  }
  text(ctx, label, x, y - 12, 12, 'rgba(255,255,255,0.8)', 'left', 700);
}

// ---------------------------------------------------------------- screens

function drawBanner(ctx, match) {
  const t = match.phaseTime;
  if (match.phase === PHASE.INTRO) {
    const show = t < 1.2 ? match.banner : 'FIGHT!';
    const scale = 1 + Math.max(0, 0.3 - t) * 1.2;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    outlinedText(ctx, show, 0, 0, 84, '#ffd23f', '#4a0e04');
    ctx.restore();
    text(ctx, `${match.p1.def.name}  VS  ${match.p2.def.name}`, 640, 380, 26, '#fff');
  } else if (match.phase === PHASE.ROUND_END || match.phase === PHASE.MATCH_END) {
    const big = match.phase === PHASE.MATCH_END;
    outlinedText(ctx, match.banner, 640, big ? 250 : 280, big ? 96 : 88, big ? '#ffd23f' : '#ff5a3c', '#2a0505');
    text(ctx, match.announce, 640, big ? 330 : 350, 24, '#fff');
    if (big) {
      text(ctx, 'Press R for a rematch  ·  T for the title screen', 640, 400, 20, 'rgba(255,255,255,0.85)');
      text(ctx, 'or click REMATCH below', 640, 430, 16, 'rgba(255,255,255,0.7)');
      button(ctx, 540, 470, 200, 52, 'REMATCH');
    }
  }
}

function button(ctx, x, y, w, h, label) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#ff8a3c');
  g.addColorStop(1, '#e8491d');
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 22, '#fff');
}

export function drawTitle(ctx, match, t, selected) {
  drawArena(ctx, match, t);
  // Fighters posing on the bridge.
  const e = { ...match.p1, state: 'idle', x: 430, y: GROUND_Y, facing: 1, stateTime: 0, move: null, moveTime: 0 };
  const m = { ...match.p2, state: 'idle', x: 850, y: GROUND_Y, facing: -1, stateTime: 0, move: null, moveTime: 0 };
  drawFighter(ctx, e, t);
  drawFighter(ctx, m, t);
  ctx.fillStyle = 'rgba(10, 6, 26, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  outlinedText(ctx, 'EMBER & TIDE', 640, 150, 92, '#ffd23f', '#3d0a04');
  outlinedText(ctx, 'CLASH OF THE TWIN FLAMES', 640, 220, 30, '#fff', '#3d0a04');
  text(ctx, 'A two-player fighting game — one screen, two warriors, one bridge.', 640, 268, 20, 'rgba(255,255,255,0.9)');
  button(ctx, 490, 320, 300, 60, 'CHOOSE FIGHTERS');
  text(ctx, 'P1: A/D move · W jump · S crouch · F punch · G kick · H special', 640, 430, 18, '#fff');
  text(ctx, 'P2: ←/→ move · ↑ jump · ↓ crouch · , punch · . kick · / special', 640, 458, 18, '#fff');
  text(ctx, 'Hold away from your foe to block · Down + punch = heavy · Down + kick = sweep', 640, 486, 18, '#fff');
  text(ctx, 'Double-tap a direction to dash · First to win 2 rounds takes the match', 640, 514, 18, '#fff');
  text(ctx, 'M mute · H help · Click the buttons or press Enter', 640, 560, 16, 'rgba(255,255,255,0.75)');
  void selected;
}

export function drawSelect(ctx, match, t, sel) {
  drawArena(ctx, match, t);
  ctx.fillStyle = 'rgba(10, 6, 26, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  outlinedText(ctx, 'CHOOSE YOUR FIGHTER', 640, 90, 52, '#ffd23f', '#3d0a04');
  const cards = [
    { id: 'ember', x: 180, player: 'P1', key: 'A / D to change' },
    { id: 'tide', x: 700, player: 'P2', key: '← / → to change' },
  ];
  for (const card of cards) {
    const shown = card.player === 'P1' ? sel.p1 : sel.p2;
    const d = shown === 'ember' ? match.p1.def : match.p2.def;
    ctx.fillStyle = 'rgba(16, 10, 34, 0.85)';
    rr(ctx, card.x, 140, 400, 430, 16);
    ctx.fill();
    ctx.strokeStyle = d.main;
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, `${card.player}  ·  ${card.key}`, card.x + 200, 172, 20, d.accent, 'center', 900);
    const f = { def: d, x: card.x + 200, y: 400, facing: 1, state: 'idle', stateTime: 0, move: null, moveTime: 0 };
    drawFighter(ctx, f, t);
    text(ctx, d.name, card.x + 200, 448, 32, '#fff');
    text(ctx, d.title, card.x + 200, 478, 17, d.light);
    wrapText(ctx, d.blurb, card.x + 200, 502, 360, 18, 14, 'rgba(255,255,255,0.85)');
    text(ctx, `SPECIAL: ${d.specialName}`, card.x + 200, 552, 15, d.accent);
  }
  text(ctx, 'Same fighter on both sides is allowed — mirror matches welcome.', 640, 596, 15, 'rgba(255,255,255,0.8)');
  button(ctx, 490, 622, 300, 56, 'START THE FIGHT');
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8, 5, 20, 0.88)';
  ctx.fillRect(0, 0, 1280, 720);
  outlinedText(ctx, 'HOW TO PLAY', 640, 100, 56, '#ffd23f', '#3d0a04');
  const rows = [
    ['P1 — MOVE', 'A / D'],
    ['P1 — JUMP / CROUCH', 'W / S'],
    ['P1 — PUNCH / KICK / SPECIAL', 'F / G / H'],
    ['P1 — HEAVY / SWEEP', 'S + F / S + G'],
    ['P1 — DASH', 'double-tap A or D'],
    ['P2 — MOVE', '← / →'],
    ['P2 — JUMP / CROUCH', '↑ / ↓'],
    ['P2 — PUNCH / KICK / SPECIAL', ', / . / /'],
    ['P2 — HEAVY / SWEEP', '↓ + , / ↓ + .'],
    ['P2 — DASH', 'double-tap ← or →'],
    ['BLOCK', 'hold away from your foe'],
    ['SPECIAL', 'needs a full half of the meter bar'],
    ['ROUNDS', 'first to 2 round wins takes the match'],
  ];
  rows.forEach(([label, keys], i) => {
    const y = 160 + i * 36;
    text(ctx, label, 480, y, 19, '#fff', 'left');
    text(ctx, keys, 800, y, 19, '#ffd23f', 'left');
  });
  text(ctx, 'Press H or click anywhere to close', 640, 650, 18, 'rgba(255,255,255,0.8)');
}

// ---------------------------------------------------------------- main draw

export function drawArena(ctx, match, t) {
  drawSky(ctx, t);
  drawBridge(ctx, t, match.seed);
  // Floating embers and sea spray.
  for (const s of match.sparks) {
    ctx.fillStyle = 'rgba(255, 190, 90, 0.8)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.s, 0, TAU);
    ctx.fill();
  }
}

export function drawGame(ctx, match, t) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawArena(ctx, match, t);
  drawFighter(ctx, match.p2, t);
  drawFighter(ctx, match.p1, t);
  // Special burst in front of the attacker.
  for (const f of [match.p1, match.p2]) {
    if (f.state === 'special' && f.moveTime * 60 > 14) {
      const d = f.def;
      const bx = f.x + f.facing * 120;
      const g = ctx.createRadialGradient(bx, f.y - 110, 4, bx, f.y - 110, 80);
      g.addColorStop(0, d.accent);
      g.addColorStop(0.5, d.aura);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, f.y - 110, 80, 0, TAU);
      ctx.fill();
    }
  }
  // Particles and floating damage numbers.
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const ft of match.texts) {
    ctx.globalAlpha = Math.min(1, ft.life / 0.4);
    outlinedText(ctx, ft.text, ft.x, ft.y, 26, ft.color, '#2a0505');
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHud(ctx, match);
  drawBanner(ctx, match);
}
