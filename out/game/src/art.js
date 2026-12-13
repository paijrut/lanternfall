// The game's own art, drawn with paths and gradients: the flooded archive behind the board, the
// Lanternkeeper, each enemy, the card emblems and the map's room icons. No image files, no fonts
// from the network: every pencil stroke here is code.

import { PALETTE, FONT, VIEW } from './config.js';
import { alpha, halo, roundRectPath, fillRound, strokeRound, clamp, text } from './draw.js';
import { makeRandom } from './random.js';

let backdrop = null;

/** The archive behind every board: painted once into an offscreen canvas, then blitted. */
export function archiveBackdrop(ctx) {
  if (backdrop) return backdrop;
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#061019');
  sky.addColorStop(0.45, '#0a1e2b');
  sky.addColorStop(0.78, '#0c2534');
  sky.addColorStop(1, '#050d14');
  c.fillStyle = sky;
  c.fillRect(0, 0, VIEW.width, VIEW.height);

  // Distant light shafts falling through a broken roof.
  c.save();
  for (let i = 0; i < 5; i += 1) {
    const x = 180 + i * 236;
    const shaft = c.createLinearGradient(x, 0, x - 90, VIEW.height);
    shaft.addColorStop(0, 'rgba(120, 205, 210, 0.16)');
    shaft.addColorStop(0.55, 'rgba(90, 170, 180, 0.05)');
    shaft.addColorStop(1, 'rgba(60, 120, 140, 0)');
    c.fillStyle = shaft;
    c.beginPath();
    c.moveTo(x - 40, 0);
    c.lineTo(x + 70, 0);
    c.lineTo(x - 40, VIEW.height);
    c.lineTo(x - 170, VIEW.height);
    c.closePath();
    c.fill();
  }
  c.restore();

  // Three receding arches, each with a pillar pair: the archive's flooded nave.
  const arches = [
    { x: 640, w: 620, top: 120, h: 470, tint: 'rgba(21, 54, 72, 0.55)', line: 'rgba(96, 175, 185, 0.16)' },
    { x: 640, w: 900, top: 92, h: 560, tint: 'rgba(16, 42, 58, 0.40)', line: 'rgba(96, 175, 185, 0.11)' },
    { x: 640, w: 1180, top: 70, h: 640, tint: 'rgba(12, 33, 46, 0.30)', line: 'rgba(96, 175, 185, 0.07)' },
  ];
  arches.forEach((arch) => {
    c.save();
    c.beginPath();
    c.moveTo(arch.x - arch.w / 2, arch.top + arch.h);
    c.lineTo(arch.x - arch.w / 2, arch.top + arch.w * 0.42);
    c.quadraticCurveTo(arch.x - arch.w / 2, arch.top, arch.x, arch.top);
    c.quadraticCurveTo(arch.x + arch.w / 2, arch.top, arch.x + arch.w / 2, arch.top + arch.w * 0.42);
    c.lineTo(arch.x + arch.w / 2, arch.top + arch.h);
    c.closePath();
    c.fillStyle = arch.tint;
    c.fill();
    c.strokeStyle = arch.line;
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  });

  // The nave's floor: flagged stone under the water line, with a scatter of drowned debris.
  const floorTop = 470;
  const stoneFloor = c.createLinearGradient(0, floorTop, 0, VIEW.height);
  stoneFloor.addColorStop(0, 'rgba(29, 61, 78, 0.9)');
  stoneFloor.addColorStop(1, 'rgba(6, 18, 26, 0.95)');
  c.fillStyle = stoneFloor;
  c.fillRect(0, floorTop, VIEW.width, VIEW.height - floorTop);
  c.strokeStyle = 'rgba(120, 190, 195, 0.10)';
  c.lineWidth = 1;
  for (let i = -6; i <= 18; i += 1) {
    c.beginPath();
    c.moveTo(420 + i * 60, floorTop);
    c.lineTo(420 + i * 170, VIEW.height);
    c.stroke();
  }
  for (let i = 0; i < 7; i += 1) {
    const y = floorTop + Math.pow(i / 7, 1.7) * (VIEW.height - floorTop);
    c.strokeStyle = `rgba(120, 190, 195, ${0.11 - i * 0.012})`;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(VIEW.width, y);
    c.stroke();
  }

  // Bookshelves and doorways low on the wall, hinted rather than drawn.
  const rng = makeRandom(20261212);
  for (let i = 0; i < 26; i += 1) {
    const x = rng.range(0, VIEW.width);
    const w = rng.range(6, 22);
    const h = rng.range(30, 110);
    const y = VIEW.height - rng.range(80, 210);
    c.fillStyle = `rgba(30, 68, 88, ${rng.range(0.25, 0.5)})`;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(160, 220, 220, 0.05)';
    c.fillRect(x, y, w, 2);
  }

  // Standing water: a pale band with the arches reflected in it.
  const water = c.createLinearGradient(0, 560, 0, VIEW.height);
  water.addColorStop(0, 'rgba(58, 122, 134, 0.34)');
  water.addColorStop(0.4, 'rgba(26, 70, 86, 0.42)');
  water.addColorStop(1, 'rgba(6, 18, 26, 0.72)');
  c.fillStyle = water;
  c.fillRect(0, 560, VIEW.width, VIEW.height - 560);
  for (let i = 0; i < 26; i += 1) {
    const y = 566 + i * 6;
    c.strokeStyle = `rgba(150, 225, 225, ${0.045 - i * 0.0012})`;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, y + Math.sin(i) * 3);
    for (let x = 0; x <= VIEW.width; x += 40) c.lineTo(x, y + Math.sin((x + i * 30) / 90) * 3.4);
    c.stroke();
  }

  // A whisper of noise, so the wide dark gradients do not band.
  const dither = makeRandom(4242);
  for (let i = 0; i < 9000; i += 1) {
    const x = dither.range(0, VIEW.width);
    const y = dither.range(0, VIEW.height);
    c.fillStyle = `rgba(170, 220, 225, ${dither.range(0.01, 0.04)})`;
    c.fillRect(x, y, 1, 1);
  }

  // Vignette, so the board's own widgets always read against the dark.
  const vignette = c.createRadialGradient(420, VIEW.height * 0.42, 200, 420, VIEW.height * 0.5, 820);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(0.7, 'rgba(2, 7, 12, 0.45)');
  vignette.addColorStop(1, 'rgba(1, 4, 8, 0.86)');
  c.fillStyle = vignette;
  c.fillRect(0, 0, VIEW.width, VIEW.height);

  backdrop = canvas;
  return backdrop;
}

/** Dust motes drifting up the shafts of light, a function of the frame's own time. */
export function drawMotes(ctx, time, count = 46, seed = 7) {
  const rng = makeRandom(seed);
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const baseX = rng.range(0, VIEW.width);
    const speed = rng.range(6, 20);
    const size = rng.range(0.8, 2.6);
    const phase = rng.range(0, Math.PI * 2);
    const x = baseX + Math.sin(time * 0.4 + phase) * 18;
    const y = ((VIEW.height - ((time * speed + rng.range(0, VIEW.height)) % VIEW.height)) + VIEW.height) % VIEW.height;
    ctx.fillStyle = `rgba(180, 240, 235, ${0.10 + Math.sin(time + phase) * 0.06})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The Lanternkeeper: a stooped warden in a patched coat, one hand on a lantern that never dies. */
export function drawKeeper(ctx, x, y, time, hurt = 0) {
  ctx.save();
  ctx.translate(x, y);
  const sway = Math.sin(time * 1.1) * 2;
  ctx.translate(sway, 0);

  // The lantern's light first, so the figure is lit by it.
  halo(ctx, 46, -46, 132, PALETTE.brass, 0.26);
  halo(ctx, 46, -46, 46, PALETTE.brassLight, 0.5);

  // Coat: a wide trapezoid with a ragged hem.
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(-20, -96);
  ctx.quadraticCurveTo(0, -120, 20, -96);
  ctx.lineTo(34, 0);
  ctx.lineTo(18, -6);
  ctx.lineTo(8, 2);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-22, 2);
  ctx.closePath();
  const coat = ctx.createLinearGradient(-34, -110, 34, 0);
  coat.addColorStop(0, '#22404f');
  coat.addColorStop(0.5, '#152d3a');
  coat.addColorStop(1, '#0c1b24');
  ctx.fillStyle = coat;
  ctx.fill();
  ctx.strokeStyle = 'rgba(87, 212, 196, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Shoulder cape and hood.
  ctx.beginPath();
  ctx.moveTo(-26, -92);
  ctx.quadraticCurveTo(0, -116, 26, -92);
  ctx.quadraticCurveTo(10, -104, 0, -104);
  ctx.quadraticCurveTo(-12, -104, -26, -92);
  ctx.closePath();
  ctx.fillStyle = '#254c5c';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-22, -98);
  ctx.quadraticCurveTo(-24, -140, 4, -142);
  ctx.quadraticCurveTo(28, -138, 24, -100);
  ctx.quadraticCurveTo(4, -112, -22, -98);
  ctx.closePath();
  ctx.fillStyle = '#1b3a48';
  ctx.fill();
  ctx.strokeStyle = 'rgba(87, 212, 196, 0.4)';
  ctx.stroke();

  // Face in the hood's dark, with the eyes catching the lantern.
  ctx.fillStyle = '#08151d';
  ctx.beginPath();
  ctx.ellipse(2, -114, 13, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassLight;
  ctx.beginPath();
  ctx.arc(-3, -116, 1.9, 0, Math.PI * 2);
  ctx.arc(8, -116, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // The lantern arm and the lantern itself.
  ctx.strokeStyle = '#1f4250';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, -92);
  ctx.lineTo(38, -66);
  ctx.stroke();

  const flicker = 1 + Math.sin(time * 9) * 0.06 + Math.sin(time * 23) * 0.03;
  ctx.save();
  ctx.translate(40, -54);
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -18, 7, Math.PI, 0);
  ctx.stroke();
  fillRound(ctx, -12, -14, 24, 30, 5, 'rgba(20, 40, 48, 0.95)');
  strokeRound(ctx, -12, -14, 24, 30, 5, PALETTE.brassDark, 1.6);
  const flame = ctx.createRadialGradient(0, 2, 1, 0, 2, 16 * flicker);
  flame.addColorStop(0, '#fff6d8');
  flame.addColorStop(0.4, PALETTE.brassLight);
  flame.addColorStop(1, alpha(PALETTE.brass, 0));
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(0, 2, 15 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // A hurt flash, for the frame a hit lands on.
  if (hurt > 0) {
    ctx.globalAlpha = hurt * 0.5;
    ctx.fillStyle = PALETTE.bloodBright;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-20, -96);
    ctx.quadraticCurveTo(0, -120, 20, -96);
    ctx.lineTo(34, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** How tall each silhouette stands above its feet, for placing an intent bubble over its head. */
export const ART_HEIGHT = { acolyte: 168, crawler: 124, hound: 114, warden: 180, choir: 166, lantern: 250 };

/** Each enemy's silhouette, keyed by the `art` field of its definition. */
export function drawEnemyArt(ctx, art, x, y, scale, time, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const hurt = opts.hurt ?? 0;
  const breathe = Math.sin(time * 1.6) * 2;

  ctx.translate(0, breathe * 0.4);
  if (art === 'acolyte') drownedAcolyte(ctx, time);
  else if (art === 'crawler') barnacleCrawler(ctx, time);
  else if (art === 'hound') siltHound(ctx, time);
  else if (art === 'warden') gutteredWarden(ctx, time);
  else if (art === 'choir') choirBelow(ctx, time);
  else if (art === 'lantern') hollowLantern(ctx, time);
  else drownedAcolyte(ctx, time);
  // The keeper's lantern is the only warm light in the room: a rim of it along each shape's edge.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx, -74, -64, 132, PALETTE.brassLight, 0.20);
  ctx.restore();
  if (hurt > 0) {
    ctx.globalAlpha = hurt * 0.55;
    ctx.fillStyle = PALETTE.bloodBright;
    ctx.beginPath();
    ctx.ellipse(0, -60, 52, 70, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}


/** Fill a shape twice: a shaded gradient body, then the lantern's warm rim inside its own edge. */
function shadedShape(ctx, build, shades, opts = {}) {
  const top = opts.top ?? -180;
  const bottom = opts.bottom ?? 4;
  ctx.save();
  ctx.beginPath();
  build(ctx);
  const body = ctx.createLinearGradient(0, top, 0, bottom);
  body.addColorStop(0, shades.lit);
  body.addColorStop(0.5, shades.mid);
  body.addColorStop(1, shades.dark);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.clip();
  // The keeper's lantern is the only warm light: it falls on every left edge in the room.
  const rim = ctx.createLinearGradient(-90, -40, 40, -60);
  rim.addColorStop(0, 'rgba(255, 231, 179, 0.55)');
  rim.addColorStop(0.4, 'rgba(255, 231, 179, 0.16)');
  rim.addColorStop(1, 'rgba(255, 231, 179, 0)');
  ctx.fillStyle = rim;
  ctx.fillRect(-140, -300, 340, 340);
  // The archive's own cold light on the far side, so shapes turn instead of reading flat.
  const cool = ctx.createLinearGradient(60, -40, -20, -60);
  cool.addColorStop(0, 'rgba(110, 220, 214, 0.28)');
  cool.addColorStop(1, 'rgba(110, 220, 214, 0)');
  ctx.fillStyle = cool;
  ctx.fillRect(-40, -300, 220, 340);
  // Occlusion where the shape meets the water.
  const foot = ctx.createLinearGradient(0, bottom - 46, 0, bottom);
  foot.addColorStop(0, 'rgba(2, 8, 12, 0)');
  foot.addColorStop(1, 'rgba(2, 8, 12, 0.62)');
  ctx.fillStyle = foot;
  ctx.fillRect(-140, bottom - 50, 300, 60);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  build(ctx);
  ctx.strokeStyle = opts.edge ?? 'rgba(3, 12, 17, 0.55)';
  ctx.lineWidth = opts.weight ?? 3;
  ctx.stroke();
  ctx.restore();
}

/** A limb or tendril: a tapered filled shape rather than a pen line. */
function limb(ctx, x0, y0, x1, y1, wide, narrow = 1.5) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const nx = Math.cos(a + Math.PI / 2);
  const ny = Math.sin(a + Math.PI / 2);
  ctx.moveTo(x0 + nx * wide, y0 + ny * wide);
  ctx.lineTo(x1 + nx * narrow, y1 + ny * narrow);
  ctx.lineTo(x1 - nx * narrow, y1 - ny * narrow);
  ctx.lineTo(x0 - nx * wide, y0 - ny * wide);
  ctx.closePath();
}

function drownedAcolyte(ctx, time) {
  // The robe: a heavy bell of wet cloth, its hem in tatters.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(-44, 0);
      c.lineTo(-30, -104);
      c.quadraticCurveTo(0, -124, 30, -104);
      c.lineTo(44, 0);
      c.lineTo(26, -8);
      c.lineTo(12, 2);
      c.lineTo(-4, -7);
      c.lineTo(-20, 2);
      c.lineTo(-34, -6);
      c.closePath();
    },
    { lit: '#4c8b8a', mid: '#22565c', dark: '#0a2229' },
    { top: -120, bottom: 2 },
  );
  // A pale stole down the front, and the stitch marks of a drowned order.
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 224, 200, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, -96);
  ctx.quadraticCurveTo(2, -50, -4, -6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 224, 200, 0.18)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i += 1) {
    const y = -20 - i * 14;
    ctx.beginPath();
    ctx.moveTo(-18, y);
    ctx.lineTo(14, y);
    ctx.stroke();
  }
  ctx.restore();

  // The hood, drawn over the robe's shoulders.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(-30, -96);
      c.quadraticCurveTo(-36, -150, 0, -158);
      c.quadraticCurveTo(34, -150, 28, -96);
      c.quadraticCurveTo(0, -110, -30, -96);
      c.closePath();
    },
    { lit: '#3f7879', mid: '#1c4a52', dark: '#0c262e' },
    { top: -160, bottom: -90 },
  );
  ctx.save();
  ctx.fillStyle = '#030d13';
  ctx.beginPath();
  ctx.ellipse(0, -120, 16, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const glow = 0.65 + Math.sin(time * 2.4) * 0.2;
  halo(ctx, 0, -122, 30, PALETTE.teal, glow * 0.55);
  ctx.fillStyle = '#bff5ec';
  ctx.beginPath();
  ctx.ellipse(-6, -122, 2.8, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(7, -122, 2.8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // The drowned halo behind the hood: a ring of pale weed, not a disc.
  ctx.save();
  ctx.strokeStyle = 'rgba(150, 220, 210, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -128, 40, Math.PI * 0.15, Math.PI * 0.85, true);
  ctx.stroke();
  ctx.restore();

  // A censer on its chain, still burning under water.
  ctx.save();
  ctx.strokeStyle = 'rgba(200, 220, 210, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  limb(ctx, 30, -92, 44, -44, 1.6, 1.2);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(44, -34);
  const cage = ctx.createLinearGradient(0, -14, 0, 12);
  cage.addColorStop(0, '#d9b477');
  cage.addColorStop(1, '#7c5320');
  ctx.fillStyle = cage;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  halo(ctx, 0, 0, 34, PALETTE.brass, 0.45);
  ctx.fillStyle = '#fff2cc';
  ctx.beginPath();
  ctx.ellipse(0, 1 + Math.sin(time * 5) * 1.2, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function barnacleCrawler(ctx, time) {
  const legs = [-30, -16, 4, 20];
  legs.forEach((x0, i) => {
    const swing = Math.sin(time * 2 + i * 1.3) * 5;
    [-1, 1].forEach((side) => {
      shadedShape(
        ctx,
        (c) => limb(c, x0, -34, x0 + side * 26, -16 + swing, 4.6, 2.2),
        { lit: '#3f7b7c', mid: '#234f57', dark: '#0d2830' },
        { top: -40, bottom: 4, weight: 1.6 },
      );
      shadedShape(
        ctx,
        (c) => limb(c, x0 + side * 26, -16 + swing, x0 + side * 40, 2 - swing * 0.4, 3.2, 1.4),
        { lit: '#396f72', mid: '#1e464e', dark: '#0b242c' },
        { top: -20, bottom: 6, weight: 1.4 },
      );
    });
  });
  // Claws, held up like a drowned prayer.
  [-1, 1].forEach((side) => {
    shadedShape(
      ctx,
      (c) => {
        c.moveTo(side * 30, -30);
        c.quadraticCurveTo(side * 56, -52, side * 54, -74);
        c.quadraticCurveTo(side * 40, -80, side * 30, -64);
        c.closePath();
      },
      { lit: '#4a8788', mid: '#245057', dark: '#0c262e' },
      { top: -80, bottom: -28 },
    );
  });
  // The shell: a barnacled dome with a spine of ridges.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(-50, -16);
      c.quadraticCurveTo(-46, -88, 0, -94);
      c.quadraticCurveTo(46, -88, 50, -16);
      c.quadraticCurveTo(0, 10, -50, -16);
      c.closePath();
    },
    { lit: '#5b9a94', mid: '#2a5c62', dark: '#0d262d' },
    { top: -96, bottom: 6 },
  );
  ctx.save();
  ctx.strokeStyle = 'rgba(10, 30, 36, 0.45)';
  ctx.lineWidth = 2;
  [-30, -12, 8, 26].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, -88);
    ctx.quadraticCurveTo(x + 6, -54, x + 2, -22);
    ctx.stroke();
  });
  ctx.fillStyle = 'rgba(226, 238, 222, 0.28)';
  [[-24, -58, 8], [8, -70, 10], [28, -44, 7], [-2, -38, 6], [-38, -32, 5], [18, -26, 4]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  // Eye stalks over the shell.
  [-14, 14].forEach((x) => {
    ctx.save();
    ctx.strokeStyle = '#2f6263';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, -84);
    ctx.lineTo(x * 1.35, -108);
    ctx.stroke();
    ctx.restore();
    halo(ctx, x * 1.35, -110, 16, PALETTE.teal, 0.55);
    ctx.fillStyle = '#c9f7ef';
    ctx.beginPath();
    ctx.arc(x * 1.35, -110, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });
}

function siltHound(ctx, time) {
  // Legs first, so the body sits over them.
  [[-34, 0], [-14, 0.9], [16, 1.6], [34, 2.4]].forEach(([x, phase]) => {
    const swing = Math.sin(time * 3 + phase) * 5;
    [-1, 1].forEach((side) => {
      shadedShape(
        ctx,
        (c) => limb(c, x, -40, x + side * 8 + swing, -8, 5.4, 3),
        { lit: '#3b6f78', mid: '#1f4450', dark: '#0a2029' },
        { top: -46, bottom: 4, weight: 1.6 },
      );
    });
  });
  // Body, heavy at the shoulder.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(-56, -44);
      c.quadraticCurveTo(-40, -76, 4, -74);
      c.quadraticCurveTo(40, -72, 46, -50);
      c.quadraticCurveTo(30, -22, -10, -26);
      c.quadraticCurveTo(-44, -28, -56, -44);
      c.closePath();
    },
    { lit: '#4b8791', mid: '#245662', dark: '#0c222b' },
    { top: -80, bottom: -18 },
  );
  // Head, low and long, with a jaw of teeth.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(30, -62);
      c.quadraticCurveTo(66, -66, 82, -44);
      c.quadraticCurveTo(62, -28, 32, -34);
      c.closePath();
    },
    { lit: '#548f97', mid: '#2a5b65', dark: '#0d242c' },
    { top: -68, bottom: -26 },
  );
  ctx.save();
  ctx.strokeStyle = '#e3ece0';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(46 + i * 6, -42);
    ctx.lineTo(48 + i * 6, -35);
    ctx.stroke();
  }
  // Spine ridge: fins, not spikes on wires.
  ctx.fillStyle = 'rgba(96, 156, 160, 0.85)';
  for (let i = 0; i < 6; i += 1) {
    const x = -40 + i * 15;
    ctx.beginPath();
    ctx.moveTo(x - 6, -70);
    ctx.lineTo(x, -92 - Math.sin(i) * 5);
    ctx.lineTo(x + 7, -69);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  halo(ctx, 54, -52, 20, PALETTE.teal, 0.6);
  ctx.fillStyle = '#d6fbf1';
  ctx.beginPath();
  ctx.arc(54, -52, 4, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.save();
  ctx.strokeStyle = '#2c5a63';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-54, -46);
  ctx.quadraticCurveTo(-78, -60 + Math.sin(time * 2) * 6, -86, -34);
  ctx.stroke();
  ctx.restore();
}

function gutteredWarden(ctx, time) {
  // Cloak behind the plate.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(-48, 2);
      c.lineTo(-42, -92);
      c.quadraticCurveTo(0, -112, 42, -92);
      c.lineTo(48, 2);
      c.closePath();
    },
    { lit: '#33565e', mid: '#1b3841', dark: '#081a21' },
    { top: -100, bottom: 4, weight: 2 },
  );
  // Breastplate.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(-34, -6);
      c.lineTo(-38, -88);
      c.quadraticCurveTo(0, -104, 38, -88);
      c.lineTo(34, -6);
      c.closePath();
    },
    { lit: '#6d8f92', mid: '#3c5f68', dark: '#132c34' },
    { top: -110, bottom: 0 },
  );
  // Rivets and a seam down the plate.
  ctx.save();
  ctx.fillStyle = 'rgba(240, 210, 150, 0.55)';
  [[-22, -22], [22, -22], [-22, -56], [22, -56], [0, -38], [-18, -74], [18, -74]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = 'rgba(8, 20, 26, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.lineTo(0, -10);
  ctx.stroke();
  ctx.restore();
  // Pauldrons over the shoulders.
  [-1, 1].forEach((side) => {
    shadedShape(
      ctx,
      (c) => {
        c.moveTo(side * 22, -92);
        c.quadraticCurveTo(side * 58, -104, side * 60, -78);
        c.quadraticCurveTo(side * 52, -60, side * 24, -66);
        c.closePath();
      },
      { lit: '#7d9a9a', mid: '#44666d', dark: '#163038' },
      { top: -106, bottom: -58 },
    );
  });
  // Helm, visor and the burning slit.
  shadedShape(
    ctx,
    (c) => {
      c.moveTo(-22, -100);
      c.quadraticCurveTo(-24, -146, 0, -152);
      c.quadraticCurveTo(24, -146, 22, -100);
      c.closePath();
    },
    { lit: '#7b9a9b', mid: '#3f636b', dark: '#132e36' },
    { top: -156, bottom: -96 },
  );
  ctx.save();
  ctx.fillStyle = '#08161c';
  ctx.fillRect(-16, -130, 32, 9);
  const slit = 0.65 + Math.sin(time * 3.3) * 0.25;
  halo(ctx, 0, -126, 34, PALETTE.brass, slit * 0.6);
  ctx.fillStyle = '#ffe6ad';
  ctx.fillRect(-13, -128, 26, 4.4);
  // Horns of the office.
  ctx.strokeStyle = '#8a6a38';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(side * 14, -146);
    ctx.quadraticCurveTo(side * 30, -164, side * 24, -178);
    ctx.stroke();
  });
  ctx.restore();
  // The broken lantern-staff in the right hand.
  ctx.save();
  ctx.strokeStyle = '#6f4f24';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(52, 4);
  ctx.lineTo(60, -116);
  ctx.stroke();
  ctx.strokeStyle = '#cfae72';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(60, -130, 13, Math.PI * 0.15, Math.PI * 1.1);
  ctx.stroke();
  halo(ctx, 60, -134, 40, PALETTE.teal, 0.3);
  ctx.restore();
}

function choirBelow(ctx, time) {
  halo(ctx, 0, -90, 150, PALETTE.violet, 0.22);
  // Tendrils under the masks.
  ctx.strokeStyle = alpha(PALETTE.violet, 0.35);
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i += 1) {
    const x = -54 + i * 18;
    ctx.beginPath();
    ctx.moveTo(x, -40);
    ctx.quadraticCurveTo(x + Math.sin(time + i) * 14, -16, x + Math.sin(time * 1.3 + i) * 8, 6);
    ctx.stroke();
  }
  // Three masks, each a pale oval with a singing mouth.
  const masks = [[-44, -104, 0.86, -0.16], [4, -132, 1.08, 0.05], [46, -100, 0.8, 0.18]];
  masks.forEach(([x, y, scale, rot], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot + Math.sin(time * 0.9 + i) * 0.04);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 38, 0, 0, Math.PI * 2);
    const face = ctx.createLinearGradient(0, -38, 0, 38);
    face.addColorStop(0, '#d9d3e8');
    face.addColorStop(1, '#8f86ab');
    ctx.fillStyle = face;
    ctx.fill();
    ctx.strokeStyle = alpha(PALETTE.violet, 0.75);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#2a2238';
    ctx.beginPath();
    ctx.ellipse(-10, -8, 4.4, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -8, 4.4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const open = 5 + Math.sin(time * 4 + i * 2) * 3;
    ctx.beginPath();
    ctx.ellipse(0, 14, 7, open, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1b1626';
    ctx.fill();
    ctx.restore();
  });
}

function hollowLantern(ctx, time) {
  halo(ctx, 0, -80, 220, PALETTE.brass, 0.22);
  halo(ctx, 0, -80, 96, PALETTE.teal, 0.28);
  // Chains from above.
  ctx.strokeStyle = 'rgba(180, 205, 200, 0.35)';
  ctx.lineWidth = 3;
  [-52, 0, 52].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x * 0.7, -300);
    ctx.lineTo(x, -200);
    ctx.stroke();
  });
  // The lantern's cage.
  ctx.beginPath();
  ctx.moveTo(-74, -196);
  ctx.quadraticCurveTo(0, -226, 74, -196);
  ctx.lineTo(66, -30);
  ctx.quadraticCurveTo(0, 4, -66, -30);
  ctx.closePath();
  const glass = ctx.createLinearGradient(0, -210, 0, 0);
  glass.addColorStop(0, 'rgba(120, 210, 200, 0.35)');
  glass.addColorStop(0.5, 'rgba(28, 74, 70, 0.6)');
  glass.addColorStop(1, 'rgba(10, 32, 36, 0.85)');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 5;
  ctx.stroke();
  // The eye inside, opening and closing.
  const open = 0.72 + Math.sin(time * 0.9) * 0.16;
  ctx.save();
  ctx.translate(0, -110);
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 30 * open, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f8e3ae';
  ctx.fill();
  ctx.strokeStyle = '#3a2a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#1d2f2c';
  ctx.beginPath();
  ctx.arc(Math.sin(time * 0.5) * 8, 0, 14 * open, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.arc(Math.sin(time * 0.5) * 8, 0, 6 * open, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Brass ribs over the glass.
  ctx.strokeStyle = alpha(PALETTE.brass, 0.5);
  ctx.lineWidth = 2.4;
  [-40, 0, 40].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x * 0.8, -204);
    ctx.lineTo(x, -28);
    ctx.stroke();
  });
  // A crown of teeth around the base.
  ctx.fillStyle = '#d9cdae';
  for (let i = 0; i < 9; i += 1) {
    const x = -60 + i * 15;
    ctx.beginPath();
    ctx.moveTo(x, -32);
    ctx.lineTo(x + 7, -14);
    ctx.lineTo(x + 14, -32);
    ctx.closePath();
    ctx.fill();
  }
}

/** Intent marks: a blade for a hit, a shield for a guard, and the rest. */
export function drawIntentIcon(ctx, kind, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.8, size * 0.16);
  ctx.lineCap = 'round';
  const s = size / 2;
  if (kind === 'attack') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.7);
    ctx.lineTo(s * 0.6, -s * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.15, -s * 0.9);
    ctx.lineTo(s * 0.9, -s * 0.15);
    ctx.stroke();
  } else if (kind === 'defend') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(s * 0.8, -s * 0.5);
    ctx.lineTo(s * 0.7, s * 0.35);
    ctx.quadraticCurveTo(0, s, -s * 0.7, s * 0.35);
    ctx.lineTo(-s * 0.8, -s * 0.5);
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.stroke();
  } else if (kind === 'buff') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(s * 0.6, -s * 0.1);
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(-s * 0.6, -s * 0.1);
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(0, s * 0.85);
    ctx.stroke();
  } else if (kind === 'debuff') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, -s * 0.6);
    ctx.lineTo(s * 0.4, s * 0.5);
    ctx.lineTo(s * 0.85, s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.4, -s * 0.3, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'burn') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.1, s * 0.4, s, 0, s);
    ctx.bezierCurveTo(-s * 0.5, s, -s * 0.9, -s * 0.1, 0, -s);
    ctx.fill();
  } else if (kind === 'mixed') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, s * 0.6);
    ctx.lineTo(s * 0.3, -s * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(s * 0.75, -s * 0.5);
    ctx.lineTo(s * 0.65, s * 0.2);
    ctx.lineTo(0, s * 0.6);
    ctx.lineTo(-s * 0.65, s * 0.2);
    ctx.lineTo(-s * 0.75, -s * 0.5);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/** The map's room marks, drawn inside a medallion. */
export function drawRoomIcon(ctx, kind, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.6, size * 0.09);
  ctx.lineCap = 'round';
  const s = size / 2;
  if (kind === 'battle') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.75, s * 0.75);
    ctx.lineTo(s * 0.75, -s * 0.75);
    ctx.moveTo(s * 0.75, s * 0.75);
    ctx.lineTo(-s * 0.75, -s * 0.75);
    ctx.stroke();
    ctx.lineWidth = size * 0.1;
    ctx.beginPath();
    ctx.moveTo(-s * 0.75, s * 0.75);
    ctx.lineTo(-s * 0.2, s * 0.2);
    ctx.moveTo(s * 0.75, s * 0.75);
    ctx.lineTo(s * 0.2, s * 0.2);
    ctx.stroke();
  } else if (kind === 'elite') {
    // A crowned skull.
    ctx.beginPath();
    ctx.arc(0, -s * 0.1, s * 0.6, Math.PI * 0.05, Math.PI * 0.95, true);
    ctx.lineTo(s * 0.5, s * 0.65);
    ctx.lineTo(-s * 0.5, s * 0.65);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.22, s * 0.1, s * 0.14, 0, Math.PI * 2);
    ctx.arc(s * 0.22, s * 0.1, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      const x0 = -s * 0.42 + i * s * 0.42;
      ctx.beginPath();
      ctx.moveTo(x0, -s * 0.6);
      ctx.lineTo(x0 + s * 0.1, -s * 0.95);
      ctx.lineTo(x0 + s * 0.22, -s * 0.62);
      ctx.stroke();
    }
  } else if (kind === 'rest') {
    // A campfire.
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.bezierCurveTo(s * 0.7, -s * 0.15, s * 0.35, s * 0.45, 0, s * 0.45);
    ctx.bezierCurveTo(-s * 0.4, s * 0.45, -s * 0.7, -s * 0.15, 0, -s * 0.85);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, s * 0.75);
    ctx.lineTo(s * 0.85, s * 0.62);
    ctx.moveTo(-s * 0.85, s * 0.62);
    ctx.lineTo(s * 0.85, s * 0.75);
    ctx.globalAlpha = 0.8;
    ctx.stroke();
  } else if (kind === 'treasure') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, -s * 0.15);
    ctx.quadraticCurveTo(0, -s * 0.85, s * 0.8, -s * 0.15);
    ctx.lineTo(s * 0.8, s * 0.7);
    ctx.lineTo(-s * 0.8, s * 0.7);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(-s * 0.16, -s * 0.1, s * 0.32, s * 0.42);
    ctx.fill();
  } else if (kind === 'boss') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, s * 0.35);
    ctx.lineTo(-s * 0.85, -s * 0.6);
    ctx.lineTo(-s * 0.35, -s * 0.1);
    ctx.lineTo(0, -s * 0.8);
    ctx.lineTo(s * 0.35, -s * 0.1);
    ctx.lineTo(s * 0.85, -s * 0.6);
    ctx.lineTo(s * 0.85, s * 0.35);
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, s * 0.7);
    ctx.lineTo(s * 0.6, s * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}
