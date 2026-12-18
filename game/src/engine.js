// engine.js — duel state and rules for Ember & Tide. No DOM here: the
// renderer reads state, main.js feeds it clicks and keys.

import { buildDeck, cardById, mulberry32, shuffle, suitBeats, CAPTAINS } from './cards.js';

export const PLAYER_MAX_HP = 30;
export const HAND_LIMIT = 8;

export function newDuel(captainId = 'vesper', seed = (Math.random() * 1e9) | 0) {
  const captain = CAPTAINS.find((c) => c.id === captainId) || CAPTAINS[1];
  const rng = mulberry32(seed);
  const state = {
    phase: 'title', // title | play | won | lost
    captain,
    rng,
    round: 1,
    player: { hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP, shield: 0, energy: 3, maxEnergy: 3 },
    foe: { hp: captain.hp, maxHp: captain.hp, shield: 0, charge: 0 },
    deck: buildDeck(rng),
    discard: [],
    hand: [],
    foeHand: 5,
    ward: captain.suit,       // suit the foe is attuned to this round
    intent: null,             // what the foe will do after End Turn
    playedThisTurn: [],       // suits, for Resonance chains
    lastPlayed: null,
    log: [],
    stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, breaks: 0, bestChain: 0 },
    floaters: [],
    busy: false,
  };
  drawCards(state, 5);
  rollIntent(state);
  log(state, `${captain.name} shuffles a deck of storms.`);
  return state;
}

export function startDuel(state) {
  state.phase = 'play';
  log(state, `Round 1 — break the ${state.ward} ward with its counter-suit.`);
  return state;
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 5);
}

export function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.hand.length >= HAND_LIMIT) return;
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffle(state.discard.splice(0), state.rng);
      log(state, 'The discard pile is shuffled back in.');
    }
    state.hand.push(state.deck.pop());
  }
}

// Resonance: the 2nd card of a suit in one turn is +2, the 3rd and beyond +4.
export function resonanceBonus(state, suit) {
  const chain = state.playedThisTurn.filter((s) => s === suit).length;
  return chain === 0 ? 0 : chain === 1 ? 2 : 4;
}

// What a card would do right now, for the preview line under the hand.
export function previewCard(state, cardId) {
  const card = cardById(cardId);
  const bonus = resonanceBonus(state, card.suit);
  let power = card.power + (card.kind === 'trick' ? 0 : bonus);
  let note = '';
  if (card.kind === 'attack') {
    if (suitBeats(card.suit, state.ward)) { power += 2; note = 'BREAKS the ward: +2'; }
    else if (suitBeats(state.ward, card.suit)) { power = Math.max(1, power - 1); note = 'Ward resists: −1'; }
    if (card.pierce) note = 'Ignores Shield';
  }
  if (card.kind === 'guard' && state.intent?.kind === 'attack' && suitBeats(card.suit, state.intent.suit)) {
    power += 3; note = 'Counters the intent: +3 Shield';
  }
  if (bonus > 0 && card.kind !== 'trick') note = (note ? note + ' · ' : '') + `Resonance +${bonus}`;
  return { card, power, note, affordable: state.player.energy >= card.cost };
}

function floater(state, side, text, tone) {
  state.floaters.push({ side, text, tone, id: Math.random().toString(36).slice(2) });
}

function hurt(state, who, amount, pierce = false) {
  const target = who === 'foe' ? state.foe : state.player;
  let left = amount;
  if (!pierce && target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
    if (absorbed > 0) floater(state, who, `🛡 −${absorbed}`, 'shield');
  }
  target.hp = Math.max(0, target.hp - left);
  if (left > 0) floater(state, who, `−${left}`, who === 'foe' ? 'good' : 'bad');
  return left;
}

export function playCard(state, handIndex) {
  if (state.phase !== 'play' || state.busy) return null;
  const cardId = state.hand[handIndex];
  if (!cardId) return null;
  const { card, power, affordable } = previewCard(state, cardId);
  if (!affordable) return { error: 'energy' };

  state.hand.splice(handIndex, 1);
  state.discard.push(cardId);
  state.player.energy -= card.cost;
  state.playedThisTurn.push(card.suit);
  state.lastPlayed = cardId;
  state.stats.cardsPlayed++;
  const chain = state.playedThisTurn.filter((s) => s === card.suit).length;
  state.stats.bestChain = Math.max(state.stats.bestChain, chain);

  if (card.kind === 'attack') {
    const dealt = hurt(state, 'foe', power, card.pierce);
    state.stats.damageDealt += dealt;
    if (suitBeats(card.suit, state.ward)) {
      state.stats.breaks++;
      floater(state, 'foe', 'WARD BREAK!', 'break');
      log(state, `${card.name} breaks the ${state.ward} ward for ${power}.`);
    } else {
      log(state, `${card.name} hits for ${power}.`);
    }
  } else if (card.kind === 'guard') {
    state.player.shield += power;
    floater(state, 'player', `🛡 +${power}`, 'shield');
    log(state, `${card.name}: +${power} Shield.`);
  } else if (card.kind === 'heal') {
    const healed = Math.min(power, state.player.maxHp - state.player.hp);
    state.player.hp += healed;
    floater(state, 'player', `+${healed} ♥`, 'heal');
    log(state, `${card.name} restores ${healed} life.`);
  } else {
    log(state, `${card.name} — the table tilts your way.`);
  }
  if (card.heal) {
    const healed = Math.min(card.heal, state.player.maxHp - state.player.hp);
    state.player.hp += healed;
    if (healed > 0) floater(state, 'player', `+${healed} ♥`, 'heal');
  }
  if (card.energy) {
    state.player.energy += card.energy;
    floater(state, 'player', `+${card.energy} ⚡`, 'energy');
  }
  if (card.draw) drawCards(state, card.draw);

  if (state.foe.hp <= 0) state.phase = 'won';
  return { card, power };
}

// The foe announces one move; the player counters it or pays for ignoring it.
export function rollIntent(state) {
  const r = state.rng();
  const suits = ['ember', 'tide', 'grove'];
  const suit = suits[Math.floor(state.rng() * 3)];
  const scale = state.captain.damage;
  if (state.foe.hp < state.foe.maxHp * 0.35 && r < 0.3) {
    state.intent = { kind: 'heal', suit, power: Math.round(6 * scale), label: `Mend ${Math.round(6 * scale)}` };
  } else if (r < 0.18) {
    state.intent = { kind: 'guard', suit, power: Math.round(8 * scale), label: `Guard +${Math.round(8 * scale)}` };
  } else if (r < 0.3) {
    state.intent = { kind: 'charge', suit, power: 4, label: 'Charge: next hit +4' };
  } else {
    const base = 6 + Math.floor(state.rng() * 4) + Math.floor(state.round / 2);
    const power = Math.round(base * scale) + state.foe.charge;
    state.intent = { kind: 'attack', suit, power, label: `${suit} strike ${power}` };
  }
  state.ward = suit;
  return state.intent;
}

export function endTurn(state) {
  if (state.phase !== 'play' || state.busy) return null;
  const intent = state.intent;
  let summary = '';
  if (intent.kind === 'attack') {
    const taken = hurt(state, 'player', intent.power);
    state.stats.damageTaken += taken;
    state.foe.charge = 0;
    summary = `${state.captain.name} strikes for ${intent.power}.`;
  } else if (intent.kind === 'guard') {
    state.foe.shield += intent.power;
    floater(state, 'foe', `🛡 +${intent.power}`, 'shield');
    summary = `${state.captain.name} raises a guard. Pierce it or break the ward.`;
  } else if (intent.kind === 'heal') {
    const healed = Math.min(intent.power, state.foe.maxHp - state.foe.hp);
    state.foe.hp += healed;
    floater(state, 'foe', `+${healed} ♥`, 'heal');
    summary = `${state.captain.name} mends ${healed} life.`;
  } else {
    state.foe.charge += intent.power;
    floater(state, 'foe', 'CHARGING…', 'break');
    summary = `${state.captain.name} is charging a heavier blow.`;
  }
  log(state, summary);
  state.foeHand = 4 + Math.floor(state.rng() * 3);

  if (state.player.hp <= 0) { state.phase = 'lost'; return { intent, summary }; }

  state.round++;
  state.playedThisTurn = [];
  state.player.maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  state.player.energy = state.player.maxEnergy;
  drawCards(state, 2);
  rollIntent(state);
  return { intent, summary };
}

export function score(state) {
  const winBonus = state.phase === 'won' ? 300 + state.player.hp * 10 : 0;
  return state.stats.damageDealt * 10 + state.stats.breaks * 25
    + Math.max(0, state.stats.bestChain - 1) * 40 + winBonus - state.round * 5;
}

// A pinned mid-duel moment for screenshots and tests: both hands on the
// table, a ward to break, an intent to counter, a chain already started.
export function poseBattle(state) {
  state.phase = 'play';
  state.round = 4;
  state.player = { hp: 22, maxHp: PLAYER_MAX_HP, shield: 6, energy: 4, maxEnergy: 4 };
  state.foe.hp = 17; state.foe.shield = 4; state.foe.charge = 0;
  state.hand = ['flame-arc', 'mist-veil', 'thorn-lash', 'starfall', 'bloom-surge'];
  state.deck = state.deck.slice(0, 14);
  state.discard = ['cinder-jab', 'riptide', 'ember-aegis', 'wave-crash', 'thorn-lash', 'second-wind', 'mist-veil'];
  state.foeHand = 5;
  state.ward = 'grove';
  state.intent = { kind: 'attack', suit: 'ember', power: 8, label: 'ember strike 8' };
  state.playedThisTurn = ['ember'];
  state.lastPlayed = 'cinder-jab';
  state.stats = { damageDealt: 19, damageTaken: 8, cardsPlayed: 7, breaks: 2, bestChain: 2 };
  state.log = [
    'Cinder Jab breaks the grove ward for 6.',
    'Captain Vesper strikes for 7 — Shield eats 5.',
    'Mist Veil counters the intent: +9 Shield.',
  ];
  return state;
}
