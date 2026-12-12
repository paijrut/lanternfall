// The archive's tenants. An enemy is a name, a health range, an art key and a ring of intents it
// walks around turn after turn: the intent shown above its head is always the one it will carry
// out, so every hit can be planned for.

/**
 * One enemy move. `kind` picks the intent mark, the rest is what it does:
 * `dmg`/`times` an attack, `block` a guard, `strength` a self-buff, `weak`/`vulnerable`/`burn`
 * what it lays on the keeper.
 */
function move(kind, rest = {}) {
  return { kind, times: 1, ...rest };
}

/** An enemy definition: `ring` is walked in order and repeats. */
function enemy(spec) {
  return {
    tier: 'normal',
    ...spec,
  };
}

export const ENEMIES = Object.fromEntries(
  [
    enemy({
      id: 'drowned-acolyte',
      name: 'Drowned Acolyte',
      art: 'acolyte',
      hp: [21, 26],
      ring: [
        move('attack', { dmg: 5 }),
        move('debuff', { weak: 1, label: 'Wither' }),
        move('attack', { dmg: 8 }),
      ],
    }),
    enemy({
      id: 'barnacle-crawler',
      name: 'Barnacle Crawler',
      art: 'crawler',
      hp: [17, 22],
      ring: [move('attack', { dmg: 3, times: 2 }), move('defend', { block: 7 }), move('attack', { dmg: 7 })],
    }),
    enemy({
      id: 'silt-hound',
      name: 'Silt Hound',
      art: 'hound',
      hp: [26, 32],
      ring: [
        move('attack', { dmg: 7 }),
        move('buff', { strength: 2, block: 4, label: 'Frenzy' }),
        move('attack', { dmg: 4, times: 2 }),
      ],
    }),
    enemy({
      id: 'mute-choir',
      name: 'Mute Choir',
      art: 'choir',
      hp: [20, 24],
      ring: [
        move('burn', { burn: 2, label: 'Cinder Hymn' }),
        move('attack', { dmg: 4, times: 2 }),
        move('debuff', { vulnerable: 1, label: 'Expose' }),
      ],
    }),
    enemy({
      id: 'guttered-warden',
      name: 'Guttered Warden',
      art: 'warden',
      tier: 'elite',
      hp: [64, 70],
      ring: [
        move('attack', { dmg: 12 }),
        move('defend', { block: 10, strength: 1, label: 'Brace' }),
        move('attack', { dmg: 7, times: 2 }),
        move('buff', { strength: 3, label: 'Kindle' }),
      ],
    }),
    enemy({
      id: 'choir-below',
      name: 'The Choir Below',
      art: 'choir',
      tier: 'elite',
      hp: [58, 64],
      ring: [
        move('debuff', { vulnerable: 2, weak: 1, label: 'Discord' }),
        move('attack', { dmg: 6, times: 3 }),
        move('burn', { burn: 3, label: 'Dirge' }),
        move('defend', { block: 8, strength: 2, label: 'Crescendo' }),
      ],
    }),
    enemy({
      id: 'hollow-lantern',
      name: 'The Hollow Lantern',
      art: 'lantern',
      tier: 'boss',
      hp: [132, 132],
      ring: [
        move('attack', { dmg: 12 }),
        move('debuff', { vulnerable: 2, weak: 2, label: 'Nightfall' }),
        move('attack', { dmg: 6, times: 3 }),
        move('buff', { strength: 3, block: 12, label: 'Stoke' }),
        move('burn', { burn: 4, label: 'Sear' }),
        move('attack', { dmg: 16 }),
      ],
    }),
  ].map((entry) => [entry.id, entry]),
);

/** Every enemy of a tier, for a run to draw an encounter from. */
export function enemiesOfTier(tier) {
  return Object.values(ENEMIES).filter((e) => e.tier === tier);
}

/** The intent's own words for the tooltip: what the keeper is planning around. */
export function intentText(intent) {
  if (intent.label) return intent.label;
  if (intent.kind === 'attack') return intent.times > 1 ? `Attack ${intent.dmg}×${intent.times}` : `Attack ${intent.dmg}`;
  if (intent.kind === 'defend') return `Guard ${intent.block}`;
  if (intent.kind === 'buff') return 'Strengthen';
  if (intent.kind === 'debuff') return 'Curse';
  if (intent.kind === 'burn') return `Ignite ${intent.burn}`;
  return 'Wait';
}
