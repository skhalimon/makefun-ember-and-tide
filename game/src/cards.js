// cards.js — the card pool of Ember & Tide: three suits in a counter cycle
// (Ember burns Grove, Grove drinks Tide, Tide douses Ember) plus neutral Star.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', beats: 'grove', hue: '#ff7a3c', deep: '#7a2408' },
  tide:  { name: 'Tide',  glyph: '≋', beats: 'ember', hue: '#38c8e8', deep: '#0a3d5c' },
  grove: { name: 'Grove', glyph: '❧', beats: 'tide',  hue: '#5fd35f', deep: '#14501e' },
  star:  { name: 'Star',  glyph: '✦', beats: null,    hue: '#ffd75e', deep: '#6b4d05' },
};

export function suitBeats(a, b) {
  return SUITS[a] && SUITS[a].beats === b;
}

// kind: attack | guard | heal | trick. power is the headline number on the card.
export const CARD_POOL = [
  { id: 'cinder-jab',   name: 'Cinder Jab',   suit: 'ember', cost: 1, kind: 'attack', power: 4,
    text: 'Deal 4. A spark looking for somewhere to land.', art: 'spark' },
  { id: 'flame-arc',    name: 'Flame Arc',    suit: 'ember', cost: 2, kind: 'attack', power: 7,
    text: 'Deal 7. The whole skyline leans away.', art: 'arc' },
  { id: 'pyre-nova',    name: 'Pyre Nova',    suit: 'ember', cost: 4, kind: 'attack', power: 12,
    text: 'Deal 12. Everything burns in the right order.', art: 'nova' },
  { id: 'ember-aegis',  name: 'Ember Aegis',  suit: 'ember', cost: 1, kind: 'guard', power: 6,
    text: 'Gain 6 Shield. Hot enough to argue with.', art: 'aegis' },
  { id: 'riptide',      name: 'Riptide',      suit: 'tide', cost: 1, kind: 'attack', power: 4, draw: 1,
    text: 'Deal 4 and draw 1. The current takes its fee.', art: 'wave' },
  { id: 'wave-crash',   name: 'Wave Crash',   suit: 'tide', cost: 2, kind: 'attack', power: 7,
    text: 'Deal 7. Arrives all at once, like weather.', art: 'crash' },
  { id: 'tidal-mend',   name: 'Tidal Mend',   suit: 'tide', cost: 2, kind: 'heal', power: 7,
    text: 'Restore 7 life. Salt water, but kind.', art: 'mend' },
  { id: 'mist-veil',    name: 'Mist Veil',    suit: 'tide', cost: 1, kind: 'guard', power: 6,
    text: 'Gain 6 Shield. Hard to hit what is mostly fog.', art: 'mist' },
  { id: 'thorn-lash',   name: 'Thorn Lash',   suit: 'grove', cost: 1, kind: 'attack', power: 5,
    text: 'Deal 5. The garden keeps its own counsel.', art: 'thorn' },
  { id: 'briar-wall',   name: 'Briar Wall',   suit: 'grove', cost: 2, kind: 'guard', power: 11,
    text: 'Gain 11 Shield. Roses, with opinions.', art: 'briar' },
  { id: 'bloom-surge',  name: 'Bloom Surge',  suit: 'grove', cost: 1, kind: 'trick', power: 2, energy: 2, draw: 1,
    text: 'Gain 2 Energy and draw 1. Spring, weaponised.', art: 'bloom' },
  { id: 'ancient-root', name: 'Ancient Root', suit: 'grove', cost: 3, kind: 'attack', power: 9, heal: 3,
    text: 'Deal 9 and restore 3 life. Older than the table.', art: 'root' },
  { id: 'starfall',     name: 'Starfall',     suit: 'star', cost: 3, kind: 'attack', power: 10, pierce: true,
    text: 'Deal 10, ignoring Shield. It fell a long way to say this.', art: 'starfall' },
  { id: 'second-wind',  name: 'Second Wind',  suit: 'star', cost: 0, kind: 'trick', power: 2, draw: 2,
    text: 'Draw 2. Breathe in; the duel continues.', art: 'wind' },
  { id: 'lucky-comet',  name: 'Lucky Comet',  suit: 'star', cost: 2, kind: 'attack', power: 6, energy: 1,
    text: 'Deal 6 and gain 1 Energy. Make a wish, quickly.', art: 'comet' },
];

const byId = new Map(CARD_POOL.map((c) => [c.id, c]));
export function cardById(id) { return byId.get(id); }

// A 26-card duelling deck: two of everything except the two finishers.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) {
    deck.push(card.id);
    if (card.id !== 'pyre-nova' && card.id !== 'starfall') deck.push(card.id);
  }
  shuffle(deck, rng);
  return deck;
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Deterministic RNG so screenshot poses and tests can pin a shuffle.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CAPTAINS = [
  { id: 'pip', name: 'Pip the Lantern-Keeper', title: 'Gentle first duel', hp: 34,
    blurb: 'Telegraphs every move. Forgives mistakes.', face: '☺', suit: 'tide', damage: 0.85 },
  { id: 'vesper', name: 'Captain Vesper', title: 'A fair fight', hp: 46,
    blurb: 'Guards, heals and charges. Read the intent.', face: '♞', suit: 'ember', damage: 1.15 },
  { id: 'thornmother', name: 'The Thornmother', title: 'Bring a plan', hp: 56,
    blurb: 'Hits hard and mends herself. Break her ward.', face: '♛', suit: 'grove', damage: 1.4 },
];
