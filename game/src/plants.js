// Taman Senja — every plant drawn from code, no image assets.
// Each crop is recognisable at every stage: seed, sprout, growing, ripe.
// Drawn inside a plot rect (x, y, w, h); cx is the plot centre, ground the soil line.
import { CROPS } from './config.js';

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
}

function fruit(ctx, x, y, r, color, shine = true) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (shine) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw one plant of crop `id` at stage 0..3. Clipped to its rect, so a
 * portrait in the seed pouch never spills over the panel around it. */
export function drawPlant(ctx, id, stage, rect, t) {
  const crop = CROPS[id];
  const cx = rect.x + rect.w / 2;
  const ground = rect.y + rect.h - 14;
  const sway = Math.sin(t / 900 + rect.x) * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  if (stage === 0) {
    // A seed: two small dots tucked in the soil, with a fresh furrow line.
    ctx.fillStyle = '#2e2013';
    ctx.beginPath();
    ctx.arc(cx - 6, ground - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 7, ground - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 16, ground - 8);
    ctx.lineTo(cx + 16, ground - 8);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stage === 1) {
    // Sprout: two small leaves breaking the soil.
    stem(ctx, cx, ground, ground - 12, crop.leaf);
    leaf(ctx, cx, ground - 12, 16, -0.7 + sway * 0.02, crop.leaf);
    leaf(ctx, cx, ground - 12, 16, 0.7 + sway * 0.02, crop.leaf);
    ctx.restore();
    return;
  }

  if (stage === 2) {
    // Growing: a bushy plant, fruit still small and green.
    stem(ctx, cx, ground, ground - 30, crop.leaf);
    leaf(ctx, cx, ground - 18, 26, -0.9, crop.leaf);
    leaf(ctx, cx, ground - 18, 26, 0.9, crop.leaf);
    leaf(ctx, cx, ground - 28, 22, -0.3, crop.leaf);
    leaf(ctx, cx, ground - 28, 22, 0.3, crop.leaf);
    if (id === 'tomat') { fruit(ctx, cx - 12, ground - 22, 6, '#7fae4e', false); fruit(ctx, cx + 12, ground - 26, 6, '#7fae4e', false); }
    if (id === 'labu') { fruit(ctx, cx, ground - 12, 10, '#c98a2e', false); }
    if (id === 'embun') { fruit(ctx, cx, ground - 34, 5, '#9db8dd', false); }
    if (id === 'wortel') { leaf(ctx, cx, ground - 34, 20, 0, '#6fae4e'); }
    if (id === 'lobak') { fruit(ctx, cx, ground - 6, 7, '#e14b4b', false); }
    ctx.restore();
    return;
  }

  // Stage 3 — ripe, the money shot. Each crop has its own silhouette.
  ctx.save();
  ctx.translate(sway, 0);
  if (id === 'lobak') {
    stem(ctx, cx, ground, ground - 26, crop.leaf);
    leaf(ctx, cx, ground - 24, 24, -0.8, crop.leaf);
    leaf(ctx, cx, ground - 24, 24, 0.8, crop.leaf);
    leaf(ctx, cx, ground - 26, 20, 0, '#6fae4e');
    fruit(ctx, cx - 8, ground - 8, 11, crop.fruit);
    fruit(ctx, cx + 9, ground - 6, 10, crop.fruit);
    fruit(ctx, cx, ground - 12, 9, '#f06a6a');
  } else if (id === 'wortel') {
    leaf(ctx, cx, ground - 22, 30, -0.6, crop.leaf);
    leaf(ctx, cx, ground - 22, 30, 0.6, crop.leaf);
    leaf(ctx, cx, ground - 26, 26, 0, '#6fae4e');
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 9, ground - 8);
    ctx.lineTo(cx + 9, ground - 8);
    ctx.lineTo(cx, ground + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(cx - 9, ground - 10, 18, 4);
  } else if (id === 'tomat') {
    stem(ctx, cx, ground, ground - 44, crop.leaf);
    leaf(ctx, cx, ground - 20, 26, -0.9, crop.leaf);
    leaf(ctx, cx, ground - 20, 26, 0.9, crop.leaf);
    leaf(ctx, cx, ground - 36, 22, -0.4, crop.leaf);
    leaf(ctx, cx, ground - 36, 22, 0.4, crop.leaf);
    fruit(ctx, cx - 16, ground - 24, 10, crop.fruit);
    fruit(ctx, cx + 15, ground - 30, 11, crop.fruit);
    fruit(ctx, cx, ground - 40, 10, '#ef5a4a');
  } else if (id === 'labu') {
    leaf(ctx, cx - 22, ground - 14, 26, -1.1, crop.leaf);
    leaf(ctx, cx + 22, ground - 14, 26, 1.1, crop.leaf);
    leaf(ctx, cx, ground - 24, 24, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, ground - 10, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d18a1d';
    ctx.lineWidth = 2;
    for (const off of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.ellipse(cx + off, ground - 10, 6, 19, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a9a3a';
    ctx.fillRect(cx - 3, ground - 32, 6, 8);
  } else if (id === 'embun') {
    stem(ctx, cx, ground, ground - 40, crop.leaf);
    leaf(ctx, cx, ground - 16, 22, -0.8, crop.leaf);
    leaf(ctx, cx, ground - 16, 22, 0.8, crop.leaf);
    // A glowing dew bloom: pale petals around a gold heart.
    const glow = ctx.createRadialGradient(cx, ground - 46, 2, cx, ground - 46, 26);
    glow.addColorStop(0, 'rgba(207,230,255,0.85)');
    glow.addColorStop(1, 'rgba(207,230,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, ground - 46, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 11, ground - 46 + Math.sin(a) * 11, 8, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    fruit(ctx, cx, ground - 46, 6, '#f2c14e');
  }
  ctx.restore(); // the sway translate
  ctx.restore(); // the clip
}

/** A snail, drawn on the plot it is eating. */
export function drawSnail(ctx, rect, t) {
  const cx = rect.x + rect.w - 26;
  const y = rect.y + rect.h - 16;
  const bob = Math.sin(t / 500 + rect.x) * 1.5;
  ctx.fillStyle = '#c9a25e';
  ctx.beginPath();
  ctx.ellipse(cx, y + bob, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, y + bob - 2, 5, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#c9a25e';
  ctx.fillRect(cx - 10, y + bob - 4, 22, 4);
  ctx.fillStyle = '#2e2013';
  ctx.beginPath();
  ctx.arc(cx + 11, y + bob - 8, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

/** The watering can, drawn in the player's hand at the cursor. */
export function drawCan(ctx, x, y, tilt, water01) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // Spout.
  ctx.strokeStyle = '#8a97a8';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(-34, -16);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#5d7d8c';
  ctx.beginPath();
  ctx.roundRect(-16, -16, 34, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#4a6673';
  ctx.beginPath();
  ctx.roundRect(-16, -16, 34, 8, 6);
  ctx.fill();
  // Water level window.
  ctx.fillStyle = '#6fc3e8';
  const level = 14 * water01;
  ctx.fillRect(-12, 6 - level, 26, level);
  // Handle.
  ctx.strokeStyle = '#8a97a8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(20, -3, 9, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

/** Water droplets falling from the can's spout. */
export function drawDroplets(ctx, x, y, t) {
  ctx.fillStyle = '#6fc3e8';
  for (let i = 0; i < 5; i++) {
    const fall = ((t / 14 + i * 23) % 46);
    ctx.globalAlpha = 1 - fall / 52;
    ctx.beginPath();
    ctx.arc(x - 34 + (i % 2) * 7, y - 16 + fall, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
