// Relics: small brass comforts the keeper carries. Each one hooks a moment the combat engine
// announces (a fight's first breath, a turn's start, a kill, a fight's end), which is all a relic
// needs to be felt without ever being played.

function relic(spec) {
  return { hooks: {}, ...spec };
}

export const RELICS = Object.fromEntries(
  [
    relic({
      id: 'brass-thimble',
      name: 'Brass Thimble',
      text: 'At the start of each combat, gain 7 Block.',
      emblem: 'shield',
      onCombatStart(c) {
        c.guard(7);
      },
    }),
    relic({
      id: 'salt-pouch',
      name: 'Salt Pouch',
      text: 'At the start of each combat, apply 1 Weak to ALL enemies.',
      emblem: 'wave',
      onCombatStart(c) {
        c.afflictAll('weak', 1);
      },
    }),
    relic({
      id: 'keepers-wick',
      name: "Keeper's Wick",
      text: 'Draw 2 extra cards on your first turn each combat.',
      emblem: 'bell',
      onFirstTurn(c) {
        c.draw(2);
      },
    }),
    relic({
      id: 'ember-glass',
      name: 'Ember Glass',
      text: 'Gain 1 extra Energy each turn.',
      emblem: 'flame',
      onTurnStart(c) {
        c.gainEnergy(1);
      },
    }),
    relic({
      id: 'drowned-coin',
      name: 'Drowned Coin',
      text: 'Whenever an enemy dies, gain 4 Block.',
      emblem: 'moon',
      onKill(c) {
        c.guard(4);
      },
    }),
    relic({
      id: 'oil-flask',
      name: 'Flask of Oil',
      text: 'Heal 7 after each combat.',
      emblem: 'thorn',
      onCombatEnd(c) {
        c.mend(7);
      },
    }),
  ].map((entry) => [entry.id, entry]),
);

/** A relic by id, or null when the keeper carries none. */
export function relicById(id) {
  return RELICS[id] ?? null;
}
