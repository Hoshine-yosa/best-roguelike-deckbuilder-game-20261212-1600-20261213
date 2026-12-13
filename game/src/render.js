// Rendering: one function per screen, all string templates into #app.
// Art is inline SVG drawn from primitives — a bell, a keeper, and the
// tower's tenants — so the game ships zero image files.

import { resolveCard, cardDef, relicDef, RARITY_COLORS } from './cards.js';
import { intentBadgeText } from './enemies.js';
import { NODE_META, ACT_NAMES, actOfFloor, availableNodes } from './map-gen.js';
import { audioMuted } from './audio.js';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

const TYPE_GLYPH = { Attack: '⚔', Skill: '♪', Power: '★', Curse: '✕' };

export function cardHtml(inst, opts) {
  const o = opts || {};
  const c = resolveCard(inst);
  const color = RARITY_COLORS[c.rarity] || '#ccc';
  const affordable = o.energy == null || c.cost <= o.energy;
  const classes = ['card', 'rarity-' + c.rarity, o.selected ? 'selected' : '', affordable ? '' : 'unaffordable', o.big ? 'big' : ''].join(' ');
  const keyHint = o.keyHint != null ? `<span class="card-key">${o.keyHint}</span>` : '';
  return `<div class="${classes}" data-action="${o.action || 'play-card'}" data-index="${o.index == null ? '' : o.index}" data-uid="${inst.uid}" style="--rarity:${color}" title="${esc(c.name)} — ${esc(c.text)}">
    <div class="card-cost">${c.cost}</div>${keyHint}
    <div class="card-name">${esc(c.name)}</div>
    <div class="card-art"><span class="card-glyph">${TYPE_GLYPH[c.type] || '♪'}</span><span class="card-waves">≋≋≋</span></div>
    <div class="card-type">${c.type} · ${c.rarity}${c.target === 'all' ? ' · ALL' : ''}</div>
    <div class="card-text">${esc(c.text)}</div>
  </div>`;
}

export function keeperSvg() {
  return `<svg viewBox="0 0 120 150" class="keeper-svg" aria-label="The bell-keeper">
    <ellipse cx="60" cy="142" rx="38" ry="6" fill="rgba(0,0,0,.45)"/>
    <path d="M38 140 L46 74 Q60 62 74 74 L82 140 Q60 148 38 140Z" fill="#274b5c" stroke="#7fd4c1" stroke-width="2"/>
    <path d="M46 74 Q60 86 74 74 L70 104 Q60 110 50 104Z" fill="#1b3542"/>
    <circle cx="60" cy="52" r="17" fill="#e8c39a" stroke="#7a5a3a" stroke-width="2"/>
    <path d="M41 50 Q44 28 60 27 Q76 28 79 50 Q70 38 60 39 Q50 38 41 50Z" fill="#3a2c4a"/>
    <circle cx="54" cy="53" r="2.2" fill="#223"/><circle cx="66" cy="53" r="2.2" fill="#223"/>
    <path d="M55 62 Q60 65 65 62" stroke="#8a5a44" fill="none" stroke-width="2" stroke-linecap="round"/>
    <path d="M74 82 Q92 76 94 58" stroke="#e8c39a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g class="hand-bell"><path d="M86 34 Q94 22 102 34 L105 46 L83 46Z" fill="#f2c14e" stroke="#9a7414" stroke-width="2"/><circle cx="94" cy="50" r="4" fill="#c9971f"/><rect x="91" y="16" width="6" height="9" rx="3" fill="#9a7414"/></g>
    <path d="M46 84 Q34 96 36 112" stroke="#e8c39a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="36" cy="118" r="7" fill="#ffe9a8" stroke="#c9971f" stroke-width="2"/>
    <path d="M52 96 h16" stroke="#f2c14e" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function bellSvg(hue, scale) {
  return `<svg viewBox="0 0 140 150" class="enemy-svg" style="--hue:${hue}">
    <ellipse cx="70" cy="140" rx="46" ry="7" fill="rgba(0,0,0,.5)"/>
    <rect x="62" y="6" width="16" height="18" rx="6" fill="#6b5320"/>
    <path d="M70 20 Q108 30 112 84 L120 116 Q70 130 20 116 L28 84 Q32 30 70 20Z" fill="hsl(${hue} 55% 42%)" stroke="hsl(${hue} 70% 65%)" stroke-width="3"/>
    <path d="M34 92 Q70 104 106 92" stroke="hsl(${hue} 80% 72%)" stroke-width="4" fill="none"/>
    <circle cx="52" cy="66" r="6" fill="#101820"/><circle cx="88" cy="66" r="6" fill="#101820"/>
    <circle cx="54" cy="64" r="2" fill="#ffe9a8"/><circle cx="90" cy="64" r="2" fill="#ffe9a8"/>
    <path d="M52 88 Q70 78 88 88" stroke="#101820" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M40 40 l10 14 M100 36 l-8 16" stroke="rgba(10,16,22,.55)" stroke-width="3"/>
    <circle cx="70" cy="124" r="9" fill="hsl(${hue} 65% 55%)" stroke="#101820" stroke-width="2"/>
    <path d="M14 132 q10 -7 20 0 q10 7 20 0 q10 -7 20 0 q10 7 20 0 q10 -7 20 0" stroke="#4fb3c9" stroke-width="3" fill="none" opacity=".8"/>
  </svg>`;
}

// One silhouette per tenant of the tower, tinted by its hue.
export function enemySvg(shape, hue) {
  if (shape === 'bell' || shape === 'warden' || shape === 'ringer') return bellSvg(hue);
  const body = `hsl(${hue} 45% 40%)`;
  const dark = `hsl(${hue} 55% 24%)`;
  const glow = `hsl(${hue} 85% 72%)`;
  const eyes = `<circle cx="52" cy="62" r="4.5" fill="#0e141c"/><circle cx="72" cy="62" r="4.5" fill="#0e141c"/><circle cx="53.5" cy="60.5" r="1.6" fill="${glow}"/><circle cx="73.5" cy="60.5" r="1.6" fill="${glow}"/>`;
  const water = `<path d="M8 128 q11 -8 22 0 q11 8 22 0 q11 -8 22 0 q11 8 22 0 q11 -8 22 0" stroke="#4fb3c9" stroke-width="3" fill="none" opacity=".75"/>`;
  const shapes = {
    eel: `<path d="M18 116 Q20 66 52 52 Q92 36 104 62 Q112 82 92 88 Q76 92 78 76" fill="none" stroke="${body}" stroke-width="17" stroke-linecap="round"/><path d="M18 116 Q8 128 20 134 Q34 128 30 114Z" fill="${dark}"/><circle cx="96" cy="66" r="3.4" fill="#0e141c"/><path d="M104 74 l8 4 l-9 3Z" fill="#e8f2f2"/><path d="M40 66 q6 -12 16 -14 M58 54 q8 -10 18 -10" stroke="${glow}" stroke-width="3" fill="none"/>`,
    choir: `<path d="M38 132 L46 70 Q62 58 78 70 L86 132Z" fill="${dark}" stroke="${glow}" stroke-width="2"/><circle cx="62" cy="46" r="16" fill="#cfd8dc"/><ellipse cx="62" cy="54" rx="5" ry="7" fill="#263238"/><circle cx="56" cy="42" r="2.6" fill="#0e141c"/><circle cx="68" cy="42" r="2.6" fill="#0e141c"/><path d="M44 84 h36 M48 98 h28" stroke="${glow}" stroke-width="2.4"/><text x="86" y="52" font-size="22" fill="${glow}">♪</text>`,
    crab: `<ellipse cx="62" cy="88" rx="36" ry="25" fill="${body}" stroke="${dark}" stroke-width="3"/><circle cx="48" cy="58" r="6" fill="${glow}"/><circle cx="76" cy="58" r="6" fill="${glow}"/><circle cx="48" cy="58" r="2.6" fill="#0e141c"/><circle cx="76" cy="58" r="2.6" fill="#0e141c"/><path d="M28 78 Q6 70 8 48 Q24 40 32 60Z" fill="${body}" stroke="${dark}" stroke-width="3"/><path d="M96 78 Q118 70 116 48 Q100 40 92 60Z" fill="${body}" stroke="${dark}" stroke-width="3"/><path d="M34 110 l-14 14 M52 114 l-6 16 M74 114 l6 16 M92 110 l14 14" stroke="${dark}" stroke-width="5" stroke-linecap="round"/><path d="M44 84 q18 10 36 0" stroke="${dark}" stroke-width="3" fill="none"/>`,
    wisp: `<circle cx="62" cy="66" r="27" fill="${glow}" opacity=".28"/><path d="M62 26 Q86 52 78 80 Q72 100 62 92 Q52 100 46 80 Q38 52 62 26Z" fill="${body}" stroke="${glow}" stroke-width="2.5"/><circle cx="54" cy="64" r="3.6" fill="#10202c"/><circle cx="70" cy="64" r="3.6" fill="#10202c"/><ellipse cx="62" cy="78" rx="4" ry="6" fill="#10202c"/><path d="M34 104 q6 8 0 14 M90 104 q-6 8 0 14" stroke="${glow}" stroke-width="3" fill="none"/>`,
    hound: `<path d="M26 104 Q24 70 54 62 L88 58 Q104 62 102 80 L96 104 L84 104 L82 86 L44 88 L40 104Z" fill="${body}" stroke="${dark}" stroke-width="3"/><path d="M88 58 L112 66 L104 82 L90 78Z" fill="${body}" stroke="${dark}" stroke-width="3"/><path d="M92 56 l4 -16 l10 12Z" fill="${dark}"/><circle cx="100" cy="68" r="3" fill="#0e141c"/><path d="M106 76 l10 3 l-9 5Z" fill="#e8f2f2"/><path d="M26 84 Q8 78 10 60" stroke="${body}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M40 70 q20 -8 42 -4" stroke="${glow}" stroke-width="3" fill="none"/>`,
    organist: `<rect x="24" y="66" width="76" height="52" rx="6" fill="${dark}" stroke="${glow}" stroke-width="2"/><path d="M30 66 v-26 M44 66 v-36 M58 66 v-42 M72 66 v-36 M86 66 v-26" stroke="${body}" stroke-width="8" stroke-linecap="round"/><path d="M28 92 h68" stroke="#e8f2f2" stroke-width="7"/><path d="M36 88 v9 M48 88 v9 M60 88 v9 M72 88 v9 M84 88 v9" stroke="#10202c" stroke-width="4"/><circle cx="62" cy="52" r="13" fill="#b9c6a8"/><circle cx="57" cy="50" r="2.4" fill="#0e141c"/><circle cx="67" cy="50" r="2.4" fill="#0e141c"/><path d="M46 74 Q36 86 34 92 M78 74 Q88 86 90 92" stroke="#b9c6a8" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    wraith: `<path d="M62 22 Q90 34 88 74 L84 122 L72 108 L62 124 L52 108 L40 122 L36 74 Q34 34 62 22Z" fill="${body}" opacity=".88" stroke="${glow}" stroke-width="2.5"/><ellipse cx="52" cy="58" rx="5" ry="8" fill="#0c1220"/><ellipse cx="72" cy="58" rx="5" ry="8" fill="#0c1220"/><ellipse cx="62" cy="78" rx="6" ry="9" fill="#0c1220"/><path d="M40 92 Q26 100 22 114 M84 92 Q98 100 102 114" stroke="${body}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    knight: `<path d="M40 132 L44 74 Q62 62 80 74 L84 132Z" fill="${body}" stroke="${dark}" stroke-width="3"/><path d="M44 62 Q46 34 62 32 Q78 34 80 62 L74 70 L50 70Z" fill="${dark}" stroke="${glow}" stroke-width="2"/><path d="M50 52 h24" stroke="#0e141c" stroke-width="6"/><path d="M62 32 q14 -14 26 -8 q-12 4 -16 14Z" fill="${glow}"/><path d="M84 78 L106 88 L102 122 Q92 128 84 118Z" fill="${dark}" stroke="${glow}" stroke-width="2.5"/><circle cx="52" cy="92" r="5" fill="${glow}" opacity=".7"/><circle cx="66" cy="106" r="4" fill="${glow}" opacity=".6"/><path d="M42 80 L24 108" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>`,
    gull: `<ellipse cx="62" cy="84" rx="30" ry="24" fill="#dfe9ec" stroke="${dark}" stroke-width="3"/><circle cx="86" cy="58" r="14" fill="#eef5f7" stroke="${dark}" stroke-width="3"/><path d="M98 58 L122 64 L98 70Z" fill="#f2a541"/><circle cx="88" cy="55" r="3" fill="#0e141c"/><path d="M40 74 Q10 52 8 30 Q40 38 54 66Z" fill="${body}"/><path d="M70 66 Q96 44 112 48 Q92 72 74 78Z" fill="${body}"/><path d="M54 106 v18 M72 106 v18 M46 124 h14 M64 124 h14" stroke="#f2a541" stroke-width="4" stroke-linecap="round"/>`,
    priest: `<path d="M38 132 L46 66 Q62 54 78 66 L86 132Z" fill="${dark}" stroke="${glow}" stroke-width="2"/><path d="M48 44 L62 18 L76 44 L70 58 L54 58Z" fill="${body}" stroke="${glow}" stroke-width="2"/><circle cx="62" cy="52" r="11" fill="#c9b8a3"/><circle cx="58" cy="50" r="2.2" fill="#0e141c"/><circle cx="66" cy="50" r="2.2" fill="#0e141c"/><path d="M78 78 Q96 84 94 102" stroke="#c9b8a3" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="94" cy="110" r="9" fill="none" stroke="${glow}" stroke-width="3"/><path d="M52 84 h20 M62 76 v20" stroke="${glow}" stroke-width="3"/>`,
    mother: `<path d="M16 118 Q26 58 66 48 Q108 40 110 76 Q112 104 84 104 Q62 104 66 86" fill="none" stroke="${body}" stroke-width="20" stroke-linecap="round"/><circle cx="100" cy="62" r="4" fill="#0e141c"/><path d="M110 70 l12 5 l-12 5Z" fill="#e8f2f2"/><path d="M30 92 q-14 4 -16 18 M48 76 q-16 0 -22 12" stroke="${glow}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="34" cy="116" r="5" fill="${glow}"/><circle cx="56" cy="122" r="4" fill="${glow}"/>`,
  };
  const inner = shapes[shape] || `<circle cx="62" cy="76" r="38" fill="${body}"/>${eyes}`;
  return `<svg viewBox="0 0 124 140" class="enemy-svg">${inner}${water}</svg>`;
}

function statusPips(e) {
  const pips = [];
  if (e.block > 0) pips.push(`<span class="pip block-pip">🛡 ${e.block}</span>`);
  if (e.cracked > 0) pips.push(`<span class="pip cracked">✦ Cracked ${e.cracked}</span>`);
  if (e.muffled > 0) pips.push(`<span class="pip muffled">♪ Muffled ${e.muffled}</span>`);
  if (e.drowning > 0) pips.push(`<span class="pip drowning">🌊 Drowning ${e.drowning}</span>`);
  if (e.crescendo > 0) pips.push(`<span class="pip cresc">⬆ +${e.crescendo}</span>`);
  return pips.join('');
}

function floatsHtml(G, key) {
  return G.floats.filter((f) => String(f.key) === String(key))
    .map((f, i) => `<div class="float-num ${f.cls}" style="left:${38 + (i % 3) * 14}%;animation-delay:${i * 0.07}s">${esc(f.text)}</div>`).join('');
}

function topBar(G) {
  const p = G.player;
  const floor = G.currentNodeId != null ? G.map.nodes[G.currentNodeId].floor : 0;
  const relics = p.relics.map((id) => { const r = relicDef(id); return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`; }).join('');
  return `<header class="topbar">
    <div class="brand">🔔 NOCTURNE OF THE DROWNED BELL</div>
    <div class="top-stats">
      <span class="stat hp">♥ ${p.hp}/${p.maxHp}</span>
      <span class="stat gold">◈ ${p.gold}</span>
      <span class="stat">Floor ${floor || '—'}/16 · ${floor ? ACT_NAMES[actOfFloor(floor)] : 'The Shore'}</span>
      <span class="relics">${relics}</span>
      <button class="mini-btn" data-action="toggle-deck">Deck ${p.deck.length}</button>
      <button class="mini-btn" data-action="toggle-help">? Help</button>
      <button class="mini-btn" data-action="toggle-mute">${audioMuted() ? '🔇 M' : '🔊 M'}</button>
      <span class="seed-tag" title="Run seed — share it with ?seed=">seed ${esc(G.seed)}</span>
    </div>
  </header>`;
}

function logHtml(G) {
  const lines = G.log.slice(-6).map((l) => `<div>${esc(l)}</div>`).join('');
  return `<div class="combat-log">${lines}</div>`;
}

function energyOrbs(c) {
  let orbs = '';
  const total = Math.max(c.maxEnergy, c.energy);
  for (let i = 0; i < total; i++) orbs += `<span class="orb ${i < c.energy ? 'full' : 'empty'}"></span>`;
  return `<div class="energy-box"><div class="orbs">${orbs}</div><div class="energy-num">${c.energy}/${c.maxEnergy} Energy</div></div>`;
}

function combatScreen(G) {
  const c = G.combat;
  const p = G.player;
  const targeting = G.selectedCard != null;
  const enemies = c.enemies.map((e) => {
    const intentCls = e.intent ? 'intent-' + e.intent.kind : '';
    const hpPct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    return `<div class="enemy ${e.dead ? 'dead' : ''} ${e.boss ? 'boss' : ''} ${e.elite ? 'elite' : ''} ${targeting && !e.dead ? 'targetable' : ''} ${G.lungingUid === e.uid ? 'lunging' : ''}" data-action="target-enemy" data-uid="${e.uid}" title="${esc(e.blurb)}">
      ${e.dead ? '' : `<div class="intent-badge ${intentCls}" title="Next move: ${esc(e.intent ? e.intent.label : '')}">${esc(intentBadgeText(e.intent, e))}<span class="intent-label">${esc(e.intent ? e.intent.label : '')}</span></div>`}
      <div class="enemy-art">${enemySvg(e.shape, e.hue)}${floatsHtml(G, e.uid)}</div>
      <div class="enemy-name">${e.elite ? '☠ ' : ''}${esc(e.name)}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div><span>${e.hp}/${e.maxHp}</span></div>
      <div class="pips">${statusPips(e)}</div>
    </div>`;
  }).join('');
  const hand = c.hand.map((inst, i) => cardHtml(inst, {
    index: i, energy: c.energy, selected: G.selectedCard === i, keyHint: i + 1,
  })).join('');
  const playerPips = [
    c.block > 0 ? `<span class="pip block-pip">🛡 ${c.block}</span>` : '',
    c.crescendo > 0 ? `<span class="pip cresc">⬆ Crescendo +${c.crescendo}</span>` : '',
    c.tuned > 0 ? `<span class="pip tuned">🎵 Tuned ${c.tuned}</span>` : '',
    G.playerMuffled > 0 ? `<span class="pip muffled">♪ Muffled ${G.playerMuffled}</span>` : '',
    G.playerCracked > 0 ? `<span class="pip cracked">✦ Cracked ${G.playerCracked}</span>` : '',
  ].join('');
  return `<main class="stage combat-stage ${G.shaking ? 'shaking' : ''}">
    <section class="battlefield">
      <div class="keeper-panel">
        <div class="keeper-art">${keeperSvg()}${floatsHtml(G, 'player')}</div>
        <div class="enemy-name">You, the Bell-Keeper</div>
        <div class="hp-bar player-hp"><div class="hp-fill" style="width:${Math.round((p.hp / p.maxHp) * 100)}%"></div><span>♥ ${p.hp}/${p.maxHp}</span></div>
        <div class="pips">${playerPips}</div>
        <div class="meters">
          <div class="meter" title="Echo: your next card repeats at 60% strength">Echo <b>×${c.echo}</b></div>
          <div class="meter" title="Tempo: at 6, Downbeat grants +1 Energy and draws 1">Tempo <span class="tempo-pips">${'●'.repeat(c.tempo)}${'○'.repeat(Math.max(0, 6 - c.tempo))}</span> ${c.tempo}/6</div>
        </div>
      </div>
      <div class="enemies">${enemies}</div>
      ${logHtml(G)}
    </section>
    <section class="hand-zone">
      <div class="pile draw-pile" title="Draw pile">♪<b>${c.drawPile.length}</b><span>Draw</span></div>
      ${energyOrbs(c)}
      <div class="hand">${hand || '<div class="empty-hand">No cards in hand — end the turn.</div>'}</div>
      <div class="turn-box">
        <div class="turn-label">Turn ${c.turn}${targeting ? ' · choose a target!' : ''}</div>
        <button class="end-turn" data-action="end-turn" ${c.lock ? 'disabled' : ''}>End Turn ⏎</button>
        <div class="pile-row">
          <span class="pile-mini" title="Discard pile">Discard <b>${c.discard.length}</b></span>
          <span class="pile-mini" title="Exhaust pile (gone this combat)">Exhaust <b>${c.exhaust.length}</b></span>
        </div>
      </div>
    </section>
  </main>`;
}

function mapScreen(G) {
  const avail = new Set(availableNodes(G.map, G.currentNodeId).map((n) => n.id));
  const H = 498;
  const yOf = (floor) => H - 26 - ((floor - 1) / 15) * (H - 52);
  let lines = '';
  for (const node of G.map.nodes) {
    for (const nextId of node.next) {
      const up = G.map.nodes[nextId];
      const onPath = G.currentNodeId === node.id && avail.has(nextId);
      lines += `<line x1="${node.x * 100}" y1="${yOf(node.floor)}" x2="${up.x * 100}" y2="${yOf(up.floor)}" class="map-line ${onPath ? 'live' : ''} ${node.visited && up.visited ? 'walked' : ''}"/>`;
    }
  }
  const nodes = G.map.nodes.map((node) => {
    const meta = NODE_META[node.type];
    const isAvail = avail.has(node.id);
    const isHere = G.currentNodeId === node.id;
    return `<button class="map-node type-${node.type} ${isAvail ? 'available' : ''} ${node.visited ? 'visited' : ''} ${isHere ? 'here' : ''}"
      style="left:${node.x * 100}%;top:${yOf(node.floor)}px;--node:${meta.color}"
      data-action="choose-node" data-id="${node.id}" ${isAvail ? '' : 'disabled'}
      title="Floor ${node.floor} — ${meta.label}">${meta.icon}<span class="map-node-floor">${node.floor}</span></button>`;
  }).join('');
  const actLabels = [3, 8, 13].map((f) => `<div class="act-label" style="top:${yOf(f)}px">${ACT_NAMES[actOfFloor(f)]}</div>`).join('');
  const legend = Object.values(NODE_META).map((m) => `<span style="color:${m.color}">${m.icon} ${m.label}</span>`).join('');
  return `<main class="stage map-stage">
    <div class="map-head"><h2>Choose your next room</h2><p>The water rises behind you. ${G.currentNodeId == null ? 'Pick a door on floor 1.' : 'Glowing rooms are within reach.'}</p></div>
    <div class="map-panel">
      <svg class="map-lines" viewBox="0 0 100 ${H}" preserveAspectRatio="none">${lines}</svg>
      ${actLabels}${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </main>`;
}

function choiceCards(G, ids, action, priceFn) {
  return ids.map((id, i) => {
    const def = cardDef(id);
    const price = priceFn ? priceFn(def) : null;
    const afford = price == null || G.player.gold >= price;
    return `<div class="choice-wrap ${afford ? '' : 'cant-afford'}">
      ${cardHtml({ uid: 'choice-' + i, id, upgraded: false }, { big: true, index: i, action })}
      ${price != null ? `<div class="price-tag">◈ ${price}</div>` : ''}
    </div>`;
  }).join('');
}

function rewardScreen(G) {
  const r = G.reward;
  return `<main class="stage panel-stage"><div class="panel reward-panel">
    <h2>${r.title}</h2>
    <p class="panel-sub">${r.healed > 0 ? `The still water mends <b>${r.healed} HP</b>. ` : ''}${r.gold > 0 ? `You gather <b class="gold-text">◈ ${r.gold} gold</b> from the silt. ` : ''}${r.relic ? `Relic found: <b>${relicDef(r.relic).icon} ${esc(relicDef(r.relic).name)}</b> — ${esc(relicDef(r.relic).text)} ` : ''}Choose a phrase to add to your deck, or skip.</p>
    <div class="choice-row">${choiceCards(G, r.cards, 'take-reward')}</div>
    <button class="ghost-btn" data-action="skip-reward">Skip — keep the deck lean</button>
  </div></main>`;
}

function restScreen(G) {
  const heal = Math.floor(G.player.maxHp * 0.3);
  let inner = '';
  if (G.restMode === 'upgrade') {
    const upgradable = G.player.deck.map((inst, i) => ({ inst, i })).filter(({ inst }) => !inst.upgraded && cardDef(inst.id).up);
    inner = `<p class="panel-sub">Choose a phrase to tune (+). Upgraded cards hit harder or cost less.</p>
      <div class="deck-grid">${upgradable.map(({ inst, i }) => cardHtml(inst, { index: i, action: 'rest-upgrade' })).join('') || '<p>Nothing left to tune.</p>'}</div>
      <button class="ghost-btn" data-action="rest-back">← Back</button>`;
  } else {
    inner = `<p class="panel-sub">A dry landing, a candle that still remembers fire. The bell above is quiet — for now.</p>
    <div class="big-choices">
      <button class="big-choice" data-action="rest-heal"><span class="big-icon">🕯</span><b>Rest</b><span>Heal ${heal} HP (30% of max)</span></button>
      <button class="big-choice" data-action="rest-tune"><span class="big-icon">🎵</span><b>Tune a Phrase</b><span>Upgrade one card in your deck</span></button>
    </div>`;
  }
  return `<main class="stage panel-stage"><div class="panel"><h2>🕯 A Resting Landing</h2>${inner}</div></main>`;
}

function shopScreen(G) {
  const s = G.shop;
  const relicPart = s.relic ? `<div class="shop-relic ${G.player.gold >= s.relicPrice ? '' : 'cant-afford'}">
      <div class="relic-big">${relicDef(s.relic).icon}</div>
      <b>${esc(relicDef(s.relic).name)}</b><p>${esc(relicDef(s.relic).text)}</p>
      <button class="buy-btn" data-action="buy-relic" ${G.player.gold < s.relicPrice ? 'disabled' : ''}>Buy ◈ ${s.relicPrice}</button></div>` : '<div class="shop-relic sold">Relic sold</div>';
  let removePart = '';
  if (G.shopMode === 'remove') {
    removePart = `<p class="panel-sub">Choose a card to forget forever (◈ ${s.removePrice}):</p>
      <div class="deck-grid">${G.player.deck.map((inst, i) => cardHtml(inst, { index: i, action: 'shop-remove-card' })).join('')}</div>
      <button class="ghost-btn" data-action="shop-back">← Back to wares</button>`;
  }
  return `<main class="stage panel-stage"><div class="panel shop-panel">
    <h2>◈ The Ferryman's Stall</h2>
    <p class="panel-sub">“Coins for phrases, keeper. The river takes the rest.” &nbsp; You hold <b class="gold-text">◈ ${G.player.gold}</b>.</p>
    ${G.shopMode === 'remove' ? removePart : `
    <div class="choice-row shop-row">${choiceCards(G, s.cards, 'buy-card', (def) => s.prices[def.id])}</div>
    <div class="shop-bottom">${relicPart}
      <div class="shop-relic"><div class="relic-big">✂</div><b>Forget a Phrase</b><p>Remove one card from your deck, permanently.</p>
      <button class="buy-btn" data-action="shop-remove" ${G.player.gold < s.removePrice || s.removed ? 'disabled' : ''}>${s.removed ? 'Done' : 'Remove ◈ ' + s.removePrice}</button></div>
    </div>`}
    <button class="primary-btn" data-action="leave-room">Leave the stall →</button>
  </div></main>`;
}

function eventScreen(G) {
  const ev = G.eventState;
  if (ev.result) {
    return `<main class="stage panel-stage"><div class="panel event-panel"><h2>${esc(ev.title)}</h2>
      <p class="event-text">${esc(ev.result)}</p>
      <button class="primary-btn" data-action="leave-room">Climb on →</button></div></main>`;
  }
  return `<main class="stage panel-stage"><div class="panel event-panel"><h2>${esc(ev.title)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    <div class="event-choices">${ev.choices.map((ch, i) => `<button class="event-choice" data-action="event-choice" data-index="${i}"><b>${esc(ch.label)}</b><span>${esc(ch.hint)}</span></button>`).join('')}</div>
  </div></main>`;
}

function treasureScreen(G) {
  const t = G.treasure;
  return `<main class="stage panel-stage"><div class="panel"><h2>✦ A Sunken Offering Chest</h2>
    <p class="panel-sub">Inside, wrapped in oilcloth against the flood: <b class="gold-text">◈ ${t.gold} gold</b>${t.relic ? ` and <b>${relicDef(t.relic).icon} ${esc(relicDef(t.relic).name)}</b> — ${esc(relicDef(t.relic).text)}` : ''}.</p>
    <div class="treasure-art">✦ ◈ ✦</div>
    <button class="primary-btn" data-action="leave-room">Take it and climb →</button></div></main>`;
}

function titleScreen(G) {
  return `<main class="stage title-stage">
    <div class="title-bell">${bellSvg(44)}</div>
    <h1 class="game-title">NOCTURNE<br><span>of the</span> DROWNED BELL</h1>
    <p class="title-sub">A roguelike deckbuilder. You are the bell-keeper of a flooded clocktower.<br>
    Descend — no, <i>climb</i> — sixteen floors of rising water, and ring the great bell true.</p>
    <div class="howto">
      <div><b>♪ Phrases, not punches</b><p>Your deck is music: Chimes strike, Resonance shields. Click a card, then a foe. Keys <b>1–9</b> play cards, <b>Space</b> ends the turn.</p></div>
      <div><b>♪ Echo &amp; Tempo</b><p><b>Echo</b> repeats your next card at 60%. <b>Tempo</b> fills a meter — at 6, the <b>Downbeat</b> grants +1 Energy and a draw.</p></div>
      <div><b>⚔ Read the intents</b><p>Badges above foes show their next move. Crack them (+50% taken), Muffle them (−25% dealt), Drown them slowly.</p></div>
      <div><b>✦ One path up</b><p>Choose rooms: battles, elites for relics, rests to heal or tune, shops, strange events. Floor 16: the Bell itself.</p></div>
    </div>
    <button class="primary-btn huge" data-action="start-run">🔔 Begin the Climb</button>
    <p class="title-seed">Seed <b>${esc(G.seed)}</b> — same seed, same tower. Add <code>?seed=anything</code> to the URL to share a run. &nbsp;·&nbsp; <b>M</b> mute · <b>H</b> help</p>
  </main>`;
}

function endScreen(G, won) {
  const s = G.stats;
  const floor = G.currentNodeId != null ? G.map.nodes[G.currentNodeId].floor : 0;
  return `<main class="stage panel-stage"><div class="panel end-panel">
    <div class="end-bell">${bellSvg(won ? 44 : 220)}</div>
    <h2>${won ? '🔔 THE BELL RINGS TRUE' : '🌊 THE WATER TAKES THE SONG'}</h2>
    <p class="panel-sub">${won
      ? 'Dawn breaks over the harbor. The tower exhales, the flood recedes, and somewhere below a kettle starts to sing. You did that, keeper.'
      : `On floor ${floor}, the phrases stop. The tower keeps your echo — perhaps the next keeper will hear it and climb further.`}</p>
    <div class="run-stats">
      <div><b>${floor}</b><span>floor reached</span></div>
      <div><b>${s.kills}</b><span>foes silenced</span></div>
      <div><b>${s.cardsPlayed}</b><span>phrases rung</span></div>
      <div><b>${G.player.deck.length}</b><span>cards in deck</span></div>
      <div><b>◈ ${G.player.gold}</b><span>gold held</span></div>
      <div><b>${G.player.relics.length}</b><span>relics</span></div>
    </div>
    <button class="primary-btn huge" data-action="restart">↻ New Run (same seed)</button>
    <button class="ghost-btn" data-action="restart-new-seed">New random seed</button>
  </div></main>`;
}

function helpOverlay() {
  return `<div class="overlay" data-action="toggle-help"><div class="overlay-panel" >
    <h2>How to play</h2>
    <ul class="help-list">
      <li><b>Goal:</b> climb 16 floors and defeat THE DROWNED BELL. Death ends the run; the seed rebuilds the same tower.</li>
      <li><b>Combat:</b> 3 Energy per turn, draw 5. Click a card (or press 1–9); attack cards then ask for a target — click a foe. <b>Space / E</b> ends the turn.</li>
      <li><b>Resonance</b> is block: it absorbs damage and fades each turn unless you are <b>Tuned</b>.</li>
      <li><b>Echo ×N:</b> your next N cards repeat at 60% strength (the card granting Echo doesn't echo itself).</li>
      <li><b>Tempo:</b> at 6 Tempo the Downbeat fires: +1 Energy, draw 1.</li>
      <li><b>Cracked</b> +50% damage taken · <b>Muffled</b> −25% damage dealt · <b>Drowning</b> damage each turn · <b>Crescendo</b> +damage per hit.</li>
      <li><b>Intent badges</b> above foes are honest: ⚔ attack, 🛡 defend, ⬆ buff, ♪/✦ debuff.</li>
      <li>After battles choose 1 of 3 cards (or skip). Elites and chests grant <b>relics</b>. Rest to heal or upgrade (+). Shops sell cards, a relic, and card removal.</li>
      <li>Keys: <b>1–9</b> card · <b>Space/E</b> end turn · <b>Esc</b> cancel/close · <b>M</b> mute · <b>H</b> help.</li>
    </ul>
    <button class="primary-btn" data-action="toggle-help">Back to the tower</button>
  </div></div>`;
}

function deckOverlay(G) {
  const sorted = G.player.deck.slice().sort((a, b) => resolveCard(a).name.localeCompare(resolveCard(b).name));
  return `<div class="overlay" data-action="toggle-deck"><div class="overlay-panel wide">
    <h2>Your deck (${sorted.length} phrases)</h2>
    <div class="deck-grid">${sorted.map((inst) => cardHtml(inst, { action: 'noop' })).join('')}</div>
    <button class="primary-btn" data-action="toggle-deck">Close</button>
  </div></div>`;
}

export function renderApp(G, root) {
  let body = '';
  if (G.screen === 'title') body = titleScreen(G);
  else if (G.screen === 'map') body = mapScreen(G);
  else if (G.screen === 'combat') body = combatScreen(G);
  else if (G.screen === 'reward') body = rewardScreen(G);
  else if (G.screen === 'rest') body = restScreen(G);
  else if (G.screen === 'shop') body = shopScreen(G);
  else if (G.screen === 'event') body = eventScreen(G);
  else if (G.screen === 'treasure') body = treasureScreen(G);
  else if (G.screen === 'victory') body = endScreen(G, true);
  else if (G.screen === 'death') body = endScreen(G, false);
  const showBar = G.screen !== 'title';
  root.innerHTML = `<div class="app act-${G.currentNodeId != null ? actOfFloor(G.map.nodes[G.currentNodeId].floor) : 0}">
    ${showBar ? topBar(G) : ''}${body}
    ${G.helpOpen ? helpOverlay() : ''}${G.deckOpen ? deckOverlay(G) : ''}
  </div>`;
}
