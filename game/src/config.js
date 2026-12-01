// Taman Senja — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Layout of the garden beds: 4 beds, 6 plots each. */
export const GARDEN = {
  x: 64, y: 108, bedGap: 18, plotGap: 10,
  bedWidth: 1152, bedHeight: 96, plotWidth: 182, plotHeight: 96,
};
export const BEDS = 4;
export const PLOTS_PER_BED = 6;

/** One in-game year: 4 seasons of 5 days. */
export const SEASONS = [
  { id: 'semi', name: 'Semi', color: '#8fce6e', dark: '#4c7a35', favorite: 'lobak' },
  { id: 'panas', name: 'Panas', color: '#f2b544', dark: '#a67c1e', favorite: 'tomat' },
  { id: 'gugur', name: 'Gugur', color: '#e07b39', dark: '#96490f', favorite: 'labu' },
  { id: 'dingin', name: 'Dingin', color: '#7fb3d8', dark: '#3d6b8c', favorite: 'embun' },
];
export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 20
export const WIN_COINS = 150; // reach this by the end of day 20: Panen Raya

export const CAN_MAX = 10; // watering-can capacity, in water units
export const DEW_PER_MORNING = 4; // dew the can collects overnight
export const START_COINS = 20;
export const START_SEEDS = 3; // of each crop

/**
 * Crops. days: mornings a watered plant needs to reach ripe.
 * sell: coins a harvested crop pays; doubled when it is its season's favorite.
 * labu (moon pumpkin) is the slow giant: it only grows on a day its soil
 * was soaked (moisture 2 at dusk). embun (dew flower) blooms only when it
 * is watered on its final morning — harvest it that day for a bonus bloom.
 */
export const CROPS = {
  lobak: { name: 'Lobak Kilat', days: 2, cost: 2, sell: 6, leaf: '#5da244', fruit: '#e14b4b', desc: 'Cepat panen, 2 hari.' },
  wortel: { name: 'Wortel Emas', days: 3, cost: 3, sell: 10, leaf: '#4e8f3e', fruit: '#f08a1d', desc: 'Manis dan stabil, 3 hari.' },
  tomat: { name: 'Tomat Senja', days: 4, cost: 5, sell: 16, leaf: '#3f7d33', fruit: '#d9382b', desc: 'Berbuah lebat, 4 hari.' },
  labu: { name: 'Labu Bulan', days: 6, cost: 8, sell: 30, leaf: '#2f6b2a', fruit: '#f2a93b', desc: 'Raksasa 6 hari. Butuh tanah basah tiap hari.' },
  embun: { name: 'Bunga Embun', days: 3, cost: 4, sell: 14, leaf: '#5b7fb8', fruit: '#cfe6ff', desc: 'Mekar di embun pagi, 3 hari.' },
};
export const CROP_ORDER = ['lobak', 'wortel', 'tomat', 'labu', 'embun'];

/** Growth stages a plant is drawn in: seed, sprout, growing, ripe. */
export const STAGES = ['benih', 'tunas', 'tumbuh', 'matang'];

/** Tools the player holds. The can is the heart of the game. */
export const TOOLS = {
  seed: { name: 'Benih', key: '1', hint: 'Pilih benih, klik petak kosong' },
  can: { name: 'Ember Siram', key: '2', hint: 'Klik petak untuk menyiram (1 air)' },
  harvest: { name: 'Panen', key: '3', hint: 'Klik tanaman matang untuk panen' },
  shovel: { name: 'Sekop', key: '4', hint: 'Klik tanaman layu jadi kompos' },
};
export const TOOL_ORDER = ['seed', 'can', 'harvest', 'shovel'];

export const PALETTE = {
  skyTop: '#2b2350', skyMid: '#6b3a6e', skyLow: '#e07b39',
  skyline: '#241d42', skylineLit: '#f2c14e',
  soil: '#5a3d28', soilDark: '#452e1e', soilWet: '#3d2a1c', furrow: '#6e4a30',
  bedEdge: '#8a6a45', bedEdgeDark: '#6b4e30',
  leaf: '#6fae4e', panel: '#241d33', panelEdge: '#4a3a6b',
  ink: '#f5efe2', inkDim: '#cbbfa8', gold: '#f2c14e', red: '#e14b4b',
  water: '#6fc3e8', button: '#3d6b4f', buttonEdge: '#7fc98f',
};

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
/** Plot geometry: bed b (0..3), plot p (0..5) -> pixel rect in logical space. */
export function plotRect(bed, plot) {
  return {
    x: GARDEN.x + plot * (GARDEN.plotWidth + GARDEN.plotGap),
    y: GARDEN.y + bed * (GARDEN.bedHeight + GARDEN.bedGap),
    w: GARDEN.plotWidth,
    h: GARDEN.bedHeight,
  };
}
