// The board's shared widgets: a card face, a button, a health bar, a status chip, an intent bubble
// and the energy orb. The scenes lay them out; nothing here decides a rule.

import { BOARD, FONT, PALETTE, RARITY_COLOR } from './config.js';
import { alpha, chevron, fillRound, gem, halo, panel, roundRectPath, strokeRound, text, wrapLines, verticalGradient } from './draw.js';
import { drawIntentIcon } from './art.js';
import { drawEmblem } from './emblems.js';

/** The card's frame colour: its rarity, brightened while it is playable. */
function frameColor(def, opts) {
  const base = RARITY_COLOR[def.rarity] ?? RARITY_COLOR.common;
  if (opts.ready) return base;
  return base;
}

/**
 * One card face, drawn inside `x, y, w, h`. `opts.hover` lifts it, `opts.ready` marks a card that
 * can be played now, `opts.dim` greys a card that cannot, `opts.angle` fans it in the hand.
 */
export function drawCardFace(ctx, def, level, x, y, w, h, opts = {}) {
  const { hover = 0, ready = false, dim = false, angle = 0, selected = false, scale = 1 } = opts;
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);
  if (hover > 0) ctx.translate(0, -14 * hover);

  const ink = '#141a20';
  // Drop shadow, then the parchment itself.
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 18 + hover * 20;
  ctx.shadowOffsetY = 8;
  fillRound(ctx, 0, 0, w, h, 12, ink);
  ctx.restore();

  const paper = verticalGradient(ctx, 0, 0, 0, h, [
    [0, selected ? '#fbf1da' : '#f6ecd8'],
    [0.72, '#ecdfc4'],
    [1, '#dccdaa'],
  ]);
  fillRound(ctx, 2, 2, w - 4, h - 4, 11, paper);

  // The rarity frame and its inner hairline.
  const frame = frameColor(def, opts);
  strokeRound(ctx, 1.5, 1.5, w - 3, h - 3, 11, alpha(frame, ready ? 0.95 : 0.55), ready ? 2.4 : 1.6);
  strokeRound(ctx, 5, 5, w - 10, h - 10, 8, 'rgba(26, 36, 48, 0.22)', 1);

  // Header: the name in ink, on a slightly darker parchment band.
  const band = ctx.createLinearGradient(0, 8, 0, 40);
  band.addColorStop(0, 'rgba(196, 176, 140, 0.0)');
  band.addColorStop(0.5, 'rgba(196, 176, 140, 0.28)');
  band.addColorStop(1, 'rgba(196, 176, 140, 0.0)');
  ctx.fillStyle = band;
  ctx.fillRect(8, 8, w - 16, 32);

  ctx.save();
  let nameSize = 14.5;
  const nameMax = w - 76;
  ctx.font = `600 ${nameSize}px ${FONT.serif}`;
  let nameLines = wrapLines(ctx, def.nameAt(level), nameMax);
  while (nameLines.length > 1 && nameSize > 10.5) {
    nameSize -= 0.75;
    ctx.font = `600 ${nameSize}px ${FONT.serif}`;
    nameLines = wrapLines(ctx, def.nameAt(level), nameMax);
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  nameLines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, w / 2 + 10, 21 + i * (nameSize + 1.5) - (nameLines.length > 1 ? (nameSize + 1.5) / 2 : 0));
  });
  ctx.restore();

  // Cost: a brass ring with the number punched into it.
  const costX = 21;
  const costY = 21;
  ctx.beginPath();
  ctx.arc(costX, costY, 15.5, 0, Math.PI * 2);
  const ring = ctx.createRadialGradient(costX - 4, costY - 5, 2, costX, costY, 16);
  ring.addColorStop(0, '#f8e3b0');
  ring.addColorStop(0.6, PALETTE.brass);
  ring.addColorStop(1, PALETTE.brassDark);
  ctx.fillStyle = ring;
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 38, 18, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, String(def.cost), costX, costY + 1, { size: 17, font: FONT.serif, weight: '700', color: '#2a1e0c', align: 'center', baseline: 'middle' });

  // Rarity gem, top right.
  ctx.beginPath();
  ctx.arc(w - 16, 20, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(26, 36, 48, 0.35)';
  ctx.fill();
  gem(ctx, w - 16, 20, 8, frame);

  // Art window: an ink-washed panel with the card's emblem floating in it.
  const artX = 11;
  const artY = 42;
  const artW = w - 22;
  const artH = 78;
  fillRound(ctx, artX, artY, artW, artH, 7, '#0d1a24');
  const wash = ctx.createRadialGradient(artX + artW / 2, artY + artH * 0.62, 6, artX + artW / 2, artY + artH * 0.5, artW * 0.72);
  wash.addColorStop(0, alpha(def.ink, 0.55));
  wash.addColorStop(0.55, alpha(def.ink, 0.18));
  wash.addColorStop(1, 'rgba(10, 22, 32, 0.0)');
  ctx.fillStyle = wash;
  ctx.fillRect(artX, artY, artW, artH);
  // Each card's art window carries its family's own weather, so a hand sorts by shape and by colour.
  ctx.save();
  ctx.beginPath();
  ctx.rect(artX, artY, artW, artH);
  ctx.clip();
  if (def.family === 'flame') {
    const heat = ctx.createRadialGradient(artX + artW / 2, artY + artH, 6, artX + artW / 2, artY + artH, artH);
    heat.addColorStop(0, 'rgba(196, 90, 42, 0.55)');
    heat.addColorStop(1, 'rgba(196, 90, 42, 0)');
    ctx.fillStyle = heat;
    ctx.fillRect(artX, artY, artW, artH);
  } else if (def.family === 'tide' || def.family === 'ward') {
    for (let i = 0; i < 4; i += 1) {
      ctx.strokeStyle = alpha(def.ink, 0.22);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(artX - 6, artY + 18 + i * 18);
      ctx.quadraticCurveTo(artX + artW / 2, artY + 4 + i * 18, artX + artW + 6, artY + 18 + i * 18);
      ctx.stroke();
    }
  } else if (def.family === 'moon') {
    ctx.fillStyle = alpha('#c8bff0', 0.5);
    [[0.2, 0.28, 1.3], [0.76, 0.2, 1], [0.62, 0.72, 1.1], [0.34, 0.66, 0.8], [0.5, 0.42, 1.5]].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(artX + artW * sx, artY + artH * sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (def.family === 'thorn') {
    ctx.strokeStyle = alpha('#7f9a5a', 0.35);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(artX - 4, artY + artH - 8 - i * 16);
      ctx.quadraticCurveTo(artX + artW * 0.5, artY + artH * 0.4 - i * 12, artX + artW + 4, artY + 12 + i * 14);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = alpha(def.ink, 0.3);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(artX + artW / 2, artY + artH * 0.55, 10 + i * 11, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  halo(ctx, artX + artW / 2, artY + artH * 0.55, artH * 0.8, def.ink, 0.5);
  drawEmblem(ctx, def.art, artX + artW / 2 + 1.5, artY + artH * 0.57 + 2, 57, 'rgba(4, 10, 16, 0.55)');
  drawEmblem(ctx, def.art, artX + artW / 2, artY + artH * 0.56, 55, alpha('#fdf3dd', 0.96));
  strokeRound(ctx, artX, artY, artW, artH, 7, 'rgba(26, 36, 48, 0.5)', 1.2);

  // Rules text, in ink, under the art.
  ctx.save();
  ctx.font = `500 12px ${FONT.sans}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const lines = wrapLines(ctx, def.textAt(level), w - 34).slice(0, 4);
  const textTop = artY + artH + 8;
  const textRoom = h - 28 - textTop;
  const blockHeight = lines.length * 15.5;
  const startY = textTop + Math.max(0, (textRoom - blockHeight) / 2);
  lines.forEach((line, i) => ctx.fillText(line, w / 2, startY + i * 15.5));
  ctx.restore();

  // Footer ribbon: the card's type, in small capitals.
  ctx.fillStyle = 'rgba(26, 36, 48, 0.10)';
  ctx.fillRect(10, h - 24, w - 20, 15);
  text(ctx, def.type.toUpperCase(), w / 2, h - 16, {
    size: 9.5,
    weight: '800',
    color: alpha(PALETTE.ink, 0.88),
    align: 'center',
    baseline: 'middle',
    spacing: 1.6,
  });

  if (level === 1) {
    text(ctx, '✦', w - 30, 20, { size: 11, color: PALETTE.brassDark, align: 'center', baseline: 'middle' });
  }
  if (ready) {
    ctx.save();
    roundRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 11);
    ctx.strokeStyle = alpha(PALETTE.teal, 0.85);
    ctx.lineWidth = 2.2;
    ctx.shadowColor = alpha(PALETTE.teal, 0.8);
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.restore();
  }
  if (dim) {
    fillRound(ctx, 2, 2, w - 4, h - 4, 11, 'rgba(6, 14, 20, 0.55)');
  }
  ctx.restore();
}

/** The back of a card: the archive's own lantern sign, printed in brass on ink. */
export function drawCardBack(ctx, x, y, w, h, opts = {}) {
  fillRound(ctx, x, y, w, h, 10, '#0c1a24');
  strokeRound(ctx, x + 1, y + 1, w - 2, h - 2, 9, alpha(PALETTE.brass, 0.55), 1.4);
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, x + 6, y + 6, w - 12, h - 12, 6);
  ctx.stroke();
  drawEmblem(ctx, 'flame', x + w / 2, y + h / 2, Math.min(w, h) * 0.42, alpha(PALETTE.brass, 0.75));
  ctx.restore();
  if (opts.count !== undefined) {
    text(ctx, String(opts.count), x + w / 2, y + h + 18, {
      size: 15,
      weight: '700',
      color: PALETTE.parchment,
      align: 'center',
      baseline: 'middle',
    });
  }
}

/** The energy orb: a brass-bound glass sphere with the turn's fire in it. */
export function drawEnergyOrb(ctx, x, y, r, energy, maxEnergy, time) {
  halo(ctx, x, y, r * 2.1, PALETTE.brass, 0.28);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const glass = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.15, x, y, r);
  glass.addColorStop(0, '#fff4d4');
  glass.addColorStop(0.35, PALETTE.brassLight);
  glass.addColorStop(0.72, PALETTE.brass);
  glass.addColorStop(1, '#7c5320');
  ctx.fillStyle = glass;
  ctx.fill();
  // The fire inside stirs with the frame's clock.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 4, 0, Math.PI * 2);
  ctx.clip();
  const flame = ctx.createRadialGradient(x, y + 10, 4, x, y + 6, r);
  flame.addColorStop(0, 'rgba(255, 253, 236, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 214, 140, 0.55)');
  flame.addColorStop(1, 'rgba(255, 170, 70, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x + Math.sin(time * 2) * 3, y + 8 + Math.cos(time * 2.6) * 2, r * 0.62, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Brass band and the two numbers.
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = alpha('#3b2a12', 0.85);
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.strokeStyle = alpha('#fff4d4', 0.6);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, String(energy), x, y - 2, { size: 38, font: FONT.serif, weight: '700', color: '#2a1d09', align: 'center', baseline: 'middle' });
  text(ctx, `of ${maxEnergy}`, x, y + 24, { size: 13, weight: '600', color: 'rgba(52, 36, 14, 0.72)', align: 'center', baseline: 'middle' });
  text(ctx, 'ENERGY', x, y + r + 20, { size: 9.5, weight: '700', color: alpha(PALETTE.brassLight, 0.75), align: 'center', baseline: 'middle', spacing: 2.2 });
}

/** A health bar with the numbers on it, for the keeper and for each enemy. */
export function drawHealthBar(ctx, x, y, w, h, hp, maxHp, opts = {}) {
  const { fill = PALETTE.blood, glow = false } = opts;
  fillRound(ctx, x, y, w, h, h / 2, 'rgba(4, 10, 16, 0.85)');
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  if (ratio > 0) {
    const bar = verticalGradient(ctx, 0, y, 0, y + h, [
      [0, alpha(fill, 1)],
      [0.5, alpha(fill, 0.9)],
      [1, alpha(fill, 0.65)],
    ]);
    ctx.save();
    if (glow) {
      ctx.shadowColor = alpha(fill, 0.7);
      ctx.shadowBlur = 12;
    }
    fillRound(ctx, x, y, Math.max(h, w * ratio), h, h / 2, bar);
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    fillRound(ctx, x + 2, y + 2, Math.max(2, w * ratio - 4), h * 0.32, h * 0.18, 'rgba(255, 255, 255, 0.25)');
  }
  strokeRound(ctx, x - 0.5, y - 0.5, w + 1, h + 1, h / 2, 'rgba(160, 200, 205, 0.35)', 1);
  text(ctx, `${Math.max(0, hp)}/${maxHp}`, x + w / 2, y + h / 2 + 0.5, {
    size: h * 0.78,
    font: FONT.sans,
    weight: '700',
    color: PALETTE.white,
    align: 'center',
    baseline: 'middle',
    shadow: 'rgba(0,0,0,0.8)',
  });
}

/** The shield chip: Block, with its number. */
export function drawBlockChip(ctx, x, y, amount, size = 13) {
  if (amount <= 0) return;
  halo(ctx, x, y, size * 2.2, PALETTE.teal, 0.35);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.88, y - size * 0.55);
  ctx.lineTo(x + size * 0.8, y + size * 0.4);
  ctx.quadraticCurveTo(x, y + size, x - size * 0.8, y + size * 0.4);
  ctx.lineTo(x - size * 0.88, y - size * 0.55);
  ctx.closePath();
  const g = ctx.createLinearGradient(x, y - size, x, y + size);
  g.addColorStop(0, '#a9e6df');
  g.addColorStop(1, '#2f7f83');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(8, 26, 30, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, String(amount), x, y + 0.5, { size: size * 1.05, weight: '700', color: '#08202a', align: 'center', baseline: 'middle' });
  ctx.restore();
}

const STATUS_LOOK = {
  vulnerable: { color: '#ef6a5c', label: 'Vulnerable: takes 50% more damage' },
  weak: { color: '#9b86e8', label: 'Weak: deals 25% less damage' },
  burn: { color: '#f0a04b', label: 'Burn: damage at the start of its turn' },
  strength: { color: '#e9b969', label: 'Strength: every attack hits harder' },
};

/** A row of status chips: the small marks that say what is eating whom. */
export function drawStatusRow(ctx, statuses, x, y, opts = {}) {
  const entries = Object.entries(statuses).filter(([, value]) => value > 0);
  entries.forEach(([kind, value], i) => {
    const look = STATUS_LOOK[kind] ?? { color: PALETTE.muted };
    const cxp = x + i * 41;
    ctx.beginPath();
    ctx.arc(cxp, y, 14, 0, Math.PI * 2);
    const chip = ctx.createLinearGradient(cxp, y - 14, cxp, y + 14);
    chip.addColorStop(0, 'rgba(22, 44, 58, 0.98)');
    chip.addColorStop(1, 'rgba(4, 12, 18, 0.98)');
    ctx.fillStyle = chip;
    ctx.fill();
    ctx.strokeStyle = alpha(look.color, 0.9);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    drawIntentIcon(ctx, kind === 'weak' ? 'debuff' : kind === 'strength' ? 'buff' : kind === 'burn' ? 'burn' : 'defend', cxp - 2, y - 3, 13, look.color);
    ctx.beginPath();
    ctx.arc(cxp + 11, y + 11, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4, 12, 18, 0.98)';
    ctx.fill();
    ctx.strokeStyle = alpha(look.color, 0.7);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, String(value), cxp + 11, y + 11.5, {
      size: 10.5,
      weight: '700',
      color: PALETTE.white,
      align: 'center',
      baseline: 'middle',
    });
  });
  return entries.length;
}

/** The bubble over an enemy's head: what it will do, in a mark and a number. */
export function drawIntentBubble(ctx, x, y, intent, time) {
  const color =
    intent.kind === 'attack' ? '#ef7a63' : intent.kind === 'defend' ? '#7fd7d0' : intent.kind === 'debuff' ? '#a891f0' : intent.kind === 'burn' ? '#f0a04b' : '#e9b969';
  const bob = Math.sin(time * 2.2 + x * 0.01) * 2.5;
  ctx.save();
  ctx.translate(x, y + bob);
  halo(ctx, 0, 2, 46, color, 0.22);
  fillRound(ctx, -26, -28, 52, 62, 15, 'rgba(5, 14, 20, 0.94)');
  strokeRound(ctx, -26, -28, 52, 62, 15, alpha(color, 0.72), 1.6);
  drawIntentIcon(ctx, intent.kind === 'debuff' ? 'debuff' : intent.kind, 0, -9, 21, color);
  let label = String(intent.dmg ?? intent.block ?? intent.strength ?? intent.burn ?? '');
  if (intent.kind === 'attack' && intent.times > 1) label = `${intent.dmg}×${intent.times}`;
  if (intent.kind === 'defend') label = String(intent.block);
  if (label === '') label = intent.label ? intent.label.slice(0, 5) : '?';
  text(ctx, label, 0, 18, { size: 16, weight: '800', color: '#fdf6ec', align: 'center', baseline: 'middle', shadow: 'rgba(0,0,0,0.95)' });
  // A small tail, so it reads as speech over the enemy.
  ctx.beginPath();
  ctx.moveTo(-7, 32);
  ctx.lineTo(0, 40);
  ctx.lineTo(7, 32);
  ctx.closePath();
  ctx.fillStyle = 'rgba(5, 14, 20, 0.94)';
  ctx.fill();
  ctx.restore();
}

/** A plaque button; returns its rectangle so the scene can remember what to hit-test. */
export function drawButton(ctx, rect, label, opts = {}) {
  const { primary = false, disabled = false, hover = 0, icon = null, size = 15 } = opts;
  const { x, y, w, h } = rect;
  ctx.save();
  if (!disabled) {
    ctx.shadowColor = primary ? alpha(PALETTE.brass, 0.5 + hover * 0.3) : 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = primary ? 18 + hover * 14 : 10;
    ctx.shadowOffsetY = 3;
  }
  const face = primary
    ? [hover > 0 ? '#f6dca4' : PALETTE.brassLight, '#d2a35a']
    : ['rgba(26, 54, 70, 0.95)', 'rgba(10, 26, 36, 0.98)'];
  fillRound(ctx, x, y, w, h, h / 2.6, verticalGradient(ctx, x, y, 0, y + h, [[0, face[0]], [1, face[1]]]));
  ctx.restore();
  strokeRound(ctx, x, y, w, h, h / 2.6, primary ? 'rgba(70, 48, 18, 0.7)' : alpha(PALETTE.teal, 0.35 + hover * 0.3), 1.4);
  const color = primary ? '#2a1d09' : disabled ? 'rgba(160, 180, 190, 0.45)' : PALETTE.white;
  const cx = x + w / 2 + (icon ? 10 : 0);
  if (icon === 'chevron') chevron(ctx, x + 22, y + h / 2 - 1, 6, color, 2.6);
  text(ctx, label, cx, y + h / 2 + 0.5, {
    size,
    weight: '700',
    color,
    align: 'center',
    baseline: 'middle',
    spacing: 1.4,
    shadow: primary ? null : 'rgba(0,0,0,0.5)',
  });
  return rect;
}

/** A small label chip, for depth, gold and the run's tallies. */
export function drawStat(ctx, x, y, label, value, opts = {}) {
  const { align = 'left', iconColor = PALETTE.brass } = opts;
  if (align === 'right') {
    text(ctx, String(value), x, y, { size: 16, weight: '700', color: PALETTE.parchment, align: 'right', baseline: 'middle' });
    text(ctx, label, x - ctx.measureText(String(value)).width - 8, y, {
      size: 10,
      weight: '700',
      color: alpha(PALETTE.muted, 0.9),
      align: 'right',
      baseline: 'middle',
      spacing: 1.4,
    });
    return;
  }
  text(ctx, label, x, y, { size: 10, weight: '700', color: alpha(PALETTE.muted, 0.9), baseline: 'middle', spacing: 1.4 });
  text(ctx, String(value), x + 2, y + 14, { size: 16, weight: '700', color: PALETTE.parchment, baseline: 'middle' });
}

/** The tooltip: a dark card of text that explains whatever the pointer is over. */
export function drawTooltip(ctx, x, y, title, lines, opts = {}) {
  const width = opts.width ?? BOARD.tooltip.w;
  const pad = 12;
  ctx.save();
  ctx.font = `500 13px ${FONT.sans}`;
  const wrapped = lines.flatMap((line) => wrapLines(ctx, line, width - pad * 2));
  const height = 34 + wrapped.length * 18 + pad;
  const bx = Math.min(x, 1280 - width - 12);
  const by = Math.min(Math.max(8, y - height - 12), 720 - height - 8);
  panel(ctx, bx, by, width, height, { radius: 10, fill: ['rgba(12, 30, 42, 0.98)', 'rgba(6, 16, 24, 0.99)'], border: alpha(PALETTE.brass, 0.5) });
  text(ctx, title, bx + pad, by + 18, { size: 13, weight: '700', color: PALETTE.brassLight, baseline: 'middle' });
  wrapped.forEach((line, i) => {
    text(ctx, line, bx + pad, by + 38 + i * 18, { size: 12.5, color: PALETTE.parchment, baseline: 'middle', alpha: 0.9 });
  });
  ctx.restore();
  return { x: bx, y: by, w: width, h: height };
}
