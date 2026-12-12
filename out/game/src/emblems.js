// The card emblems: one ink motif per family of effect, so a hand can be read by shape before it is
// read by word. Each is drawn in the card's ink on its art window, with a pale inner light.

import { alpha } from './draw.js';

/** Draw `emblem` centred at x,y, `size` across, in `color`. */
export function drawEmblem(ctx, emblem, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.6, size * 0.05);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size / 2;
  const light = '#fff4dc';

  const flame = (scale = 1, dx = 0, dy = 0, inner = true) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.55, -s * 0.55, s * 0.95, s * 0.1, s * 0.4, s * 0.72);
    ctx.quadraticCurveTo(0, s, -s * 0.42, s * 0.7);
    ctx.bezierCurveTo(-s * 0.95, s * 0.05, -s * 0.5, -s * 0.5, 0, -s);
    ctx.fill();
    if (inner) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.25);
      ctx.quadraticCurveTo(s * 0.35, s * 0.2, s * 0.1, s * 0.6);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.35, 0, -s * 0.25);
      ctx.fill();
    }
    ctx.restore();
  };

  if (emblem === 'lash') {
    // A whip of fire: a long streak curling into a flame head.
    ctx.beginPath();
    ctx.moveTo(-s * 0.9, s * 0.85);
    ctx.bezierCurveTo(-s * 0.2, s * 0.2, s * 0.2, -s * 0.1, s * 0.75, -s * 0.35);
    ctx.lineWidth = Math.max(2.4, size * 0.11);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, size * 0.03);
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.7);
    ctx.bezierCurveTo(0, s * 0.05, s * 0.3, -s * 0.15, s * 0.62, -s * 0.3);
    ctx.stroke();
    ctx.globalAlpha = 1;
    flame(0.55, s * 0.72, -s * 0.52);
  } else if (emblem === 'twinflame') {
    flame(0.62, -s * 0.34, s * 0.12);
    flame(0.62, s * 0.34, -s * 0.42);
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(0, s * 0.55, s * 0.7, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (emblem === 'arc') {
    for (let i = 0; i < 3; i += 1) {
      const r = s * (0.9 - i * 0.22);
      ctx.globalAlpha = 1 - i * 0.22;
      ctx.beginPath();
      ctx.arc(0, s * 0.35, r, Math.PI * 1.12, Math.PI * 1.88);
      ctx.lineWidth = Math.max(1.8, size * 0.06 - i);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(-s * 0.32, s * 0.5);
    ctx.lineTo(0, s * 0.18);
    ctx.lineTo(s * 0.32, s * 0.5);
    ctx.stroke();
  } else if (emblem === 'brand') {
    ctx.save();
    ctx.rotate(Math.PI * 0.25);
    ctx.globalAlpha = 0.85;
    ctx.strokeRect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
    ctx.restore();
    flame(0.74, 0, s * 0.06);
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9);
      ctx.lineTo(Math.cos(a) * s * 1.05, Math.sin(a) * s * 1.05);
      ctx.stroke();
    }
  } else if (emblem === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.82, -s * 0.58);
    ctx.lineTo(s * 0.72, s * 0.34);
    ctx.quadraticCurveTo(0, s * 1.02, -s * 0.72, s * 0.34);
    ctx.lineTo(-s * 0.82, -s * 0.58);
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, -s * 0.05);
    ctx.lineTo(0, s * 0.28);
    ctx.lineTo(s * 0.3, -s * 0.05);
    ctx.stroke();
  } else if (emblem === 'shard') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.55, -s * 0.2);
    ctx.lineTo(s * 0.28, s * 0.95);
    ctx.lineTo(-s * 0.2, s * 0.35);
    ctx.lineTo(-s * 0.62, -s * 0.15);
    ctx.closePath();
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = Math.max(1.8, size * 0.06);
    ctx.stroke();
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(-s * 0.05, s * 0.6);
    ctx.moveTo(-s * 0.62, -s * 0.15);
    ctx.lineTo(s * 0.5, -s * 0.1);
    ctx.stroke();
  } else if (emblem === 'wave') {
    for (let i = 0; i < 3; i += 1) {
      ctx.globalAlpha = 1 - i * 0.25;
      ctx.beginPath();
      ctx.moveTo(-s, -s * 0.5 + i * s * 0.55);
      ctx.quadraticCurveTo(-s * 0.35, -s * 0.95 + i * s * 0.55, 0, -s * 0.5 + i * s * 0.55);
      ctx.quadraticCurveTo(s * 0.4, -s * 0.1 + i * s * 0.55, s, -s * 0.55 + i * s * 0.55);
      ctx.lineWidth = Math.max(2, size * 0.07);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(s * 0.55, -s * 0.65, s * 0.1, 0, Math.PI * 2);
    ctx.arc(-s * 0.2, -s * 0.78, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (emblem === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s);
    ctx.quadraticCurveTo(s * 0.15, s * 0.15, s * 0.45, -s);
    ctx.lineWidth = Math.max(2, size * 0.065);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const t = 0.18 + i * 0.24;
      const px = -s * 0.55 + t * s;
      const py = s - t * s * 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + s * 0.3, py - s * 0.12);
      ctx.lineTo(px + s * 0.05, py + s * 0.1);
      ctx.closePath();
      ctx.globalAlpha = 0.75;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (emblem === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.78, Math.PI * 0.32, Math.PI * 1.78);
    ctx.lineWidth = Math.max(2.2, size * 0.08);
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(s * 0.22, 0, s * 0.66, Math.PI * 0.32, Math.PI * 1.78);
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    [[0.42, -0.62, 0.07], [0.62, -0.18, 0.05], [0.3, 0.6, 0.045]].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx * s, sy * s, sr * size, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (emblem === 'bell') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.5, s * 0.66, s * 0.45);
    ctx.quadraticCurveTo(s * 0.8, s * 0.6, s * 0.86, s * 0.62);
    ctx.lineTo(-s * 0.86, s * 0.62);
    ctx.quadraticCurveTo(-s * 0.8, s * 0.6, -s * 0.66, s * 0.45);
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.5, 0, -s * 0.85);
    ctx.closePath();
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, s * 0.78, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(s * (0.95 + i * 0.14), -s * 0.2, s * 0.28, -0.9, 0.9);
      ctx.stroke();
    }
  } else if (emblem === 'eye') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.95, 0);
    ctx.quadraticCurveTo(0, -s * 0.72, s * 0.95, 0);
    ctx.quadraticCurveTo(0, s * 0.72, -s * 0.95, 0);
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI * 0.85 + (i / 4) * Math.PI * 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.55);
      ctx.lineTo(Math.cos(a) * s * 1.15, Math.sin(a) * s * 0.8);
      ctx.stroke();
    }
  } else if (emblem === 'chain') {
    ctx.lineWidth = Math.max(2, size * 0.075);
    [-0.42, 0.42].forEach((dx) => {
      ctx.beginPath();
      ctx.ellipse(dx * s, 0, s * 0.42, s * 0.62, Math.PI * 0.2, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.9, s * 0.2);
    ctx.lineTo(-s * 0.4, -s * 0.2);
    ctx.moveTo(s * 0.4, s * 0.2);
    ctx.lineTo(s * 0.9, -s * 0.2);
    ctx.stroke();
  } else if (emblem === 'rain') {
    for (let i = 0; i < 4; i += 1) {
      const dx = (-1.5 + i) * s * 0.42;
      const dy = -s * 0.3 + Math.abs(i - 1.5) * s * 0.16;
      ctx.globalAlpha = 0.5 + i * 0.12;
      flame(0.3, dx, dy + s * 0.45);
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.moveTo(dx, dy - s * 0.2);
      ctx.lineTo(dx, dy + s * 0.1);
      ctx.lineWidth = Math.max(1.2, size * 0.03);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(0, -s * 0.62, s * 0.42, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  } else if (emblem === 'beam') {
    ctx.beginPath();
    ctx.arc(-s * 0.55, s * 0.45, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI * 0.42 + i * 0.16;
      ctx.globalAlpha = 0.55 + i * 0.08;
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, s * 0.36);
      ctx.lineTo(Math.cos(a) * s * 1.35 - s * 0.45, Math.sin(a) * s * 1.35 + s * 0.36);
      ctx.lineWidth = Math.max(1.6, size * 0.055);
      ctx.stroke();
    }
  } else if (emblem === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.95);
    ctx.bezierCurveTo(s * 0.7, -s * 0.15, s * 0.62, s * 0.75, 0, s * 0.88);
    ctx.bezierCurveTo(-s * 0.62, s * 0.75, -s * 0.7, -s * 0.15, 0, -s * 0.95);
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = Math.max(1.8, size * 0.06);
    ctx.stroke();
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(-s * 0.18, s * 0.1, s * 0.12, s * 0.22, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (emblem === 'skull') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.18, s * 0.64, Math.PI * 0.06, Math.PI * 0.94, true);
    ctx.quadraticCurveTo(s * 0.4, s * 0.62, s * 0.24, s * 0.7);
    ctx.lineTo(-s * 0.24, s * 0.7);
    ctx.quadraticCurveTo(-s * 0.4, s * 0.62, -s * 0.44, s * 0.2);
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(-s * 0.24, -s * 0.14, s * 0.15, 0, Math.PI * 2);
    ctx.arc(s * 0.24, -s * 0.14, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.18 + i * s * 0.18, s * 0.5);
      ctx.lineTo(-s * 0.18 + i * s * 0.18, s * 0.7);
      ctx.stroke();
    }
  } else if (emblem === 'rod') {
    ctx.lineWidth = Math.max(2, size * 0.06);
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s);
    ctx.quadraticCurveTo(-s * 0.1, s * 0.1, 0, -s * 0.35);
    ctx.quadraticCurveTo(s * 0.1, s * 0.1, s * 0.5, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.55);
    ctx.quadraticCurveTo(0, -s * 0.85, s * 0.2, -s * 0.55);
    ctx.stroke();
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(0, -s * 0.1, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    flame(0.8);
  }
  ctx.restore();
}
