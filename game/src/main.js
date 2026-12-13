// NOCTURNE OF THE DROWNED BELL — game state and screen flow.
// cards.js / enemies.js / map-gen.js hold the data, combat.js the fight
// rules, render.js the drawing, audio.js the bells. This file is the
// keeper: it owns the run and answers every click and key.

import { makeRng, seedFromUrl } from './rng.js';
import {
  starterDeck, makeCardInstance, resolveCard, cardDef, rollCardReward,
  cardPrice, RELIC_LIBRARY,
} from './cards.js';
import { encounterForFloor } from './enemies.js';
import { generateMap, availableNodes, nodeById } from './map-gen.js';
import { startCombat, playCard, endTurn, livingEnemies, hasRelic } from './combat.js';
import { renderApp } from './render.js';
import { sfx, setMuted, audioMuted, unlockAudio, startAmbient } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot');

let G = null;
let floatId = 1;

function freshRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'title',
    player: { hp: 80, maxHp: 80, gold: 99, deck: starterDeck(), relics: [] },
    map: generateMap(rng),
    currentNodeId: null,
    combat: null, selectedCard: null,
    reward: null, shop: null, shopMode: 'wares', restMode: 'choose',
    eventState: null, treasure: null,
    log: [], floats: [], lungingUid: null, shaking: false,
    helpOpen: false, deckOpen: false,
    playerMuffled: 0, playerCracked: 0,
    stats: { kills: 0, cardsPlayed: 0, battlesWon: 0 },
  };
}

function render() { renderApp(G, root); }

const hooks = {
  render,
  log(text) { G.log.push(text); if (G.log.length > 40) G.log.shift(); },
  float(key, text, cls) {
    const id = floatId++;
    G.floats.push({ id, key, text, cls: cls || '' });
    setTimeout(() => { G.floats = G.floats.filter((f) => f.id !== id); render(); }, 1150);
  },
  lunge(uid) {
    G.lungingUid = uid; render();
    setTimeout(() => { if (G.lungingUid === uid) { G.lungingUid = null; render(); } }, 480);
  },
  shake() {
    G.shaking = true; render();
    setTimeout(() => { G.shaking = false; render(); }, 420);
  },
  sfx(name) { if (sfx[name]) sfx[name](); },
  onEnd(result) { onCombatEnd(result); },
};

function gainGold(amount) {
  const total = hasRelic(G, 'deep-pockets') ? Math.round(amount * 1.25) : amount;
  G.player.gold += total;
  return total;
}

function randomRelic() {
  const owned = new Set(G.player.relics);
  const pool = RELIC_LIBRARY.filter((r) => !owned.has(r.id));
  if (!pool.length) return null;
  const relic = G.rng.pick(pool);
  G.player.relics.push(relic.id);
  if (relic.id === 'anchor-charm') { G.player.maxHp += 12; G.player.hp += 12; }
  return relic.id;
}

function enterNode(node) {
  G.currentNodeId = node.id;
  node.visited = true;
  G.selectedCard = null;
  G.playerMuffled = 0; G.playerCracked = 0;
  unlockAudio(); startAmbient();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    G.screen = 'combat';
    G.log = [];
    startCombat(G, encounterForFloor(G.rng, node.floor, node.type), node.type, node.floor, hooks);
  } else if (node.type === 'rest') {
    G.screen = 'rest'; G.restMode = 'choose'; sfx.heal();
  } else if (node.type === 'shop') {
    G.screen = 'shop'; G.shopMode = 'wares'; openShop();
  } else if (node.type === 'event') {
    G.screen = 'event'; openEvent();
  } else if (node.type === 'treasure') {
    G.screen = 'treasure';
    const gold = gainGold(G.rng.int(40, 80));
    G.treasure = { gold, relic: randomRelic() };
    sfx.gold();
  }
  render();
}

function onCombatEnd(result) {
  const node = nodeById(G.map, G.currentNodeId);
  if (result === 'lost') { G.screen = 'death'; render(); return; }
  G.stats.battlesWon += 1;
  if (node.type === 'boss') { G.screen = 'victory'; sfx.victory(); render(); return; }
  const elite = node.type === 'elite';
  const healed = Math.min(3, G.player.maxHp - G.player.hp);
  G.player.hp += healed;
  const gold = gainGold(elite ? G.rng.int(45, 75) : G.rng.int(16, 34) + node.floor);
  const cards = [];
  while (cards.length < 3) {
    const id = rollCardReward(G.rng, elite);
    if (!cards.includes(id)) cards.push(id);
  }
  G.reward = {
    title: elite ? '☠ Elite Silenced!' : '⚔ Victory — the water stills',
    gold, cards, healed, relic: elite ? randomRelic() : null,
  };
  G.screen = 'reward';
  sfx.gold();
  render();
}

function openShop() {
  const cards = [];
  while (cards.length < 5) {
    const id = rollCardReward(G.rng, false);
    if (!cards.includes(id)) cards.push(id);
  }
  const prices = {};
  for (const id of cards) prices[id] = Math.round(cardPrice(cardDef(id)) * G.rng.float() * 0.3 + cardPrice(cardDef(id)) * 0.85);
  const owned = new Set(G.player.relics);
  const relicPool = RELIC_LIBRARY.filter((r) => !owned.has(r.id));
  G.shop = {
    cards, prices,
    relic: relicPool.length ? G.rng.pick(relicPool).id : null,
    relicPrice: G.rng.int(140, 190),
    removePrice: 75, removed: false,
  };
}

// ---------------------------------------------------------------- events
const EVENTS = [
  {
    title: '🕯 The Candle That Burns Underwater',
    text: 'A candle flames calmly beneath the flood, lighting a drowned prayer book. Its last page is blank and waiting.',
    choices: [
      { label: 'Write your name in the book', hint: 'Gain a random relic. Lose 6 HP.', apply() { const r = randomRelic(); G.player.hp = Math.max(1, G.player.hp - 6); return r ? 'The ink dries instantly. Something heavy settles into your pocket, and something light leaves your chest.' : 'The book accepts your name and gives nothing back. Rude.'; } },
      { label: 'Warm your hands', hint: 'Heal 12 HP.', apply() { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 12); return 'Impossible warmth. Your fingers remember every rope they ever held.'; } },
      { label: 'Leave it burning', hint: 'Nothing happens.', apply() { return 'Some lights are not for you. You climb on, a little colder.'; } },
    ],
  },
  {
    title: '🎲 The Ferryman\u2019s Dice',
    text: 'A ferryman with no boat and no face offers a game: “One roll, keeper. The river stakes gold. You stake… also gold.”',
    choices: [
      { label: 'Bet 40 gold', hint: '50%: win 90 gold. Otherwise lose the 40.', apply() { if (G.player.gold < 40) return 'You cannot cover the bet. He shrugs with shoulders he does not have.'; G.player.gold -= 40; if (G.rng.chance(0.5)) { G.player.gold += 90; return 'Double bells! He pays with coins that are somehow already dry.'; } return 'Snake eyes — two drowned moons. The river keeps your coins.'; } },
      { label: 'Ask about the Bell instead', hint: 'Upgrade a random card.', apply() { const up = G.player.deck.filter((c) => !c.upgraded && cardDef(c.id).up); if (!up.length) return '“It rings for whoever climbs,” he says, which helps nobody.'; const c = G.rng.pick(up); c.upgraded = true; return `“It rings truer when you do.” Your ${cardDef(c.id).name} feels newly tuned.`; } },
      { label: 'Walk away', hint: 'Nothing happens.', apply() { return 'His dice keep rolling behind you for a long time.'; } },
    ],
  },
  {
    title: '🌊 The Singing Drain',
    text: 'Water spirals into a drain, humming a phrase you almost know. Something glints below the grate.',
    choices: [
      { label: 'Reach in', hint: 'Gain 55 gold. Add a Waterlogged curse to your deck.', apply() { gainGold(55); G.player.deck.push(makeCardInstance('waterlogged', false)); return 'Coins! And a sodden, silent weight that now lives in your deck.'; } },
      { label: 'Sing the phrase back', hint: 'Gain 1 Echo next combat… and heal 6.', apply() { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 6); return 'The drain harmonizes. For a moment the whole tower is in tune.'; } },
      { label: 'Cover your ears', hint: 'Nothing happens.', apply() { return 'The humming follows you up two floors, then gives up.'; } },
    ],
  },
  {
    title: '🪞 The Mirror Landing',
    text: 'A tall mirror, miraculously dry. Your reflection holds a bell you do not own and mouths: “Trade?”',
    choices: [
      { label: 'Trade a memory', hint: 'Remove a random starter card. Gain a rare card.', apply() { const starters = G.player.deck.filter((c) => cardDef(c.id).rarity === 'starter'); if (starters.length) G.player.deck.splice(G.player.deck.indexOf(G.rng.pick(starters)), 1); const rares = ['grand-nocturne', 'the-drowned-bell', 'perpetual-echo', 'fortissimo', 'tempo-thief', 'cathedral-wall', 'final-cadence', 'choir-of-wrecks', 'golden-hour']; const id = G.rng.pick(rares); G.player.deck.push(makeCardInstance(id, false)); return `Your reflection smiles with your mouth. You now know ${cardDef(id).name}.`; } },
      { label: 'Smash the mirror', hint: 'Lose 5 HP. Gain 45 gold.', apply() { G.player.hp = Math.max(1, G.player.hp - 5); gainGold(45); return 'Seven years of bad luck, immediately convertible to coin.'; } },
      { label: 'Bow and leave', hint: 'Heal 5 HP.', apply() { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 5); return 'Your reflection bows back, a half-second late. Polite enough.'; } },
    ],
  },
  {
    title: '🦀 The Crab Parliament',
    text: 'Dozens of rust crabs have convened on a landing. Their speaker clicks: “The keeper may address the parliament. Briefly.”',
    choices: [
      { label: 'Request safe passage', hint: 'Heal 10 HP.', apply() { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 10); return 'Motion carried. They escort you up, snipping at the dark.'; } },
      { label: 'Offer 30 gold in tribute', hint: 'Gain a random relic.', apply() { if (G.player.gold < 30) return 'The parliament clicks disapprovingly at your empty purse.'; G.player.gold -= 30; const r = randomRelic(); return r ? 'The crabs produce a treasure from beneath the floorboards. Democracy works.' : 'They accept the tribute and adjourn. Nothing else happens.'; } },
      { label: 'Ring a loud Chime', hint: 'Gain 35 gold as they scatter.', apply() { gainGold(35); return 'Parliament dissolves. Several crabs drop coins in their hurry.'; } },
    ],
  },
  {
    title: '📜 The Keeper Before You',
    text: 'A skeleton in keeper\u2019s robes sits by a dry desk, quill in hand, lesson half-written: “When the water reaches the third stair, remember to—”',
    choices: [
      { label: 'Finish the lesson', hint: 'Upgrade 2 random cards.', apply() { const up = G.player.deck.filter((c) => !c.upgraded && cardDef(c.id).up); const names = []; for (let i = 0; i < 2 && up.length; i++) { const c = G.rng.pick(up); c.upgraded = true; names.push(cardDef(c.id).name); up.splice(up.indexOf(c), 1); } return names.length ? `Your hand moves on its own. ${names.join(' and ')} ring truer now.` : 'The lesson is already complete. So are you, apparently.'; } },
      { label: 'Take the dry robes', hint: 'Max HP +8, heal 8.', apply() { G.player.maxHp += 8; G.player.hp += 8; return 'Warm, heavy, faintly smelling of cedar. The skeleton does not object.'; } },
      { label: 'Leave a coin for the ferryman', hint: 'Lose 10 gold. Heal 14 HP.', apply() { G.player.gold = Math.max(0, G.player.gold - 10); G.player.hp = Math.min(G.player.maxHp, G.player.hp + 14); return 'Somewhere below, something accepts the fare on his behalf. You feel lighter.'; } },
    ],
  },
];

function openEvent() {
  const ev = G.rng.pick(EVENTS);
  G.eventState = { title: ev.title, text: ev.text, choices: ev.choices, result: null };
}

// ---------------------------------------------------------------- actions
function tryPlayCard(index) {
  const c = G.combat;
  if (!c || c.lock) return;
  const inst = c.hand[index];
  if (!inst) return;
  const resolved = resolveCard(inst);
  const foes = livingEnemies(G);
  if (resolved.target === 'enemy' && foes.length > 1) {
    G.selectedCard = G.selectedCard === index ? null : index;
    sfx.click(); render();
    return;
  }
  G.selectedCard = null;
  playCard(G, index, foes.length ? foes[0].uid : null, hooks);
}

const actions = {
  'start-run': () => { unlockAudio(); startAmbient(); sfx.downbeat(); G.screen = 'map'; render(); },
  'restart': () => { const seed = G.seed; G = freshRun(seed); G.screen = 'map'; render(); },
  'restart-new-seed': () => { G = freshRun('bell-' + Math.floor(Math.random() * 900000 + 100000)); G.screen = 'map'; render(); },
  'choose-node': (el) => {
    const node = nodeById(G.map, Number(el.dataset.id));
    if (availableNodes(G.map, G.currentNodeId).includes(node)) { sfx.click(); enterNode(node); }
  },
  'play-card': (el) => tryPlayCard(Number(el.dataset.index)),
  'target-enemy': (el) => {
    if (G.selectedCard == null || !G.combat) return;
    const index = G.selectedCard;
    G.selectedCard = null;
    playCard(G, index, Number(el.dataset.uid), hooks);
  },
  'end-turn': () => { G.selectedCard = null; endTurn(G, hooks); },
  'take-reward': (el) => {
    const id = G.reward.cards[Number(el.dataset.index)];
    G.player.deck.push(makeCardInstance(id, false));
    sfx.cardPlay(); G.screen = 'map'; render();
  },
  'skip-reward': () => { G.screen = 'map'; render(); },
  'leave-room': () => { G.screen = 'map'; render(); },
  'rest-heal': () => {
    const heal = Math.floor(G.player.maxHp * 0.3);
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + heal);
    sfx.heal(); G.screen = 'map'; render();
  },
  'rest-tune': () => { G.restMode = 'upgrade'; render(); },
  'rest-back': () => { G.restMode = 'choose'; render(); },
  'rest-upgrade': (el) => {
    const inst = G.player.deck[Number(el.dataset.index)];
    if (inst) { inst.upgraded = true; sfx.echo(); }
    G.screen = 'map'; render();
  },
  'buy-card': (el) => {
    const i = Number(el.dataset.index);
    const id = G.shop.cards[i];
    if (!id) return;
    const price = G.shop.prices[id];
    if (G.player.gold < price) { sfx.click(); return; }
    G.player.gold -= price;
    G.player.deck.push(makeCardInstance(id, false));
    G.shop.cards.splice(i, 1);
    sfx.gold(); render();
  },
  'buy-relic': () => {
    if (!G.shop.relic || G.player.gold < G.shop.relicPrice) return;
    G.player.gold -= G.shop.relicPrice;
    G.player.relics.push(G.shop.relic);
    if (G.shop.relic === 'anchor-charm') { G.player.maxHp += 12; G.player.hp += 12; }
    G.shop.relic = null;
    sfx.gold(); render();
  },
  'shop-remove': () => { G.shopMode = 'remove'; render(); },
  'shop-back': () => { G.shopMode = 'wares'; render(); },
  'shop-remove-card': (el) => {
    if (G.player.gold < G.shop.removePrice) return;
    G.player.gold -= G.shop.removePrice;
    G.player.deck.splice(Number(el.dataset.index), 1);
    G.shop.removed = true; G.shopMode = 'wares';
    sfx.splash(); render();
  },
  'event-choice': (el) => {
    const choice = G.eventState.choices[Number(el.dataset.index)];
    G.eventState.result = choice.apply();
    sfx.echo(); render();
  },
  'toggle-help': () => { G.helpOpen = !G.helpOpen; render(); },
  'toggle-deck': () => { G.deckOpen = !G.deckOpen; render(); },
  'toggle-mute': () => { setMuted(!audioMuted()); render(); },
  'noop': () => {},
};

root.addEventListener('click', (event) => {
  unlockAudio();
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el, event);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!audioMuted()); render(); return; }
  if (key === 'h') { G.helpOpen = !G.helpOpen; render(); return; }
  if (key === 'escape') { G.helpOpen = false; G.deckOpen = false; G.selectedCard = null; render(); return; }
  if (G.screen === 'title' && (key === ' ' || key === 'enter')) { event.preventDefault(); actions['start-run'](); return; }
  if (G.screen !== 'combat') return;
  if (key === ' ' || key === 'e' || key === 'enter') { event.preventDefault(); actions['end-turn'](); return; }
  const n = Number(key);
  if (n >= 1 && n <= 9) tryPlayCard(n - 1);
});

// ------------------------------------------------------- screenshot modes
// ?shot=cover|combat|map|reward builds a deterministic, rich mid-run
// state so screenshots show the real game at its best.
function setupShot(mode) {
  G = freshRun('drowned-bell-cover');
  G.player.hp = 62; G.player.maxHp = 80; G.player.gold = 187;
  G.player.relics = ['brass-key', 'second-bell', 'copper-pendulum', 'lantern-oil'];
  const extras = ['triplet', 'crescendo', 'undertow', 'reverberate', 'glass-harmonica', 'dirge', 'floodgate', 'call-and-answer'];
  for (const id of extras) G.player.deck.push(makeCardInstance(id, id === 'triplet'));
  // Walk a plausible path to floor 7 so the map/topbar tell a story.
  let node = availableNodes(G.map, null)[0];
  for (let step = 0; step < 6 && node; step++) {
    node.visited = true; G.currentNodeId = node.id;
    node = availableNodes(G.map, node.id)[0];
  }
  if (mode === 'map') { G.screen = 'map'; render(); return; }
  if (mode === 'reward') {
    G.reward = { title: '☠ Elite Silenced!', gold: 63, cards: ['grand-nocturne', 'perpetual-echo', 'tempo-thief'], relic: 'conductor-baton' };
    if (!G.player.relics.includes('conductor-baton')) G.player.relics.push('conductor-baton');
    G.screen = 'reward'; render(); return;
  }
  if (mode === 'combat') {
    // The boss fight: one huge bell, a desperate hand, enrage looming.
    const bossNode = G.map.nodes.find((n) => n.type === 'boss');
    G.currentNodeId = bossNode.id; bossNode.visited = true;
    G.player.hp = 34; G.player.gold = 264;
    G.screen = 'combat';
    G.log = [];
    startCombat(G, ['the-drowned-bell-itself'], 'boss', 16, hooks);
    const c = G.combat;
    c.turn = 6; c.energy = 3; c.block = 14; c.echo = 2; c.tempo = 5; c.crescendo = 3;
    c.hand = ['the-drowned-bell', 'reverberate', 'triplet', 'rope-guard', 'final-cadence']
      .map((id) => makeCardInstance(id, id === 'triplet'));
    c.drawPile = G.player.deck.slice(0, 6);
    c.discard = G.player.deck.slice(6, 12);
    c.exhaust = [makeCardInstance('blood-offering', false), makeCardInstance('second-wind', false)];
    c.enemies[0].hp = 96;
    c.enemies[0].cracked = 2; c.enemies[0].drowning = 7;
    c.enemies[0].intent = { kind: 'attack', dmg: 6, hits: 3, label: 'Triple Peal' };
    G.log = [
      'The Drowned Bell dreams aloud…',
      'You ring Dirge. The water rises in every throat.',
      'Echo repeats Triplet at 60% strength.',
      '— Turn 6: your move, keeper. —',
    ];
    render();
    return;
  }
  // cover: a rich mid-fight tableau.
  const battleNode = G.map.nodes.find((n) => n.floor === 7) || G.map.nodes[10];
  G.currentNodeId = battleNode.id; battleNode.visited = true;
  G.screen = 'combat';
  G.log = [];
  startCombat(G, ['bell-wraith', 'mouldy-organist', 'lantern-wisp'], 'elite', 7, hooks);
  const c = G.combat;
  c.turn = 3; c.energy = 4; c.maxEnergy = 3; c.block = 9;
  c.echo = 1; c.tempo = 4; c.crescendo = 2;
  c.hand = ['grand-nocturne', 'echo-syllable', 'triplet', 'cathedral-wall', 'quick-peal']
    .map((id) => makeCardInstance(id, id === 'triplet'));
  c.drawPile = G.player.deck.slice(0, 8);
  c.discard = G.player.deck.slice(8, 13);
  c.exhaust = [makeCardInstance('second-wind', false)];
  c.enemies[0].hp = Math.floor(c.enemies[0].maxHp * 0.62);
  c.enemies[0].cracked = 2;
  c.enemies[0].intent = { kind: 'attack', dmg: 10, label: 'Ghost Toll' };
  c.enemies[1].hp = Math.floor(c.enemies[1].maxHp * 0.8);
  c.enemies[1].drowning = 5; c.enemies[1].block = 8;
  c.enemies[1].intent = { kind: 'defend', block: 12, label: 'Pulls the Stops' };
  c.enemies[2].hp = Math.floor(c.enemies[2].maxHp * 0.45);
  c.enemies[2].muffled = 2;
  c.enemies[2].intent = { kind: 'debuff', status: 'cracked', v: 1, label: 'Blinding Flare' };
  G.log = [
    'Floor 7 — Bell Wraith, Mouldy Organist, Lantern Wisp',
    'You ring Crack Note. Crack Note hits Bell Wraith for 7.',
    'Echo repeats Quick Peal at 60% strength.',
    '— Turn 3: your move, keeper. —',
  ];
  render();
}

G = freshRun(seedFromUrl());
if (SHOT) setupShot(SHOT);
else render();

// Small handle for automated verification (headless checks drive the
// real UI through these same entry points).
window.__bellGame = {
  state: () => G,
  start: () => actions['start-run'](),
  chooseFirstNode: () => { const n = availableNodes(G.map, G.currentNodeId)[0]; if (n) enterNode(n); return n && n.type; },
  play: (i, uid) => (uid ? playCard(G, i, uid, hooks) : tryPlayCard(i)),
  endTurn: () => actions['end-turn'](),
  action: (name) => actions[name] && actions[name]({ dataset: {} }),
};
