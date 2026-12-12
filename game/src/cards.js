// The card catalogue: a name, a cost, a family emblem and a `play` that calls the combat's own
// verbs (`hit`, `block`, `draw`, `burn`, `weaken`). Every card has an upgraded level, its `+`
// twin, and a line of rules text generated from the numbers it will actually use, so a card's
// face never lies about what it does.

import { PALETTE } from './config.js';

/** Where a card can be played: on no enemy, on one chosen enemy, or on all of them. */
const ENEMY = 'enemy';
const NONE = 'none';
const ALL = 'all';

/** Build one card. `values` holds a [base, upgraded] pair per number; `text` reads the pair's pick. */
function card(spec) {
  return {
    target: NONE,
    art: EMBLEM[spec.id] ?? spec.family,
    ...spec,
    /** The card's numbers at `level`, level 0 for the plain card and 1 for its `+`. */
    at(level) {
      const picked = {};
      Object.entries(this.values).forEach(([key, pair]) => {
        picked[key] = pair[level === 1 ? 1 : 0];
      });
      return picked;
    },
    /** The card's name at `level`. */
    nameAt(level) {
      return level === 1 ? `${this.name}+` : this.name;
    },
    /** The card's rules text at `level`. */
    textAt(level) {
      return this.text(this.at(level));
    },
    /** The card's colour: its family's ink plus the rarity it was found at. */
    get ink() {
      return FAMILY_INK[this.family] ?? PALETTE.brass;
    },
  };
}

/** One emblem per card, so a hand reads by shape: see emblems.js for the motifs. */
const EMBLEM = {
  'ember-lash': 'lash',
  'ember-ward': 'shield',
  'keepers-flame': 'brand',
  'cinder-arc': 'arc',
  'twin-wick': 'twinflame',
  'oil-slick': 'drop',
  'smother': 'thorn',
  'lamp-oil': 'drop',
  'drift-shield': 'shard',
  'flare-sign': 'bell',
  'beacon': 'bell',
  'lighthouse-beam': 'beam',
  'hollow-vow': 'skull',
  'nightfall': 'moon',
  'warden-echo': 'eye',
  'lantern-chain': 'chain',
  'ember-rain': 'rain',
  'pyre-brand': 'brand',
  'glass-bulwark': 'shard',
  'salt-circle': 'moon',
  'undertow': 'wave',
  'dowsing-rod': 'rod',
};

const FAMILY_INK = {
  flame: '#c2683a',
  ward: '#3f7f8c',
  tide: '#3d6f9c',
  moon: '#6b5aa6',
  thorn: '#5f7a45',
  bell: '#a1743c',
};

export const CARDS = Object.fromEntries(
  [
    // ---- the keeper's starting deck ----
    card({
      id: 'ember-lash',
      name: 'Ember Lash',
      type: 'attack',
      rarity: 'basic',
      family: 'flame',
      cost: 1,
      target: ENEMY,
      values: { dmg: [6, 9] },
      text: (v) => `Deal ${v.dmg} damage.`,
      play(c, target, v) {
        c.hit(target, v.dmg);
      },
    }),
    card({
      id: 'ember-ward',
      name: 'Ember Ward',
      type: 'skill',
      rarity: 'basic',
      family: 'ward',
      cost: 1,
      values: { block: [5, 8] },
      text: (v) => `Gain ${v.block} Block.`,
      play(c, target, v) {
        c.guard(v.block);
      },
    }),
    card({
      id: 'keepers-flame',
      name: "Keeper's Flame",
      type: 'attack',
      rarity: 'basic',
      family: 'flame',
      cost: 2,
      target: ENEMY,
      values: { dmg: [8, 11], vuln: [1, 2] },
      text: (v) => `Deal ${v.dmg} damage. Apply ${v.vuln} Vulnerable.`,
      play(c, target, v) {
        c.hit(target, v.dmg);
        c.afflict(target, 'vulnerable', v.vuln);
      },
    }),

    // ---- found along the descent ----
    card({
      id: 'cinder-arc',
      name: 'Cinder Arc',
      type: 'attack',
      rarity: 'common',
      family: 'flame',
      cost: 1,
      target: ALL,
      values: { dmg: [5, 8] },
      text: (v) => `Deal ${v.dmg} damage to ALL enemies.`,
      play(c, target, v) {
        c.hitAll(v.dmg);
      },
    }),
    card({
      id: 'twin-wick',
      name: 'Twin Wick',
      type: 'attack',
      rarity: 'common',
      family: 'flame',
      cost: 1,
      target: ENEMY,
      values: { dmg: [4, 5] },
      text: (v) => `Deal ${v.dmg} damage twice.`,
      play(c, target, v) {
        c.hit(target, v.dmg);
        c.hit(target, v.dmg);
      },
    }),
    card({
      id: 'oil-slick',
      name: 'Oil Slick',
      type: 'skill',
      rarity: 'common',
      family: 'tide',
      cost: 1,
      target: ENEMY,
      values: { weak: [2, 3] },
      text: (v) => `Apply ${v.weak} Weak.`,
      play(c, target, v) {
        c.afflict(target, 'weak', v.weak);
      },
    }),
    card({
      id: 'smother',
      name: 'Smother',
      type: 'attack',
      rarity: 'common',
      family: 'thorn',
      cost: 1,
      target: ENEMY,
      values: { dmg: [7, 10], bonus: [4, 6] },
      text: (v) => `Deal ${v.dmg} damage. If it is Burning, deal ${v.bonus} more.`,
      play(c, target, v) {
        const burning = c.enemyAt(target)?.status.burn > 0;
        c.hit(target, v.dmg + (burning ? v.bonus : 0));
      },
    }),
    card({
      id: 'lamp-oil',
      name: 'Lamp Oil',
      type: 'skill',
      rarity: 'common',
      family: 'bell',
      cost: 0,
      values: { draw: [1, 2] },
      text: (v) => `Gain 1 Energy. Draw ${v.draw}.`,
      play(c, target, v) {
        c.gainEnergy(1);
        c.draw(v.draw);
      },
    }),
    card({
      id: 'drift-shield',
      name: 'Driftwood Shield',
      type: 'skill',
      rarity: 'common',
      family: 'ward',
      cost: 1,
      values: { block: [6, 9] },
      text: (v) => `Gain ${v.block} Block. Draw 1.`,
      play(c, target, v) {
        c.guard(v.block);
        c.draw(1);
      },
    }),
    card({
      id: 'flare-sign',
      name: 'Flare Sign',
      type: 'skill',
      rarity: 'common',
      family: 'bell',
      cost: 1,
      target: ALL,
      values: { vuln: [2, 3] },
      text: (v) => `Apply ${v.vuln} Vulnerable to ALL enemies.`,
      play(c, target, v) {
        c.afflictAll('vulnerable', v.vuln);
      },
    }),
    card({
      id: 'dowsing-rod',
      name: 'Dowsing Rod',
      type: 'skill',
      rarity: 'common',
      family: 'tide',
      cost: 1,
      values: { draw: [2, 3] },
      text: (v) => `Draw ${v.draw}.`,
      play(c, target, v) {
        c.draw(v.draw);
      },
    }),
    card({
      id: 'undertow',
      name: 'Undertow',
      type: 'attack',
      rarity: 'common',
      family: 'tide',
      cost: 0,
      target: ENEMY,
      values: { dmg: [2, 4], weak: [1, 2] },
      text: (v) => `Deal ${v.dmg} damage. Apply ${v.weak} Weak.`,
      play(c, target, v) {
        c.hit(target, v.dmg);
        c.afflict(target, 'weak', v.weak);
      },
    }),
    card({
      id: 'ember-rain',
      name: 'Ember Rain',
      type: 'attack',
      rarity: 'uncommon',
      family: 'flame',
      cost: 2,
      target: ALL,
      values: { dmg: [4, 5], hits: [3, 4] },
      text: (v) => `Deal ${v.dmg} damage to a random enemy ${v.hits} times.`,
      play(c, target, v) {
        c.hitRandom(v.dmg, v.hits);
      },
    }),
    card({
      id: 'glass-bulwark',
      name: 'Glass Bulwark',
      type: 'skill',
      rarity: 'uncommon',
      family: 'ward',
      cost: 2,
      values: { block: [13, 18] },
      text: (v) => `Gain ${v.block} Block.`,
      play(c, target, v) {
        c.guard(v.block);
      },
    }),
    card({
      id: 'pyre-brand',
      name: 'Pyre Brand',
      type: 'attack',
      rarity: 'uncommon',
      family: 'flame',
      cost: 2,
      target: ENEMY,
      values: { dmg: [12, 16], burn: [3, 4] },
      text: (v) => `Deal ${v.dmg} damage. Apply ${v.burn} Burn.`,
      play(c, target, v) {
        c.hit(target, v.dmg);
        c.afflict(target, 'burn', v.burn);
      },
    }),
    card({
      id: 'salt-circle',
      name: 'Salt Circle',
      type: 'skill',
      rarity: 'uncommon',
      family: 'moon',
      cost: 1,
      target: ALL,
      values: { block: [9, 13] },
      text: (v) => `Gain ${v.block} Block. Apply 1 Weak to ALL enemies.`,
      play(c, target, v) {
        c.guard(v.block);
        c.afflictAll('weak', 1);
      },
    }),
    card({
      id: 'beacon',
      name: 'Beacon',
      type: 'power',
      rarity: 'uncommon',
      family: 'bell',
      cost: 2,
      values: { block: [3, 5] },
      text: (v) => `At the start of each turn, gain ${v.block} Block.`,
      play(c, target, v) {
        c.addPower('beacon', v.block);
      },
    }),
    card({
      id: 'lighthouse-beam',
      name: 'Lighthouse Beam',
      type: 'attack',
      rarity: 'rare',
      family: 'bell',
      cost: 3,
      target: ENEMY,
      values: { dmg: [18, 24], vuln: [2, 3] },
      text: (v) => `Deal ${v.dmg} damage. Apply ${v.vuln} Vulnerable.`,
      play(c, target, v) {
        c.hit(target, v.dmg);
        c.afflict(target, 'vulnerable', v.vuln);
      },
    }),
    card({
      id: 'hollow-vow',
      name: 'Hollow Vow',
      type: 'power',
      rarity: 'rare',
      family: 'moon',
      cost: 1,
      values: { dmg: [2, 3] },
      text: (v) => `At the end of your turn, deal ${v.dmg} damage to ALL enemies.`,
      play(c, target, v) {
        c.addPower('vow', v.dmg);
      },
    }),
    card({
      id: 'nightfall',
      name: 'Nightfall',
      type: 'skill',
      rarity: 'rare',
      family: 'moon',
      cost: 1,
      target: ALL,
      values: { burn: [4, 6] },
      text: (v) => `Apply ${v.burn} Burn to ALL enemies.`,
      play(c, target, v) {
        c.afflictAll('burn', v.burn);
      },
    }),
    card({
      id: 'warden-echo',
      name: "Warden's Echo",
      type: 'attack',
      rarity: 'rare',
      family: 'thorn',
      cost: 2,
      target: ENEMY,
      values: { mult: [1, 1], flat: [0, 6] },
      text: (v) => `Deal damage equal to your Block${v.flat ? ` plus ${v.flat}` : ''}.`,
      play(c, target, v) {
        c.hit(target, c.player.block + v.flat, { ignoreStrength: true });
      },
    }),
    card({
      id: 'lantern-chain',
      name: 'Lantern Chain',
      type: 'skill',
      rarity: 'uncommon',
      family: 'bell',
      cost: 1,
      values: { energy: [1, 2] },
      text: (v) => `Gain ${v.energy} Energy. Draw 1.`,
      play(c, target, v) {
        c.gainEnergy(v.energy);
        c.draw(1);
      },
    }),
  ].map((entry) => [entry.id, entry]),
);

/** The keeper's opening deck: five lashes, four wards and one flame. */
export const STARTER_DECK = [
  'ember-lash',
  'ember-lash',
  'ember-lash',
  'ember-lash',
  'ember-lash',
  'ember-ward',
  'ember-ward',
  'ember-ward',
  'ember-ward',
  'keepers-flame',
];

/** Cards a reward screen may offer, by rarity, basic cards never being offered. */
export const OFFERABLE = Object.values(CARDS).filter((c) => c.rarity !== 'basic');

/** Every card a specific rarity. */
export function cardsOfRarity(rarity) {
  return OFFERABLE.filter((c) => c.rarity === rarity);
}
