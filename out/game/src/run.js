// The run: the keeper's health, gold, deck and relics, the map they are descending, and what each
// room asks of them. The run owns progression; the scenes only draw it and hand it button presses.

import { RULES } from './config.js';
import { CARDS, STARTER_DECK, cardsOfRarity } from './cards.js';
import { enemiesOfTier } from './enemies.js';
import { RELICS } from './relics.js';
import { generateMap, reachable } from './map.js';
import { makeRandom } from './random.js';
import { Combat } from './combat.js';

/** The three floors' worth of names the descent passes through. */
const DEPTH_NAME = ['The Flooded Archive', 'The Choir Stacks', 'The Lantern Vault'];

export class Run {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = makeRandom(this.seed);
    this.maxHp = RULES.maxHealth;
    this.hp = this.maxHp;
    this.gold = RULES.startingGold;
    this.deck = STARTER_DECK.map((id, index) => ({ id, level: 0, uid: index + 1 }));
    this.nextUid = this.deck.length + 1;
    this.relics = [];
    this.floors = generateMap(this.rng);
    this.current = null;
    this.room = null;
    this.combat = null;
    this.lastReward = null;
    this.stats = { rooms: 0, kills: 0, cardsPlayed: 0, damage: 0 };
    this.over = false;
    this.victory = false;
    this.upgradePicks = 0;
  }

  /** The depth's title, for the header and the end screen. */
  get depthName() {
    const floor = this.current ? this.floorOf(this.current) : 0;
    return DEPTH_NAME[Math.min(DEPTH_NAME.length - 1, Math.floor((floor / RULES.mapFloors) * DEPTH_NAME.length))];
  }

  floorOf(id) {
    const room = this.floors.flat().find((r) => r.id === id);
    return room ? room.floor : 0;
  }

  roomById(id) {
    return this.floors.flat().find((r) => r.id === id) ?? null;
  }

  /** The rooms the keeper can step into now. */
  get choices() {
    return reachable(this.floors, this.current);
  }

  /** Step into a room and set up what it holds. Returns the scene the game should show. */
  enter(roomId) {
    const room = this.roomById(roomId);
    if (!room) return null;
    this.current = room.id;
    room.visited = true;
    this.room = room;
    this.stats.rooms += 1;
    if (room.kind === 'battle' || room.kind === 'elite' || room.kind === 'boss') {
      this.combat = this.buildCombat(room);
      return 'combat';
    }
    if (room.kind === 'rest') return 'rest';
    if (room.kind === 'treasure') return 'treasure';
    return 'map';
  }

  /** The enemies a room fields, chosen from its tier and how deep the keeper has come. */
  buildCombat(room) {
    const depth = room.floor / (RULES.mapFloors - 1);
    let ids;
    if (room.kind === 'boss') {
      ids = ['hollow-lantern'];
    } else if (room.kind === 'elite') {
      const elites = enemiesOfTier('elite');
      ids = [this.rng.pick(elites).id];
      if (depth > 0.5) ids.push(this.rng.pick(enemiesOfTier('normal')).id);
    } else {
      const pool = enemiesOfTier('normal');
      const count = depth < 0.22 ? 1 : depth < 0.55 ? 2 : this.rng.chance(0.5) ? 2 : 3;
      ids = Array.from({ length: count }, () => this.rng.pick(pool).id);
    }
    return new Combat({
      rng: this.rng,
      deck: this.deck,
      relics: this.relics,
      enemies: ids,
      hp: this.hp,
      maxHp: this.maxHp,
      tier: room.kind,
      floor: room.floor,
    }).begin();
  }

  /** Settle a finished fight: health, the run's tallies, and the reward the room earned. */
  concludeCombat() {
    const combat = this.combat;
    if (!combat) return null;
    this.hp = Math.max(1, combat.player.hp);
    this.stats.kills += combat.stats.kills;
    this.stats.cardsPlayed += combat.stats.cardsPlayed;
    this.stats.damage += combat.stats.damageDealt;
    if (combat.result === 'lost') {
      this.over = true;
      return { scene: 'defeat' };
    }
    this.lastReward = this.rollReward(this.room);
    if (this.room.kind === 'boss') {
      this.victory = true;
      this.over = true;
      return { scene: 'victory' };
    }
    return { scene: 'reward', reward: this.lastReward };
  }

  /** Gold, three cards to choose between, and a relic when an elite falls. */
  rollReward(room) {
    const elite = room.kind === 'elite';
    const gold = elite ? this.rng.int(28, 40) : this.rng.int(12, 22);
    const deep = room.floor / (RULES.mapFloors - 1);
    const rareChance = 0.06 + deep * 0.16 + (elite ? 0.16 : 0);
    const uncommonChance = 0.3 + deep * 0.12;
    const picks = [];
    for (let i = 0; i < 3; i += 1) {
      const roll = this.rng.next();
      const rarity = roll < rareChance ? 'rare' : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
      const pool = cardsOfRarity(rarity).filter((c) => !picks.some((p) => p.id === c.id));
      picks.push(this.rng.pick(pool.length > 0 ? pool : cardsOfRarity('common')));
    }
    let relic = null;
    if (elite || this.rng.chance(0.25)) {
      const owned = new Set(this.relics);
      const options = Object.values(RELICS).filter((r) => !owned.has(r.id));
      relic = options.length > 0 ? this.rng.pick(options) : null;
    }
    return { gold, cards: picks, relic };
  }

  /** Take one card from a reward, or none. */
  takeCard(cardId) {
    if (!cardId) return;
    this.deck.push({ id: cardId, level: 0, uid: this.nextUid });
    this.nextUid += 1;
  }

  /** Take the room's gold and relic: what every reward screen banks on arrival. */
  bankReward() {
    if (!this.lastReward) return;
    this.gold += this.lastReward.gold;
    if (this.lastReward.relic && !this.relics.includes(this.lastReward.relic.id)) {
      this.relics.push(this.lastReward.relic.id);
    }
  }

  /** Rest: heal a share of the ceiling, or sharpen a card instead. */
  rest(kind, cardUid) {
    if (kind === 'heal') {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * RULES.restHeal));
      return 'map';
    }
    const card = this.deck.find((c) => c.uid === cardUid);
    if (card && card.level === 0) card.level = 1;
    return 'map';
  }

  /** A room's treasure: gold, and a relic the keeper did not carry. */
  openTreasure() {
    const owned = new Set(this.relics);
    const options = Object.values(RELICS).filter((r) => !owned.has(r.id));
    const relic = options.length > 0 ? this.rng.pick(options) : null;
    if (relic) this.relics.push(relic.id);
    const gold = this.rng.int(22, 34);
    this.gold += gold;
    return { relic, gold };
  }

  /** Which cards in the deck can still be upgraded: the rest scene's menu. */
  upgradeable() {
    return this.deck.filter((c) => c.level === 0);
  }
}

/** Give each deck card a stable id, so a rest screen can name one of them. */
export function indexDeck(deck) {
  return deck.map((card, index) => ({ ...card, uid: card.uid ?? index + 1 }));
}

export { CARDS };
