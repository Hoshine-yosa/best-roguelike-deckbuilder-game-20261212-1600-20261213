// Seeded randomness for NOCTURNE OF THE DROWNED BELL.
// Every run is reproducible from its seed: the map, the shuffles, the
// rewards and the enemy intents all draw from one mulberry32 stream.

export function hashSeedString(text) {
  let h = 2166136261 >>> 0;
  const s = String(text == null ? 'drowned-bell' : text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedText) {
  let state = hashSeedString(seedText) || 0x9e3779b9;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    float: nextFloat,
    int(min, max) { return min + Math.floor(nextFloat() * (max - min + 1)); },
    chance(p) { return nextFloat() < p; },
    pick(list) { return list[Math.floor(nextFloat() * list.length)]; },
    shuffle(list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(nextFloat() * (i + 1));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    },
    weighted(entries) {
      // entries: [[value, weight], ...]
      let total = 0;
      for (const e of entries) total += e[1];
      let roll = nextFloat() * total;
      for (const e of entries) { roll -= e[1]; if (roll <= 0) return e[0]; }
      return entries[entries.length - 1][0];
    },
  };
}

export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const given = params.get('seed');
  if (given) return given;
  return 'bell-' + Math.floor(Math.random() * 900000 + 100000);
}
