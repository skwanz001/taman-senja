// Taman Senja — screenshot scenes. Each `?shot=` value builds a real,
// playable state of the same game (no mock pixels): the cover shows beds
// with crops at several stages, the watering can in hand, the seed and
// harvest inventories, and the season calendar — all of it the game's own
// rendering. The starter kit's shots.json lists these by name.
import { CROPS, CROP_ORDER, seasonOf } from './config.js';
import { newGame, plotAt, stageOf } from './state.js';

function setPlot(state, bed, plot, crop, progress, moisture = 2) {
  const cell = plotAt(state, bed, plot);
  cell.crop = crop;
  cell.progress = progress;
  cell.moisture = moisture;
  cell.stage = Math.min(3, Math.floor((progress / CROPS[crop].days) * 4));
  return cell;
}

function scatterStages(state, day, plan) {
  // plan: rows of [crop, progress] per bed, left to right.
  for (let b = 0; b < plan.length; b++) {
    for (let p = 0; p < plan[b].length; p++) {
      const entry = plan[b][p];
      if (!entry) continue; // an empty plot in the scene plan
      const [crop, progress] = entry;
      if (crop) setPlot(state, b, p, crop, progress);
    }
  }
  state.day = day;
  state.started = true;
  return state;
}

/** Build the state for a screenshot scene. Unknown names return null. */
export function sceneState(name) {
  if (name === 'cover') {
    // Day 7, summer: every stage on screen at once, can in hand, full HUD.
    const s = newGame();
    s.coins = 64;
    s.water = 6;
    s.seeds = { lobak: 4, wortel: 3, tomat: 2, labu: 1, embun: 2 };
    s.harvest = { lobak: 5, wortel: 3, tomat: 2, labu: 0, embun: 1 };
    s.harvestedTotal = 11;
    s.compost = 2;
    scatterStages(s, 7, [
      [['lobak', 2], ['lobak', 1], ['wortel', 3], ['tomat', 4], ['tomat', 2], ['embun', 3]],
      [['wortel', 1], ['wortel', 2], ['labu', 6], ['labu', 3], ['tomat', 4], ['embun', 1]],
      [['lobak', 0], ['tomat', 1], ['wortel', 3], ['labu', 4], ['embun', 3], ['lobak', 2]],
      [['embun', 2], ['wortel', 0], ['tomat', 3], ['lobak', 2], ['labu', 5], ['wortel', 3]],
    ]);
    s.selectedTool = 'can';
    s.cursor = { bed: 1, plot: 2 };
    return s;
  }
  if (name === 'plant') {
    // Day 2, spring: fresh beds, sprouts coming up, seed pouch in hand.
    const s = newGame();
    s.coins = 18;
    s.water = 8;
    scatterStages(s, 2, [
      [['lobak', 1], ['lobak', 0], null, null, null, null],
      [['wortel', 1], null, null, null, null, null],
      [[null], [null], [null], [null], [null], [null]],
      [[null], [null], [null], [null], [null], [null]],
    ]);
    s.selectedTool = 'seed';
    s.selectedCrop = 'tomat';
    s.cursor = { bed: 0, plot: 2 };
    return s;
  }
  if (name === 'water') {
    // Day 5, end of spring: the can mid-water over a thirsty tomato row.
    const s = newGame();
    s.coins = 41;
    s.water = 5;
    s.seeds = { lobak: 2, wortel: 2, tomat: 3, labu: 1, embun: 1 };
    s.harvest = { lobak: 2, wortel: 1, tomat: 0, labu: 0, embun: 0 };
    s.harvestedTotal = 3;
    scatterStages(s, 5, [
      [['tomat', 3], ['tomat', 2], ['tomat', 4], ['lobak', 2], ['wortel', 3], ['embun', 2]],
      [['tomat', 1], ['wortel', 2], ['labu', 2], ['labu', 1], ['tomat', 3], ['lobak', 1]],
      [['wortel', 3], ['embun', 3], ['tomat', 2], ['wortel', 1], ['lobak', 2], ['tomat', 0]],
      [[null], [null], [null], [null], [null], [null]],
    ]);
    // The tomato under the can is dry, so the watering reads.
    plotAt(s, 0, 2).moisture = 0;
    s.selectedTool = 'can';
    s.cursor = { bed: 0, plot: 2 };
    return s;
  }
  if (name === 'harvest') {
    // Day 12, autumn: ripe pumpkins and tomatoes, a full basket, one snail.
    const s = newGame();
    s.coins = 118;
    s.water = 7;
    s.seeds = { lobak: 1, wortel: 2, tomat: 1, labu: 0, embun: 3 };
    s.harvest = { lobak: 9, wortel: 6, tomat: 5, labu: 2, embun: 4 };
    s.harvestedTotal = 26;
    s.earnedTotal = 132;
    s.compost = 1;
    scatterStages(s, 12, [
      [['labu', 6], ['labu', 6], ['tomat', 4], ['tomat', 4], ['wortel', 3], ['embun', 3]],
      [['tomat', 4], ['wortel', 3], ['labu', 5], ['embun', 3], ['lobak', 2], ['tomat', 2]],
      [['wortel', 2], ['lobak', 2], ['tomat', 4], ['labu', 3], ['embun', 2], ['wortel', 3]],
      [['embun', 3], ['tomat', 1], ['wortel', 0], [null], [null], [null]],
    ]);
    plotAt(s, 1, 2).snail = true;
    s.selectedTool = 'harvest';
    s.cursor = { bed: 0, plot: 0 };
    return s;
  }
  return null;
}

/** The shot list, mirrored in shots.json at the repo root. */
export const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=cover&seed=1' },
  { name: '2-plant.jpg', query: '?shot=plant&seed=1' },
  { name: '3-water.jpg', query: '?shot=water&seed=1' },
  { name: '4-harvest.jpg', query: '?shot=harvest&seed=1' },
];

/**
 * Where the player's hand rests in each screenshot, so the tool in hand —
 * above all the watering can — reads in the still image, where there is no
 * real mouse. Coordinates are plot centres in the 1280x720 logical space.
 */
export function sceneCursor(name) {
  if (name === 'cover') return { x: 731, y: 156, watering: true }; // can over a growing tomato
  if (name === 'plant') return { x: 539, y: 156, watering: false }; // seed over an empty plot
  if (name === 'water') return { x: 539, y: 156, watering: true }; // can pouring on a dry tomato
  if (name === 'harvest') return { x: 155, y: 156, watering: false }; // harvest ring over a ripe pumpkin
  return null;
}

export { CROP_ORDER, seasonOf, stageOf };
