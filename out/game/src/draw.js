// Canvas primitives: rounded panels, gradients, glow, wrapped text and the easing the animations
// run on. Nothing here knows about cards, enemies or the run; it only paints.

import { PALETTE, FONT } from './config.js';

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const lerp = (from, to, t) => from + (to - from) * t;
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** '#rrggbb' plus an alpha, as a css colour. */
export function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** A rounded rectangle as a path, ready to fill or stroke. */
export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRound(ctx, x, y, w, h, r, stroke, width = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** A vertical gradient fill inside a rectangle. */
export function verticalGradient(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
}

/** A dark, bevelled panel: the frame every board widget sits in. */
export function panel(ctx, x, y, w, h, opts = {}) {
  const {
    radius = 14,
    fill = ['rgba(19, 45, 62, 0.92)', 'rgba(7, 20, 30, 0.96)'],
    border = 'rgba(120, 190, 200, 0.30)',
    glow = null,
    inset = 'rgba(255, 255, 255, 0.06)',
  } = opts;
  if (glow) {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    fillRound(ctx, x, y, w, h, radius, fill[0]);
    ctx.restore();
  }
  fillRound(ctx, x, y, w, h, radius, verticalGradient(ctx, x, y, w, h, [[0, fill[0]], [1, fill[1]]]));
  strokeRound(ctx, x, y, w, h, radius, border, 1.2);
  if (inset) {
    ctx.save();
    roundRectPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, radius - 1);
    ctx.strokeStyle = inset;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

/** A soft radial halo, for lantern light and card glow. */
export function halo(ctx, x, y, radius, color, strength = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, alpha(color, strength));
  g.addColorStop(0.32, alpha(color, strength * 0.5));
  g.addColorStop(0.62, alpha(color, strength * 0.16));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Text with one call: the font, alignment and colour are the options, the rest is a default. */
export function text(ctx, string, x, y, opts = {}) {
  const {
    size = 16,
    font = FONT.sans,
    color = PALETTE.white,
    align = 'left',
    baseline = 'alphabetic',
    weight = '400',
    style = 'normal',
    spacing = 0,
    shadow = null,
    alpha: a = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = `${style} ${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = color;
  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = Math.max(4, size * 0.45);
  }
  if (spacing === 0) {
    ctx.fillText(string, x, y);
  } else {
    drawSpaced(ctx, string, x, y, align, spacing);
  }
  ctx.restore();
}

/** Letter-spaced text, used for the small capitals of labels and the act title. */
function drawSpaced(ctx, string, x, y, align, spacing) {
  const widths = [...string].map((ch) => ctx.measureText(ch).width + spacing);
  const total = widths.reduce((sum, w) => sum + w, 0) - spacing;
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const previous = ctx.textAlign;
  ctx.textAlign = 'left';
  [...string].forEach((ch, i) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[i];
  });
  ctx.textAlign = previous;
}

/** The lines of `string` when broken to fit `maxWidth`, with the font already set. */
export function wrapLines(ctx, string, maxWidth) {
  const lines = [];
  string.split('\n').forEach((paragraph) => {
    let line = '';
    paragraph.split(' ').forEach((word) => {
      const attempt = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(attempt).width <= maxWidth || line === '') {
        line = attempt;
      } else {
        lines.push(line);
        line = word;
      }
    });
    lines.push(line);
  });
  return lines;
}

/** A wrapped paragraph; returns the height it used. */
export function paragraph(ctx, string, x, y, maxWidth, opts = {}) {
  const { size = 15, font = FONT.sans, color = PALETTE.white, lineHeight = size * 1.35, weight = '400', align = 'left' } = opts;
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.textAlign = align;
  const lines = wrapLines(ctx, string, maxWidth);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  ctx.restore();
  return lines.length * lineHeight;
}

/** A small diamond gem, the rarity mark on a card's frame. */
export function gem(ctx, x, y, size, color) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.72, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size * 0.72, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - size, y - size, x + size, y + size);
  g.addColorStop(0, alpha(color, 0.95));
  g.addColorStop(1, alpha(color, 0.45));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = alpha('#ffffff', 0.55);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** A downward chevron, the end-turn button's mark. */
export function chevron(ctx, x, y, size, color, width = 3) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size, y - size * 0.5);
  ctx.lineTo(x, y + size * 0.5);
  ctx.lineTo(x + size, y - size * 0.5);
  ctx.stroke();
  ctx.restore();
}
