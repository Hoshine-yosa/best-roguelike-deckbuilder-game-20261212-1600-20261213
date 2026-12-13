// The bell-keeper's phrases. A card is a short musical figure rung on
// bronze, rope and floodwater. Effects are small data records that
// combat.js interprets, so a new card is one entry here, not new code.
//
// Effect kinds:
//   dmg    damage to the target (hits = repeats)      aoe   damage to all enemies
//   block  Resonance (shield) for the keeper          draw  draw cards
//   energy gain energy now                            heal  mend the keeper
//   cracked  enemy takes +50% damage (turns)          muffled enemy deals -25% (turns)
//   crescendo +damage on every hit (permanent)        drowning damage each enemy turn
//   echo   your next card repeats at 60% strength     tempo feed the Downbeat meter
//   tuned  keep your Resonance between turns (turns)  gold  coins found mid-fight
//   exhaustRandom / discardDraw / selfDmg / blockPerEnemy / dmgPerTempo

export const RARITY_COLORS = {
  starter: '#9db4c0', common: '#cfe3ea', uncommon: '#6fd3c9', rare: '#f2c14e', curse: '#b06ab3',
};

function card(id, name, cost, type, rarity, target, text, fx, up) {
  return { id, name, cost, type, rarity, target, text, fx, up: up || null };
}

export const CARD_LIBRARY = [
  // ---- starter phrases -------------------------------------------------
  card('chime', 'Chime', 1, 'Attack', 'starter', 'enemy', 'Deal 6 damage.', [{ k: 'dmg', v: 6 }],
    { text: 'Deal 9 damage.', fx: [{ k: 'dmg', v: 9 }] }),
  card('resonance', 'Resonance', 1, 'Skill', 'starter', 'self', 'Gain 5 Resonance.', [{ k: 'block', v: 5 }],
    { text: 'Gain 8 Resonance.', fx: [{ k: 'block', v: 8 }] }),
  card('toll', 'Low Toll', 2, 'Attack', 'starter', 'enemy', 'Deal 11 damage. Gain 2 Tempo.', [{ k: 'dmg', v: 11 }, { k: 'tempo', v: 2 }],
    { text: 'Deal 15 damage. Gain 3 Tempo.', fx: [{ k: 'dmg', v: 15 }, { k: 'tempo', v: 3 }] }),

  // ---- common ----------------------------------------------------------
  card('quick-peal', 'Quick Peal', 0, 'Attack', 'common', 'enemy', 'Deal 4 damage. Gain 1 Tempo.', [{ k: 'dmg', v: 4 }, { k: 'tempo', v: 1 }],
    { text: 'Deal 6 damage. Gain 2 Tempo.', fx: [{ k: 'dmg', v: 6 }, { k: 'tempo', v: 2 }] }),
  card('double-strike', 'Double Strike', 1, 'Attack', 'common', 'enemy', 'Deal 4 damage twice.', [{ k: 'dmg', v: 4, hits: 2 }],
    { text: 'Deal 5 damage twice.', fx: [{ k: 'dmg', v: 5, hits: 2 }] }),
  card('rope-guard', 'Rope Guard', 1, 'Skill', 'common', 'self', 'Gain 7 Resonance.', [{ k: 'block', v: 7 }],
    { text: 'Gain 10 Resonance.', fx: [{ k: 'block', v: 10 }] }),
  card('deep-breath', 'Deep Breath', 0, 'Skill', 'common', 'self', 'Draw 1 card. Gain 1 Tempo.', [{ k: 'draw', v: 1 }, { k: 'tempo', v: 1 }],
    { text: 'Draw 2 cards. Gain 1 Tempo.', fx: [{ k: 'draw', v: 2 }, { k: 'tempo', v: 1 }] }),
  card('crack-note', 'Crack Note', 1, 'Attack', 'common', 'enemy', 'Deal 5 damage. Apply 2 Cracked.', [{ k: 'dmg', v: 5 }, { k: 'cracked', v: 2 }],
    { text: 'Deal 7 damage. Apply 3 Cracked.', fx: [{ k: 'dmg', v: 7 }, { k: 'cracked', v: 3 }] }),
  card('muffle-cloth', 'Muffle Cloth', 1, 'Skill', 'common', 'enemy', 'Apply 2 Muffled. Gain 4 Resonance.', [{ k: 'muffled', v: 2 }, { k: 'block', v: 4 }],
    { text: 'Apply 3 Muffled. Gain 6 Resonance.', fx: [{ k: 'muffled', v: 3 }, { k: 'block', v: 6 }] }),
  card('flood-splash', 'Flood Splash', 1, 'Attack', 'common', 'all', 'Deal 5 damage to ALL enemies.', [{ k: 'aoe', v: 5 }],
    { text: 'Deal 8 damage to ALL enemies.', fx: [{ k: 'aoe', v: 8 }] }),
  card('iron-clapper', 'Iron Clapper', 2, 'Attack', 'common', 'enemy', 'Deal 14 damage.', [{ k: 'dmg', v: 14 }],
    { text: 'Deal 19 damage.', fx: [{ k: 'dmg', v: 19 }] }),
  card('steady-hands', 'Steady Hands', 1, 'Skill', 'common', 'self', 'Gain 4 Resonance. Draw 1 card.', [{ k: 'block', v: 4 }, { k: 'draw', v: 1 }],
    { text: 'Gain 6 Resonance. Draw 1 card.', fx: [{ k: 'block', v: 6 }, { k: 'draw', v: 1 }] }),
  card('drown-note', 'Drowning Note', 1, 'Skill', 'common', 'enemy', 'Apply 4 Drowning.', [{ k: 'drowning', v: 4 }],
    { text: 'Apply 6 Drowning.', fx: [{ k: 'drowning', v: 6 }] }),
  card('waltz-step', 'Waltz Step', 1, 'Skill', 'common', 'self', 'Gain 3 Tempo. Gain 5 Resonance.', [{ k: 'tempo', v: 3 }, { k: 'block', v: 5 }],
    { text: 'Gain 4 Tempo. Gain 7 Resonance.', fx: [{ k: 'tempo', v: 4 }, { k: 'block', v: 7 }] }),
  card('echo-syllable', 'Echo Syllable', 1, 'Skill', 'common', 'self', 'Gain 1 Echo. Draw 1 card.', [{ k: 'echo', v: 1 }, { k: 'draw', v: 1 }],
    { cost: 0, text: 'Gain 1 Echo. Draw 1 card.', fx: [{ k: 'echo', v: 1 }, { k: 'draw', v: 1 }] }),
  card('sift-the-tide', 'Sift the Tide', 1, 'Skill', 'common', 'self', 'Discard 1 random card, draw 2.', [{ k: 'discardDraw', v: 2 }],
    { text: 'Discard 1 random card, draw 3.', fx: [{ k: 'discardDraw', v: 3 }] }),
  card('bronze-shoulder', 'Bronze Shoulder', 2, 'Skill', 'common', 'self', 'Gain 12 Resonance.', [{ k: 'block', v: 12 }],
    { text: 'Gain 16 Resonance.', fx: [{ k: 'block', v: 16 }] }),

  // ---- uncommon --------------------------------------------------------
  card('crescendo', 'Crescendo', 1, 'Power', 'uncommon', 'self', 'Gain 2 Crescendo (every hit +2).', [{ k: 'crescendo', v: 2 }],
    { text: 'Gain 3 Crescendo (every hit +3).', fx: [{ k: 'crescendo', v: 3 }] }),
  card('tuned-ear', 'Tuned Ear', 1, 'Power', 'uncommon', 'self', 'Gain 2 Tuned: Resonance is kept between turns.', [{ k: 'tuned', v: 2 }],
    { cost: 0, text: 'Gain 3 Tuned: Resonance is kept between turns.', fx: [{ k: 'tuned', v: 3 }] }),
  card('triplet', 'Triplet', 2, 'Attack', 'uncommon', 'enemy', 'Deal 5 damage 3 times. Gain 2 Tempo.', [{ k: 'dmg', v: 5, hits: 3 }, { k: 'tempo', v: 2 }],
    { text: 'Deal 6 damage 3 times. Gain 3 Tempo.', fx: [{ k: 'dmg', v: 6, hits: 3 }, { k: 'tempo', v: 3 }] }),
  card('undertow', 'Undertow', 2, 'Attack', 'uncommon', 'all', 'Deal 8 damage to ALL. Apply 1 Muffled to ALL.', [{ k: 'aoe', v: 8 }, { k: 'muffledAll', v: 1 }],
    { text: 'Deal 11 damage to ALL. Apply 2 Muffled to ALL.', fx: [{ k: 'aoe', v: 11 }, { k: 'muffledAll', v: 2 }] }),
  card('second-wind', 'Second Wind', 0, 'Skill', 'uncommon', 'self', 'Gain 1 Energy. Exhaust.', [{ k: 'energy', v: 1 }], null),
  card('reverberate', 'Reverberate', 2, 'Skill', 'uncommon', 'self', 'Gain 2 Echo.', [{ k: 'echo', v: 2 }],
    { cost: 1, text: 'Gain 2 Echo.', fx: [{ k: 'echo', v: 2 }] }),
  card('glass-harmonica', 'Glass Harmonica', 1, 'Attack', 'uncommon', 'enemy', 'Deal 3 damage. Draw 2 cards.', [{ k: 'dmg', v: 3 }, { k: 'draw', v: 2 }],
    { text: 'Deal 5 damage. Draw 2 cards.', fx: [{ k: 'dmg', v: 5 }, { k: 'draw', v: 2 }] }),
  card('floodgate', 'Floodgate', 2, 'Skill', 'uncommon', 'self', 'Gain 6 Resonance per enemy.', [{ k: 'blockPerEnemy', v: 6 }],
    { text: 'Gain 9 Resonance per enemy.', fx: [{ k: 'blockPerEnemy', v: 9 }] }),
  card('blood-offering', 'Blood Offering', 0, 'Skill', 'uncommon', 'self', 'Lose 3 HP. Gain 2 Energy. Exhaust.', [{ k: 'selfDmg', v: 3 }, { k: 'energy', v: 2 }],
    { text: 'Lose 3 HP. Gain 3 Energy. Exhaust.', fx: [{ k: 'selfDmg', v: 3 }, { k: 'energy', v: 3 }] }),
  card('dirge', 'Dirge', 2, 'Attack', 'uncommon', 'enemy', 'Deal 9 damage. Apply 5 Drowning.', [{ k: 'dmg', v: 9 }, { k: 'drowning', v: 5 }],
    { text: 'Deal 12 damage. Apply 7 Drowning.', fx: [{ k: 'dmg', v: 12 }, { k: 'drowning', v: 7 }] }),
  card('metronome', 'Metronome', 1, 'Power', 'uncommon', 'self', 'At each turn start, gain 3 Tempo.', [{ k: 'metronome', v: 3 }],
    { text: 'At each turn start, gain 4 Tempo.', fx: [{ k: 'metronome', v: 4 }] }),
  card('shatter-peal', 'Shatter Peal', 2, 'Attack', 'uncommon', 'enemy', 'Deal 8 damage. If the target is Cracked, deal 8 more.', [{ k: 'dmg', v: 8 }, { k: 'dmgIfCracked', v: 8 }],
    { text: 'Deal 10 damage. If the target is Cracked, deal 10 more.', fx: [{ k: 'dmg', v: 10 }, { k: 'dmgIfCracked', v: 10 }] }),
  card('harbor-lights', 'Harbor Lights', 1, 'Skill', 'uncommon', 'self', 'Heal 4 HP. Gain 6 Resonance. Exhaust.', [{ k: 'heal', v: 4 }, { k: 'block', v: 6 }],
    { text: 'Heal 6 HP. Gain 8 Resonance. Exhaust.', fx: [{ k: 'heal', v: 6 }, { k: 'block', v: 8 }] }),
  card('call-and-answer', 'Call & Answer', 2, 'Attack', 'uncommon', 'enemy', 'Deal 7 damage. Gain 1 Echo.', [{ k: 'dmg', v: 7 }, { k: 'echo', v: 1 }],
    { text: 'Deal 10 damage. Gain 1 Echo.', fx: [{ k: 'dmg', v: 10 }, { k: 'echo', v: 1 }] }),
  card('burn-the-score', 'Burn the Score', 1, 'Skill', 'uncommon', 'self', 'Exhaust 1 random card from hand. Draw 2. Gain 1 Energy.', [{ k: 'exhaustRandom', v: 1 }, { k: 'draw', v: 2 }, { k: 'energy', v: 1 }],
    { cost: 0, text: 'Exhaust 1 random card from hand. Draw 2. Gain 1 Energy.', fx: [{ k: 'exhaustRandom', v: 1 }, { k: 'draw', v: 2 }, { k: 'energy', v: 1 }] }),

  // ---- rare ------------------------------------------------------------
  card('grand-nocturne', 'Grand Nocturne', 3, 'Attack', 'rare', 'all', 'Deal 16 damage to ALL enemies. Gain 3 Tempo.', [{ k: 'aoe', v: 16 }, { k: 'tempo', v: 3 }],
    { text: 'Deal 21 damage to ALL enemies. Gain 4 Tempo.', fx: [{ k: 'aoe', v: 21 }, { k: 'tempo', v: 4 }] }),
  card('the-drowned-bell', 'The Drowned Bell', 3, 'Attack', 'rare', 'enemy', 'Deal 26 damage. Apply 3 Cracked.', [{ k: 'dmg', v: 26 }, { k: 'cracked', v: 3 }],
    { text: 'Deal 34 damage. Apply 4 Cracked.', fx: [{ k: 'dmg', v: 34 }, { k: 'cracked', v: 4 }] }),
  card('perpetual-echo', 'Perpetual Echo', 2, 'Power', 'rare', 'self', 'At each turn start, gain 1 Echo.', [{ k: 'perpetualEcho', v: 1 }],
    { cost: 1, text: 'At each turn start, gain 1 Echo.', fx: [{ k: 'perpetualEcho', v: 1 }] }),
  card('fortissimo', 'Fortissimo', 2, 'Power', 'rare', 'self', 'Gain 4 Crescendo. Lose 2 HP.', [{ k: 'crescendo', v: 4 }, { k: 'selfDmg', v: 2 }],
    { text: 'Gain 5 Crescendo. Lose 2 HP.', fx: [{ k: 'crescendo', v: 5 }, { k: 'selfDmg', v: 2 }] }),
  card('tempo-thief', 'Tempo Thief', 1, 'Attack', 'rare', 'enemy', 'Deal damage equal to your Tempo ×2. Gain 2 Tempo.', [{ k: 'dmgPerTempo', v: 2 }, { k: 'tempo', v: 2 }],
    { text: 'Deal damage equal to your Tempo ×3. Gain 2 Tempo.', fx: [{ k: 'dmgPerTempo', v: 3 }, { k: 'tempo', v: 2 }] }),
  card('cathedral-wall', 'Cathedral Wall', 3, 'Skill', 'rare', 'self', 'Gain 24 Resonance. Gain 2 Tuned.', [{ k: 'block', v: 24 }, { k: 'tuned', v: 2 }],
    { text: 'Gain 30 Resonance. Gain 3 Tuned.', fx: [{ k: 'block', v: 30 }, { k: 'tuned', v: 3 }] }),
  card('final-cadence', 'Final Cadence', 2, 'Attack', 'rare', 'enemy', 'Deal 6 damage for each card played this turn.', [{ k: 'dmgPerPlayed', v: 6 }],
    { text: 'Deal 8 damage for each card played this turn.', fx: [{ k: 'dmgPerPlayed', v: 8 }] }),
  card('choir-of-wrecks', 'Choir of Wrecks', 2, 'Skill', 'rare', 'all', 'Apply 6 Drowning and 2 Cracked to ALL.', [{ k: 'drowningAll', v: 6 }, { k: 'crackedAll', v: 2 }],
    { text: 'Apply 8 Drowning and 3 Cracked to ALL.', fx: [{ k: 'drowningAll', v: 8 }, { k: 'crackedAll', v: 3 }] }),
  card('golden-hour', 'Golden Hour', 1, 'Skill', 'rare', 'self', 'Gain 30 gold. Draw 1. Exhaust.', [{ k: 'gold', v: 30 }, { k: 'draw', v: 1 }],
    { cost: 0, text: 'Gain 45 gold. Draw 1. Exhaust.', fx: [{ k: 'gold', v: 45 }, { k: 'draw', v: 1 }] }),

  // ---- curse (events can saddle you with these) ------------------------
  card('waterlogged', 'Waterlogged', 1, 'Curse', 'curse', 'self', 'Unplayable. Soggy, heavy, silent.', [{ k: 'none', v: 0 }], null),
];

const EXHAUSTING = new Set(['second-wind', 'blood-offering', 'harbor-lights', 'golden-hour']);
const BY_ID = new Map(CARD_LIBRARY.map((c) => [c.id, c]));

export function cardDef(id) { return BY_ID.get(id); }
export function isExhausting(id) { return EXHAUSTING.has(id); }
export function isPlayable(def) { return def.type !== 'Curse'; }

// A physical card in a deck/hand: definition id + upgrade flag + unique uid.
let uidCounter = 1;
export function makeCardInstance(id, upgraded) {
  return { uid: uidCounter++, id, upgraded: !!upgraded };
}

// Resolve a card instance to what it currently does (cost/text/fx).
export function resolveCard(inst) {
  const def = cardDef(inst.id);
  if (inst.upgraded && def.up) {
    return {
      ...def,
      cost: def.up.cost != null ? def.up.cost : def.cost,
      text: def.up.text,
      fx: def.up.fx,
      name: def.name + '+',
      upgraded: true,
    };
  }
  return { ...def, upgraded: false };
}

export function starterDeck() {
  const ids = ['chime', 'chime', 'chime', 'chime', 'resonance', 'resonance', 'resonance', 'toll', 'echo-syllable', 'quick-peal'];
  return ids.map((id) => makeCardInstance(id, false));
}

// Reward/shop pool: everything except starters and curses.
export function rewardPool() {
  return CARD_LIBRARY.filter((c) => c.rarity !== 'starter' && c.rarity !== 'curse');
}

export function rollCardReward(rng, elite) {
  const pool = rewardPool();
  const rarity = rng.weighted(elite
    ? [['common', 30], ['uncommon', 45], ['rare', 25]]
    : [['common', 58], ['uncommon', 32], ['rare', 10]]);
  const ofRarity = pool.filter((c) => c.rarity === rarity);
  return rng.pick(ofRarity).id;
}

export function cardPrice(def) {
  if (def.rarity === 'rare') return 150;
  if (def.rarity === 'uncommon') return 85;
  return 50;
}

// ---------------------------------------------------------------- relics
export const RELIC_LIBRARY = [
  { id: 'brass-key', name: 'Brass Key', icon: '🗝', text: 'Start each combat with 6 Resonance.' },
  { id: 'tide-chart', name: 'Tide Chart', icon: '≋', text: 'Draw 1 extra card on turn 1.' },
  { id: 'copper-pendulum', name: 'Copper Pendulum', icon: '◐', text: 'Start each combat with 3 Tempo.' },
  { id: 'second-bell', name: 'Second Bell', icon: '♪', text: 'Start each combat with 1 Echo.' },
  { id: 'wax-earplugs', name: 'Wax Earplugs', icon: '◍', text: 'Take 1 less damage from every hit.' },
  { id: 'lantern-oil', name: 'Lantern Oil', icon: '✦', text: 'Heal 3 HP after each combat.' },
  { id: 'deep-pockets', name: 'Deep Pockets', icon: '◈', text: 'Gain 25% more gold.' },
  { id: 'anchor-charm', name: 'Anchor Charm', icon: '⚓', text: 'Max HP +12. Heal 12 now.' },
  { id: 'conductor-baton', name: "Conductor's Baton", icon: '♬', text: 'Every Downbeat also grants 4 Resonance.' },
  { id: 'salt-lung', name: 'Salt Lung', icon: '◎', text: 'Drowning you apply is +2.' },
  { id: 'iron-tongue', name: 'Iron Tongue', icon: '⚔', text: 'Your first Attack each combat deals +6.' },
  { id: 'moon-tide-pearl', name: 'Moon-Tide Pearl', icon: '○', text: '+1 Energy on turn 1 of each combat.' },
];

export function relicDef(id) { return RELIC_LIBRARY.find((r) => r.id === id); }
