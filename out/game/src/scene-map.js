// The descent's map, laid out as a column of floors: the keeper's own room at the bottom, the vault
// at the top, and every stairway between them drawn so the road ahead is readable at a glance.

import { FONT, PALETTE, RULES } from './config.js';
import { CARDS } from './cards.js';
import { RELICS } from './relics.js';
import { alpha, clamp, fillRound, halo, panel, strokeRound, text, easeOut } from './draw.js';
import { archiveBackdrop, drawMotes, drawRoomIcon } from './art.js';
import { drawEmblem } from './emblems.js';
import { drawHealthBar, drawStatusRow, drawButton, drawTooltip } from './ui.js';
import { roomsOf } from './map.js';

const MAP = { x0: 392, dx: 128, top: 108, bottom: 648, columns: RULES.mapColumns };

/** Where a room sits on the board: its column and its depth. */
function roomPoint(floor, col) {
  const y = MAP.bottom - (floor / (RULES.mapFloors - 1)) * (MAP.bottom - MAP.top);
  // The road wanders a little: each floor's rooms lean against its neighbours, never in a ruler line.
  const base = MAP.x0 + 40 + (col / (MAP.columns - 1)) * (MAP.dx * (MAP.columns - 1));
  const drift = Math.sin(floor * 1.7 + col * 2.1) * 20 + Math.cos(floor * 0.9 + col) * 8;
  return { x: base + drift, y };
}

/** The stairway the chart is pinned to: an illustrated shaft of steps and arches behind the rooms. */
function drawShaft(ctx, time) {
  const top = 96;
  const bottom = 690;
  const left = 344;
  const width = 582;
  for (let i = 0; i < 14; i += 1) {
    const t = i / 13;
    const y = bottom - t * (bottom - top);
    const inset = 30 + t * 90;
    ctx.strokeStyle = `rgba(120, 190, 195, ${0.05 + t * 0.05})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(left + inset, y);
    ctx.lineTo(left + width - inset, y);
    ctx.stroke();
    ctx.fillStyle = `rgba(8, 24, 34, ${0.10 + t * 0.12})`;
    ctx.fillRect(left + inset, y - 5, width - inset * 2, 5);
  }
  // Two arches receding up the shaft, and the lamp at the very bottom of it.
  [0.28, 0.62].forEach((t) => {
    const y = bottom - t * (bottom - top);
    const w = 260 - t * 90;
    ctx.strokeStyle = `rgba(120, 200, 200, ${0.10 - t * 0.03})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left + width / 2 - w / 2, y);
    ctx.quadraticCurveTo(left + width / 2, y - w * 0.5, left + width / 2 + w / 2, y);
    ctx.stroke();
  });
  halo(ctx, left + width / 2, bottom - 16, 190, PALETTE.brass, 0.16 + Math.sin(time * 1.4) * 0.02);
}

const KIND_LABEL = {
  battle: 'Battle',
  elite: 'Elite',
  rest: 'Camp',
  treasure: 'Reliquary',
  boss: 'The Hollow Lantern',
};

const KIND_NOTE = {
  battle: 'A fight in the dark',
  elite: 'A harder fight, pays a relic',
  rest: 'Heal, or sharpen a card',
  treasure: 'Gold and a relic',
  boss: 'The lantern below waits',
};

export class MapScene {
  constructor(game) {
    this.game = game;
    this.time = 0;
    this.hover = null;
    this.pointer = { x: 0, y: 0 };
    this.hits = { rooms: [], buttons: [] };
    this.reveal = 0;
  }

  get run() {
    return this.game.run;
  }

  onPointer(x, y) {
    this.pointer = { x, y };
    this.hover = null;
    this.hits.rooms.forEach((hit) => {
      if (Math.hypot(x - hit.x, y - hit.y) <= 26) this.hover = hit;
    });
  }

  onClick(x, y) {
    this.onPointer(x, y);
    if (this.hover && this.hover.available) {
      this.game.audio?.play('click');
      this.game.enterRoom(this.hover.id);
    }
  }

  onKey() {}

  update(dt) {
    this.time += dt;
    this.reveal = Math.min(1, this.reveal + dt * 1.6);
  }

  draw(ctx) {
    const run = this.run;
    ctx.drawImage(archiveBackdrop(ctx), 0, 0);
    ctx.fillStyle = 'rgba(4, 10, 16, 0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    drawMotes(ctx, this.time, 30, 5);

    this.drawHeader(ctx);
    this.drawSidebar(ctx);
    this.drawMap(ctx);
    this.drawDetail(ctx);
  }

  drawHeader(ctx) {
    text(ctx, 'LANTERNFALL', 40, 44, {
      size: 13,
      weight: '700',
      color: alpha(PALETTE.brassLight, 0.8),
      spacing: 5,
      baseline: 'middle',
    });
    text(ctx, this.run.depthName, 40, 72, {
      size: 30,
      weight: '400',
      font: FONT.serif,
      color: PALETTE.parchment,
      baseline: 'middle',
    });
    text(ctx, 'Choose a stairway.', 40, 98, {
      size: 13,
      color: alpha(PALETTE.muted, 0.95),
      baseline: 'middle',
    });
  }

  drawSidebar(ctx) {
    const run = this.run;
    const box = { x: 28, y: 120, w: 288, h: 168 };
    panel(ctx, box.x, box.y, box.w, box.h, { radius: 14, fill: ['rgba(15, 38, 52, 0.92)', 'rgba(6, 18, 27, 0.96)'] });
    text(ctx, 'THE LANTERNKEEPER', box.x + 16, box.y + 22, {
      size: 10.5,
      weight: '700',
      color: PALETTE.brassLight,
      spacing: 2,
      baseline: 'middle',
    });
    drawHealthBar(ctx, box.x + 16, box.y + 34, 196, 20, run.hp, run.maxHp, { fill: PALETTE.blood });
    drawStatusRow(ctx, {}, box.x + 26, box.y + 72);
    text(ctx, 'GOLD', box.x + 16, box.y + 96, { size: 9.5, weight: '700', color: alpha(PALETTE.muted, 0.85), spacing: 1.6, baseline: 'middle' });
    text(ctx, String(run.gold), box.x + 58, box.y + 96, { size: 15, weight: '700', color: PALETTE.gold, baseline: 'middle' });
    text(ctx, 'DECK', box.x + 128, box.y + 96, { size: 9.5, weight: '700', color: alpha(PALETTE.muted, 0.85), spacing: 1.6, baseline: 'middle' });
    text(ctx, String(run.deck.length), box.x + 172, box.y + 96, { size: 15, weight: '700', color: PALETTE.parchment, baseline: 'middle' });
    text(ctx, 'RELICS', box.x + 16, box.y + 124, { size: 9.5, weight: '700', color: alpha(PALETTE.muted, 0.85), spacing: 1.6, baseline: 'middle' });
    if (run.relics.length === 0) {
      text(ctx, 'none', box.x + 16, box.y + 148, { size: 12, color: alpha(PALETTE.muted, 0.6), baseline: 'middle' });
    }
    run.relics.forEach((id, i) => {
      const relic = RELICS[id];
      const x = box.x + 24 + i * 34;
      ctx.beginPath();
      ctx.arc(x, box.y + 146, 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 22, 30, 0.95)';
      ctx.fill();
      ctx.strokeStyle = alpha(PALETTE.brass, 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawEmblem(ctx, relic.emblem, x, box.y + 146, 15, alpha(PALETTE.brassLight, 0.9));
    });

    // The legend: every room kind, so the marks on the road are never a puzzle.
    const legend = { x: 28, y: 306, w: 288, h: 214 };
    panel(ctx, legend.x, legend.y, legend.w, legend.h, { radius: 14, fill: ['rgba(12, 30, 42, 0.85)', 'rgba(5, 14, 21, 0.95)'] });
    text(ctx, 'THE ROAD', legend.x + 16, legend.y + 22, { size: 9.5, weight: '700', color: alpha(PALETTE.muted, 0.9), spacing: 2, baseline: 'middle' });
    ['battle', 'elite', 'rest', 'treasure', 'boss'].forEach((kind, i) => {
      const y = legend.y + 50 + i * 32;
      ctx.beginPath();
      ctx.arc(legend.x + 34, y, 13, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 24, 33, 0.95)';
      ctx.fill();
      strokeRound(ctx, legend.x + 21, y - 13, 26, 26, 13, alpha(PALETTE.brass, 0.4), 1.2);
      drawRoomIcon(ctx, kind, legend.x + 34, y, 15, alpha(PALETTE.parchment, 0.85));
      text(ctx, KIND_LABEL[kind], legend.x + 58, y - 5, { size: 13, weight: '600', color: PALETTE.parchment, baseline: 'middle' });
      text(ctx, KIND_NOTE[kind], legend.x + 58, y + 10, { size: 11, color: alpha(PALETTE.parchment, 0.75), baseline: 'middle' });
    });
  }

  drawMap(ctx) {
    const run = this.run;
    const rooms = roomsOf(run.floors);
    const available = new Set(run.choices.map((r) => r.id));
    const visited = new Set(rooms.filter((r) => r.visited).map((r) => r.id));
    this.hits.rooms = [];

    // The map's own panel, so the road reads as a chart on the wall.
    panel(ctx, 330, 76, 610, 620, {
      radius: 18,
      fill: ['rgba(10, 26, 37, 0.86)', 'rgba(4, 12, 19, 0.94)'],
      border: alpha(PALETTE.teal, 0.18),
    });

    drawShaft(ctx, this.time);

    // Stairways first, under the rooms.
    rooms.forEach((room) => {
      const from = roomPoint(room.floor, room.col);
      room.next.forEach((id) => {
        const to = rooms.find((r) => r.id === id);
        if (!to) return;
        const end = roomPoint(to.floor, to.col);
        const live = visited.has(room.id) && visited.has(to.id);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(from.x, from.y - 17);
        ctx.quadraticCurveTo((from.x + end.x) / 2 + 10, (from.y + end.y) / 2, end.x, end.y + 17);
        ctx.strokeStyle = live ? alpha(PALETTE.teal, 0.8) : 'rgba(170, 205, 215, 0.5)';
        ctx.lineWidth = live ? 2.8 : 1.6;
        if (!live) ctx.setLineDash([4, 6]);
        if (live) {
          ctx.shadowColor = alpha(PALETTE.teal, 0.7);
          ctx.shadowBlur = 10;
        }
        ctx.stroke();
        ctx.restore();
        // Small pins where a stairway leaves and lands, so a branch never floats free.
        [from, end].forEach((node, i) => {
          ctx.beginPath();
          ctx.arc(node.x, node.y + (i === 0 ? -17 : 17), 2.6, 0, Math.PI * 2);
          ctx.fillStyle = live ? alpha(PALETTE.teal, 0.9) : 'rgba(170, 205, 215, 0.55)';
          ctx.fill();
        });
      });
    });

    // Then the rooms themselves.
    rooms.forEach((room) => {
      const point = roomPoint(room.floor, room.col);
      const isCurrent = run.current === room.id;
      const canEnter = available.has(room.id);
      const seen = visited.has(room.id);
      const pulse = 0.5 + Math.sin(this.time * 2.6 + room.floor) * 0.5;
      const r = room.kind === 'boss' ? 24 : 20;

      if (canEnter) {
        halo(ctx, point.x, point.y, 44 + pulse * 10, PALETTE.brass, 0.24 + pulse * 0.14);
      }
      ctx.beginPath();
      ctx.arc(point.x, point.y, r, 0, Math.PI * 2);
      const fill = seen
        ? ctx.createLinearGradient(point.x, point.y - r, point.x, point.y + r)
        : ctx.createLinearGradient(point.x, point.y - r, point.x, point.y + r);
      fill.addColorStop(0, seen ? 'rgba(28, 68, 74, 0.95)' : 'rgba(14, 32, 43, 0.96)');
      fill.addColorStop(1, seen ? 'rgba(11, 34, 40, 0.98)' : 'rgba(6, 17, 24, 0.98)');
      ctx.fillStyle = fill;
      ctx.fill();
      const stroke = isCurrent ? PALETTE.gold : canEnter ? alpha(PALETTE.brass, 0.85) : seen ? alpha(PALETTE.teal, 0.5) : 'rgba(150, 180, 190, 0.28)';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = isCurrent ? 3 : canEnter ? 2 : 1.4;
      ctx.stroke();
      drawRoomIcon(
        ctx,
        room.kind,
        point.x,
        point.y,
        room.kind === 'boss' ? 26 : 21,
        isCurrent ? PALETTE.parchment : canEnter ? PALETTE.brassLight : seen ? alpha(PALETTE.teal, 0.85) : alpha(PALETTE.parchment, 0.45),
      );

      this.hits.rooms.push({ ...point, id: room.id, kind: room.kind, available: canEnter });
    });

    // The keeper's own mark, standing in the room they hold.
    if (!run.current) {
      const start = roomPoint(0, 1.5);
      halo(ctx, start.x, start.y - 26, 26, PALETTE.brassLight, 0.35);
    }
  }

  drawDetail(ctx) {
    const run = this.run;
    const box = { x: 962, y: 118, w: 290, h: 386 };
    panel(ctx, box.x, box.y, box.w, box.h, { radius: 14, fill: ['rgba(15, 38, 52, 0.92)', 'rgba(6, 18, 27, 0.96)'] });
    const room = this.hover ? run.roomById(this.hover.id) : null;
    text(ctx, room ? KIND_LABEL[room.kind].toUpperCase() : 'THE ARCHIVE', box.x + 18, box.y + 26, {
      size: 11,
      weight: '700',
      color: PALETTE.brassLight,
      spacing: 2,
      baseline: 'middle',
    });
    if (room) {
      drawRoomIcon(ctx, room.kind, box.x + 44, box.y + 78, 40, alpha(PALETTE.brass, 0.9));
      text(ctx, KIND_LABEL[room.kind], box.x + 18, box.y + 126, { size: 19, weight: '600', font: FONT.serif, color: PALETTE.parchment, baseline: 'middle' });
      const note = KIND_NOTE[room.kind];
      const words = note.split(' ');
      let line = '';
      const lines = [];
      words.forEach((word) => {
        const attempt = line ? `${line} ${word}` : word;
        if (attempt.length > 30) {
          lines.push(line);
          line = word;
        } else line = attempt;
      });
      lines.push(line);
      lines.forEach((l, i) => {
        text(ctx, l, box.x + 18, box.y + 156 + i * 20, { size: 13.5, color: alpha(PALETTE.parchment, 0.85), baseline: 'middle' });
      });
      text(ctx, `FLOOR ${room.floor + 1}`, box.x + 18, box.y + 250, { size: 10, weight: '700', color: alpha(PALETTE.muted, 0.9), spacing: 1.6, baseline: 'middle' });
      const canEnter = run.choices.some((r) => r.id === room.id);
      text(ctx, canEnter ? 'A stairway from where you stand.' : 'No path from here yet.', box.x + 18, box.y + 274, {
        size: 12,
        color: canEnter ? alpha(PALETTE.teal, 0.95) : alpha(PALETTE.muted, 0.7),
        baseline: 'middle',
      });
    } else {
      drawRoomIcon(ctx, 'boss', box.x + 44, box.y + 74, 44, alpha(PALETTE.brass, 0.85));
      text(ctx, 'The Hollow Lantern', box.x + 18, box.y + 124, { size: 19, font: FONT.serif, color: PALETTE.parchment, baseline: 'middle' });
      text(ctx, 'Twelve floors below the archive, a', box.x + 18, box.y + 152, { size: 12.5, color: alpha(PALETTE.parchment, 0.75), baseline: 'middle' });
      text(ctx, 'lantern waits with an eye open.', box.x + 18, box.y + 170, { size: 12.5, color: alpha(PALETTE.parchment, 0.75), baseline: 'middle' });
      text(ctx, 'Hover a room to read what waits.', box.x + 18, box.y + 208, { size: 12, color: alpha(PALETTE.muted, 0.9), baseline: 'middle' });
      const reached = run.floors.filter((floor) => floor.some((r) => r.visited)).length;
      text(ctx, `FLOOR ${reached} OF ${RULES.mapFloors}`, box.x + 18, box.y + 250, {
        size: 10,
        weight: '700',
        color: alpha(PALETTE.muted, 0.95),
        spacing: 1.8,
        baseline: 'middle',
      });
      fillRound(ctx, box.x + 18, box.y + 266, box.w - 36, 8, 4, 'rgba(6, 18, 26, 0.9)');
      fillRound(ctx, box.x + 18, box.y + 266, Math.max(8, (box.w - 36) * (reached / RULES.mapFloors)), 8, 4, alpha(PALETTE.teal, 0.9));
    }

    // The deck, listed by name: what the keeper is bringing down.
    const deckBox = { x: 962, y: 520, w: 290, h: 172 };
    panel(ctx, deckBox.x, deckBox.y, deckBox.w, deckBox.h, { radius: 14, fill: ['rgba(12, 30, 42, 0.85)', 'rgba(5, 14, 21, 0.95)'] });
    text(ctx, `DECK · ${run.deck.length} CARDS`, deckBox.x + 16, deckBox.y + 22, { size: 9.5, weight: '700', color: alpha(PALETTE.muted, 0.9), spacing: 1.8, baseline: 'middle' });
    const counts = new Map();
    run.deck.forEach((c) => counts.set(c.id, (counts.get(c.id) ?? 0) + 1));
    const shown = [...counts.entries()].slice(0, 6);
    shown.forEach(([id, count], i) => {
      const def = CARDS[id];
      const y = deckBox.y + 48 + i * 18;
      text(ctx, `${count}×`, deckBox.x + 16, y, { size: 11, weight: '700', color: alpha(PALETTE.brass, 0.95), baseline: 'middle' });
      text(ctx, def.name, deckBox.x + 42, y, { size: 12, color: alpha(PALETTE.parchment, 0.9), baseline: 'middle' });
    });
    if (counts.size > shown.length) {
      text(ctx, `and ${counts.size - shown.length} more kinds below`, deckBox.x + 16, deckBox.y + 48 + shown.length * 18, {
        size: 11,
        color: alpha(PALETTE.muted, 0.9),
        baseline: 'middle',
      });
    }
  }
}

export { roomPoint };
