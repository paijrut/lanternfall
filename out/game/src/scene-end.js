// The end of a descent: either the vault opens and the keeper walks out with the lantern, or the
// archive keeps them. The board's own tallies, and the road's last room, say which.

import { FONT, PALETTE, RULES } from './config.js';
import { alpha, halo, panel, text } from './draw.js';
import { archiveBackdrop, drawKeeper, drawMotes } from './art.js';
import { drawButton } from './ui.js';

export class EndScene {
  constructor(game, won) {
    this.game = game;
    this.won = won;
    this.time = 0;
    this.pointer = { x: 0, y: 0 };
    this.hits = { buttons: [] };
  }

  get run() {
    return this.game.run;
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
    const run = this.run;
    ctx.drawImage(archiveBackdrop(ctx), 0, 0);
    ctx.fillStyle = this.won ? 'rgba(4, 12, 16, 0.55)' : 'rgba(20, 6, 6, 0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    drawMotes(ctx, this.time, this.won ? 36 : 16, this.won ? 3 : 41);
    halo(ctx, 640, 210, 380, this.won ? PALETTE.brass : PALETTE.blood, this.won ? 0.26 : 0.18);

    text(ctx, this.won ? 'THE VAULT OPENS' : 'THE ARCHIVE KEEPS YOU', 640, 84, {
      size: 12,
      weight: '700',
      color: this.won ? alpha(PALETTE.brassLight, 0.9) : alpha(PALETTE.bloodBright, 0.9),
      align: 'center',
      spacing: 5,
      baseline: 'middle',
    });
    text(ctx, this.won ? 'The lantern leaves the deep' : 'The lantern gutters out', 640, 134, {
      size: 44,
      font: FONT.serif,
      color: PALETTE.parchment,
      align: 'center',
      baseline: 'middle',
      shadow: 'rgba(0,0,0,0.7)',
    });
    text(
      ctx,
      this.won
        ? 'The Hollow Lantern is dark, and the way up is yours.'
        : `You fell on floor ${(run.floorOf(run.current) ?? 0) + 1} of ${RULES.mapFloors}, ${run.depthName.toLowerCase()}.`,
      640,
      176,
      { size: 15, color: alpha(PALETTE.muted, 1), align: 'center', baseline: 'middle' },
    );

    drawKeeper(ctx, 300, 520, this.time, this.won ? 0 : 0.5);

    // The run's tallies, in one panel.
    const box = { x: 700, y: 232, w: 420, h: 236 };
    panel(ctx, box.x, box.y, box.w, box.h, { radius: 16, fill: ['rgba(15, 38, 52, 0.95)', 'rgba(6, 18, 27, 0.98)'] });
    text(ctx, 'THE DESCENT, IN NUMBERS', box.x + 24, box.y + 26, {
      size: 10,
      weight: '700',
      color: alpha(PALETTE.muted, 0.9),
      spacing: 2,
      baseline: 'middle',
    });
    const rows = [
      ['Rooms entered', run.stats.rooms],
      ['Enemies felled', run.stats.kills],
      ['Cards played', run.stats.cardsPlayed],
      ['Damage dealt', run.stats.damage],
      ['Cards in the deck', run.deck.length],
      ['Relics carried', run.relics.length],
    ];
    rows.forEach(([label, value], i) => {
      const y = box.y + 62 + i * 27;
      text(ctx, label, box.x + 24, y, { size: 13, color: alpha(PALETTE.parchment, 0.82), baseline: 'middle' });
      text(ctx, String(value), box.x + box.w - 24, y, { size: 16, weight: '700', color: PALETTE.brassLight, align: 'right', baseline: 'middle' });
      if (i < rows.length - 1) {
        ctx.strokeStyle = 'rgba(150, 190, 200, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(box.x + 24, y + 13);
        ctx.lineTo(box.x + box.w - 24, y + 13);
        ctx.stroke();
      }
    });

    const again = { x: 640 - 128, y: 606, w: 256, h: 52 };
    drawButton(ctx, again, this.won ? 'DESCEND AGAIN' : 'TRY THE DESCENT AGAIN', { primary: true, size: 14, hover: 1 });
    this.hits.buttons = [again];
    text(ctx, 'press SPACE', 640, 676, { size: 10, weight: '600', color: alpha(PALETTE.muted, 0.6), align: 'center', spacing: 1.6, baseline: 'middle' });
  }
}
