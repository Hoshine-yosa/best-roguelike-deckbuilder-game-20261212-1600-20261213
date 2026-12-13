// The tower map: 16 floors in three acts, drawn as a branching lattice.
// Act I  floors 1-5   The Flooded Nave
// Act II floors 6-10  The Organ Loft
// Act III floors 11-15 The Belfry Stairs, floor 16 the Drowned Bell.
// Each floor has 2-4 rooms; every room links down to 1-3 rooms on the
// next floor, and the keeper chooses one path. No backtracking: the
// water only rises.

export const ACT_NAMES = ['I · The Flooded Nave', 'II · The Organ Loft', 'III · The Belfry Stairs'];
export const TOTAL_FLOORS = 16;

export function actOfFloor(floor) {
  if (floor <= 5) return 0;
  if (floor <= 10) return 1;
  return 2;
}

export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle', color: '#e8b4b8' },
  elite: { icon: '☠', label: 'Elite', color: '#f2c14e' },
  rest: { icon: '🕯', label: 'Rest', color: '#9fe8c0' },
  shop: { icon: '◈', label: 'Shop', color: '#ffd98a' },
  event: { icon: '?', label: 'Event', color: '#b7a6e8' },
  treasure: { icon: '✦', label: 'Treasure', color: '#ffe9a8' },
  boss: { icon: '🔔', label: 'The Drowned Bell', color: '#ffb347' },
};

function roomTypeFor(rng, floor, col, cols) {
  if (floor === TOTAL_FLOORS) return 'boss';
  if (floor === 1) return 'battle';
  if (floor === 5 || floor === 10 || floor === 15) {
    // Act gates: mostly rest so the keeper can breathe before climbing.
    return rng.weighted([['rest', 5], ['shop', 2], ['treasure', 1]]);
  }
  if (floor === 8 || floor === 13) return rng.weighted([['treasure', 3], ['battle', 3], ['event', 2]]);
  const eliteWeight = floor < 4 ? 0 : 1.4;
  return rng.weighted([
    ['battle', 10], ['elite', eliteWeight], ['rest', 2.2],
    ['shop', 2], ['event', 3], ['treasure', 1],
  ]);
}

export function generateMap(rng) {
  const nodes = [];
  const byFloor = [];
  let id = 0;
  for (let floor = 1; floor <= TOTAL_FLOORS; floor++) {
    const cols = floor === TOTAL_FLOORS ? 1 : rng.int(2, 4);
    const row = [];
    for (let col = 0; col < cols; col++) {
      const node = {
        id: id++, floor, col, cols,
        type: roomTypeFor(rng, floor, col, cols),
        // x in 0..1 across the map panel, jittered so paths feel hand-drawn.
        x: cols === 1 ? 0.5
          : (cols === 2 ? [0.32, 0.68][col] : cols === 3 ? [0.2, 0.5, 0.8][col] : [0.13, 0.38, 0.62, 0.87][col])
            + rng.float() * 0.05 - 0.025,
        next: [], visited: false,
      };
      nodes.push(node);
      row.push(node);
    }
    byFloor.push(row);
  }
  // Link each room to the nearest rooms one floor up.
  for (let f = 0; f < TOTAL_FLOORS - 1; f++) {
    const row = byFloor[f];
    const above = byFloor[f + 1];
    for (const node of row) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      const linkCount = Math.min(above.length, rng.weighted([[1, 2], [2, 4], [3, 1]]));
      node.next = sorted.slice(0, linkCount).map((n) => n.id).sort((a, b) => a - b);
    }
    // Guarantee every room above is reachable from somewhere below.
    for (const up of above) {
      if (!row.some((n) => n.next.includes(up.id))) {
        const nearest = row.slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
        nearest.next.sort((a, b) => a - b);
      }
    }
  }
  return { nodes, byFloor };
}

export function nodeById(map, id) { return map.nodes[id]; }

// Rooms the keeper may step into next: floor 1 at the start, otherwise
// the children of the current room.
export function availableNodes(map, currentId) {
  if (currentId == null) return map.byFloor[0].slice();
  return nodeById(map, currentId).next.map((id) => nodeById(map, id));
}
