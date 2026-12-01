// Taman Senja — everything the player sees, drawn on one canvas.
// The beds are the hero: the HUD (calendar, seed and harvest pouches,
// the watering can) frames them and never covers them.
import {
  FIELD, GARDEN, BEDS, PLOTS_PER_BED, CROPS, CROP_ORDER, SEASONS,
  DAYS_PER_SEASON, TOTAL_DAYS, WIN_COINS, CAN_MAX, TOOLS, TOOL_ORDER,
  PALETTE, seasonOf, dayInSeason, plotRect,
} from './config.js';
import { plotAt, stageOf } from './state.js';
import { drawPlant, drawSnail, drawCan, drawDroplets } from './plants.js';

const TOP_H = 64; // top bar height
const BOTTOM_Y = 566; // bottom panel top

/** Draw the whole frame. `ui` carries hover, cursor and transient effects. */
export function render(ctx, state, ui, t) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, state, t);
  drawBeds(ctx, state, ui, t);
  drawTopBar(ctx, state);
  drawBottomPanel(ctx, state, ui);
  drawCursorTool(ctx, state, ui, t);
  if (!state.started) drawTitle(ctx, state);
  else if (state.over) drawGameOver(ctx, state);
  else if (state.showNight) drawNightCard(ctx, state);
  else if (state.showHelp) drawHelp(ctx);
  drawToast(ctx, ui, t);
}

function drawSky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Stars fading in as dusk deepens.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % FIELD.width;
    const y = (i * 97) % 120;
    const tw = 0.3 + 0.5 * Math.abs(Math.sin(t / 900 + i));
    ctx.globalAlpha = tw * 0.7;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // The moon, low over the rooftops, in the strip between bar and beds.
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath();
  ctx.arc(1150, 86, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(43,35,80,0.35)';
  ctx.beginPath();
  ctx.arc(1145, 82, 3, 0, Math.PI * 2);
  ctx.arc(1156, 90, 4, 0, Math.PI * 2);
  ctx.fill();
  // City skyline silhouette with lit windows.
  ctx.fillStyle = PALETTE.skyline;
  const roofs = [0, 90, 210, 300, 430, 560, 700, 830, 950, 1080, 1190];
  const heights = [150, 110, 170, 120, 190, 130, 160, 100, 180, 140, 120];
  for (let i = 0; i < roofs.length; i++) {
    const w = (i < roofs.length - 1 ? roofs[i + 1] - roofs[i] : FIELD.width - roofs[i]);
    ctx.fillRect(roofs[i], 560 - heights[i] - 330, w - 6, heights[i] + 330);
  }
  ctx.fillStyle = PALETTE.skylineLit;
  for (let i = 0; i < 60; i++) {
    const x = (i * 211) % 1240 + 20;
    const y = 240 + ((i * 131) % 260);
    if (((i * 7) % 5) < 3) ctx.fillRect(x, y, 5, 7);
  }
  // Rooftop floor the garden sits on.
  ctx.fillStyle = '#3a2f4a';
  ctx.fillRect(0, 540, FIELD.width, FIELD.height - 540);
  ctx.fillStyle = '#2c2340';
  ctx.fillRect(0, 540, FIELD.width, 4);
}

function drawBeds(ctx, state, ui, t) {
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const rect = plotRect(b, p);
      const cell = plotAt(state, b, p);
      const hovered = ui.hoverBed === b && ui.hoverPlot === p;
      const cursorHere = state.cursor.bed === b && state.cursor.plot === p && state.started && !state.over;
      // Soil.
      ctx.fillStyle = PALETTE.bedEdge;
      ctx.beginPath();
      ctx.roundRect(rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 10);
      ctx.fill();
      ctx.fillStyle = cell.moisture > 0 ? PALETTE.soilWet : PALETTE.soil;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = PALETTE.furrow;
      ctx.lineWidth = 2;
      for (let f = 1; f <= 2; f++) {
        const y = rect.y + (rect.h / 3) * f;
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, y);
        ctx.lineTo(rect.x + rect.w - 10, y);
        ctx.stroke();
      }
      // Moisture sheen on wet soil.
      if (cell.moisture > 0) {
        ctx.fillStyle = cell.moisture === 2 ? 'rgba(111,195,232,0.20)' : 'rgba(111,195,232,0.10)';
        ctx.beginPath();
        ctx.roundRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 6);
        ctx.fill();
      }
      if (cell.crop) {
        const stage = stageOf(cell);
        drawPlant(ctx, cell.crop, stage, rect, t);
        if (cell.wilted) {
          ctx.fillStyle = 'rgba(60,40,20,0.45)';
          ctx.beginPath();
          ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
          ctx.fill();
          ctx.fillStyle = '#d8c9a0';
          ctx.font = 'bold 15px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('LAYU', rect.x + rect.w / 2, rect.y + 24);
        }
        if (stage === 3) {
          // Ripe plants glow a little so the harvest reads at a glance.
          ctx.strokeStyle = 'rgba(242,193,78,0.9)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.roundRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 8);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = PALETTE.gold;
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PANEN!', rect.x + rect.w / 2, rect.y + 20);
        }
        if (cell.bloomed) {
          ctx.fillStyle = '#cfe6ff';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✿ MEKAR', rect.x + rect.w / 2, rect.y + 36);
        }
      }
      if (cell.snail) drawSnail(ctx, rect, t);
      if (hovered || cursorHere) {
        ctx.strokeStyle = hovered ? '#ffffff' : PALETTE.gold;
        ctx.lineWidth = hovered ? 3 : 2;
        ctx.beginPath();
        ctx.roundRect(rect.x - 1, rect.y - 1, rect.w + 2, rect.h + 2, 9);
        ctx.stroke();
      }
    }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(20,14,36,0.85)';
  ctx.fillRect(0, 0, FIELD.width, TOP_H);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, TOP_H, FIELD.width, 2);
  // Title.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TAMAN SENJA', 16, 30);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('kebun atap · siram embun · panen sebelum musim berganti', 16, 50);
  // Season calendar: 20 day cells, grouped by season, current day lit.
  // Kept clear of the coin counter on the right.
  const calX = 460;
  const calY = 12;
  const cellW = 22;
  const cellH = 20;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KALENDER MUSIM', calX, calY + 0);
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const season = seasonOf(d);
    const x = calX + (d - 1) * (cellW + 2);
    const y = calY + 6;
    ctx.fillStyle = season.color;
    ctx.globalAlpha = d < state.day ? 0.35 : 1;
    ctx.beginPath();
    ctx.roundRect(x, y, cellW, cellH, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x - 1.5, y - 1.5, cellW + 3, cellH + 3, 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#1d1428';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, y + 14);
  }
  // Season labels under the calendar.
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let s = 0; s < SEASONS.length; s++) {
    const x = calX + s * DAYS_PER_SEASON * (cellW + 2) + (DAYS_PER_SEASON * (cellW + 2)) / 2 - 1;
    ctx.fillStyle = SEASONS[s].color;
    ctx.fillText(SEASONS[s].name, x, calY + 44);
  }
  // Day + season + coins, right side.
  const season = seasonOf(state.day);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`Hari ${state.day} / ${TOTAL_DAYS} · Musim ${season.name}`, FIELD.width - 16, 26);
  ctx.fillStyle = season.color;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Favorit musim: ${CROPS[season.favorite].name} ×2`, FIELD.width - 16, 46);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`◉ ${state.coins}`, FIELD.width - 250, 30);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('koin', FIELD.width - 250, 48);
}

function drawBottomPanel(ctx, state, ui) {
  ctx.fillStyle = 'rgba(20,14,36,0.92)';
  ctx.fillRect(0, BOTTOM_Y, FIELD.width, FIELD.height - BOTTOM_Y);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, BOTTOM_Y, FIELD.width, 2);

  // Seed inventory: five pouches with counts, price, and a buy button.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BENIH', 16, BOTTOM_Y + 22);
  let x = 16;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const selected = state.selectedCrop === id && state.selectedTool === 'seed';
    const w = 126;
    const y = BOTTOM_Y + 30;
    ctx.fillStyle = selected ? '#3d5a2e' : '#2c2340';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 74, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 74, 8);
    ctx.stroke();
    // Mini plant portrait.
    drawPlant(ctx, id, 3, { x: x + 4, y: y + 2, w: 38, h: 52 }, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(crop.name, x + 48, y + 20);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${crop.days} hari · jual ${crop.sell}`, x + 48, y + 36);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`×${state.seeds[id]}`, x + 48, y + 54);
    ctx.fillStyle = '#7fc98f';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`+ beli ◉${crop.cost}`, x + 48, y + 68);
    x += w + 8;
  }

  // Tools: seed, watering can, harvest, shovel.
  const toolsX = 16;
  const toolsY = BOTTOM_Y + 118;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('ALAT  (1–4)', toolsX, toolsY - 6);
  let tx = toolsX;
  for (const id of TOOL_ORDER) {
    const tool = TOOLS[id];
    const selected = state.selectedTool === id;
    const w = 132;
    ctx.fillStyle = selected ? PALETTE.button : '#2c2340';
    ctx.beginPath();
    ctx.roundRect(tx, toolsY, w, 34, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.buttonEdge : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(tx, toolsY, w, 34, 8);
    ctx.stroke();
    if (id === 'can') drawCan(ctx, tx + 22, toolsY + 18, -0.35, state.water / CAN_MAX);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${tool.key} ${tool.name}`, tx + (id === 'can' ? 42 : 14), toolsY + 22);
    tx += w + 8;
  }
  // Watering-can gauge: the can in hand, with its water level.
  const gaugeX = toolsX + 4 * 140 + 16;
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('AIR EMBUN', gaugeX, toolsY + 12);
  ctx.fillStyle = '#2c2340';
  ctx.beginPath();
  ctx.roundRect(gaugeX, toolsY + 18, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.roundRect(gaugeX, toolsY + 18, Math.max(8, 150 * (state.water / CAN_MAX)), 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`${state.water}/${CAN_MAX}`, gaugeX + 158, toolsY + 30);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('R = isi di sumur', gaugeX, toolsY + 46);

  // Harvest inventory: the basket, what has been picked this season.
  const harvX = 700;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('KERANJANG PANEN', harvX, BOTTOM_Y + 22);
  let hx = harvX;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    ctx.fillStyle = '#2c2340';
    ctx.beginPath();
    ctx.roundRect(hx, BOTTOM_Y + 30, 92, 40, 8);
    ctx.fill();
    drawPlant(ctx, id, 3, { x: hx + 2, y: BOTTOM_Y + 26, w: 34, h: 40 }, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`×${state.harvest[id]}`, hx + 40, BOTTOM_Y + 56);
    hx += 100;
  }
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Total panen: ${state.harvestedTotal} · siput diusir: ${state.snailsEaten} · kompos: ${state.compost}`, harvX, BOTTOM_Y + 88);

  // End-day button.
  const btnX = 1050;
  const btnY = BOTTOM_Y + 100;
  ctx.fillStyle = state.over ? '#555' : '#8a5a2e';
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, 214, 44, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, 214, 44, 10);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('☾ Akhiri Hari  (N)', btnX + 107, btnY + 28);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.log[state.log.length - 1] ?? '', 700, BOTTOM_Y + 130);
  ctx.textAlign = 'left';
}

/** The tool in the player's hand, drawn at the mouse cursor. */
function drawCursorTool(ctx, state, ui, t) {
  if (!state.started || state.over || state.showNight || state.showHelp) return;
  if (!ui.mouseInside || ui.mouseX == null) return;
  if (state.selectedTool === 'can') {
    const tilt = ui.watering ? -0.9 : -0.35;
    drawCan(ctx, ui.mouseX, ui.mouseY, tilt, state.water / CAN_MAX);
    if (ui.watering) drawDroplets(ctx, ui.mouseX, ui.mouseY, t);
  } else if (state.selectedTool === 'seed') {
    drawPlant(ctx, state.selectedCrop, 1, { x: ui.mouseX - 14, y: ui.mouseY - 26, w: 28, h: 30 }, t);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(CROPS[state.selectedCrop].name, ui.mouseX + 12, ui.mouseY - 14);
  } else if (state.selectedTool === 'harvest') {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ui.mouseX, ui.mouseY, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    // Below the ring: the plot's own PANEN! label sits above it.
    ctx.fillText('PANEN', ui.mouseX, ui.mouseY + 32);
  } else if (state.selectedTool === 'shovel') {
    ctx.strokeStyle = '#c9a25e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ui.mouseX - 8, ui.mouseY + 8);
    ctx.lineTo(ui.mouseX + 8, ui.mouseY - 8);
    ctx.stroke();
    ctx.fillStyle = '#c9a25e';
    ctx.beginPath();
    ctx.ellipse(ui.mouseX + 12, ui.mouseY - 12, 7, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(16,10,30,0.82)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawTitle(ctx, state) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('TAMAN SENJA', FIELD.width / 2, 210);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Kebun atap di kota yang lupa hujan.', FIELD.width / 2, 256);
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Tanamanmu minum embun. Siram pagi-pagi, panen sebelum musim berganti,', FIELD.width / 2, 300);
  ctx.fillText('dan kejar 150 koin sebelum hari ke-20 berakhir.', FIELD.width / 2, 326);
  ctx.fillStyle = '#2c2340';
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 260, 380, 520, 130, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 260, 380, 520, 130, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Klik / Enter: tanam · siram · panen      1–4: ganti alat', FIELD.width / 2, 416);
  ctx.fillText('N: akhiri hari      R: isi ember di sumur      M: suara      H: bantuan', FIELD.width / 2, 444);
  ctx.fillText('Siput memakan tanaman — klik untuk mengusirnya.', FIELD.width / 2, 472);
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 130, 550, 260, 52, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 130, 550, 260, 52, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('▶  Mulai Berkebun', FIELD.width / 2, 583);
  ctx.textAlign = 'left';
}

function drawNightCard(ctx, state) {
  overlay(ctx);
  const night = state.lastNight;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(night.final ? 'Musim Berakhir' : `Malam Hari ${state.day - 1} → ${state.day}`, FIELD.width / 2, 220);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.inkDim;
  let y = 280;
  for (const note of night.notes.length > 0 ? night.notes : ['Malam yang tenang. Embun turun pelan-pelan.']) {
    ctx.fillText(note, FIELD.width / 2, y);
    y += 34;
  }
  ctx.fillStyle = PALETTE.water;
  ctx.fillText(`Embun pagi mengisi ember +${4}.`, FIELD.width / 2, y + 10);
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 130, 470, 260, 52, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 130, 470, 260, 52, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(night.final ? 'Lihat Hasil Panen' : '☀  Lanjut Berkebun', FIELD.width / 2, 503);
  ctx.textAlign = 'left';
}

function drawGameOver(ctx, state) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? PALETTE.gold : PALETTE.ink;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(state.won ? 'PANEN RAYA!' : 'Musim Berakhir', FIELD.width / 2, 220);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    state.won
      ? `Kamu mengumpulkan ${state.coins} koin — kebun atap ini hidup lagi.`
      : `Kamu mengumpulkan ${state.coins} dari target ${WIN_COINS} koin. Coba lagi musim depan!`,
    FIELD.width / 2, 272,
  );
  ctx.fillStyle = PALETTE.inkDim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Total panen: ${state.harvestedTotal} tanaman · siput diusir: ${state.snailsEaten} · koin dari panen: ${state.earnedTotal}`, FIELD.width / 2, 316);
  let x = FIELD.width / 2 - 250;
  for (const id of CROP_ORDER) {
    ctx.fillStyle = '#2c2340';
    ctx.beginPath();
    ctx.roundRect(x, 350, 92, 56, 8);
    ctx.fill();
    drawPlant(ctx, id, 3, { x: x + 4, y: 344, w: 36, h: 48 }, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`×${state.harvest[id]}`, x + 46, 384);
    x += 100;
  }
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 130, 460, 260, 52, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(FIELD.width / 2 - 130, 460, 260, 52, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('↻  Main Lagi  (Enter)', FIELD.width / 2, 493);
  ctx.textAlign = 'left';
}

function drawHelp(ctx) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('Cara Berkebun', FIELD.width / 2, 160);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '18px system-ui, sans-serif';
  const lines = [
    '1. Pilih benih di bawah, klik petak kosong untuk menanam.',
    '2. Siram dengan ember (alat 2). Tanah basah bertahan sampai besok.',
    '3. Tanaman tumbuh tiap pagi kalau tanahnya basah. Labu Bulan butuh tanah basah setiap hari.',
    '4. Tanaman matang berbingkai emas — klik untuk panen. Favorit musim dibayar 2×.',
    '5. Tanaman yang dua hari tidak disiram akan layu. Sekop (alat 4) mengubahnya jadi kompos.',
    '6. Kompos membuat tanaman langsung tumbuh satu tahap. Siput memakan tanaman — klik siputnya.',
    '7. Embun pagi mengisi ember +4 tiap hari. Sumur (R) mengisi penuh, sekali sehari.',
    '8. Akhiri hari dengan N. Kejar 150 koin sebelum hari ke-20.',
  ];
  let y = 220;
  for (const line of lines) { ctx.fillText(line, FIELD.width / 2, y); y += 36; }
  ctx.fillStyle = PALETTE.inkDim;
  ctx.fillText('H atau Esc untuk menutup.', FIELD.width / 2, y + 20);
  ctx.textAlign = 'left';
}

function drawToast(ctx, ui, t) {
  if (!ui.toast || t - ui.toastAt > 2200) return;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const w = ctx.measureText(ui.toast).width + 32;
  ctx.fillStyle = 'rgba(20,14,36,0.9)';
  ctx.beginPath();
  ctx.roundRect((FIELD.width - w) / 2, 76, w, 36, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.roundRect((FIELD.width - w) / 2, 76, w, 36, 18);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(ui.toast, FIELD.width / 2, 99);
  ctx.textAlign = 'left';
}
