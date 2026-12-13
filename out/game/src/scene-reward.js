// The room's spoils: the gold a fight paid, the three cards it offers and, when a warden falls, the
// relic it was guarding. One card may be taken; skipping is always allowed. The reliquary room shares
// the same panel, because it is the same bargain without the fight.

import { FONT, PALETTE } from './config.js';
import { CARDS } from './cards.js';
import { RELICS } from './relics.js';
import { alpha, halo, panel, text } from './draw.js';
import { archiveBackdrop, drawMotes, drawRoomIcon } from './art.js';
import { drawEmblem } from './emblems.js';
import { drawButton, drawCardFace, drawHealthBar } from './ui.js';

const CARD = { w: 198, h: 272 };

export class RewardScene {
  constructor(game, reward) {
    this.game = game;
    this.reward = reward;
    this.hover = -1;
    this.pointer = { x: 0, y: 0 };
    this.time = 0;
    this.hits = { cards: [], buttons: [] };
    this.reveal = 0;
  }

  cardSlot(index) {
    const total = 3 * CARD.w + 2 * 34;
    return { x: 640 - total / 2 + index * (CARD.w + 34), y: 268 };
  }

  onPointer(x, y) {
    this.pointer = { x, y };
    this.hover = -1;
    this.hits.cards.forEach((card, i) => {
      const lift = i === this.hover ? 18 : 0;
      if (x >= card.x && x <= card.x + CARD.w && y >= card.y - lift && y <= card.y - lift + CARD.h) this.hover = i;
    });
  }

  onClick(x, y) {
    this.onPointer(x, y);
    const button = this.hits.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) {
      this.game.audio?.play('click');
      if (button.action === 'skip') this.game.finishReward(null);
      return;
    }
    if (this.hover >= 0) {
      this.game.audio?.play('card');
      this.game.finishReward(this.reward.cards[this.hover].id);
    }
  }

  onKey(key) {
    if (key === 'Escape' || key === ' ') this.game.finishReward(null);
    const n = Number(key);
    if (n >= 1 && n <= 3 && this.reward.cards[n - 1]) this.game.finishReward(this.reward.cards[n - 1].id);
  }

  update(dt) {
    this.time += dt;
    this.reveal = Math.min(1, this.reveal + dt * 1.8);
  }

  draw(ctx) {
    ctx.drawImage(archiveBackdrop(ctx), 0, 0);
    ctx.fillStyle = 'rgba(3, 9, 14, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    drawMotes(ctx, this.time, 24, 19);
    halo(ctx, 640, 300, 420, PALETTE.brass, 0.10);

    const run = this.game.run;
    // The run's own strip along the top: health, gold and the deck, so a spoils screen still says where you are.
    panel(ctx, 344, 24, 592, 44, { radius: 12, fill: ['rgba(13, 34, 47, 0.9)', 'rgba(6, 17, 25, 0.95)'] });
    drawHealthBar(ctx, 362, 35, 150, 20, run.hp, run.maxHp, { fill: PALETTE.blood });
    ctx.beginPath();
    ctx.arc(552, 45, 10, 0, Math.PI * 2);
    const coinHud = ctx.createLinearGradient(542, 35, 542, 55);
    coinHud.addColorStop(0, '#fbe6a8');
    coinHud.addColorStop(1, '#a97a35');
    ctx.fillStyle = coinHud;
    ctx.fill();
    text(ctx, String(run.gold), 568, 46, { size: 15, weight: '700', color: PALETTE.gold, baseline: 'middle' });
    text(ctx, `DECK ${run.deck.length}`, 636, 46, { size: 11, weight: '700', color: alpha(PALETTE.parchment, 0.85), spacing: 1.4, baseline: 'middle' });
    text(ctx, `FLOOR ${(run.floorOf(run.current) ?? 0) + 1}`, 728, 46, { size: 11, weight: '700', color: alpha(PALETTE.muted, 1), spacing: 1.4, baseline: 'middle' });
    run.relics.slice(0, 4).forEach((id, i) => {
      const relic = RELICS[id];
      const rx = 806 + i * 30;
      ctx.beginPath();
      ctx.arc(rx, 46, 11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 22, 30, 0.95)';
      ctx.fill();
      ctx.strokeStyle = alpha(PALETTE.brass, 0.6);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      drawEmblem(ctx, relic.emblem, rx, 46, 13, alpha(PALETTE.brassLight, 0.9));
    });

    const kind = this.game.run.room?.kind ?? 'battle';
    text(ctx, kind === 'elite' ? 'THE WARDEN FALLS' : 'THE ROOM IS CLEAR', 640, 96, {
      size: 12,
      weight: '700',
      color: alpha(PALETTE.brassLight, 0.9),
      align: 'center',
      spacing: 4,
      baseline: 'middle',
    });
    text(ctx, 'Spoils of the archive', 640, 138, {
      size: 40,
      weight: '400',
      font: FONT.serif,
      color: PALETTE.parchment,
      align: 'center',
      baseline: 'middle',
      shadow: 'rgba(0,0,0,0.6)',
    });
    text(ctx, 'The gold and any relic are already yours. Take one card, or leave them all.', 640, 176, {
      size: 14,
      color: alpha(PALETTE.muted, 1),
      align: 'center',
      baseline: 'middle',
    });

    // The gold, and the relic if the room held one.
    const goldX = this.reward.relic ? 424 : 576;
    ctx.beginPath();
    ctx.arc(goldX, 212, 13, 0, Math.PI * 2);
    const coin = ctx.createLinearGradient(goldX, 199, goldX, 225);
    coin.addColorStop(0, '#fbe6a8');
    coin.addColorStop(0.5, PALETTE.gold);
    coin.addColorStop(1, '#a97a35');
    ctx.fillStyle = coin;
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 40, 12, 0.8)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, `+${this.reward.gold}`, goldX + 22, 213, { size: 20, weight: '700', color: PALETTE.gold, baseline: 'middle' });

    if (this.reward.relic) {
      const relic = this.reward.relic;
      const rx = 610;
      ctx.beginPath();
      ctx.arc(rx, 212, 20, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 24, 33, 0.95)';
      ctx.fill();
      ctx.strokeStyle = alpha(PALETTE.brass, 0.7);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawEmblem(ctx, relic.emblem, rx, 212, 22, PALETTE.brassLight);
      text(ctx, relic.name, rx + 30, 205, { size: 14, weight: '700', color: PALETTE.brassLight, baseline: 'middle' });
      text(ctx, relic.text, rx + 30, 222, { size: 11.5, color: alpha(PALETTE.parchment, 0.8), baseline: 'middle' });
    }

    // Three cards to choose between, lifted by the pointer.
    this.hits.cards = [];
    this.reward.cards.forEach((def, i) => {
      const slot = this.cardSlot(i);
      const lift = this.hover === i ? 20 : 0;
      drawCardFace(ctx, def, 0, slot.x, slot.y - lift, CARD.w, CARD.h, {
        hover: this.hover === i ? 1 : 0,
        ready: this.hover === i,
        scale: this.hover === i ? 1.04 : 1,
      });
      this.hits.cards.push({ ...slot, w: CARD.w, h: CARD.h });
      text(ctx, `press ${i + 1}`, slot.x + CARD.w / 2, slot.y + CARD.h + 26, {
        size: 12.5,
        weight: '600',
        color: alpha(PALETTE.parchment, 0.92),
        align: 'center',
        baseline: 'middle',
        spacing: 0.8,
      });
    });

    const skip = { x: 640 - 84, y: 600, w: 168, h: 48 };
    drawButton(ctx, skip, 'SKIP', { size: 14 });
    this.hits.buttons = [{ ...skip, action: 'skip' }];
  }
}

/** The reliquary room: a chest, a relic and gold, with one button to take it all. */
export class TreasureScene {
  constructor(game, loot) {
    this.game = game;
    this.loot = loot;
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
      this.game.leaveTreasure();
    }
  }

  onKey(key) {
    if (key === ' ' || key === 'Enter' || key === 'Escape') this.game.leaveTreasure();
  }

  update(dt) {
    this.time += dt;
  }

  draw(ctx) {
    ctx.drawImage(archiveBackdrop(ctx), 0, 0);
    ctx.fillStyle = 'rgba(3, 9, 14, 0.74)';
    ctx.fillRect(0, 0, 1280, 720);
    halo(ctx, 640, 300, 380, PALETTE.brass, 0.16);

    text(ctx, 'THE RELIQUARY', 640, 118, {
      size: 12,
      weight: '700',
      color: alpha(PALETTE.brassLight, 0.9),
      align: 'center',
      spacing: 4.5,
      baseline: 'middle',
    });
    text(ctx, 'Something was left here', 640, 162, { size: 40, font: FONT.serif, color: PALETTE.parchment, align: 'center', baseline: 'middle' });

    // Chest: a brass-banded coffer, open, with light spilling out.
    const cx = 640;
    const cy = 300;
    halo(ctx, cx, cy - 10, 190, PALETTE.brass, 0.32);
    ctx.save();
    ctx.fillStyle = '#2a1d12';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(cx - 96, cy - 18, 192, 78, 10) : ctx.rect(cx - 96, cy - 18, 192, 78);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 96, cy - 18);
    ctx.quadraticCurveTo(cx, cy - 92, cx + 96, cy - 18);
    ctx.closePath();
    ctx.fillStyle = '#3a2a18';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = alpha(PALETTE.brassLight, 0.9);
    ctx.fillRect(cx - 12, cy - 6, 24, 26);
    ctx.fillStyle = '#0a1620';
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (this.loot.relic) {
      const relic = this.loot.relic;
      text(ctx, relic.name, 640, 434, { size: 26, font: FONT.serif, color: PALETTE.brassLight, align: 'center', baseline: 'middle' });
      text(ctx, relic.text, 640, 462, { size: 14, color: alpha(PALETTE.parchment, 0.85), align: 'center', baseline: 'middle' });
    }
    text(ctx, `and ${this.loot.gold} gold`, 640, 494, { size: 15, weight: '600', color: PALETTE.gold, align: 'center', baseline: 'middle' });

    const take = { x: 640 - 92, y: 540, w: 184, h: 50 };
    drawButton(ctx, take, 'TAKE IT ALL', { primary: true, size: 14, hover: 1 });
    this.hits.buttons = [take];
  }
}
