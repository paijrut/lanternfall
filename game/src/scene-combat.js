// The combat board: the archive behind it, the keeper on the left, the enemies above the hand, the
// hand itself, the energy orb and the end-turn plaque. The scene reads the engine's state and its
// events; it never changes a rule, so what is drawn is always what the combat really is.

import { BOARD, ENEMY_SLOTS, FONT, PALETTE, RULES } from './config.js';
import { CARDS } from './cards.js';
import { intentText } from './enemies.js';
import { RELICS } from './relics.js';
import { alpha, clamp, easeOut, fillRound, halo, lerp, panel, roundRectPath, strokeRound, text } from './draw.js';
import { ART_HEIGHT, archiveBackdrop, drawEnemyArt, drawKeeper, drawMotes, drawRoomIcon } from './art.js';
import { drawEmblem } from './emblems.js';
import {
  drawBlockChip,
  drawButton,
  drawCardBack,
  drawCardFace,
  drawEnergyOrb,
  drawHealthBar,
  drawIntentBubble,
  drawStatusRow,
  drawTooltip,
} from './ui.js';

const CARD = { w: BOARD.hand.cardW, h: BOARD.hand.cardH };

/** Where a hand card sits, fanned around the centre of the board. */
export function cardSlot(index, count, hovered) {
  const spread = CARD.w + BOARD.hand.gap;
  const total = count * CARD.w + (count - 1) * BOARD.hand.gap;
  const left = 640 - total / 2;
  const centre = (count - 1) / 2;
  const angle = (index - centre) * BOARD.hand.fan;
  const lift = hovered ? 0 : Math.abs(index - centre) * 4;
  return {
    x: left + index * spread,
    y: BOARD.hand.top + lift,
    angle,
  };
}

export class CombatScene {
  constructor(game) {
    this.game = game;
    /** A staged frame holds its floats still, so a screenshot reads the same every time. */
    this.frozen = false;
    this.floats = [];
    this.shake = 0;
    this.hoverCard = -1;
    this.hoverEnemy = -1;
    this.hoverRelic = -1;
    this.selected = -1;
    this.pointer = { x: 640, y: 400 };
    this.banner = { text: 'YOUR TURN', life: 1.6 };
    this.flying = [];
    this.deaths = [];
    this.time = 0;
    this.hits = { cards: [], enemies: [], buttons: [] };
    this.absorb();
  }

  get combat() {
    return this.game.run.combat;
  }

  // ---- events into animation ----

  /** Turn the engine's fresh events into numbers, shakes and sounds. */
  absorb() {
    const combat = this.combat;
    if (!combat) return;
    const events = combat.drainEvents();
    const enemyPoint = (slot) => {
      const count = combat.enemies.length;
      const slots = ENEMY_SLOTS[Math.min(2, Math.max(0, count - 1))];
      const x = slots[Math.min(slot, slots.length - 1)] ?? 832;
      return { x, y: 250 };
    };
    events.forEach((event) => {
      if (event.kind === 'damage') {
        const point = event.who === 'player' ? { x: BOARD.keeper.x, y: 300 } : enemyPoint(event.enemy);
        if (event.total > 0) {
          const color = event.who === 'player' ? '#ff9c8c' : event.blocked > 0 ? '#cfe8e6' : '#ffd79a';
          this.spawnFloat(`-${event.total}`, point.x + (Math.random() - 0.5) * 34, point.y - 10, color, event.big ? 40 : 30);
          if (event.blocked > 0) this.spawnFloat('blocked', point.x + 26, point.y + 20, '#8fd6d0', 15);
        }
        this.shake = Math.min(14, this.shake + (event.big ? 9 : 4));
        this.game.audio?.play(event.big ? 'bighit' : 'hit');
      } else if (event.kind === 'guard') {
        this.spawnFloat(`+${event.amount}`, BOARD.keeper.x + 40, 300, '#a9e6df', 26);
        this.game.audio?.play('block');
      } else if (event.kind === 'afflict') {
        const point = enemyPoint(event.enemy);
        this.spawnFloat(event.status.toUpperCase(), point.x, point.y - 44, '#d8b6f2', 16);
        this.game.audio?.play('curse');
      } else if (event.kind === 'enemy-attack') {
        this.game.audio?.play('swing');
      } else if (event.kind === 'enemy-buff') {
        const point = enemyPoint(event.enemy);
        this.spawnFloat(`+${event.amount} STR`, point.x, point.y - 40, '#f2c85b', 18);
        this.game.audio?.play('buff');
      } else if (event.kind === 'heal') {
        this.spawnFloat(`+${event.amount}`, BOARD.keeper.x + 40, 292, '#9be3a4', 26);
        this.game.audio?.play('heal');
      } else if (event.kind === 'turn') {
        this.banner = { text: 'YOUR TURN', life: 1.4 };
      } else if (event.kind === 'death') {
        this.deaths.push({ slot: event.enemy, life: 1 });
        this.game.audio?.play('death');
      } else if (event.kind === 'victory') {
        this.game.onCombatWon?.();
      } else if (event.kind === 'defeat') {
        this.game.onCombatLost?.();
      }
    });
  }

  spawnFloat(label, x, y, color, size = 28) {
    this.floats.push({ label, x, y, color, size, life: 1.15, vy: -52, vx: (Math.random() - 0.5) * 26 });
  }

  // ---- input ----

  onPointer(x, y) {
    this.pointer = { x, y };
    this.hoverCard = -1;
    this.hoverEnemy = -1;
    this.hoverRelic = -1;
    const count = this.combat.piles.hand.length;
    for (let i = count - 1; i >= 0; i -= 1) {
      const slot = cardSlot(i, count, i === this.hoverCard);
      if (x >= slot.x && x <= slot.x + CARD.w && y >= slot.y && y <= slot.y + CARD.h) {
        this.hoverCard = i;
        break;
      }
    }
    this.hits.enemies.forEach((hit) => {
      if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) this.hoverEnemy = hit.slot;
    });
    this.game.run.relics.forEach((id, index) => {
      const rel = this.relicBox(index);
      if (x >= rel.x && x <= rel.x + rel.w && y >= rel.y && y <= rel.y + rel.h) this.hoverRelic = index;
    });
  }

  onClick(x, y) {
    this.onPointer(x, y);
    const combat = this.combat;
    if (combat.over) return;
    // A button first, then an enemy, then a card.
    const button = this.hits.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) {
      this.game.audio?.play('click');
      if (button.action === 'end-turn') this.doEndTurn();
      else if (button.action === 'deck') this.game.openDeck();
      else if (button.action === 'continue') this.game.concludeFight();
      return;
    }
    if (this.hoverEnemy >= 0) {
      if (this.selected >= 0) {
        const def = CARDS[combat.piles.hand[this.selected].id];
        if (def.target === 'enemy') {
          this.play(this.selected, this.hoverEnemy);
          return;
        }
      }
    }
    if (this.hoverCard >= 0) {
      const def = CARDS[combat.piles.hand[this.hoverCard].id];
      this.game.audio?.play('card');
      if (def.target === 'enemy') {
        if (this.selected === this.hoverCard) {
          // A second click on a targetless-looking card asks for an enemy instead.
          this.selected = -1;
        } else {
          this.selected = this.hoverCard;
        }
        return;
      }
      this.play(this.hoverCard, 0);
      return;
    }
    this.selected = -1;
  }

  play(index, target) {
    const combat = this.combat;
    const card = combat.piles.hand[index];
    if (!card) return;
    const def = CARDS[card.id];
    const slot = cardSlot(index, combat.piles.hand.length, false);
    const targetPoint = this.enemyPoint(target);
    this.flying.push({ def, level: card.level, from: { x: slot.x + CARD.w / 2, y: slot.y + CARD.h / 2 }, to: targetPoint, life: 0.32 });
    const played = combat.playCard(index, target);
    this.selected = -1;
    if (played) {
      this.game.audio?.play(def.type === 'attack' ? 'slash' : 'cast');
      this.absorb();
    }
  }

  enemyPoint(slot) {
    const count = this.combat.enemies.length;
    const slots = ENEMY_SLOTS[Math.min(2, Math.max(0, count - 1))];
    return { x: slots[Math.min(slot, slots.length - 1)] ?? 832, y: 262 };
  }

  doEndTurn() {
    if (this.combat.phase !== 'player' || this.combat.over) return;
    this.game.audio?.play('endturn');
    this.combat.endTurn();
    this.banner = { text: this.combat.over ? '' : 'ENEMY TURN', life: 0.9 };
    this.absorb();
    this.game.audio?.play('draw');
    this.selected = -1;
  }

  onKey(key) {
    if (key === 'Escape') this.selected = -1;
    if (key === ' ' || key === 'Enter') this.doEndTurn();
    if (key === 'd') this.game.openDeck();
    const index = Number(key) - 1;
    if (Number.isInteger(index) && index >= 0 && index < this.combat.piles.hand.length) {
      const def = CARDS[this.combat.piles.hand[index].id];
      if (def.target === 'enemy') this.selected = index;
      else this.play(index, 0);
    }
  }

  // ---- the frame ----

  update(dt) {
    this.time += dt;
    if (this.frozen) return;
    this.floats.forEach((f) => {
      f.life -= dt;
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      f.vy += 70 * dt;
    });
    this.floats = this.floats.filter((f) => f.life > 0);
    this.flying.forEach((f) => (f.life -= dt));
    this.flying = this.flying.filter((f) => f.life > 0);
    this.deaths.forEach((d) => (d.life -= dt * 1.4));
    this.deaths = this.deaths.filter((d) => d.life > 0);
    this.shake = Math.max(0, this.shake - dt * 46);
    if (this.banner.life > 0) this.banner.life -= dt;
  }

  draw(ctx) {
    const run = this.game.run;
    const combat = this.combat;
    ctx.drawImage(archiveBackdrop(ctx), 0, 0);
    drawMotes(ctx, this.time, 40, 11);

    ctx.save();
    if (this.shake > 0.2) {
      const a = this.time * 90;
      ctx.translate(Math.sin(a) * this.shake * 0.5, Math.cos(a * 1.3) * this.shake * 0.35);
    }

    this.drawTopBar(ctx);
    this.drawPlayerPanel(ctx);
    this.drawDais(ctx);
    this.drawEnemies(ctx);
    this.drawLedge(ctx);
    drawKeeper(ctx, BOARD.keeper.x, BOARD.keeper.y, this.time, 0);

    if (this.banner.life > 0 && this.banner.text) this.drawBanner(ctx);
    ctx.restore();

    this.drawHand(ctx);
    this.drawEnergy(ctx);
    this.drawEndTurn(ctx);
    this.drawPiles(ctx);
    this.drawFloats(ctx);
    if (this.combat.over) this.drawOver(ctx);
    this.drawTooltip(ctx);
  }

  /** The fight is settled: the room's verdict, and the one way onwards. */
  drawOver(ctx) {
    const won = this.combat.result === 'won';
    ctx.save();
    ctx.fillStyle = 'rgba(3, 9, 14, 0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    halo(ctx, 640, 330, 300, won ? PALETTE.brass : PALETTE.blood, 0.24);
    text(ctx, won ? 'THE ROOM IS CLEAR' : 'THE LANTERN GUTTERS', 640, 300, {
      size: 34,
      font: FONT.serif,
      weight: '400',
      color: won ? PALETTE.parchment : PALETTE.bloodBright,
      align: 'center',
      baseline: 'middle',
      spacing: 4,
      shadow: 'rgba(0,0,0,0.8)',
    });
    text(ctx, won ? 'Nothing else stirs in the dark.' : `${this.combat.player.hp <= 0 ? 'You fall' : 'You fall'} on floor ${(this.game.run.floorOf(this.game.run.current) ?? 0) + 1}.`, 640, 342, {
      size: 15,
      color: alpha(PALETTE.parchment, 0.8),
      align: 'center',
      baseline: 'middle',
    });
    const rect = { x: 640 - 104, y: 400, w: 208, h: 50 };
    drawButton(ctx, rect, won ? 'CONTINUE' : 'SEE THE END', { primary: true, size: 14, hover: 1 });
    this.hits.buttons.push({ ...rect, action: 'continue' });
    ctx.restore();
  }

  drawTopBar(ctx) {
    const run = this.game.run;
    const kind = run.room?.kind ?? 'battle';
    panel(ctx, 12, 10, 470, 46, { radius: 12, fill: ['rgba(13, 34, 47, 0.9)', 'rgba(6, 17, 25, 0.95)'] });
    const iconKind = kind === 'elite' ? 'elite' : kind === 'boss' ? 'boss' : 'battle';
    drawRoomIcon(ctx, iconKind, 40, 33, 22, PALETTE.brass);
    text(ctx, run.depthName.toUpperCase(), 62, 27, { size: 13, weight: '700', color: PALETTE.parchment, spacing: 1.8, baseline: 'middle' });
    text(ctx, `FLOOR ${(run.floorOf(run.current) ?? 0) + 1} / ${RULES.mapFloors}`, 62, 44, {
      size: 11,
      weight: '700',
      color: alpha(PALETTE.muted, 1),
      spacing: 1.4,
      baseline: 'middle',
    });
    if (kind === 'elite' || kind === 'boss') {
      text(ctx, kind === 'boss' ? 'THE HOLLOW LANTERN' : 'ELITE', 456, 33, {
        size: 10,
        weight: '700',
        color: kind === 'boss' ? PALETTE.bloodBright : PALETTE.brassLight,
        align: 'right',
        baseline: 'middle',
        spacing: 1.6,
      });
    }

    // Gold and the deck button, right.
    panel(ctx, 930, 10, 338, 46, { radius: 12, fill: ['rgba(13, 34, 47, 0.9)', 'rgba(6, 17, 25, 0.95)'] });
    ctx.beginPath();
    ctx.arc(958, 33, 11, 0, Math.PI * 2);
    ctx.fillStyle = verticalGold(ctx, 947, 22, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70, 48, 18, 0.8)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, String(this.game.run.gold), 976, 34, { size: 17, weight: '700', color: PALETTE.gold, baseline: 'middle' });
    text(ctx, 'TURN', 1052, 33, { size: 10, weight: '700', color: alpha(PALETTE.muted, 1), spacing: 1.6, baseline: 'middle' });
    text(ctx, String(combatTurn(this)), 1112, 33, { size: 16, weight: '700', color: PALETTE.parchment, align: 'right', baseline: 'middle' });

    const deckRect = { x: 1120, y: 18, w: 132, h: 30 };
    drawButton(ctx, deckRect, `DECK ${this.game.run.deck.length}`, { hover: 0, size: 12 });
    this.hits.buttons = [{ ...deckRect, action: 'deck' }];
  }

  drawPlayerPanel(ctx) {
    const run = this.game.run;
    const combat = this.combat;
    const box = BOARD.playerPanel;
    panel(ctx, box.x, box.y, box.w, box.h, {
      radius: 14,
      fill: ['rgba(16, 40, 54, 0.9)', 'rgba(7, 19, 28, 0.95)'],
      border: alpha(PALETTE.teal, 0.28),
    });
    text(ctx, 'THE LANTERNKEEPER', box.x + 16, box.y + 22, {
      size: 12,
      weight: '700',
      color: PALETTE.brassLight,
      spacing: 2.2,
      baseline: 'middle',
    });
    drawHealthBar(ctx, box.x + 16, box.y + 36, 190, 22, combat.player.hp, combat.player.maxHp, { fill: PALETTE.blood });
    drawBlockChip(ctx, box.x + 232, box.y + 47, combat.player.block, 15);
    drawStatusRow(ctx, combat.player.status, box.x + 26, box.y + 80);

    // The powers the keeper has laid down, then the relics.
    const powers = Object.entries(combat.player.powers).filter(([, value]) => value > 0);
    powers.forEach(([kind, value], i) => {
      const px = box.x + 16 + i * 82;
      const label = kind === 'beacon' ? `BEACON ${value}` : `VOW ${value}`;
      ctx.save();
      ctx.font = `700 10px ${FONT.sans}`;
      const width = ctx.measureText(label).width + 18;
      ctx.restore();
      fillRound(ctx, px, box.y + 100, width, 18, 9, 'rgba(58, 44, 96, 0.85)');
      strokeRound(ctx, px, box.y + 100, width, 18, 9, alpha('#c8b6f5', 0.7), 1);
      text(ctx, label, px + width / 2, box.y + 109, {
        size: 10,
        weight: '700',
        color: '#dcd2ff',
        align: 'center',
        spacing: 1.1,
        baseline: 'middle',
      });
    });

    text(ctx, 'RELICS', box.x + 16, box.y + 136, { size: 10, weight: '700', color: alpha(PALETTE.muted, 1), spacing: 1.8, baseline: 'middle' });
    if (run.relics.length === 0) {
      text(ctx, 'none yet', box.x + 16, box.y + 160, { size: 12, color: alpha(PALETTE.muted, 0.6), baseline: 'middle' });
    }
    text(ctx, `${run.stats.rooms} rooms · ${run.stats.kills} felled · ${run.gold} gold`, box.x + 16, box.y + 206, {
      size: 10.5,
      weight: '600',
      color: alpha(PALETTE.muted, 0.95),
      spacing: 0.6,
      baseline: 'middle',
    });
    run.relics.forEach((id, index) => {
      const relic = RELICS[id];
      const box2 = this.relicBox(index);
      ctx.beginPath();
      ctx.arc(box2.x + 17, box2.y + 17, 16, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 26, 36, 0.95)';
      ctx.fill();
      ctx.strokeStyle = alpha(PALETTE.brass, this.hoverRelic === index ? 0.95 : 0.5);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawEmblem(ctx, relic.emblem, box2.x + 17, box2.y + 17, 18, alpha(PALETTE.brassLight, 0.9));
    });
  }

  relicBox(index) {
    const box = BOARD.playerPanel;
    return { x: box.x + 14 + index * 40, y: box.y + 150, w: 36, h: 36 };
  }

  /** The flooded step the enemies hold: they stand on stone, in water, lit from the keeper's side. */
  drawDais(ctx) {
    const count = this.combat.enemies.length;
    const slots = ENEMY_SLOTS[Math.min(2, Math.max(0, count - 1))];
    const left = Math.min(...slots) - 120;
    const right = Math.max(...slots) + 120;
    const top = 344;
    ctx.save();
    // The step itself: a slab in perspective, its front face falling away from the light.
    ctx.beginPath();
    ctx.moveTo(left, top + 16);
    ctx.quadraticCurveTo(640, top - 8, right, top + 16);
    ctx.lineTo(right - 26, top + 62);
    ctx.quadraticCurveTo(640, top + 88, left + 26, top + 62);
    ctx.closePath();
    const stone = ctx.createLinearGradient(0, top, 0, top + 90);
    stone.addColorStop(0, 'rgba(36, 74, 84, 0.55)');
    stone.addColorStop(0.45, 'rgba(18, 44, 54, 0.72)');
    stone.addColorStop(1, 'rgba(6, 18, 26, 0.1)');
    ctx.fillStyle = stone;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 200, 200, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(left, top + 16);
    ctx.quadraticCurveTo(640, top - 8, right, top + 16);
    ctx.stroke();
    // Water lying on the step, catching the lantern.
    ctx.beginPath();
    ctx.moveTo(left + 10, top + 30);
    ctx.quadraticCurveTo(640, top + 8, right - 10, top + 30);
    ctx.lineTo(right - 22, top + 54);
    ctx.quadraticCurveTo(640, top + 74, left + 22, top + 54);
    ctx.closePath();
    const water = ctx.createLinearGradient(left, top + 20, right, top + 70);
    water.addColorStop(0, 'rgba(120, 210, 205, 0.16)');
    water.addColorStop(0.5, 'rgba(60, 140, 150, 0.10)');
    water.addColorStop(1, 'rgba(120, 210, 205, 0.16)');
    ctx.fillStyle = water;
    ctx.fill();
    halo(ctx, left + 120, top + 44, 240, PALETTE.brass, 0.10);
    ctx.restore();
  }

  /** A wet stone step for the keeper, so the board is a room and not a diagram. */
  drawLedge(ctx) {
    const { x, y } = BOARD.keeper;
    ctx.save();
    // The slab, in the same perspective as the enemies' step.
    ctx.beginPath();
    ctx.moveTo(x - 96, y + 2);
    ctx.quadraticCurveTo(x + 6, y - 14, x + 104, y + 2);
    ctx.lineTo(x + 84, y + 30);
    ctx.quadraticCurveTo(x + 6, y + 46, x - 78, y + 30);
    ctx.closePath();
    const slab = ctx.createLinearGradient(0, y - 10, 0, y + 44);
    slab.addColorStop(0, 'rgba(44, 84, 92, 0.6)');
    slab.addColorStop(0.5, 'rgba(20, 48, 58, 0.75)');
    slab.addColorStop(1, 'rgba(6, 18, 26, 0.08)');
    ctx.fillStyle = slab;
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 210, 205, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 96, y + 2);
    ctx.quadraticCurveTo(x + 6, y - 14, x + 104, y + 2);
    ctx.stroke();
    // The lantern's pool on the wet stone, and the contact shadow of the coat.
    const pool = ctx.createRadialGradient(x + 40, y + 6, 6, x + 40, y + 6, 120);
    pool.addColorStop(0, 'rgba(255, 226, 168, 0.22)');
    pool.addColorStop(0.55, 'rgba(140, 190, 170, 0.08)');
    pool.addColorStop(1, 'rgba(30, 70, 80, 0)');
    ctx.fillStyle = pool;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 2, y + 2, 52, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(2, 8, 12, 0.55)';
    ctx.fill();
    ctx.restore();
  }

  drawEnemies(ctx) {
    const combat = this.combat;
    const count = combat.enemies.length;
    const slots = ENEMY_SLOTS[Math.min(2, Math.max(0, count - 1))];
    this.hits.enemies = [];
    const aimed = this.selected >= 0 && CARDS[combat.piles.hand[this.selected]?.id ?? '']?.target === 'enemy';
    combat.enemies.forEach((enemy, index) => {
      const x = slots[Math.min(index, slots.length - 1)];
      const dead = enemy.dead;
      const mark = aimed && this.hoverEnemy === enemy.slot && !dead;
      const deathFade = this.deaths.find((d) => d.slot === enemy.slot);
      if (dead && !deathFade) return;
      const fade = dead ? deathFade.life : 1;
      ctx.save();
      ctx.globalAlpha = fade * (aimed && !mark ? 0.62 : 1);
      if (mark) {
        const pulse = 0.5 + Math.sin(this.time * 6) * 0.5;
        halo(ctx, x, 300, 130, PALETTE.teal, 0.16);
        ctx.save();
        ctx.strokeStyle = alpha(PALETTE.teal, 0.55 + pulse * 0.35);
        ctx.lineWidth = 2.4;
        ctx.setLineDash([12, 9]);
        ctx.lineDashOffset = -this.time * 40;
        ctx.beginPath();
        ctx.ellipse(x, 316, 96, 118, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const scale = enemy.def.tier === 'boss' ? 1.7 : enemy.def.tier === 'elite' ? 1.4 : 1.22;
      drawEnemyArt(ctx, enemy.art, x, 352, scale, this.time, { hurt: enemy.hurt * 0.9 });
      if (enemy.hurt > 0) enemy.hurt = Math.max(0, enemy.hurt - 0.06);

      // Shadow under the feet.
      ctx.save();
      ctx.globalAlpha = 0.35 * fade;
      ctx.fillStyle = '#04121a';
      ctx.beginPath();
      ctx.ellipse(x, 354, 64 * scale, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Intent, above the head.
      if (!dead && combat.phase !== 'won') {
        const intent = combat.intentOf(enemy);
        drawIntentBubble(ctx, x, 352 - (ART_HEIGHT[enemy.art] ?? 150) * scale - 34, intent, this.time);
      }

      // Name, health, then the status chips.
      text(ctx, enemy.name, x, 364, {
        size: 15,
        weight: '600',
        color: dead ? alpha(PALETTE.parchment, 0.5) : PALETTE.parchment,
        align: 'center',
        baseline: 'middle',
        shadow: 'rgba(0,0,0,0.75)',
      });
      const barW = 176;
      drawHealthBar(ctx, x - barW / 2, 378, barW, 20, Math.max(0, enemy.hp), enemy.maxHp, { fill: enemy.def.tier === 'boss' ? '#b8452f' : PALETTE.blood });
      if (enemy.block > 0) drawBlockChip(ctx, x + barW / 2 + 20, 386, enemy.block, 13);
      drawStatusRow(ctx, { ...enemy.status, strength: enemy.strength }, x - 18, 414, {});

      this.hits.enemies.push({ slot: enemy.slot, x: x - 74, y: 160, w: 148, h: 270 });
      ctx.restore();
    });
  }

  drawHand(ctx) {
    const combat = this.combat;
    const hand = combat.piles.hand;
    const count = hand.length;
    this.hits.cards = [];
    const order = [];
    for (let i = 0; i < count; i += 1) if (i !== this.hoverCard && i !== this.selected) order.push(i);
    if (this.selected >= 0) order.push(this.selected);
    if (this.hoverCard >= 0) order.push(this.hoverCard);

    order.forEach((index) => {
      const card = hand[index];
      if (!card) return;
      const def = CARDS[card.id];
      const slot = cardSlot(index, count, false);
      const isHover = index === this.hoverCard;
      const isSelected = index === this.selected;
      const ready = combat.refusal(index, this.targetForHighlight()) === null;
      const lift = isHover || isSelected;
      drawCardFace(ctx, def, card.level, slot.x, slot.y - (lift ? 14 : 0), CARD.w, CARD.h, {
        hover: lift ? 1 : 0,
        ready,
        dim: !ready,
        angle: lift ? 0 : slot.angle,
        selected: isSelected,
        scale: lift ? 1.03 : 1,
      });
      this.hits.cards.push({ index, ...slot, w: CARD.w, h: CARD.h });
    });
    if (this.selected >= 0) this.drawTargetArrow(ctx);
  }

  targetForHighlight() {
    const slot = this.combat.enemies.findIndex((e) => !e.dead);
    return slot < 0 ? 0 : slot;
  }

  /** The arc from a chosen card to the pointer: where the blow will land. */
  drawTargetArrow(ctx) {
    const card = this.combat.piles.hand[this.selected];
    if (!card) return;
    const slot = cardSlot(this.selected, this.combat.piles.hand.length, false);
    const fromX = slot.x + CARD.w / 2;
    const fromY = slot.y - 16;
    const toX = this.pointer.x;
    const toY = this.pointer.y;
    ctx.save();
    const ctrl = { x: (fromX + toX) / 2, y: Math.min(fromY, toY) - 130 };
    const arcAt = (t) => ({
      x: (1 - t) * (1 - t) * fromX + 2 * (1 - t) * t * ctrl.x + t * t * toX,
      y: (1 - t) * (1 - t) * fromY + 2 * (1 - t) * t * ctrl.y + t * t * toY,
    });
    // A tapered ribbon: a wide, faint wash under a bright spine, drawn as a curve of segments.
    [[9, 0.14], [5, 0.32], [2.4, 0.95]].forEach(([width, opacity]) => {
      ctx.strokeStyle = alpha(PALETTE.teal, opacity);
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i <= 24; i += 1) {
        const point = arcAt(i / 24);
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
      ctx.shadowColor = alpha(PALETTE.teal, 0.7);
      ctx.shadowBlur = width * 2.2;
      ctx.stroke();
    });
    // Embers travelling down the arc toward the mark.
    for (let i = 0; i < 5; i += 1) {
      const t = ((this.time * 0.55 + i * 0.2) % 1);
      const point = arcAt(t);
      ctx.beginPath();
      ctx.arc(point.x, point.y, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(PALETTE.teal, 0.9);
      ctx.fill();
    }
    ctx.beginPath();
    const angle = Math.atan2(toY - Math.min(fromY, toY), toX - (fromX + toX) / 2);
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - Math.cos(angle - 0.5) * 18, toY - Math.sin(angle - 0.5) * 18);
    ctx.lineTo(toX - Math.cos(angle + 0.5) * 18, toY - Math.sin(angle + 0.5) * 18);
    ctx.closePath();
    ctx.fillStyle = alpha(PALETTE.teal, 0.9);
    ctx.fill();
    ctx.restore();
  }

  drawEnergy(ctx) {
    const { x, y, r } = BOARD.energy;
    drawEnergyOrb(ctx, x, y, r, this.combat.player.energy, this.combat.player.maxEnergy, this.time);
  }

  drawEndTurn(ctx) {
    const rect = { ...BOARD.endTurn };
    const hover = this.pointer.x >= rect.x && this.pointer.x <= rect.x + rect.w && this.pointer.y >= rect.y && this.pointer.y <= rect.y + rect.h;
    drawButton(ctx, rect, 'END TURN', { primary: true, hover: hover ? 1 : 0, icon: 'chevron', size: 14 });
    this.hits.buttons.push({ ...rect, action: 'end-turn' });
  }

  drawPiles(ctx) {
    const drawPile = this.combat.piles.draw.length + this.combat.piles.hand.length;
    const discard = this.combat.piles.discard.length;
    drawCardBack(ctx, BOARD.drawPile.x - 20, BOARD.drawPile.y - 26, 40, 52, { count: this.combat.piles.draw.length });
    text(ctx, 'DRAW', BOARD.drawPile.x, BOARD.drawPile.y - 36, {
      size: 9.5,
      weight: '700',
      color: alpha(PALETTE.muted, 1),
      align: 'center',
      spacing: 1.4,
      baseline: 'middle',
    });
    drawCardBack(ctx, BOARD.discardPile.x - 20, BOARD.discardPile.y - 26, 40, 52, { count: discard, empty: discard === 0 });
    text(ctx, 'DISCARD', BOARD.discardPile.x, BOARD.discardPile.y - 36, {
      size: 9.5,
      weight: '700',
      color: alpha(PALETTE.muted, 1),
      align: 'center',
      spacing: 1.4,
      baseline: 'middle',
    });
    return drawPile;
  }

  drawBanner(ctx) {
    const life = clamp(this.banner.life, 0, 1.4);
    const a = Math.min(1, life * 1.6);
    ctx.save();
    ctx.globalAlpha = a;
    text(ctx, this.banner.text, 640, 120, {
      size: 30,
      weight: '600',
      font: '"Iowan Old Style", Palatino, Georgia, serif',
      color: alpha(PALETTE.brassLight, 0.85),
      align: 'center',
      baseline: 'middle',
      spacing: 8,
      shadow: 'rgba(0,0,0,0.9)',
    });
    ctx.restore();
  }

  drawFloats(ctx) {
    this.floats.forEach((f) => {
      const a = clamp(f.life / 1.15, 0, 1);
      const pop = f.life > 0.9 ? lerp(1.5, 1, (1.15 - f.life) / 0.25) : 1;
      text(ctx, f.label, f.x, f.y, {
        size: f.size * pop,
        weight: '800',
        font: '"Segoe UI", system-ui, sans-serif',
        color: alpha(f.color, a),
        align: 'center',
        baseline: 'middle',
        shadow: 'rgba(0,0,0,0.95)',
      });
    });
    this.flying.forEach((f) => {
      const t = 1 - f.life / 0.32;
      const x = lerp(f.from.x, f.to.x, easeOut(t));
      const y = lerp(f.from.y, f.to.y, easeOut(t)) - Math.sin(t * Math.PI) * 60;
      ctx.save();
      ctx.globalAlpha = 1 - t * 0.7;
      drawCardFace(ctx, f.def, f.level, x - 60, y - 84, 120, 168, { scale: 0.75 });
      ctx.restore();
    });
  }

  drawTooltip(ctx) {
    if (this.hoverRelic >= 0) {
      const relic = RELICS[this.game.run.relics[this.hoverRelic]];
      const box = this.relicBox(this.hoverRelic);
      drawTooltip(ctx, box.x, box.y + 40, relic.name, [relic.text]);
      return;
    }
    if (this.hoverEnemy >= 0) {
      const enemy = this.combat.enemies[this.hoverEnemy];
      const intent = this.combat.intentOf(enemy);
      const point = this.enemyPoint(this.hoverEnemy);
      drawTooltip(ctx, point.x - 40, point.y, enemy.name, [intentText(intent), `Health ${Math.max(0, enemy.hp)} / ${enemy.maxHp}`]);
      return;
    }
    if (this.hoverCard >= 0) {
      const card = this.combat.piles.hand[this.hoverCard];
      const def = CARDS[card.id];
      const slot = cardSlot(this.hoverCard, this.combat.piles.hand.length, true);
      drawTooltip(ctx, this.pointer.x + 26, this.pointer.y - 8, def.nameAt(card.level), [
        `${def.type.toUpperCase()} · ${def.cost} ENERGY`,
        def.textAt(card.level),
      ]);
    }
  }
}

function combatTurn(scene) {
  return scene.combat.turn;
}

function verticalGold(ctx, x, y, size) {
  const g = ctx.createLinearGradient(x, y, x, y + size);
  g.addColorStop(0, '#fbe6a8');
  g.addColorStop(0.5, PALETTE.gold);
  g.addColorStop(1, '#a97a35');
  return g;
}
