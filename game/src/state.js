// Taman Senja — the state and the rules. No drawing here, no input here:
// pure garden logic so the day cycle can be tested on its own.
import {
  BEDS, PLOTS_PER_BED, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON,
  TOTAL_DAYS, WIN_COINS, CAN_MAX, DEW_PER_MORNING, START_COINS, START_SEEDS,
  seasonOf,
} from './config.js';

export function newGame() {
  const plots = [];
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      plots.push({ bed: b, plot: p, crop: null, stage: 0, progress: 0, moisture: 0, wilted: false, snail: false, composted: false });
    }
  }
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) { seeds[id] = START_SEEDS; harvest[id] = 0; }
  return {
    day: 1, coins: START_COINS, water: CAN_MAX, wellUsed: false,
    seeds, harvest, plots, compost: 0,
    selectedTool: 'seed', selectedCrop: 'lobak',
    cursor: { bed: 0, plot: 0 },
    snailsEaten: 0, harvestedTotal: 0, earnedTotal: 0,
    over: false, won: false, lastNight: null, started: false,
    log: ['Selamat datang di Taman Senja. Tanam benih, siram dengan embun.'],
  };
}

/** The plot object at bed b, plot p. */
export function plotAt(state, bed, plot) {
  return state.plots[bed * PLOTS_PER_BED + plot];
}

/** What stage a plant shows: 0 seed, 1 sprout, 2 growing, 3 ripe.
 * Ripe needs the full growing time: at 75% a plant is still growing. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const days = CROPS[plot.crop].days;
  if (plot.progress >= days) return 3;
  return Math.min(2, Math.floor((plot.progress / days) * 3));
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 4) state.log.shift();
}

/** Plant the selected seed on an empty plot. Returns a short result string. */
export function plant(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (cell.crop) return { ok: false, msg: 'Petak sudah ditanami.' };
  const crop = state.selectedCrop;
  if (state.seeds[crop] <= 0) return { ok: false, msg: `Benih ${CROPS[crop].name} habis — beli dulu.` };
  state.seeds[crop] -= 1;
  cell.crop = crop; cell.stage = 0; cell.progress = 0; cell.moisture = 0;
  cell.wilted = false; cell.snail = false; cell.composted = false;
  pushLog(state, `${CROPS[crop].name} ditanam di bed ${bed + 1}.`);
  return { ok: true, msg: `${CROPS[crop].name} ditanam.`, sound: 'plant' };
}

/** Water a plot: 1 unit from the can, soil soaked to 2. */
export function water(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (state.water <= 0) return { ok: false, msg: 'Ember kosong! Isi di sumur (R).' };
  if (cell.moisture >= 2) return { ok: false, msg: 'Tanah ini sudah basah.' };
  state.water -= 1;
  cell.moisture = 2;
  if (cell.wilted) { cell.wilted = false; pushLog(state, 'Tanaman layu itu segar lagi.'); }
  return { ok: true, msg: 'Disiram. Tanah basah.', sound: 'water' };
}

/** Harvest a ripe plant. Season favorite pays double. */
export function harvestPlot(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (!cell.crop) return { ok: false, msg: 'Tidak ada tanaman di sini.' };
  if (stageOf(cell) < 3) return { ok: false, msg: `${CROPS[cell.crop].name} belum matang.` };
  const crop = cell.crop;
  const favorite = seasonOf(state.day).favorite === crop;
  let pay = CROPS[crop].sell * (favorite ? 2 : 1);
  // Bunga Embun picked on its bloom morning pays a little extra.
  if (crop === 'embun' && cell.bloomed) pay += 6;
  state.coins += pay;
  state.harvest[crop] += 1;
  state.harvestedTotal += 1;
  state.earnedTotal += pay;
  cell.crop = null; cell.stage = 0; cell.progress = 0; cell.moisture = 0;
  cell.wilted = false; cell.snail = false; cell.composted = false;
  pushLog(state, `${CROPS[crop].name} dipanen +${pay} koin${favorite ? ' (favorit musim!)' : ''}.`);
  return { ok: true, msg: `Panen +${pay} koin.`, sound: 'harvest', pay };
}

/** Turn a wilted plant into compost with the shovel. */
export function compostPlot(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (!cell.crop) return { ok: false, msg: 'Tidak ada tanaman di sini.' };
  if (!cell.wilted) return { ok: false, msg: 'Sekop hanya untuk tanaman layu.' };
  state.compost += 1;
  cell.crop = null; cell.stage = 0; cell.progress = 0; cell.moisture = 0;
  cell.wilted = false; cell.snail = false; cell.composted = false;
  pushLog(state, 'Tanaman layu jadi kompos (+1).');
  return { ok: true, msg: 'Jadi kompos +1.', sound: 'compost' };
}

/** Spread compost on a planted plot: instant +1 growth morning. */
export function spreadCompost(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (state.compost <= 0) return { ok: false, msg: 'Tidak ada kompos.' };
  if (!cell.crop || cell.wilted) return { ok: false, msg: 'Kompos butuh tanaman hidup.' };
  if (stageOf(cell) >= 3) return { ok: false, msg: 'Sudah matang — kompos sia-sia.' };
  state.compost -= 1;
  cell.progress = Math.min(CROPS[cell.crop].days, cell.progress + 1);
  cell.stage = stageOf(cell);
  pushLog(state, 'Kompos disebar — tanaman melompat tumbuh.');
  return { ok: true, msg: 'Kompos disebar.', sound: 'compost' };
}

/** Squash a snail sitting on a plot. */
export function squashSnail(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (!cell.snail) return { ok: false, msg: 'Tidak ada siput di sini.' };
  cell.snail = false;
  state.snailsEaten += 1;
  pushLog(state, 'Siput diusir dari bedengan.');
  return { ok: true, msg: 'Siput diusir!', sound: 'squash' };
}

/** Buy one seed of a crop. */
export function buySeed(state, crop) {
  const cost = CROPS[crop].cost;
  if (state.coins < cost) return { ok: false, msg: 'Koin tidak cukup.' };
  state.coins -= cost;
  state.seeds[crop] += 1;
  return { ok: true, msg: `Beli 1 benih ${CROPS[crop].name}.`, sound: 'buy' };
}

/** Refill the can at the well: free, once a day. */
export function refillWell(state) {
  if (state.wellUsed) return { ok: false, msg: 'Sumur sudah dipakai hari ini.' };
  if (state.water >= CAN_MAX) return { ok: false, msg: 'Ember sudah penuh.' };
  state.wellUsed = true;
  state.water = CAN_MAX;
  pushLog(state, 'Ember diisi penuh di sumur.');
  return { ok: true, msg: 'Ember penuh!', sound: 'water' };
}

/** Act on a plot with the currently selected tool. */
export function actOnPlot(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (cell.snail) return squashSnail(state, bed, plot);
  switch (state.selectedTool) {
    case 'seed': return plant(state, bed, plot);
    case 'can': return water(state, bed, plot);
    case 'harvest': return harvestPlot(state, bed, plot);
    case 'shovel':
      if (cell.wilted) return compostPlot(state, bed, plot);
      return spreadCompost(state, bed, plot);
    default: return { ok: false, msg: '' };
  }
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** End the day: plants drink, snails nibble, dew collects, season turns. */
export function endDay(state, seed = 0) {
  const rnd = seededRandom(seed || state.day * 7919 + 13);
  const notes = [];
  let grew = 0;
  let wiltedNow = 0;
  for (const cell of state.plots) {
    if (!cell.crop) continue;
    const crop = CROPS[cell.crop];
    // Labu Bulan only grows on a day its soil was soaked at dusk.
    const thirsty = cell.crop === 'labu' && cell.moisture < 2;
    if (cell.moisture > 0 && !thirsty) {
      cell.progress = Math.min(crop.days, cell.progress + 1);
      grew += 1;
    }
    if (cell.moisture === 0) {
      cell.dryDays = (cell.dryDays ?? 0) + 1;
      if (cell.dryDays >= 2 && !cell.wilted) {
        cell.wilted = true;
        wiltedNow += 1;
      }
    } else {
      cell.dryDays = 0;
    }
    // Bunga Embun blooms when watered on its final morning.
    cell.bloomed = cell.crop === 'embun' && stageOf(cell) >= 3 && cell.moisture > 0;
    cell.stage = stageOf(cell);
    cell.moisture = Math.max(0, cell.moisture - 1);
  }
  // Snails arrive overnight: 0-2, on random planted plots.
  const planted = state.plots.filter((c) => c.crop && !c.snail);
  const snailCount = Math.floor(rnd() * 3);
  for (let i = 0; i < snailCount && planted.length > 0; i++) {
    const cell = planted.splice(Math.floor(rnd() * planted.length), 1)[0];
    cell.snail = true;
    if (stageOf(cell) > 0) { cell.progress = Math.max(0, cell.progress - 0.5); cell.stage = stageOf(cell); }
  }
  if (snailCount > 0) notes.push(`${snailCount} siput datang semalam!`);
  if (grew > 0) notes.push(`${grew} tanaman tumbuh.`);
  if (wiltedNow > 0) notes.push(`${wiltedNow} tanaman layu — sekop jadi kompos.`);
  // Morning dew refills the can partway.
  state.water = Math.min(CAN_MAX, state.water + DEW_PER_MORNING);
  state.wellUsed = false;
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.coins >= WIN_COINS;
    state.lastNight = { notes, grew, wiltedNow, snailCount, final: true };
    pushLog(state, state.won ? 'PANEN RAYA! Kebunmu menang.' : 'Musim berakhir. Kebunmu tetap indah.');
    return state.lastNight;
  }
  const season = seasonOf(state.day);
  if (dayInSeason(state.day) === 1) notes.push(`Musim ${season.name} tiba — favorit: ${CROPS[season.favorite].name} ×2.`);
  state.lastNight = { notes, grew, wiltedNow, snailCount, final: false };
  pushLog(state, `Hari ${state.day}. Embun pagi mengisi ember +${DEW_PER_MORNING}.`);
  return state.lastNight;
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export { SEASONS };
