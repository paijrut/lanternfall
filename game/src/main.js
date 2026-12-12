// The game's boot: one canvas, one run at a time, and the scenes it moves between. A scene owns a
// screen (map, combat, camp, spoils, the end), takes the pointer and keys, and draws one frame; this
// file decides which scene is up and what a result means for the run.

import { Audio } from './sfx.js';
import { bindInput } from './input.js';
import { Run } from './run.js';
import { TitleScene } from './scene-title.js';
import { MapScene } from './scene-map.js';
import { CombatScene } from './scene-combat.js';
import { RewardScene, TreasureScene } from './scene-reward.js';
import { CampScene } from './scene-camp.js';
import { EndScene } from './scene-end.js';
import { DeckScene } from './scene-deck.js';
import { stageShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new Audio();
    this.pointer = { x: 640, y: 360 };
    this.run = new Run(20261212);
    this.overlay = null;
    this.current = new TitleScene(this);
    this.sceneName = 'title';
    this.time = 0;
    this.frames = 0;
    this.paused = false;
    bindInput(canvas, this);
    this.last = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  // ---- scenes ----

  /** Put a scene up. `arg` is whatever that scene needs to know (a reward, a result). */
  show(name, arg) {
    this.sceneName = name;
    if (name === 'title') this.current = new TitleScene(this);
    else if (name === 'map') this.current = new MapScene(this);
    else if (name === 'combat') this.current = new CombatScene(this);
    else if (name === 'reward') this.current = new RewardScene(this, arg ?? this.run.lastReward);
    else if (name === 'camp') this.current = new CampScene(this);
    else if (name === 'treasure') this.current = new TreasureScene(this, arg);
    else if (name === 'end') this.current = new EndScene(this, Boolean(arg));
    return this.current;
  }

  /** Start a fresh descent at `seed`, or at a clock seed when none is given. */
  beginRun(seed) {
    this.run = new Run(seed ?? ((Date.now() ^ (this.frames << 8)) >>> 0));
    this.overlay = null;
    this.show('map');
  }

  /** Step into a room; the room decides what that means. */
  enterRoom(roomId) {
    const scene = this.run.enter(roomId);
    if (scene === 'combat') this.show('combat');
    else if (scene === 'rest') this.show('camp');
    else if (scene === 'treasure') {
      this.treasureLoot = this.run.openTreasure();
      this.show('treasure', this.treasureLoot);
    } else this.show('map');
  }

  /** A fight is done: settle the run, then show what it earned or what it cost. */
  concludeFight() {
    const result = this.run.concludeCombat();
    if (!result) return this.show('map');
    if (result.scene === 'victory') return this.show('end', true);
    if (result.scene === 'defeat') return this.show('end', false);
    return this.show('reward', result.reward);
  }

  /** Take the card the keeper chose, bank the room's spoils, and back to the map. */
  finishReward(cardId) {
    this.run.takeCard(cardId);
    this.run.bankReward();
    this.show('map');
  }

  restAtCamp(kind) {
    this.run.rest(kind);
    this.show('map');
  }

  leaveTreasure() {
    this.show('map');
  }

  // ---- the deck overlay ----

  openDeck(mode = 'view') {
    this.overlay = new DeckScene(this, this.current, mode);
    this.overlayWasUpgrade = mode === 'upgrade';
  }

  closeDeck() {
    this.overlay = null;
  }

  /** A rest room's whetstone: sharpen one card, close the list and return to the road. */
  sharpenCard(uid) {
    this.run.rest('sharpen', uid);
    this.overlay = null;
    this.show('map');
  }

  // ---- the frame ----

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    if (!this.paused) {
      this.current?.update?.(dt);
      this.overlay?.update?.(dt);
    }
    const ctx = this.ctx;
    ctx.save();
    this.current?.draw?.(ctx);
    this.overlay?.draw?.(ctx);
    ctx.restore();
    this.frames += 1;
    if (this.frames === 2 && this.shotMode) window.__shotReady = true;
    requestAnimationFrame((next) => this.frame(next));
  }
}

/** Boot: the canvas is fixed at the board's own size, and the page scales it to fit. */
const canvas = document.getElementById('game');
canvas.width = 1280;
canvas.height = 720;
const game = new Game(canvas);
window.game = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.shotMode = shot;
  game.paused = false;
  stageShot(game, shot, Number(params.get('seed') ?? 1));
}
