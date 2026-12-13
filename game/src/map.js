// The descent's map: twelve floors of rooms, branching where the archive splits and drawn together
// at the end. Generation is breadth-first and seeded, so the same seed is always the same descent.

import { RULES } from './config.js';

/** How many rooms a floor holds, and which kinds it may hold, by how deep it is. */
function floorPlan(floor, last) {
  if (floor === 0) return { count: 1, kinds: ['battle'] };
  if (floor === last) return { count: 1, kinds: ['boss'] };
  const depth = floor / last;
  const count = depth < 0.25 ? 3 : depth < 0.6 ? 4 : 3;
  const kinds = ['battle', 'battle'];
  if (floor >= 2) kinds.push('rest');
  if (floor >= 3) kinds.push('elite');
  if (floor >= 5) kinds.push('treasure');
  return { count, kinds };
}

/** A room's kind, weighted so battles stay the road's bread and no floor is all one thing. */
function pickKind(rng, kinds, floor, last) {
  const eliteChance = floor >= last - 2 ? 0 : 0.22;
  const roll = rng.next();
  if (kinds.includes('elite') && roll < eliteChance) return 'elite';
  if (kinds.includes('treasure') && roll < eliteChance + 0.16) return 'treasure';
  if (kinds.includes('rest') && roll < eliteChance + 0.42) return 'rest';
  return 'battle';
}

/**
 * Build the whole descent: an array of floors, each an array of rooms; a room knows the column it
 * stands in, its kind and the ids of the rooms below it that its stairways reach.
 */
export function generateMap(rng) {
  const last = RULES.mapFloors - 1;
  const floors = [];
  for (let floor = 0; floor <= last; floor += 1) {
    const plan = floorPlan(floor, last);
    if (plan.count === 1) {
      floors.push([{ id: `r${floor}-0`, floor, col: 1.5, kind: plan.kinds[0], next: [], visited: false }]);
      continue;
    }
    const columns = rng.shuffle([0, 1, 2, 3]).slice(0, plan.count).sort((a, b) => a - b);
    const kinds = columns.map(() => pickKind(rng, plan.kinds, floor, last));
    if (!kinds.includes('battle')) kinds[rng.int(0, kinds.length - 1)] = 'battle';
    floors.push(
      columns.map((col, i) => ({ id: `r${floor}-${i}`, floor, col, kind: kinds[i], next: [], visited: false })),
    );
  }

  // Stairways: each room reaches one or two rooms of the next floor, always the nearest in reach.
  for (let floor = 0; floor < last; floor += 1) {
    const here = floors[floor];
    const below = floors[floor + 1];
    here.forEach((room) => {
      const near = below
        .filter((r) => Math.abs(r.col - room.col) <= 1.2)
        .sort((a, b) => Math.abs(a.col - room.col) - Math.abs(b.col - room.col));
      const byDistance = near.length > 0 ? near : below.slice().sort((a, b) => Math.abs(a.col - room.col) - Math.abs(b.col - room.col)).slice(0, 1);
      const links = byDistance.length === 1 ? 1 : rng.chance(0.5) ? 2 : 1;
      room.next = byDistance.slice(0, links).map((r) => r.id);
    });
    // No room may be stranded: anything below with no stairway gets one from the nearest above.
    below.forEach((room) => {
      const reached = here.some((r) => r.next.includes(room.id));
      if (!reached) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.col - room.col) - Math.abs(b.col - room.col))[0];
        nearest.next.push(room.id);
      }
    });
  }
  return floors;
}

/** Every room on the map, in floor order. */
export function roomsOf(floors) {
  return floors.flat();
}

/** The rooms the keeper may step into from where they stand. */
export function reachable(floors, current) {
  if (!current) return floors[0];
  const from = roomsOf(floors).find((r) => r.id === current);
  if (!from) return [];
  return from.next.map((id) => roomsOf(floors).find((r) => r.id === id)).filter(Boolean);
}
