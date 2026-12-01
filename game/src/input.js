// Taman Senja — mouse and keyboard. Every clickable thing is hit-tested
// here against the same layout the renderer draws, so a click never lands
// somewhere the eye did not see a button.
import {
  FIELD, GARDEN, BEDS, PLOTS_PER_BED, CROP_ORDER, CROPS,
  TOOL_ORDER, TOOLS, plotRect,
} from './config.js';
import {
  plotAt, actOnPlot, buySeed, refillWell, endDay,
} from './state.js';
import { play, startPad } from './audio.js';

const BOTTOM_Y = 566;

/** Convert a client pixel on the canvas to logical 1280x720 coordinates. */
export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function hitPlot(x, y) {
  if (x < GARDEN.x || y < GARDEN.y) return null;
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const r = plotRect(b, p);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { bed: b, plot: p };
    }
  }
  return null;
}

function hitSeedPouch(state, x, y) {
  if (y < BOTTOM_Y + 30 || y > BOTTOM_Y + 104) return null;
  let px = 16;
  for (const id of CROP_ORDER) {
    const w = 126;
    if (x >= px && x <= px + w) {
      // The "+ beli" line is the lower half of the pouch: buying, not selecting.
      const buy = y > BOTTOM_Y + 30 + 56;
      return { crop: id, buy };
    }
    px += w + 8;
  }
  return null;
}

function hitTool(x, y) {
  const toolsY = BOTTOM_Y + 118;
  if (y < toolsY || y > toolsY + 34) return null;
  let tx = 16;
  for (const id of TOOL_ORDER) {
    if (x >= tx && x <= tx + 132) return id;
    tx += 140;
  }
  return null;
}

function hitEndDay(x, y) {
  return x >= 1050 && x <= 1264 && y >= BOTTOM_Y + 100 && y <= BOTTOM_Y + 144;
}

function hitCenterButton(x, y, cy, h = 52) {
  return x >= FIELD.width / 2 - 130 && x <= FIELD.width / 2 + 130 && y >= cy && y <= cy + h;
}

/** Wire canvas + keyboard to the game. Returns the shared ui object. */
export function attachInput(canvas, state, ui, hooks) {
  const toast = (msg) => { ui.toast = msg; ui.toastAt = performance.now(); };

  function act(res) {
    if (!res) return;
    toast(res.msg);
    if (res.ok && res.sound) play(res.sound);
    if (!res.ok && res.msg) play('error');
  }

  function clickPlot(bed, plot) {
    state.cursor = { bed, plot };
    act(actOnPlot(state, bed, plot));
  }

  function clickAt(x, y) {
    startPad();
    if (!state.started) {
      if (hitCenterButton(x, y, 550)) { state.started = true; play('day'); }
      return;
    }
    if (state.over) {
      if (hitCenterButton(x, y, 460)) hooks.restart();
      return;
    }
    if (state.showNight) {
      if (hitCenterButton(x, y, 470)) {
        state.showNight = false;
        if (state.over) play(state.won ? 'win' : 'day');
      }
      return;
    }
    if (state.showHelp) { state.showHelp = false; return; }
    const plot = hitPlot(x, y);
    if (plot) { clickPlot(plot.bed, plot.plot); return; }
    const pouch = hitSeedPouch(state, x, y);
    if (pouch) {
      if (pouch.buy) act(buySeed(state, pouch.crop));
      else { state.selectedCrop = pouch.crop; state.selectedTool = 'seed'; play('plant'); }
      return;
    }
    const tool = hitTool(x, y);
    if (tool) { state.selectedTool = tool; play('plant'); return; }
    if (hitEndDay(x, y)) { finishDay(); }
  }

  function finishDay() {
    if (state.over) return;
    const night = endDay(state, state.day * 7919 + 13);
    state.showNight = true;
    play('day');
    if (night.final) state.showNight = true;
  }

  function moveCursor(dBed, dPlot) {
    state.cursor.bed = Math.max(0, Math.min(BEDS - 1, state.cursor.bed + dBed));
    state.cursor.plot = Math.max(0, Math.min(PLOTS_PER_BED - 1, state.cursor.plot + dPlot));
    const cell = plotAt(state, state.cursor.bed, state.cursor.plot);
    ui.hoverBed = state.cursor.bed;
    ui.hoverPlot = state.cursor.plot;
    if (cell.crop) toast(`${CROPS[cell.crop].name} — ${cell.wilted ? 'layu' : ['benih', 'tunas', 'tumbuh', 'MATANG'][cell.stage ?? 0]}`);
  }

  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = toLogical(canvas, e.clientX, e.clientY);
    ui.mouseX = x; ui.mouseY = y; ui.mouseInside = true;
    const plot = hitPlot(x, y);
    ui.hoverBed = plot ? plot.bed : -1;
    ui.hoverPlot = plot ? plot.plot : -1;
  });
  canvas.addEventListener('pointerleave', () => { ui.mouseInside = false; });
  canvas.addEventListener('pointerdown', (e) => {
    const { x, y } = toLogical(canvas, e.clientX, e.clientY);
    ui.mouseX = x; ui.mouseY = y;
    if (state.selectedTool === 'can') ui.watering = true;
    clickAt(x, y);
  });
  canvas.addEventListener('pointerup', () => { ui.watering = false; });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    startPad();
    if (!state.started) {
      if (k === 'enter' || k === ' ') { state.started = true; play('day'); }
      return;
    }
    if (state.over) {
      if (k === 'enter') hooks.restart();
      return;
    }
    if (state.showNight) {
      if (k === 'enter' || k === ' ' || k === 'n') state.showNight = false;
      return;
    }
    if (k === 'h' || k === 'escape') { state.showHelp = !state.showHelp; return; }
    if (state.showHelp) return;
    if (k === 'm') { hooks.toggleMute(); return; }
    if (k === 'n') { finishDay(); return; }
    if (k === 'r') { act(refillWell(state)); return; }
    if (k >= '1' && k <= '4') { state.selectedTool = TOOL_ORDER[Number(k) - 1]; return; }
    if (k >= '5' && k <= '9') {
      const idx = Number(k) - 5;
      if (idx < CROP_ORDER.length) { state.selectedCrop = CROP_ORDER[idx]; state.selectedTool = 'seed'; }
      return;
    }
    switch (k) {
      case 'arrowup': case 'w': moveCursor(-1, 0); break;
      case 'arrowdown': case 's': moveCursor(1, 0); break;
      case 'arrowleft': case 'a': moveCursor(0, -1); break;
      case 'arrowright': case 'd': moveCursor(0, 1); break;
      case 'enter': case ' ': clickPlot(state.cursor.bed, state.cursor.plot); break;
      default: break;
    }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  });

  return ui;
}
