// The camp: a fire in a dry corner of the archive, where the keeper either binds their wounds or
// takes a whetstone to one card. Two doors, one choice, and the descent continues either way.

import { FONT, PALETTE, RULES } from './config.js';
import { alpha, halo, panel, text } from './draw.js';
import { archiveBackdrop, drawKeeper, drawMotes } from './art.js';
import { drawButton, drawHealthBar } from './ui.js';

export class CampScene {
  constructor(game) {
    this.game = game;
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
    const button = this.hits.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (!button) return;
    this.game.audio?.play('click');
    if (button.action === 'heal') this.game.restAtCamp('heal');
    if (button.action === 'sharpen') this.game.openDeck('upgrade');
  }

  onKey(key) {
    if (key === '1') this.game.restAtCamp('heal');
    if (key === '2') this.game.openDeck('upgrade');
  }

  update(dt) {
    this.time += dt;
  }

  draw(ctx) {
    const run = this.run;
    ctx.drawImage(archiveBackdrop(ctx), 0, 0);
    ctx.fillStyle = 'rgba(3, 9, 14, 0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    drawMotes(ctx, this.time, 22, 31);

    // A banked fire: the room's only light.
    const fireX = 640;
    const fireY = 470;
    halo(ctx, fireX, fireY - 20, 300, PALETTE.brass, 0.3 + Math.sin(this.time * 4) * 0.04);
    halo(ctx, fireX, fireY - 20, 110, PALETTE.brassLight, 0.5);
    drawKeeper(ctx, fireX - 130, fireY + 40, this.time, 0);
    ctx.save();
    ctx.fillStyle = '#1a1208';
    ctx.beginPath();
    ctx.ellipse(fireX, fireY + 8, 92, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      const wobble = Math.sin(this.time * (3 + i) + i) * 7;
      ctx.beginPath();
      ctx.moveTo(fireX - 40 + i * 16, fireY + 6);
      ctx.quadraticCurveTo(fireX - 34 + i * 16 + wobble, fireY - 40 - i * 4, fireX - 20 + i * 12 + wobble * 0.4, fireY - 86 - i * 7);
      ctx.quadraticCurveTo(fireX - 4 + i * 14, fireY - 34, fireX + 6 + i * 12, fireY + 6);
      ctx.closePath();
      const flame = ctx.createLinearGradient(fireX, fireY - 90, fireX, fireY + 6);
      flame.addColorStop(0, alpha('#ffe7ae', 0.9));
      flame.addColorStop(0.5, alpha(PALETTE.brass, 0.85));
      flame.addColorStop(1, alpha('#a2431f', 0.7));
      ctx.fillStyle = flame;
      ctx.fill();
    }
    ctx.restore();

    text(ctx, 'A DRY CORNER', 640, 104, {
      size: 12,
      weight: '700',
      color: alpha(PALETTE.brassLight, 0.9),
      align: 'center',
      spacing: 4.5,
      baseline: 'middle',
    });
    text(ctx, 'The lantern rests', 640, 148, { size: 40, font: FONT.serif, color: PALETTE.parchment, align: 'center', baseline: 'middle' });
    text(ctx, 'One boon before the next stairway: mend the keeper, or sharpen a card.', 640, 182, {
      size: 14,
      color: alpha(PALETTE.muted, 1),
      align: 'center',
      baseline: 'middle',
    });

    const heal = Math.round(run.maxHp * RULES.restHeal);
    const box = { x: 372, y: 546, w: 250, h: 96 };
    panel(ctx, box.x, box.y, box.w, box.h, { radius: 14, fill: ['rgba(15, 38, 52, 0.95)', 'rgba(6, 18, 27, 0.98)'] });
    drawHealthBar(ctx, box.x + 20, box.y + 22, 210, 18, run.hp, run.maxHp, { fill: PALETTE.blood });
    const healBtn = { x: box.x + 20, y: box.y + 50, w: 210, h: 34 };
    drawButton(ctx, healBtn, `BIND WOUNDS  +${heal}`, { primary: true, size: 13 });

    const box2 = { x: 658, y: 546, w: 250, h: 96 };
    panel(ctx, box2.x, box2.y, box2.w, box2.h, { radius: 14, fill: ['rgba(15, 38, 52, 0.95)', 'rgba(6, 18, 27, 0.98)'] });
    text(ctx, `${run.upgradeable().length} cards can still be sharpened`, box2.x + 20, box2.y + 31, {
      size: 11.5,
      color: alpha(PALETTE.muted, 0.95),
      baseline: 'middle',
    });
    const sharpenBtn = { x: box2.x + 20, y: box2.y + 50, w: 210, h: 34 };
    drawButton(ctx, sharpenBtn, 'SHARPEN A CARD', { size: 13 });

    this.hits.buttons = [
      { ...healBtn, action: 'heal' },
      { ...sharpenBtn, action: 'sharpen' },
    ];
  }
}
