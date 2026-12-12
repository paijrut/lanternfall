// The combat engine: the deck, the hand, the energy, the block and the exchange of blows. It is
// plain state and arithmetic, finished the instant a card is played; the combat scene listens to
// the events it pushes (a hit, a guard, a draw, a death) and turns them into the numbers, shakes
// and snapping cards the player sees.

import { CARDS } from './cards.js';
import { ENEMIES } from './enemies.js';
import { RELICS } from './relics.js';
import { RULES } from './config.js';

/** How much a Vulnerable target takes extra, and how much a Weak attacker deals less. */
const VULNERABLE_MULT = 1.5;
const WEAK_MULT = 0.75;

/** A copy of a deck card, ready to be in a hand: the level travels with it. */
let nextUid = 1;
export function makeCard(id, level = 0) {
  return { uid: nextUid++, id, level };
}

export class Combat {
  /**
   * @param {object} setup
   * @param {object} setup.rng     the run's seeded generator
   * @param {Array}  setup.deck    the keeper's cards, `{id, level}`
   * @param {Array}  setup.relics  relic ids the keeper carries
   * @param {Array}  setup.enemies enemy ids, in the order they stand
   * @param {number} setup.hp      the keeper's health coming in
   * @param {number} setup.maxHp   the keeper's ceiling
   */
  constructor({ rng, deck, relics = [], enemies, hp, maxHp, tier = 'normal', floor = 1 }) {
    this.rng = rng;
    this.tier = tier;
    this.floor = floor;
    this.player = {
      hp,
      maxHp,
      block: 0,
      energy: RULES.energyPerTurn,
      maxEnergy: RULES.energyPerTurn,
      status: { vulnerable: 0, weak: 0, burn: 0 },
      powers: { beacon: 0, vow: 0 },
    };
    this.relics = relics.map((id) => RELICS[id]).filter(Boolean);
    this.enemies = enemies.map((id, index) => {
      const def = ENEMIES[id];
      const hpRoll = rng ? rng.int(def.hp[0], def.hp[1]) : def.hp[0];
      return {
        slot: index,
        id,
        def,
        name: def.name,
        art: def.art,
        hp: hpRoll,
        maxHp: hpRoll,
        block: 0,
        strength: 0,
        status: { vulnerable: 0, weak: 0, burn: 0 },
        ringAt: index % def.ring.length,
        dead: false,
        hurt: 0,
      };
    });
    this.piles = { draw: [], hand: [], discard: [], exhaust: [] };
    this.deck = deck.map((c) => makeCard(c.id, c.level));
    this.turn = 0;
    this.phase = 'player';
    this.events = [];
    this.stats = { damageDealt: 0, cardsPlayed: 0, kills: 0, blockGained: 0 };
    this.over = false;
    this.result = null;
  }

  // ---- setup and turns ----

  /** Shuffle the deck in and take the first turn. */
  begin() {
    this.piles.draw = this.rng ? this.rng.shuffle(this.deck.slice()) : this.deck.slice();
    this.relics.forEach((relic) => relic.onCombatStart?.(this));
    this.beginPlayerTurn(true);
    return this;
  }

  beginPlayerTurn(first = false) {
    this.turn += 1;
    this.phase = 'player';
    this.player.block = 0;
    this.player.energy = this.player.maxEnergy;
    this.tickBurn(this.player, 'player');
    if (this.player.hp <= 0) return this.lose();
    if (this.player.powers.beacon > 0) this.guard(this.player.powers.beacon);
    this.relics.forEach((relic) => relic.onTurnStart?.(this));
    if (first) this.relics.forEach((relic) => relic.onFirstTurn?.(this));
    this.draw(RULES.drawPerTurn);
    this.push({ kind: 'turn', who: 'player' });
    return this;
  }

  /** End the keeper's turn: powers fire, the hand is discarded, then every enemy acts. */
  endTurn() {
    if (this.phase !== 'player' || this.over) return this;
    if (this.player.powers.vow > 0) {
      this.push({ kind: 'vow' });
      this.enemies.filter((e) => !e.dead).forEach((e) => this.damageEnemy(e, this.player.powers.vow, { raw: true }));
      if (this.checkVictory()) return this;
    }
    this.piles.discard.push(...this.piles.hand);
    this.piles.hand = [];
    this.phase = 'enemy';
    this.enemyTurn();
    return this;
  }

  enemyTurn() {
    this.enemies.forEach((enemy) => {
      if (enemy.dead || this.over) return;
      enemy.block = 0;
      enemy.hurt = 0;
      this.tickBurn(enemy, 'enemy');
      if (enemy.dead) return;
      const intent = this.intentOf(enemy);
      this.actOut(enemy, intent);
    });
    if (this.over) return this;
    this.enemies.forEach((enemy) => {
      if (enemy.dead) return;
      enemy.block = enemy.block;
      if (enemy.status.vulnerable > 0) enemy.status.vulnerable -= 1;
      if (enemy.status.weak > 0) enemy.status.weak -= 1;
      enemy.ringAt = (enemy.ringAt + 1) % enemy.def.ring.length;
    });
    if (this.player.status.vulnerable > 0) this.player.status.vulnerable -= 1;
    if (this.player.status.weak > 0) this.player.status.weak -= 1;
    if (!this.over) this.beginPlayerTurn(false);
    return this;
  }

  /** The move the enemy at `slot` will make, with its strength already in the number shown. */
  intentOf(enemy) {
    const base = enemy.def.ring[enemy.ringAt];
    if (base.kind !== 'attack') return base;
    const shown = Math.floor((base.dmg + enemy.strength) * (enemy.status.weak > 0 ? WEAK_MULT : 1));
    return { ...base, dmg: Math.max(0, shown) };
  }

  actOut(enemy, intent) {
    if (intent.kind === 'attack') {
      for (let i = 0; i < intent.times; i += 1) {
        if (this.over) break;
        this.hitPlayer(intent.dmg, enemy);
      }
      this.push({ kind: 'enemy-attack', enemy: enemy.slot, sound: 'hit' });
    } else if (intent.kind === 'defend') {
      enemy.block += intent.block ?? 0;
      if (intent.strength) enemy.strength += intent.strength;
      this.push({ kind: 'enemy-block', enemy: enemy.slot, amount: intent.block ?? 0 });
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.strength ?? 0;
      enemy.block += intent.block ?? 0;
      this.push({ kind: 'enemy-buff', enemy: enemy.slot, amount: intent.strength ?? 0 });
    } else if (intent.kind === 'debuff') {
      if (intent.weak) this.player.status.weak += intent.weak;
      if (intent.vulnerable) this.player.status.vulnerable += intent.vulnerable;
      this.push({ kind: 'debuff', weak: intent.weak ?? 0, vulnerable: intent.vulnerable ?? 0 });
    } else if (intent.kind === 'burn') {
      this.player.status.burn += intent.burn ?? 0;
      this.push({ kind: 'ignite', amount: intent.burn ?? 0 });
    }
  }

  // ---- what a card can do ----

  /** Deal `amount` to one enemy, after the keeper's Weak and the enemy's Vulnerable. */
  hit(slot, amount, opts = {}) {
    const enemy = this.enemies[slot];
    if (!enemy || enemy.dead) return;
    this.damageEnemy(enemy, this.scaleOutgoing(amount, opts), opts);
  }

  hitAll(amount) {
    this.enemies.filter((e) => !e.dead).forEach((e) => this.damageEnemy(e, this.scaleOutgoing(amount)));
  }

  hitRandom(amount, times) {
    for (let i = 0; i < times; i += 1) {
      const alive = this.enemies.filter((e) => !e.dead);
      if (alive.length === 0) return;
      const target = this.rng ? this.rng.pick(alive) : alive[0];
      this.damageEnemy(target, this.scaleOutgoing(amount));
    }
  }

  /** The keeper's outgoing damage: Weak takes a quarter, a Vulnerable target gives half again. */
  scaleOutgoing(amount, opts = {}) {
    if (opts.raw) return amount;
    let value = amount;
    if (this.player.status.weak > 0) value = Math.floor(value * WEAK_MULT);
    return value;
  }

  damageEnemy(enemy, amount, opts = {}) {
    let value = amount;
    if (enemy.status.vulnerable > 0 && !opts.raw) value = Math.floor(value * VULNERABLE_MULT);
    value = Math.max(0, Math.round(value));
    const blocked = Math.min(enemy.block, value);
    enemy.block -= blocked;
    const through = value - blocked;
    enemy.hp -= through;
    enemy.hurt = 1;
    this.stats.damageDealt += through;
    this.push({ kind: 'damage', who: 'enemy', enemy: enemy.slot, amount: through, blocked, total: value, big: through >= 15 });
    if (enemy.hp <= 0 && !enemy.dead) this.kill(enemy);
  }

  kill(enemy) {
    enemy.dead = true;
    enemy.hp = 0;
    this.stats.kills += 1;
    this.relics.forEach((relic) => relic.onKill?.(this));
    this.push({ kind: 'death', enemy: enemy.slot });
    this.checkVictory();
  }

  /** The keeper takes `amount`, reduced by Block first. */
  hitPlayer(amount, source) {
    let value = amount;
    if (this.player.status.vulnerable > 0) value = Math.floor(value * VULNERABLE_MULT);
    const blocked = Math.min(this.player.block, value);
    this.player.block -= blocked;
    const through = Math.max(0, value - blocked);
    this.player.hp -= through;
    this.push({ kind: 'damage', who: 'player', amount: through, blocked, total: value, source: source?.slot ?? 0, big: through >= 15 });
    if (this.player.hp <= 0) this.lose();
    return through;
  }

  guard(amount) {
    this.player.block += amount;
    this.stats.blockGained += amount;
    this.push({ kind: 'guard', amount });
  }

  draw(count) {
    for (let i = 0; i < count; i += 1) {
      if (this.piles.draw.length === 0) {
        if (this.piles.discard.length === 0) return;
        this.piles.draw = this.rng ? this.rng.shuffle(this.piles.discard) : this.piles.discard.slice();
        this.piles.discard = [];
        this.push({ kind: 'reshuffle' });
      }
      const card = this.piles.draw.pop();
      this.piles.hand.push(card);
      this.push({ kind: 'draw', card: card.uid });
    }
  }

  gainEnergy(amount) {
    this.player.energy += amount;
    this.push({ kind: 'energy', amount });
  }

  /** The enemy in `slot`, dead or alive, or undefined. */
  enemyAt(slot) {
    return this.enemies[slot];
  }

  afflict(slot, status, amount) {
    const enemy = this.enemies[slot];
    if (!enemy || enemy.dead) return;
    enemy.status[status] += amount;
    this.push({ kind: 'afflict', enemy: slot, status, amount });
  }

  afflictAll(status, amount) {
    this.enemies.filter((e) => !e.dead).forEach((e) => {
      e.status[status] += amount;
      this.push({ kind: 'afflict', enemy: e.slot, status, amount });
    });
  }

  addPower(kind, amount) {
    this.player.powers[kind] += amount;
    this.push({ kind: 'power', power: kind, amount });
  }

  /** Healing, never above the keeper's ceiling. */
  mend(amount) {
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
    this.push({ kind: 'heal', amount });
  }

  tickBurn(who, side) {
    if (who.status.burn <= 0) return;
    const amount = who.status.burn;
    who.status.burn = Math.max(0, who.status.burn - 1);
    if (side === 'player') this.hitPlayer(amount, null);
    else this.damageEnemy(who, amount, { raw: true });
  }

  // ---- playing a card ----

  /** Can this card be played right now? Returns null when it can, else the reason. */
  refusal(index, target) {
    if (this.phase !== 'player' || this.over) return 'not your turn';
    const card = this.piles.hand[index];
    if (!card) return 'no card';
    const def = CARDS[card.id];
    if (def.cost > this.player.energy) return 'not enough energy';
    if (def.target === 'enemy' && (!this.enemies[target] || this.enemies[target].dead)) return 'no target';
    return null;
  }

  playCard(index, target = 0) {
    if (this.refusal(index, target)) return false;
    const card = this.piles.hand[index];
    const def = CARDS[card.id];
    this.player.energy -= def.cost;
    this.piles.hand.splice(index, 1);
    this.piles.discard.push(card);
    this.stats.cardsPlayed += 1;
    this.push({ kind: 'play', card: card.uid, cardId: card.id, target });
    def.play(this, target, def.at(card.level));
    this.checkVictory();
    return true;
  }

  checkVictory() {
    if (this.over) return true;
    if (this.enemies.every((e) => e.dead)) {
      this.over = true;
      this.phase = 'won';
      this.result = 'won';
      this.relics.forEach((relic) => relic.onCombatEnd?.(this));
      this.push({ kind: 'victory' });
      return true;
    }
    return false;
  }

  lose() {
    if (this.over) return;
    this.over = true;
    this.phase = 'lost';
    this.result = 'lost';
    this.push({ kind: 'defeat' });
  }

  push(event) {
    this.events.push(event);
  }

  /** Every event since the view last asked, cleared as it leaves. */
  drainEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }

  /** The living enemies, for a view that has to lay them out. */
  get living() {
    return this.enemies.filter((e) => !e.dead);
  }
}

/** The deck a run starts with: the starter list, resolved to cards. */
export function startingDeck(ids) {
  return ids.map((id) => ({ id, level: 0 }));
}
