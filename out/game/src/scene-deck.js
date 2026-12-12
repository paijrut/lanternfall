// The deck overlay: every card the keeper is carrying, laid out to be read. In the camp it becomes
// the whetstone screen, where one plain card may be sharpened into its `+` twin.

import { FONT, PALETTE } from './config.js';
import { CARDS } from './cards.js';
import { alpha, fillRound, halo, panel, strokeRound, text } from './draw.js';
import { drawButton, drawCardFace, drawTooltip } from './ui.js';

const CARD = { w: 164, h: 224, scale: 0.76, gap: 16, cols: 6 };

export class DeckScene {
  constructor(game, base, mode = 'view') {
    this.game = game;
    this.base = base;
    this.mode = mode;
    this.time = 0;
    this.hover = -1;
    this.pointer = { x: 0, y: 0 };
    this.hits = { cards: [], buttons: [] };
    this.reveal = 0;
  }

  get cards() {
    return this.game.run.deck;
  }

  slot(index) {
    const col = index % CARD.cols;
    const row = Math.floor(index / CARD.cols);
    const w = CARD.w * CARD.scale;
    const h = CARD.h * CARD.scale;
    const total = CARD.cols * w + (CARD.cols - 1) * CARD.gap;
    const left = 640 - total / 2;
    return { x: left + col * (w + CARD.gap), y: 156 + row * (h + 20), w, h };
  }

  onPointer(x, y) {
    this.pointer = { x, y };
    this.hover = -1;
    this.hits.cards.forEach((card, i) => {
      if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) this.hover = i;
    });
  }

  onClick(x, y) {
    this.onPointer(x, y);
    if (this.hits.buttons.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)) {
      this.game.audio?.play('click');
      this.game.closeDeck();
      return;
    }
    if (this.hover < 0) return;
    const card = this.cards[this.hover];
    if (this.mode === 'upgrade') {
      if (card.level === 0) {
        this.game.audio?.play('cast');
        this.game.sharpenCard(card.uid);
      }
      return;
    }
    this.game.audio?.play('card');
  }

  onKey(key) {
    if (key === 'Escape' || key === 'd') this.game.closeDeck();
  }

  update(dt) {
    this.time += dt;
    this.reveal = Math.min(1, this.reveal + dt * 2);
  }

  draw(ctx) {
    this.base?.draw?.(ctx);
    ctx.fillStyle = 'rgba(3, 9, 14, 0.82)';
    ctx.fillRect(0, 0, 1280, 720);
    halo(ctx, 640, 320, 520, this.mode === 'upgrade' ? PALETTE.brass : PALETTE.teal, 0.10);

    const box = { x: 60, y: 46, w: 1160, h: 628 };
    panel(ctx, box.x, box.y, box.w, box.h, { radius: 18, fill: ['rgba(12, 30, 42, 0.96)', 'rgba(4, 12, 18, 0.98)'], border: alpha(PALETTE.teal, 0.3) });

    text(ctx, this.mode === 'upgrade' ? 'SHARPEN A CARD' : 'THE DECK', 96, 86, {
      size: 12,
      weight: '700',
      color: PALETTE.brassLight,
      spacing: 4,
      baseline: 'middle',
    });
    text(
      ctx,
      this.mode === 'upgrade'
        ? 'Choose one plain card to sharpen. A sharpened card keeps its name with a +.'
        : `${this.cards.length} cards, as the keeper carries them down.`,
      96,
      114,
      { size: 15, color: alpha(PALETTE.parchment, 0.8), baseline: 'middle' },
    );

    const close = { x: 1096, y: 72, w: 92, h: 34 };
    drawButton(ctx, close, 'CLOSE', { size: 12 });
    this.hits.buttons = [{ ...close, action: 'close' }];

    this.hits.cards = [];
    this.cards.forEach((card, index) => {
      const def = CARDS[card.id];
      if (!def) return;
      const slot = this.slot(index);
      const isHover = this.hover === index;
      const canSharpen = this.mode === 'upgrade' && card.level === 0;
      const dim = this.mode === 'upgrade' && !canSharpen;
      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.scale(CARD.scale, CARD.scale);
      drawCardFace(ctx, def, card.level, 0, 0, CARD.w, CARD.h, {
        ready: isHover && canSharpen,
        dim,
        scale: isHover ? 1.06 : 1,
      });
      ctx.restore();
      this.hits.cards.push(slot);
      if (card.level === 1) {
        strokeRound(ctx, slot.x - 3, slot.y - 3, slot.w + 6, slot.h + 6, 8, alpha(PALETTE.brass, 0.35), 1);
      }
    });

    if (this.hover >= 0) {
      const card = this.cards[this.hover];
      const def = CARDS[card.id];
      const slot = this.slot(this.hover);
      drawTooltip(ctx, Math.min(slot.x + slot.w + 24, 1000), slot.y + 40, def.nameAt(card.level), [
        `${def.type.toUpperCase()} · ${def.cost} ENERGY`,
        def.textAt(card.level),
      ]);
    }
  }
}
