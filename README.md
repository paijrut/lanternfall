# paijrut/lanternfall

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/paijrut/lanternfall/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/paijrut/lanternfall/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Lanternfall** is a roguelike deckbuilder: twelve floors of a drowned archive, one lantern, and a deck that grows as the dark does. You play cards for energy, read each enemy's intent before it strikes, guard what you cannot avoid, and walk a branching map down to the Hollow Lantern. Everything is static files under `game/` — no build step, no network, no borrowed assets: the archive, the keeper, the enemies, the card emblems and every sound are drawn and synthesised in code.

- **Deck:** a starting hand of Ember Lash / Ember Ward / Keeper's Flame; 22 cards in all, each with a `+` upgrade, found as spoils.
- **Energy:** three a turn, and cards that bend it (Lamp Oil, Lantern Chain, Ember Glass).
- **Intents:** every enemy shows what it will do next — a blade and a number, a guard, a curse, a brand — and acts on exactly that.
- **Statuses:** Vulnerable, Weak and Burn, on both sides of the board.
- **A map that ends a run:** battle, elite, camp, reliquary and the boss at the bottom of the twelfth floor.
- **Feel:** cards snap and lift, damage numbers land, the board shakes on a heavy hit, and the turn ends only when you say so.

## Run it

```sh
node serve.ts      # then open http://localhost:8080
```

`game/index.html` also opens from any static file server; the program `main.ts` (Node 22) hands the game and its screenshots in and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.

Controls: mouse for cards and rooms; `1`–`5` play a card, `D` opens the deck, `SPACE` ends the turn, `Esc` clears a target.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
