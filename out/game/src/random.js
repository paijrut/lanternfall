// A seeded generator: the same seed gives the same map, the same draws and the same frame, so a
// screenshot scene is reproducible and a run's seed can be shared with another player.

/** mulberry32: a small, fast, well-scrambled 32-bit generator. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A whole number from `min` to `max`, both included. */
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    /** A float from `min` up to `max`. */
    range: (min, max) => min + next() * (max - min),
    /** True with probability `chance`. */
    chance: (chance) => next() < chance,
    /** One entry, uniformly. */
    pick: (list) => list[Math.floor(next() * list.length)],
    /** `count` distinct entries, in random order. */
    sample: (list, count) => shuffle(list.slice(), next).slice(0, count),
    /** The same list, shuffled in place. */
    shuffle: (list) => shuffle(list, next),
    /** A weighted pick: `weightOf(entry)` defaults to 1. */
    weighted: (list, weightOf) => {
      const weights = list.map((entry) => Math.max(0, weightOf(entry)));
      const total = weights.reduce((sum, w) => sum + w, 0);
      let roll = next() * total;
      for (let i = 0; i < list.length; i += 1) {
        roll -= weights[i];
        if (roll <= 0) return list[i];
      }
      return list[list.length - 1];
    },
  };
}

/** Fisher-Yates, driven by `next` so a shuffle is as reproducible as a draw. */
export function shuffle(list, next) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    const swap = list[i];
    list[i] = list[j];
    list[j] = swap;
  }
  return list;
}
