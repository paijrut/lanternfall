// The title: the keeper at the mouth of the archive, the game's name, and the one door that opens it.

import { FONT, PALETTE } from './config.js';
import { alpha, halo, text } from './draw.js';
import { archiveBackdrop, drawKeeper, drawMotes } from './art.js';
import { drawButton } from './ui.js';

export class TitleScene {
  constructor(game) {
    this.game = game;
    this.time = 0;
    this.pointer = { x: 0, y: 0 };
    this.hits = { buttons: [] };
  }

  onPointer(x, y) {
    this.pointer = { x, y };
  }

  onClick(x, y) {
    this.onPointer(x, y);
    if (this.hits.buttons.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)) {
      this.game.audio?.play('click');
      this.game.beginRun();
    }
  }

  onKey(key) {
    if (key === ' ' || key === 'Enter') this.game.beginRun();
  }

  update(dt) {
    this.time += dt;
  }

  draw(ctx) {
    ctx.drawImage(archiveBackdrop(ctx), 0, 0);
    ctx.fillStyle = 'rgba(3, 9, 14, 0.5)';
    ctx.fillRect(0, 0, 1280, 720);
    drawMotes(ctx, this.time, 44, 17);
    halo(ctx, 900, 330, 300, PALETTE.brass, 0.18);

    text(ctx, 'A ROGUELIKE DECKBUILDER OF THE DROWNED ARCHIVE', 96, 168, {
      size: 12,
      weight: '700',
      color: alpha(PALETTE.brassLight, 0.85),
      spacing: 4.2,
      baseline: 'middle',
    });
    text(ctx, 'LANTERNFALL', 92, 244, {
      size: 92,
      font: FONT.serif,
      weight: '400',
      color: PALETTE.parchment,
      baseline: 'middle',
      shadow: 'rgba(0,0,0,0.75)',
    });
    text(ctx, 'Twelve floors, one lantern, and a deck that grows as the dark does.', 96, 300, {
      size: 17,
      color: alpha(PALETTE.parchment, 0.72),
      baseline: 'middle',
    });
    text(ctx, 'Play cards, read intents, keep the flame. The vault at the bottom is listening.', 96, 328, {
      size: 17,
      color: alpha(PALETTE.parchment, 0.72),
      baseline: 'middle',
    });

    const start = { x: 96, y: 396, w: 272, h: 56 };
    drawButton(ctx, start, 'BEGIN THE DESCENT', { primary: true, size: 14, hover: 1 });
    this.hits.buttons = [start];
    text(ctx, 'mouse and keyboard · 1-5 play · D deck · SPACE end turn', 96, 482, {
      size: 12,
      color: alpha(PALETTE.muted, 0.8),
      baseline: 'middle',
    });

    drawKeeper(ctx, 930, 560, this.time, 0);
    text(ctx, 'made for make.fun', 1216, 700, { size: 11, color: alpha(PALETTE.muted, 0.5), align: 'right', baseline: 'middle' });
  }
}
