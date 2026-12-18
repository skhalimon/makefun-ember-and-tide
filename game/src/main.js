// main.js — wires the table to mouse and keyboard, runs the foe's move with
// a beat of theatre, and pins deterministic poses for screenshots (?shot=).

import { newDuel, startDuel, playCard, endTurn, poseBattle } from './engine.js';
import { renderTable, renderOverlay } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const tableEl = document.getElementById('table');
const overlayEl = document.getElementById('overlay');
const statusEl = document.getElementById('status');

const ui = { selected: null, help: false, captain: 'vesper', muted: false };
let state = newDuel(ui.captain);

function draw() {
  tableEl.innerHTML = renderTable(state, ui);
  overlayEl.innerHTML = renderOverlay(state, ui);
  const endBtn = document.getElementById('end-turn');
  if (endBtn) endBtn.addEventListener('click', onEndTurn);
  tableEl.querySelectorAll('[data-hand]').forEach((el) => {
    el.addEventListener('click', () => onPlay(Number(el.dataset.hand)));
    el.addEventListener('mouseenter', () => { ui.selected = Number(el.dataset.hand); markSelected(); });
  });
  overlayEl.querySelectorAll('[data-captain]').forEach((el) => {
    el.addEventListener('click', () => {
      ui.captain = el.dataset.captain;
      state = newDuel(ui.captain);
      sfx.pick();
      draw();
    });
  });
  overlayEl.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', () => onAction(el.dataset.action));
  });
  statusEl.textContent = state.log[0] || '';
}

function markSelected() {
  tableEl.querySelectorAll('[data-hand]').forEach((el) => {
    el.classList.toggle('selected', Number(el.dataset.hand) === ui.selected);
  });
}

function clearFloatersSoon() {
  window.setTimeout(() => { state.floaters = []; draw(); }, 1600);
}

function onPlay(index) {
  if (state.phase !== 'play') return;
  const before = state.foe.hp;
  const result = playCard(state, index);
  if (!result) return;
  if (result.error === 'energy') {
    sfx.denied();
    tableEl.classList.remove('shake');
    void tableEl.offsetWidth;
    tableEl.classList.add('shake');
    return;
  }
  const { card } = result;
  if (card.kind === 'attack') {
    sfx.play(card.suit);
    if (state.floaters.some((f) => f.tone === 'break')) sfx.breakWard();
  } else if (card.kind === 'guard') sfx.guard();
  else if (card.kind === 'heal') sfx.heal();
  else sfx.play(card.suit);
  if (state.foe.hp < before) {
    document.body.classList.remove('hit-flash');
    void document.body.offsetWidth;
    document.body.classList.add('hit-flash');
  }
  if (state.phase === 'won') window.setTimeout(() => sfx.win(), 350);
  ui.selected = null;
  draw();
  clearFloatersSoon();
}

function onEndTurn() {
  if (state.phase !== 'play' || state.busy) return;
  state.busy = true;
  sfx.endTurn();
  draw();
  window.setTimeout(() => {
    state.busy = false;
    const result = endTurn(state);
    if (result && result.intent.kind === 'attack') sfx.hurt();
    if (state.phase === 'lost') window.setTimeout(() => sfx.lose(), 350);
    else sfx.deal();
    ui.selected = null;
    draw();
    clearFloatersSoon();
  }, 650);
}

function onAction(action) {
  if (action === 'start') {
    state = newDuel(ui.captain);
    startDuel(state);
    sfx.deal();
  } else if (action === 'rematch') {
    state = newDuel(ui.captain);
    startDuel(state);
    sfx.deal();
  } else if (action === 'menu') {
    state = newDuel(ui.captain);
  } else if (action === 'close-help') {
    ui.help = false;
  }
  ui.selected = null;
  draw();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    draw();
    return;
  }
  if (key === 'h' || key === '?') { ui.help = !ui.help; draw(); return; }
  if (ui.help) { if (key === 'escape' || key === 'enter') { ui.help = false; draw(); } return; }
  if (state.phase === 'title') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); onAction('start'); }
    if (['1', '2', '3'].includes(key)) {
      ui.captain = ['pip', 'vesper', 'thornmother'][Number(key) - 1];
      state = newDuel(ui.captain);
      draw();
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (key === 'enter' || key === 'r') onAction('rematch');
    return;
  }
  if (key >= '1' && key <= '8') onPlay(Number(key) - 1);
  else if (key === 'e' || key === 'enter') onEndTurn();
  else if (key === 'arrowright' || key === 'arrowleft') {
    const dir = key === 'arrowright' ? 1 : -1;
    const n = state.hand.length;
    if (n) {
      ui.selected = ui.selected === null ? 0 : (ui.selected + dir + n) % n;
      markSelected();
      sfx.pick();
    }
  } else if (key === ' ' && ui.selected !== null) {
    event.preventDefault();
    onPlay(ui.selected);
  }
});

// Screenshot poses: ?shot=title|battle|win|lose pins a real, playable state
// (the same engine, no mock) so captures show the game as it truly renders.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  state = newDuel('vesper', 20261218);
  if (shot === 'battle' || shot === 'win' || shot === 'lose') {
    poseBattle(state);
    ui.selected = 0;
    if (shot === 'win') {
      state.phase = 'won';
      state.foe.hp = 0;
      state.stats.damageDealt = 32;
      state.log = ['Pyre Nova breaks the grove ward for 14. Captain Vesper bows.'];
    }
    if (shot === 'lose') {
      state.phase = 'lost';
      state.player.hp = 0;
      state.player.shield = 0;
      state.log = ['Captain Vesper strikes for 11. The lanterns dim.'];
    }
  }
}

draw();
