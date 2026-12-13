// The screenshot scenes: each one builds a run at a chosen point and leaves it there, so `?shot=`
// renders a real frame of the game at that moment — the same rules, the same renderer, a seeded
// state. The four shots cover the fight, a targeted card, the map and the spoils.

import { Run } from './run.js';
import { Combat, makeCard } from './combat.js';
import { CARDS } from './cards.js';
import { RELICS } from './relics.js';
import { CombatScene } from './scene-combat.js';
import { MapScene } from './scene-map.js';
import { RewardScene } from './scene-reward.js';

/** A run standing on the floor whose room has the kind asked for. */
function runAt(seed, floor, kind = 'battle') {
  const run = new Run(seed);
  const room = run.floors[floor].find((r) => r.kind === kind) ?? run.floors[floor][0];
  run.current = room.id;
  run.room = room;
  room.visited = true;
  return run;
}

/** Put a chosen hand in the keeper's hand, and count the rest into the draw pile. */
function setHand(combat, ids) {
  combat.piles.hand = ids.map((id) => makeCard(id, 0));
  combat.piles.draw = combat.deck.slice(3, 10);
  combat.piles.discard = combat.deck.slice(10, 13);
}

/** Build the fight the scene should show, then dress its state to read well in a frame. */
function stagedFight(game, seed, { floor, kinds, enemies, hand, relics, hp, gold, energy, block, statuses, intents, floats }) {
  const run = runAt(seed, floor, kinds);
  run.hp = hp;
  run.gold = gold;
  run.relics = relics;
  run.deck = [
    ...hand.map((id) => ({ id, level: 0 })),
    { id: 'ember-lash', level: 0 },
    { id: 'ember-lash', level: 0 },
    { id: 'ember-ward', level: 1 },
    { id: 'ember-ward', level: 0 },
    { id: 'keepers-flame', level: 0 },
  ];
  run.combat = new Combat({
    rng: run.rng,
    deck: run.deck,
    relics: run.relics,
    enemies,
    hp,
    maxHp: run.maxHp,
    tier: kinds === 'elite' ? 'elite' : 'normal',
    floor,
  }).begin();

  const combat = run.combat;
  setHand(combat, hand);
  combat.turn = 4;
  combat.player.energy = energy;
  combat.player.block = block;
  if (statuses) combat.player.status = { ...combat.player.status, ...statuses };
  combat.enemies.forEach((enemy, i) => {
    if (intents && intents[i] !== undefined) enemy.ringAt = intents[i];
  });

  game.run = run;
  const scene = new CombatScene(game);
  scene.floats = [];
  scene.frozen = true;
  if (floats) floats.forEach(([label, x, y, color, size]) => scene.spawnFloat(label, x, y, color ?? '#ffd79a', size ?? 30));
  scene.banner = { text: '', life: 0 };
  return { run, scene };
}

/** The four scenes; `name` is the ?shot= value, unknown names fall back to the fight. */
export function stageShot(game, name, seed) {
  if (name === 'map') {
    const run = runAt(seed, 5, 'battle');
    run.hp = 54;
    run.gold = 96;
    run.relics = ['brass-thimble', 'salt-pouch', 'oil-flask'];
    run.deck = [
      'ember-lash', 'ember-lash', 'ember-lash', 'ember-lash', 'ember-lash',
      'ember-ward', 'ember-ward', 'ember-ward', 'ember-ward', 'keepers-flame',
      'cinder-arc', 'twin-wick', 'pyre-brand', 'glass-bulwark', 'lighthouse-beam',
    ].map((id, i) => ({ id, level: i === 0 ? 1 : 0, uid: i + 1 }));
    run.stats = { rooms: 6, kills: 9, cardsPlayed: 34, damage: 182 };
    // The floors above the keeper stand: a walked road, then the choice still open.
    run.floors.forEach((floor) => floor.forEach((room) => {
      if (room.floor < 5) room.visited = false;
    }));
    let walked = run.floors[0][0];
    walked.visited = true;
    for (let floor = 1; floor <= 4; floor += 1) {
      const below = run.floors[floor].filter((room) => walked.next.includes(room.id));
      if (!below.length) break;
      walked = below[0];
      walked.visited = true;
    }
    const scene = new MapScene(game);
    const target = run.choices[Math.min(1, run.choices.length - 1)];
    if (target) scene.onPointer(...[0]);
    game.run = run;
    game.current = scene;
    game.sceneName = 'map';
    return scene;
  }

  if (name === 'reward') {
    const run = runAt(seed, 4, 'elite');
    run.hp = 41;
    run.gold = 84;
    run.relics = ['brass-thimble', 'salt-pouch', 'ember-glass'];
    const reward = {
      gold: 34,
      cards: [CARDS['pyre-brand'], CARDS['lighthouse-beam'], CARDS['salt-circle']],
      relic: RELICS['ember-glass'],
    };
    run.lastReward = reward;
    const scene = new RewardScene(game, reward);
    game.run = run;
    game.current = scene;
    game.sceneName = 'reward';
    return scene;
  }

  if (name === 'target') {
    const { run, scene } = stagedFight(game, seed, {
      floor: 7,
      kinds: 'elite',
      enemies: ['guttered-warden', 'barnacle-crawler', 'drowned-acolyte'],
      hand: ['pyre-brand', 'ember-ward', 'lighthouse-beam', 'flare-sign', 'twin-wick'],
      relics: ['brass-thimble', 'salt-pouch', 'ember-glass'],
      hp: 38,
      gold: 164,
      energy: 3,
      block: 0,
      statuses: { vulnerable: 1 },
      intents: [0, 2, 0],
    });
    scene.selected = 2;
    scene.onPointer(836 - 60, 240);
    scene.pointer = { x: 836, y: 262 };
    scene.floats = [];
    scene.spawnFloat('-14', 966, 268, '#ffdcab', 40);
    scene.spawnFloat('-7', 1030, 318, '#ffb3a4', 26);
    scene.spawnFloat('+9', 348, 344, '#a9e6df', 26);
    run.stats = { rooms: 8, kills: 12, cardsPlayed: 52, damage: 291 };
    scene.combat.enemies[2].hp = 11;
    game.run = run;
    game.current = scene;
    game.sceneName = 'combat';
    return scene;
  }

  const { run, scene } = stagedFight(game, seed, {
    floor: 5,
    kinds: 'battle',
    enemies: ['silt-hound', 'drowned-acolyte'],
    hand: ['cinder-arc', 'twin-wick', 'pyre-brand', 'ember-ward', 'lantern-chain'],
    relics: ['brass-thimble', 'salt-pouch'],
    hp: 46,
    gold: 118,
    energy: 3,
    block: 7,
    statuses: { vulnerable: 1 },
    intents: [0, 0],
  });
  scene.combat.enemies[0].status.vulnerable = 2;
  scene.combat.enemies[0].strength = 2;
  scene.combat.enemies[0].hp = 16;
  scene.combat.enemies[0].maxHp = 28;
  scene.combat.enemies[1].status.burn = 3;
  scene.combat.enemies[1].hp = 9;
  run.stats = { rooms: 5, kills: 7, cardsPlayed: 31, damage: 164 };
  scene.combat.player.powers.beacon = 3;
  scene.spawnFloat('-12', 596, 288, '#ffdcab', 42);
  scene.spawnFloat('-14', 992, 296, '#ffb3a4', 30);
  scene.spawnFloat('BLOCKED', 1058, 260, '#a8ecdf', 13);
  scene.onPointer(640, 452);
  scene.pointer = { x: 640, y: 452 };
  game.run = run;
  game.current = scene;
  game.sceneName = 'combat';
  return scene;
}
