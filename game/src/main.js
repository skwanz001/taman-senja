// Taman Senja — bootstrap: canvas sizing, the frame loop, and the glue
// between state, input and rendering. No game rule lives here.
import { FIELD } from './config.js';
import { newGame } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { sceneState, sceneCursor } from './scenes.js';
import { play, setMuted, isMuted, startPad } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? sceneState(shot) ?? newGame() : newGame();
if (shot && state) state.seed = Number(params.get('seed') ?? 1);

const ui = {
  mouseX: null, mouseY: null, mouseInside: false,
  hoverBed: -1, hoverPlot: -1, watering: false,
  toast: '', toastAt: 0,
};
// A screenshot has no real mouse, so the scene parks the player's hand
// where the tool in hand — the watering can above all — reads on screen.
if (shot) {
  const cursor = sceneCursor(shot);
  if (cursor) {
    ui.mouseX = cursor.x;
    ui.mouseY = cursor.y;
    ui.mouseInside = true;
    ui.watering = cursor.watering;
  }
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

attachInput(canvas, state, ui, {
  restart() {
    state = newGame();
    state.started = true;
    play('day');
  },
  toggleMute() {
    setMuted(!isMuted());
    ui.toast = isMuted() ? 'Suara mati.' : 'Suara hidup.';
    ui.toastAt = performance.now();
  },
});

// Screen-reader status line, updated on day and coin changes.
let lastStatus = '';
function announce() {
  const text = state.over
    ? (state.won ? `Panen Raya! ${state.coins} koin.` : `Musim berakhir. ${state.coins} koin.`)
    : `Hari ${state.day}. ${state.coins} koin. Air ${state.water}. ${state.log[state.log.length - 1] ?? ''}`;
  if (text !== lastStatus) { status.textContent = text; lastStatus = text; }
}

function frame(t) {
  render(ctx, state, ui, t);
  announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for automated play-testing (headless Chrome): the state, the
// rules and the scene builder, so a test can drive the real game.
window.__tamanSenja = {
  get state() { return state; },
  ui,
  newGame,
  sceneState,
  startPad,
};

document.addEventListener('pointerdown', () => startPad(), { once: true });
