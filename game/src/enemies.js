// The things that live in the flooded tower. Each enemy has a small
// intent brain: a weighted list of moves, sometimes with a scripted
// opening or an enrage threshold. combat.js asks pickIntent() each turn
// and shows the result as a badge above the enemy, so nothing is hidden.
//
// Move kinds: attack (dmg, hits), defend (block), buff (crescendo self),
// debuff (apply muffled/cracked to the keeper), summon is boss-only.

function foe(id, name, hp, hue, shape, blurb, moves, opts) {
  return { id, name, hp, hue, shape, blurb, moves, ...(opts || {}) };
}

export const ENEMY_LIBRARY = [
  foe('silt-eel', 'Silt Eel', [26, 32], 168, 'eel', 'It nests in the organ pipes and bites on the off-beat.', [
    { kind: 'attack', dmg: 5, label: 'Bite', weight: 3 },
    { kind: 'attack', dmg: 3, hits: 2, label: 'Double Snap', weight: 2 },
    { kind: 'defend', block: 6, label: 'Coil', weight: 1 },
  ]),
  foe('drowned-choirboy', 'Drowned Choirboy', [30, 38], 210, 'choir', 'Still singing the verse where the water came in.', [
    { kind: 'attack', dmg: 6, label: 'Shriek', weight: 3 },
    { kind: 'debuff', status: 'muffled', v: 2, label: 'Off-Key Hymn', weight: 2 },
    { kind: 'buff', v: 2, label: 'Finds the Note', weight: 1 },
  ]),
  foe('rust-crab', 'Rust Crab', [38, 46], 24, 'crab', 'A bell-founder\u2019s apprentice, mostly shell now.', [
    { kind: 'defend', block: 10, label: 'Hunker', weight: 2 },
    { kind: 'attack', dmg: 8, label: 'Claw Bell', weight: 3 },
    { kind: 'attack', dmg: 5, hits: 2, label: 'Pinch Pinch', weight: 1 },
  ]),
  foe('lantern-wisp', 'Lantern Wisp', [22, 28], 46, 'wisp', 'It lights the stairs that no longer exist.', [
    { kind: 'attack', dmg: 5, hits: 2, label: 'Flicker Burns', weight: 2 },
    { kind: 'debuff', status: 'cracked', v: 1, label: 'Blinding Flare', weight: 2 },
    { kind: 'attack', dmg: 9, label: 'Flare Up', weight: 1 },
  ]),
  foe('tide-hound', 'Tide Hound', [30, 38], 196, 'hound', 'It fetches whatever the flood took. It is coming for you.', [
    { kind: 'attack', dmg: 7, label: 'Lunge', weight: 3 },
    { kind: 'buff', v: 2, label: 'Shakes Off Water', weight: 1 },
    { kind: 'attack', dmg: 3, hits: 3, label: 'Mauling', weight: 1 },
  ]),
  foe('mouldy-organist', 'Mouldy Organist', [38, 46], 96, 'organist', 'Ten fingers, none of them his, all of them busy.', [
    { kind: 'attack', dmg: 5, hits: 2, label: 'Fugue of Teeth', weight: 2 },
    { kind: 'debuff', status: 'muffled', v: 2, label: 'Sour Chord', weight: 2 },
    { kind: 'defend', block: 12, label: 'Pulls the Stops', weight: 1 },
    { kind: 'buff', v: 3, label: 'Crescendo', weight: 1 },
  ]),
  foe('bell-wraith', 'Bell Wraith', [36, 44], 262, 'wraith', 'The echo of a keeper who rang one toll too many.', [
    { kind: 'attack', dmg: 10, label: 'Ghost Toll', weight: 3 },
    { kind: 'debuff', status: 'cracked', v: 2, label: 'Hairline Fracture', weight: 2 },
    { kind: 'defend', block: 8, label: 'Phase Thin', weight: 1 },
  ]),
  foe('barnacle-knight', 'Barnacle Knight', [50, 60], 150, 'knight', 'His oath was to the tide. The tide collects.', [
    { kind: 'attack', dmg: 11, label: 'Tidebrand', weight: 3 },
    { kind: 'defend', block: 14, label: 'Reef Wall', weight: 2 },
    { kind: 'attack', dmg: 7, hits: 2, label: 'Two Waves', weight: 1 },
  ]),
  foe('gull-matriarch', 'Gull Matriarch', [32, 40], 52, 'gull', 'She has seen every keeper. She has eaten most of them.', [
    { kind: 'attack', dmg: 3, hits: 3, label: 'Peck Peck Peck', weight: 2 },
    { kind: 'attack', dmg: 11, label: 'Dive Bomb', weight: 2 },
    { kind: 'buff', v: 2, label: 'Ruffles Feathers', weight: 1 },
  ]),
  foe('flood-priest', 'Flood Priest', [42, 52], 222, 'priest', 'He baptizes the tower, one floor at a time.', [
    { kind: 'debuff', status: 'muffled', v: 2, label: 'Sermon of Silt', weight: 2 },
    { kind: 'attack', dmg: 9, label: 'Censer Swing', weight: 3 },
    { kind: 'defend', block: 10, label: 'Vestments of Kelp', weight: 1 },
    { kind: 'buff', v: 2, label: 'Blessing of Depths', weight: 1 },
  ]),
];

export const ELITE_LIBRARY = [
  foe('the-verdigris-warden', 'The Verdigris Warden', [95, 108], 140, 'warden', 'Bronze gone green, duty gone feral. It guards the middle stairs.', [
    { kind: 'attack', dmg: 14, label: 'Verdigris Slam', weight: 3 },
    { kind: 'defend', block: 18, label: 'Oxidize', weight: 2 },
    { kind: 'attack', dmg: 8, hits: 2, label: 'Twin Clappers', weight: 2 },
    { kind: 'buff', v: 3, label: 'Deepens the Patina', weight: 1 },
  ], { elite: true }),
  foe('mother-of-eels', 'Mother of Eels', [84, 96], 178, 'mother', 'Every eel in the tower is a verse of her song.', [
    { kind: 'attack', dmg: 5, hits: 4, label: 'Brood Frenzy', weight: 2 },
    { kind: 'debuff', status: 'cracked', v: 2, label: 'Gnaw the Seams', weight: 2 },
    { kind: 'attack', dmg: 16, label: 'Swallow Whole', weight: 2 },
    { kind: 'defend', block: 12, label: 'Knot of Bodies', weight: 1 },
  ], { elite: true }),
  foe('the-last-ringer', 'The Last Ringer', [88, 100], 280, 'ringer', 'He rang the flood warning. Nobody came. He never stopped.', [
    { kind: 'attack', dmg: 12, label: 'Warning Toll', weight: 3 },
    { kind: 'debuff', status: 'muffled', v: 3, label: 'Deafening Peal', weight: 2 },
    { kind: 'attack', dmg: 7, hits: 3, label: 'Alarm! Alarm! Alarm!', weight: 1 },
    { kind: 'buff', v: 3, label: 'Swings Harder', weight: 1 },
  ], { elite: true }),
];

export const BOSS = foe('the-drowned-bell-itself', 'THE DROWNED BELL', [178, 196], 44, 'bell',
  'The great bell at the tower\u2019s heart, sunk and dreaming. Ring it true, or join the choir.', [
    { kind: 'attack', dmg: 13, label: 'Sunken Toll', weight: 3 },
    { kind: 'attack', dmg: 6, hits: 3, label: 'Triple Peal', weight: 2 },
    { kind: 'defend', block: 22, label: 'Bronze Dream', weight: 1 },
    { kind: 'debuff', status: 'muffled', v: 2, label: 'Muffled by the Deep', weight: 2 },
    { kind: 'buff', v: 3, label: 'The Water Rises', weight: 1 },
  ], { boss: true, enrageAt: 0.4 });

export function enemyDef(id) {
  if (id === BOSS.id) return BOSS;
  return ENEMY_LIBRARY.find((e) => e.id === id) || ELITE_LIBRARY.find((e) => e.id === id);
}

// Which foes may appear on a given floor (1..16). Later floors draw from
// the whole roster with tougher numbers applied in combat.js.
export function encounterForFloor(rng, floor, kind) {
  if (kind === 'boss') return [BOSS.id];
  if (kind === 'elite') return [rng.pick(ELITE_LIBRARY).id];
  const early = ['silt-eel', 'drowned-choirboy', 'lantern-wisp', 'rust-crab'];
  const mid = ['tide-hound', 'mouldy-organist', 'gull-matriarch', 'bell-wraith'];
  const late = ['barnacle-knight', 'flood-priest', 'bell-wraith', 'mouldy-organist'];
  const pool = floor <= 5 ? early : floor <= 10 ? early.concat(mid) : mid.concat(late);
  const count = floor <= 2 ? rng.weighted([[1, 4], [2, 1]])
    : floor <= 5 ? rng.weighted([[1, 2], [2, 3]])
    : floor <= 10 ? rng.weighted([[1, 2], [2, 4], [3, 1]]) : rng.weighted([[1, 1], [2, 4], [3, 2]]);
  const group = [];
  for (let i = 0; i < count; i++) group.push(rng.pick(pool));
  return group;
}

// Choose next intent. Avoids repeating a pure-defend/buff three times and
// gives the boss a scripted, escalating pattern below its enrage line.
export function pickIntent(rng, enemy) {
  const def = enemyDef(enemy.defId);
  if (def.boss && enemy.hp <= enemy.maxHp * (def.enrageAt || 0.4)) {
    const cycle = [
      { kind: 'attack', dmg: 16, label: 'WRATHFUL TOLL' },
      { kind: 'attack', dmg: 7, hits: 3, label: 'DROWNING PEAL' },
      { kind: 'buff', v: 4, label: 'THE FLOOD ANSWERS' },
    ];
    return { ...cycle[enemy.turnsTaken % cycle.length] };
  }
  let move = rng.weighted(def.moves.map((m) => [m, m.weight || 1]));
  if (move.kind !== 'attack' && enemy.lastKind === move.kind && enemy.sameKindStreak >= 2) {
    const attacks = def.moves.filter((m) => m.kind === 'attack');
    if (attacks.length) move = rng.pick(attacks);
  }
  return { ...move };
}

export function intentBadgeText(intent, enemy) {
  if (!intent) return '…';
  const bonus = enemy.crescendo || 0;
  if (intent.kind === 'attack') {
    const per = Math.max(0, intent.dmg + bonus);
    const shown = enemy.muffled > 0 ? Math.floor(per * 0.75) : per;
    return intent.hits && intent.hits > 1 ? `⚔ ${shown}×${intent.hits}` : `⚔ ${shown}`;
  }
  if (intent.kind === 'defend') return `🛡 ${intent.block}`;
  if (intent.kind === 'buff') return `⬆ +${intent.v} dmg`;
  if (intent.kind === 'debuff') return intent.status === 'muffled' ? `♪ Muffle ${intent.v}` : `✦ Crack ${intent.v}`;
  return intent.label;
}
