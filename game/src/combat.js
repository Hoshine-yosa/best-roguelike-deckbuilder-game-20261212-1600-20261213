// Combat engine. Pure rules live here; render.js only draws the state
// and main.js wires buttons to these functions. Side effects that a
// player should see or hear go through `hooks`:
//   hooks.render()                 redraw everything
//   hooks.float(key, text, cls)    floating number over 'player' or an enemy uid
//   hooks.lunge(uid) / hooks.shake() / hooks.sfx(name) / hooks.log(text)
//   hooks.onEnd(result)            'won' | 'lost'

import { resolveCard, isExhausting, isPlayable } from './cards.js';
import { enemyDef, pickIntent } from './enemies.js';

let enemyUid = 1;

export function makeEnemy(rng, defId, floor) {
  const def = enemyDef(defId);
  const scale = def.boss ? 1 : 0.6 + Math.max(0, floor - 1) * 0.032;
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    uid: enemyUid++, defId, name: def.name, shape: def.shape, hue: def.hue,
    blurb: def.blurb, elite: !!def.elite, boss: !!def.boss,
    hp: maxHp, maxHp, block: 0,
    cracked: 0, muffled: 0, drowning: 0, crescendo: 0,
    intent: null, turnsTaken: 0, lastKind: null, sameKindStreak: 0, dead: false,
  };
}

export function hasRelic(G, id) { return G.player.relics.includes(id); }

export function startCombat(G, defIds, kind, floor, hooks) {
  const enemies = defIds.map((id) => makeEnemy(G.rng, id, floor));
  G.combat = {
    kind, floor, enemies,
    drawPile: G.rng.shuffle(G.player.deck.slice()),
    hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: 3, block: 0,
    echo: 0, tempo: 0, crescendo: 0, tuned: 0,
    metronome: 0, perpetualEcho: 0,
    turn: 0, cardsPlayedThisTurn: 0, cardsPlayedTotal: 0,
    firstAttackUsed: false, lock: false, over: false,
  };
  if (hasRelic(G, 'brass-key')) G.combat.block += 6;
  if (hasRelic(G, 'copper-pendulum')) G.combat.tempo += 3;
  if (hasRelic(G, 'second-bell')) G.combat.echo += 1;
  for (const e of enemies) e.intent = pickIntent(G.rng, e);
  hooks.log(kind === 'boss' ? 'The Drowned Bell dreams aloud…' : `Floor ${floor} — ${enemies.map((e) => e.name).join(', ')}`);
  beginPlayerTurn(G, hooks, true);
}

export function livingEnemies(G) { return G.combat.enemies.filter((e) => !e.dead); }

function drawCards(G, n, hooks) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) { hooks.log('Hand is full — a phrase slips away.'); return; }
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = G.rng.shuffle(c.discard);
      c.discard = [];
      hooks.log('The discard pile is shuffled back into the tide.');
    }
    c.hand.push(c.drawPile.pop());
    hooks.sfx('cardDraw');
  }
}

function gainTempo(G, amount, hooks) {
  const c = G.combat;
  c.tempo += amount;
  while (c.tempo >= 6) {
    c.tempo -= 6;
    c.energy += 1;
    hooks.sfx('downbeat');
    hooks.float('player', 'DOWNBEAT +1⚡', 'tempo');
    hooks.log('Downbeat! +1 Energy, draw 1.');
    if (hasRelic(G, 'conductor-baton')) c.block += 4;
    drawCards(G, 1, hooks);
  }
}

function damageEnemy(G, enemy, raw, hooks, label) {
  if (enemy.dead) return 0;
  let dmg = Math.max(0, Math.floor(raw));
  if (enemy.cracked > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  hooks.float(enemy.uid, blocked > 0 && dealt === 0 ? `🛡${blocked}` : `-${dealt}`, dealt >= 14 ? 'big' : 'dmg');
  hooks.sfx(dealt >= 14 ? 'bigHit' : 'hit');
  if (label) hooks.log(`${label} hits ${enemy.name} for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0;
    hooks.sfx('enemyDie');
    hooks.float(enemy.uid, 'SILENCED', 'kill');
    hooks.log(`${enemy.name} is silenced.`);
    G.stats.kills += 1;
  }
  return dealt;
}

function damagePlayer(G, raw, hooks, sourceName) {
  const c = G.combat;
  let dmg = Math.max(0, Math.floor(raw));
  if (G.playerCracked > 0) dmg = Math.floor(dmg * 1.5);
  if (hasRelic(G, 'wax-earplugs') && dmg > 0) dmg = Math.max(0, dmg - 1);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  G.player.hp -= dealt;
  hooks.float('player', dealt > 0 ? `-${dealt}` : '🛡 blocked', dealt >= 12 ? 'big' : 'hurt');
  if (dealt > 0) { hooks.sfx('hurt'); hooks.shake(); }
  else hooks.sfx('block');
  hooks.log(`${sourceName} hits you for ${dealt}${blocked ? ` (${blocked} resonated away)` : ''}.`);
  if (G.player.hp <= 0) { G.player.hp = 0; finishCombat(G, hooks, 'lost'); }
  return dealt;
}

function scaled(v, scale) { return Math.max(scale < 1 && v > 0 ? 1 : 0, Math.floor(v * scale)); }

// Apply one card's effect list. `scale` is 1 normally, 0.6 for an Echo
// repeat. Returns nothing; all feedback goes through hooks.
function applyEffects(G, resolved, target, scale, hooks) {
  const c = G.combat;
  const saltBonus = hasRelic(G, 'salt-lung') ? 2 : 0;
  for (const fx of resolved.fx) {
    const v = scaled(fx.v, scale);
    switch (fx.k) {
      case 'dmg': {
        let base = v + c.crescendo;
        if (G.playerMuffled > 0) base = Math.floor(base * 0.75);
        if (!c.firstAttackUsed && resolved.type === 'Attack' && hasRelic(G, 'iron-tongue')) base += 6;
        const hits = fx.hits || 1;
        for (let h = 0; h < hits; h++) if (target && !target.dead) damageEnemy(G, target, base, hooks, h === 0 ? resolved.name : null);
        if (resolved.type === 'Attack') c.firstAttackUsed = true;
        break;
      }
      case 'aoe': {
        let base = v + c.crescendo;
        if (G.playerMuffled > 0) base = Math.floor(base * 0.75);
        for (const e of livingEnemies(G)) damageEnemy(G, e, base, hooks, null);
        hooks.log(`${resolved.name} rings through every foe for ${base}.`);
        if (resolved.type === 'Attack') c.firstAttackUsed = true;
        break;
      }
      case 'dmgIfCracked':
        if (target && !target.dead && target.cracked > 0) damageEnemy(G, target, v + c.crescendo, hooks, resolved.name + ' (cracked!)');
        break;
      case 'dmgPerTempo':
        if (target && !target.dead) damageEnemy(G, target, c.tempo * fx.v + c.crescendo, hooks, resolved.name);
        break;
      case 'dmgPerPlayed':
        if (target && !target.dead) damageEnemy(G, target, Math.max(1, c.cardsPlayedThisTurn) * fx.v + c.crescendo, hooks, resolved.name);
        break;
      case 'block': c.block += v; hooks.float('player', `+${v} 🛡`, 'block'); hooks.sfx('block'); break;
      case 'blockPerEnemy': {
        const gain = v * Math.max(1, livingEnemies(G).length);
        c.block += gain; hooks.float('player', `+${gain} 🛡`, 'block'); hooks.sfx('block');
        break;
      }
      case 'draw': drawCards(G, v, hooks); break;
      case 'energy': c.energy += v; hooks.float('player', `+${v} ⚡`, 'tempo'); break;
      case 'heal': {
        const healed = Math.min(v, G.player.maxHp - G.player.hp);
        G.player.hp += healed; hooks.float('player', `+${healed} ♥`, 'heal'); hooks.sfx('heal');
        break;
      }
      case 'gold': G.player.gold += v; hooks.float('player', `+${v} ◈`, 'gold'); hooks.sfx('gold'); break;
      case 'cracked': if (target) { target.cracked += v; hooks.float(target.uid, `Cracked ${target.cracked}`, 'status'); } break;
      case 'muffled': if (target) { target.muffled += v; hooks.float(target.uid, `Muffled ${target.muffled}`, 'status'); } break;
      case 'drowning': if (target) { target.drowning += v + saltBonus; hooks.float(target.uid, `Drowning ${target.drowning}`, 'status'); } break;
      case 'crackedAll': for (const e of livingEnemies(G)) e.cracked += v; hooks.log('Every foe is Cracked.'); break;
      case 'muffledAll': for (const e of livingEnemies(G)) e.muffled += v; hooks.log('Every foe is Muffled.'); break;
      case 'drowningAll': for (const e of livingEnemies(G)) e.drowning += v + saltBonus; hooks.log('The water rises in every throat.'); break;
      case 'crescendo': c.crescendo += v; hooks.float('player', `Crescendo +${v}`, 'status'); break;
      case 'tuned': c.tuned += v; hooks.float('player', `Tuned ${c.tuned}`, 'status'); break;
      case 'echo': c.echo += v; hooks.float('player', `Echo ×${c.echo}`, 'echo'); hooks.sfx('echo'); break;
      case 'tempo': gainTempo(G, v, hooks); break;
      case 'metronome': c.metronome += v; hooks.float('player', 'Metronome set', 'status'); break;
      case 'perpetualEcho': c.perpetualEcho += v; hooks.float('player', 'Perpetual Echo', 'echo'); break;
      case 'selfDmg': G.player.hp -= fx.v; hooks.float('player', `-${fx.v} ♥`, 'hurt'); if (G.player.hp <= 0) { G.player.hp = 0; finishCombat(G, hooks, 'lost'); } break;
      case 'discardDraw': {
        if (c.hand.length > 0) {
          const idx = G.rng.int(0, c.hand.length - 1);
          const [gone] = c.hand.splice(idx, 1);
          c.discard.push(gone);
          hooks.log(`Discarded ${resolveCard(gone).name}.`);
        }
        drawCards(G, v, hooks);
        break;
      }
      case 'exhaustRandom': {
        if (c.hand.length > 0) {
          const idx = G.rng.int(0, c.hand.length - 1);
          const [gone] = c.hand.splice(idx, 1);
          c.exhaust.push(gone);
          hooks.log(`Exhausted ${resolveCard(gone).name} — ash on the water.`);
        }
        break;
      }
      case 'none': break;
      default: break;
    }
    if (c.over) return;
  }
}

// Play hand[handIndex] at targetUid (null for self/all cards).
// Returns true when the card was played.
export function playCard(G, handIndex, targetUid, hooks) {
  const c = G.combat;
  if (!c || c.lock || c.over) return false;
  const inst = c.hand[handIndex];
  if (!inst) return false;
  const resolved = resolveCard(inst);
  if (!isPlayable(resolved)) { hooks.log(`${resolved.name} cannot be played.`); return false; }
  if (resolved.cost > c.energy) { hooks.log('Not enough energy for ' + resolved.name + '.'); hooks.sfx('click'); return false; }
  let target = null;
  if (resolved.target === 'enemy') {
    target = livingEnemies(G).find((e) => e.uid === targetUid) || livingEnemies(G)[0];
    if (!target) return false;
  }
  c.energy -= resolved.cost;
  c.hand.splice(handIndex, 1);
  c.cardsPlayedThisTurn += 1;
  c.cardsPlayedTotal += 1;
  G.stats.cardsPlayed += 1;
  hooks.sfx('cardPlay');
  hooks.log(`You ring ${resolved.name}.`);
  // Echo: a stored Echo repeats this card at 60% — but the card that
  // grants Echo does not echo itself, and Echo never chains.
  const echoReady = c.echo > 0 && !resolved.fx.some((f) => f.k === 'echo');
  applyEffects(G, resolved, target, 1, hooks);
  if (!c.over && echoReady && livingEnemies(G).length > 0) {
    c.echo -= 1;
    hooks.sfx('echo');
    hooks.log(`Echo repeats ${resolved.name} at 60% strength.`);
    const echoTarget = target && !target.dead ? target : livingEnemies(G)[0];
    applyEffects(G, resolved, echoTarget, 0.6, hooks);
  }
  if (resolved.type === 'Power' || isExhausting(resolved.id)) c.exhaust.push(inst);
  else c.discard.push(inst);
  if (!c.over && livingEnemies(G).length === 0) finishCombat(G, hooks, 'won');
  hooks.render();
  return true;
}

function beginPlayerTurn(G, hooks, first) {
  const c = G.combat;
  c.turn += 1;
  c.cardsPlayedThisTurn = 0;
  if (c.tuned > 0) { c.tuned -= 1; hooks.log('Tuned — your Resonance holds.'); }
  else if (!first) c.block = 0;
  c.energy = c.maxEnergy + (first && hasRelic(G, 'moon-tide-pearl') ? 1 : 0);
  if (c.metronome > 0) gainTempo(G, c.metronome, hooks);
  if (c.perpetualEcho > 0) c.echo += c.perpetualEcho;
  const drawCount = 5 + (first && hasRelic(G, 'tide-chart') ? 1 : 0);
  drawCards(G, drawCount, hooks);
  hooks.log(`— Turn ${c.turn}: your move, keeper. —`);
  hooks.render();
}

function executeIntent(G, enemy, hooks) {
  const intent = enemy.intent;
  if (!intent || enemy.dead) return;
  hooks.lunge(enemy.uid);
  if (intent.kind === 'attack') {
    let per = Math.max(0, intent.dmg + enemy.crescendo);
    if (enemy.muffled > 0) per = Math.floor(per * 0.75);
    const hits = intent.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (G.combat.over) return;
      damagePlayer(G, per, hooks, `${enemy.name} (${intent.label})`);
    }
  } else if (intent.kind === 'defend') {
    enemy.block += intent.block;
    hooks.float(enemy.uid, `+${intent.block} 🛡`, 'block');
    hooks.log(`${enemy.name} uses ${intent.label}: +${intent.block} block.`);
  } else if (intent.kind === 'buff') {
    enemy.crescendo += intent.v;
    hooks.float(enemy.uid, `+${intent.v} dmg`, 'status');
    hooks.log(`${enemy.name} uses ${intent.label}: +${intent.v} damage.`);
  } else if (intent.kind === 'debuff') {
    const c = G.combat;
    if (intent.status === 'muffled') { c.crescendo = Math.max(0, c.crescendo); G.playerMuffled = (G.playerMuffled || 0) + intent.v; hooks.float('player', `Muffled ${intent.v}`, 'status'); }
    else { G.playerCracked = (G.playerCracked || 0) + intent.v; hooks.float('player', `Cracked ${intent.v}`, 'status'); }
    hooks.log(`${enemy.name} uses ${intent.label} on you.`);
  }
  enemy.sameKindStreak = enemy.lastKind === intent.kind ? enemy.sameKindStreak + 1 : 1;
  enemy.lastKind = intent.kind;
  enemy.turnsTaken += 1;
}

// End the keeper's turn: foes drown a little, then act on their intents
// one by one so the player can follow. Player debuffs: Muffled makes
// your next turn's attacks weaker via G.playerMuffled handled in
// applyEffects through crescendo penalty below; Cracked adds damage taken.
export function endTurn(G, hooks) {
  const c = G.combat;
  if (!c || c.lock || c.over) return;
  c.lock = true;
  c.discard.push(...c.hand);
  c.hand = [];
  hooks.log('You lower your hands. The tower answers…');
  hooks.render();
  const foes = livingEnemies(G);
  let delay = 350;
  for (const enemy of foes) {
    setTimeout(() => {
      if (c.over) return;
      enemy.block = 0;
      if (enemy.drowning > 0 && !enemy.dead) {
        const tick = enemy.drowning;
        enemy.drowning = Math.max(0, enemy.drowning - 1);
        enemy.hp -= tick;
        hooks.float(enemy.uid, `-${tick} 🌊`, 'drown');
        hooks.sfx('splash');
        hooks.log(`${enemy.name} drowns for ${tick}.`);
        if (enemy.hp <= 0) { enemy.dead = true; enemy.hp = 0; hooks.sfx('enemyDie'); hooks.log(`${enemy.name} is silenced.`); G.stats.kills += 1; }
      }
      if (!enemy.dead) executeIntent(G, enemy, hooks);
      if (enemy.cracked > 0) enemy.cracked -= 1;
      if (enemy.muffled > 0) enemy.muffled -= 1;
      if (!enemy.dead) enemy.intent = pickIntent(G.rng, enemy);
      hooks.render();
      if (!c.over && livingEnemies(G).length === 0) finishCombat(G, hooks, 'won');
    }, delay);
    delay += 620;
  }
  setTimeout(() => {
    if (c.over) return;
    if (livingEnemies(G).length === 0) { finishCombat(G, hooks, 'won'); return; }
    // Keeper debuffs tick down at the end of the enemy phase.
    if (G.playerCracked > 0) G.playerCracked -= 1;
    if (G.playerMuffled > 0) G.playerMuffled -= 1;
    c.lock = false;
    beginPlayerTurn(G, hooks, false);
  }, delay + 150);
}

function finishCombat(G, hooks, result) {
  const c = G.combat;
  if (!c || c.over) return;
  c.over = true;
  c.lock = true;
  if (result === 'won') {
    hooks.sfx('victory');
    if (hasRelic(G, 'lantern-oil')) {
      const healed = Math.min(3, G.player.maxHp - G.player.hp);
      G.player.hp += healed;
      if (healed > 0) hooks.log(`Lantern Oil mends ${healed} HP.`);
    }
  } else {
    hooks.sfx('defeat');
  }
  hooks.render();
  setTimeout(() => hooks.onEnd(result), 900);
}
