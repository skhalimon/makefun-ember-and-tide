// render.js — draws the whole table from engine state: foe hand and intent
// up top, the ward and last card in the middle, your fanned hand below.

import { SUITS, CAPTAINS, cardById } from './cards.js';
import { previewCard, score } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// One small vector scene per card, drawn from its suit colours: flames,
// waves, thorns and stars as flat shapes, never an image file.
export function artSvg(card) {
  const s = SUITS[card.suit];
  const sky = `<rect width="120" height="78" fill="${s.deep}"/>`;
  const moon = `<circle cx="96" cy="16" r="9" fill="#fff3cf" opacity=".9"/>`;
  const scenes = {
    ember: `<path d="M60 70 C34 52 40 30 52 16 C54 28 60 30 62 22 C76 36 84 54 60 70Z" fill="${s.hue}"/>
            <path d="M60 66 C48 56 50 44 58 36 C66 46 70 56 60 66Z" fill="#ffd75e"/>`,
    tide: `<path d="M0 52 Q15 38 30 52 T60 52 T90 52 T120 52 V78 H0Z" fill="${s.hue}" opacity=".85"/>
           <path d="M0 64 Q15 52 30 64 T60 64 T90 64 T120 64 V78 H0Z" fill="#bdefff" opacity=".8"/>`,
    grove: `<path d="M60 74 C58 48 58 34 60 18" stroke="#2e7d32" stroke-width="5" fill="none"/>
            <path d="M60 44 C44 44 34 34 34 20 C48 20 58 30 60 44Z" fill="${s.hue}"/>
            <path d="M60 36 C76 36 86 26 86 12 C72 12 62 22 60 36Z" fill="#a5e8a5"/>`,
    star: `<path d="M60 8 L68 34 L96 34 L74 50 L82 76 L60 60 L38 76 L46 50 L24 34 L52 34Z" fill="${s.hue}"/>
           <circle cx="24" cy="18" r="2.4" fill="#fff"/><circle cx="102" cy="58" r="2" fill="#fff"/>`,
  };
  return `<svg viewBox="0 0 120 78" aria-hidden="true">${sky}${moon}${scenes[card.suit]}
          <text x="60" y="72" text-anchor="middle" font-size="15" fill="#ffffff" opacity=".92">${s.glyph}</text></svg>`;
}

export function cardHtml(state, cardId, index, selected) {
  const { card, power, note, affordable } = previewCard(state, cardId);
  const s = SUITS[card.suit];
  const kindLabel = { attack: 'ATTACK', guard: 'GUARD', heal: 'MEND', trick: 'TRICK' }[card.kind];
  const powerLabel = card.kind === 'attack' ? `⚔ ${power}` : card.kind === 'guard' ? `🛡 ${power}`
    : card.kind === 'heal' ? `♥ ${power}` : `✦ ${power}`;
  return `<button class="card suit-${card.suit} ${selected ? 'selected' : ''} ${affordable ? '' : 'unaffordable'}"
      data-hand="${index}" style="--hue:${s.hue};--deep:${s.deep};--tilt:${(index - (state.hand.length - 1) / 2) * 2.2}deg"
      aria-label="${esc(card.name)}, cost ${card.cost}, ${esc(card.text)}">
    <span class="cost" title="Energy cost">${card.cost}</span>
    <span class="power">${powerLabel}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art">${artSvg(card)}</span>
    <span class="card-suit">${s.glyph} ${s.name} · ${kindLabel}</span>
    <span class="card-text">${esc(card.text)}</span>
    ${note ? `<span class="card-note">${esc(note)}</span>` : ''}
    <span class="hotkey">${index + 1}</span>
  </button>`;
}

function hpBar(label, hp, maxHp, shield, tone) {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<div class="fighter ${tone}">
    <div class="fighter-head"><span class="fighter-name">${esc(label)}</span>
      <span class="hp-num">♥ ${hp}<small>/${maxHp}</small>${shield > 0 ? ` <span class="shield-num">🛡 ${shield}</span>` : ''}</span></div>
    <div class="hp-track"><div class="hp-fill" style="width:${pct}%"></div></div>
  </div>`;
}

function foeHandHtml(state) {
  const backs = Array.from({ length: state.foeHand }, (_, i) =>
    `<span class="card-back" style="--tilt:${(i - (state.foeHand - 1) / 2) * 3}deg">✦</span>`).join('');
  return `<div class="foe-hand" aria-label="Opponent holds ${state.foeHand} cards">${backs}</div>`;
}

function intentHtml(state) {
  const it = state.intent;
  const s = SUITS[it.suit];
  const icon = { attack: '⚔', guard: '🛡', heal: '♥', charge: '⚡' }[it.kind];
  const counter = it.kind === 'attack'
    ? `Counter: a ${Object.values(SUITS).find((x) => x.beats === it.suit)?.name} guard blocks +3`
    : 'Spend this round setting up a chain';
  return `<div class="intent" style="--hue:${s.hue}">
    <span class="intent-label">INTENT</span>
    <strong>${icon} ${esc(it.label)}</strong>
    <span class="intent-counter">${esc(counter)}</span>
  </div>`;
}

function floatersHtml(state, side) {
  return state.floaters.filter((f) => f.side === side)
    .map((f, i) => `<span class="floater tone-${f.tone}" style="left:${38 + i * 14}%">${esc(f.text)}</span>`).join('');
}

export function renderTable(state, ui) {
  const ward = SUITS[state.ward];
  const last = state.lastPlayed ? cardById(state.lastPlayed) : null;
  const energyPips = Array.from({ length: state.player.maxEnergy }, (_, i) =>
    `<span class="pip ${i < state.player.energy ? 'on' : ''}">⚡</span>`).join('');
  const chain = state.playedThisTurn.length
    ? state.playedThisTurn.map((s) => `<span class="chain-dot" style="--hue:${SUITS[s].hue}">${SUITS[s].glyph}</span>`).join('')
    : '<span class="chain-empty">play two of a suit: Resonance +2</span>';

  return `
  <section class="row foe-row">
    <div class="portrait foe-portrait"><span class="face">${state.captain.face}</span>
      <span class="portrait-suit" style="--hue:${SUITS[state.captain.suit].hue}">${SUITS[state.captain.suit].glyph}</span></div>
    ${hpBar(state.captain.name, state.foe.hp, state.foe.maxHp, state.foe.shield, 'foe')}
    ${foeHandHtml(state)}
    ${intentHtml(state)}
    <div class="float-zone">${floatersHtml(state, 'foe')}</div>
  </section>

  <section class="row mid-row">
    <div class="pile"><span class="pile-count">${state.deck.length}</span><small>DECK</small></div>
    <div class="ward" style="--hue:${ward.hue};--deep:${ward.deep}">
      <span class="ward-glyph">${ward.glyph}</span>
      <div><strong>${ward.name} Ward</strong>
      <small>${Object.values(SUITS).find((x) => x.beats === state.ward)?.name} attacks BREAK it (+2)</small></div>
    </div>
    <div class="last-played">${last
      ? `<div class="mini-card suit-${last.suit}" style="--hue:${SUITS[last.suit].hue}">${artSvg(last)}
           <strong>${esc(last.name)}</strong><small>last played</small></div>`
      : '<div class="mini-card empty">the table<br>awaits a card</div>'}</div>
    <div class="log" aria-live="polite">${state.log.slice(0, 4).map((l) => `<p>${esc(l)}</p>`).join('')}</div>
    <div class="pile"><span class="pile-count">${state.discard.length}</span><small>DISCARD</small></div>
  </section>

  <section class="row player-row">
    <div class="portrait player-portrait"><span class="face">♟</span>
      <span class="portrait-suit" style="--hue:#ffd75e">✦</span></div>
    ${hpBar('You, the challenger', state.player.hp, state.player.maxHp, state.player.shield, 'player')}
    <div class="energy" aria-label="Energy ${state.player.energy} of ${state.player.maxEnergy}">${energyPips}
      <strong>${state.player.energy}/${state.player.maxEnergy}</strong></div>
    <div class="chain" title="Resonance chain">${chain}</div>
    <div class="score-box"><small>ROUND ${state.round} · SCORE</small><strong>${score(state)}</strong></div>
    <button id="end-turn" class="end-turn" ${state.phase !== 'play' ? 'disabled' : ''}>End Turn ⏎<small>foe acts</small></button>
    <div class="float-zone">${floatersHtml(state, 'player')}</div>
  </section>

  <section class="hand" aria-label="Your hand">
    ${state.hand.map((id, i) => cardHtml(state, id, i, ui.selected === i)).join('')
      || '<p class="empty-hand">No cards — end the turn to draw.</p>'}
  </section>
  <p class="hint-line">Click a card (or keys 1–${Math.min(8, state.hand.length)}) to play it · <b>E</b> end turn · <b>H</b> help · <b>M</b> ${ui.muted ? 'unmute' : 'mute'}</p>`;
}

export function renderOverlay(state, ui) {
  if (ui.help) {
    return `<div class="overlay"><div class="panel help-panel">
      <h2>How to duel</h2>
      <ul>
        <li><b>Suits counter in a cycle:</b> ▲ Ember burns ❧ Grove, ❧ Grove drinks ≋ Tide, ≋ Tide douses ▲ Ember. ✦ Star is neutral and pierces Shield.</li>
        <li><b>Break the ward:</b> the foe attunes to one suit each round. Attacking with its counter-suit deals +2; attacking into its strength deals −1.</li>
        <li><b>Read the intent:</b> the foe announces its next move. A guard of the counter-suit blocks +3 extra.</li>
        <li><b>Resonance:</b> your 2nd card of a suit in a turn is +2, the 3rd +4. Chain cheap cards before a finisher.</li>
        <li><b>Energy</b> refills and grows each round (3 → 6). You draw 2 after every foe move. Shield absorbs before life.</li>
      </ul>
      <button class="big-btn" data-action="close-help">Back to the duel</button>
    </div></div>`;
  }
  if (state.phase === 'title') {
    const captains = CAPTAINS.map((c) => `
      <button class="captain ${ui.captain === c.id ? 'chosen' : ''}" data-captain="${c.id}">
        <span class="captain-face">${c.face}</span>
        <strong>${esc(c.name)}</strong><small>${esc(c.title)} · ♥ ${c.hp}</small>
        <span>${esc(c.blurb)}</span>
      </button>`).join('');
    return `<div class="overlay title-overlay"><div class="panel title-panel">
      <p class="kicker">A DUEL OF THREE SUITS</p>
      <h1>Ember <span class="amp">&amp;</span> Tide</h1>
      <p class="tagline">Break the ward. Counter the intent. Chain the resonance.<br>
      ▲ burns ❧ · ❧ drinks ≋ · ≋ douses ▲ · ✦ pierces all</p>
      <div class="captains">${captains}</div>
      <button class="big-btn" data-action="start">⚔ &nbsp;Start the duel</button>
      <p class="title-keys">Mouse or keys 1–8 play cards · E ends the turn · H help · M mute</p>
    </div></div>`;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    const won = state.phase === 'won';
    const st = state.stats;
    return `<div class="overlay ${won ? 'win-overlay' : 'lose-overlay'}"><div class="panel end-panel">
      <p class="kicker">${won ? 'THE TABLE IS YOURS' : 'THE LANTERNS DIM'}</p>
      <h1>${won ? '🏆 Victory!' : 'Defeat'}</h1>
      <p class="tagline">${won
        ? `${esc(state.captain.name)} bows over a scattered hand. The ward-light fades; yours does not.`
        : `${esc(state.captain.name)} gathers the cards. The suits remember — shuffle and return.`}</p>
      <div class="end-stats">
        <div><strong>${score(state)}</strong><small>score</small></div>
        <div><strong>${state.round}</strong><small>rounds</small></div>
        <div><strong>${st.damageDealt}</strong><small>damage dealt</small></div>
        <div><strong>${st.breaks}</strong><small>ward breaks</small></div>
        <div><strong>×${Math.max(1, st.bestChain)}</strong><small>best chain</small></div>
        <div><strong>${st.cardsPlayed}</strong><small>cards played</small></div>
      </div>
      <div class="end-btns">
        <button class="big-btn" data-action="rematch">↻ &nbsp;Rematch</button>
        <button class="ghost-btn" data-action="menu">Choose another captain</button>
      </div>
    </div></div>`;
  }
  return '';
}
