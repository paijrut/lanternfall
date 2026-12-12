// Every number, colour and rectangle the game draws lives here. The playfield is a fixed
// 1280x720 logical canvas the page scales to the window, so a frame composes the same way at any
// window size and the screenshot scenes always produce the same picture.

export const VIEW = { width: 1280, height: 720 };

/** The combat board: the player's panel, the enemy row, the hand and the energy orb. */
export const BOARD = {
  topBar: 64,
  enemyRow: { top: 96, bottom: 372 },
  playerPanel: { x: 28, y: 82, w: 306, h: 226 },
  keeper: { x: 398, y: 424 },
  energy: { x: 96, y: 556, r: 52 },
  hand: { top: 472, cardW: 164, cardH: 224, gap: 16, fan: 0.035 },
  endTurn: { x: 1092, y: 650, w: 172, h: 52 },
  drawPile: { x: 1112, y: 588, r: 26 },
  discardPile: { x: 1224, y: 588, r: 26 },
  deckButton: { x: 1214, y: 34, w: 96, h: 34 },
  tooltip: { w: 258 },
};

/** Where enemies stand, by how many of them there are. */
export const ENEMY_SLOTS = [[832], [700, 968], [616, 836, 1052]];

export const PALETTE = {
  void: '#04080d',
  abyss: '#08131d',
  deep: '#0b1d2a',
  wall: '#123044',
  stone: '#1b3d52',
  fog: '#26506a',
  teal: '#57d4c4',
  tealDim: '#2f8a86',
  brass: '#e9b969',
  brassLight: '#f8dda2',
  brassDark: '#a97a35',
  parchment: '#f3e8d2',
  parchmentShade: '#d9c7a6',
  ink: '#1a2430',
  inkSoft: '#44535f',
  blood: '#c4453e',
  bloodBright: '#ef6a5c',
  health: '#79c47f',
  healthDim: '#3f7a4c',
  gold: '#f2c85b',
  violet: '#9b86e8',
  violetDeep: '#4a3c86',
  common: '#93a3b0',
  uncommon: '#4fb8c9',
  rare: '#e0b64f',
  white: '#f7f4ec',
  muted: '#8fa3b0',
};

export const FONT = {
  serif: '"Iowan Old Style", "Palatino Linotype", Georgia, "Times New Roman", serif',
  sans: '"Segoe UI", system-ui, -apple-system, Helvetica, Arial, sans-serif',
  mono: '"Cascadia Mono", Consolas, "Courier New", monospace',
};

/** The run's rules: the keeper's health, the hand, the map's shape. */
export const RULES = {
  maxHealth: 78,
  energyPerTurn: 3,
  drawPerTurn: 5,
  mapFloors: 12,
  mapColumns: 4,
  restHeal: 0.35,
  startingGold: 40,
};

/** Card frame tints by rarity: the border, the gem and the name plate. */
export const RARITY_COLOR = {
  basic: '#7d8b96',
  common: '#93a3b0',
  uncommon: '#4fb8c9',
  rare: '#e0b64f',
};

/** The three answers a card can need: no target, one enemy, or every enemy at once. */
export const TARGET = { none: 'none', enemy: 'enemy', all: 'all' };
