// Ledger panel and overlay cards. The right-hand 420 px panel is always
// on screen — coins, basket value, quests, catch log, harbour shop and
// the species logbook — so the economy of the night is readable in every
// frame, next to the water, the line and the fish.

import { SPOTS, SPECIES, RARITIES, UPGRADES, WEATHERS, upgradePrice, fmt$, fmtClock } from './data.js';
import { drawFish } from './fish.js';

export const PANEL_X = 860;
const PX = PANEL_X + 16;
const PW = 420 - 32;
const FONT = '"Avenir Next","Segoe UI",system-ui,sans-serif';

export function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

function panelBox(ctx, x, y, w, h, fill = 'rgba(13,22,38,0.88)', stroke = 'rgba(140,175,220,0.35)') {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function sectionLabel(ctx, str, y, accent) {
  text(ctx, str, PX, y, 14, accent, 800);
  ctx.save();
  ctx.strokeStyle = 'rgba(140,175,220,0.3)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(PX + ctx.measureText(str).width + 34, y - 4); ctx.lineTo(PX + PW, y - 4); ctx.stroke();
  ctx.restore();
}

export function drawPanel(ctx, G) {
  const spot = SPOTS[G.spot];
  ctx.save();
  const bg = ctx.createLinearGradient(PANEL_X, 0, 1280, 720);
  bg.addColorStop(0, '#0d1626');
  bg.addColorStop(1, '#081020');
  ctx.fillStyle = bg;
  ctx.fillRect(PANEL_X, 0, 420, 720);
  ctx.fillStyle = spot.accent;
  ctx.fillRect(PANEL_X, 0, 3, 720);

  // --- masthead ---
  text(ctx, '✦ LANTERN TIDE', PX, 30, 26, '#ffe9a8', 900);
  text(ctx, 'Night archipelago auction fisher', PX, 49, 15, '#cfe0f4', 700);
  text(ctx, '5 islands · 18 species · dawn auction', PX, 66, 14, '#8fb0d4', 600);

  // --- ledger strip: coins, basket, clock ---
  panelBox(ctx, PX, 72, PW, 62);
  text(ctx, '◉ ' + G.coins.toLocaleString('en-US') + ' coins', PX + 14, 96, 19, '#ffd76d', 900);
  const weather = WEATHERS.find((w) => w.id === G.weather);
  text(ctx, fmtClock(G.clockMins) + ' · ' + weather.name, PX + PW - 14, 96, 17, '#eaf3ff', 800, 'right');
  text(ctx, `Basket ${G.basket.length} fish · ${G.basketKg.toFixed(1)} kg`, PX + 14, 118, 16, '#cfe0f4', 700);
  text(ctx, fmt$(G.basketValue), PX + PW - 14, 120, 21, '#7fe0a8', 900, 'right');
  text(ctx, `Night ${G.night} · ${G.moonName} moon · catches counted ${G.totalCatches}`, PX + 14, 131, 13.5, '#8fb0d4', 600);

  // --- archipelago mini-map: click a lantern to sail ---
  let y = 150;
  sectionLabel(ctx, 'ARCHIPELAGO — keys 1-5', y, spot.accent);
  y += 8;
  panelBox(ctx, PX, y, PW, 48);
  const mapY = y + 19;
  ctx.strokeStyle = 'rgba(140,175,220,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  SPOTS.forEach((s, i) => {
    const mx = PX + 42 + i * ((PW - 84) / 4);
    if (i === 0) ctx.moveTo(mx, mapY); else ctx.lineTo(mx, mapY + (i % 2 ? -7 : 7));
  });
  ctx.stroke();
  ctx.setLineDash([]);
  SPOTS.forEach((s, i) => {
    const mx = PX + 42 + i * ((PW - 84) / 4);
    const my = mapY + (i % 2 ? -7 : 7);
    const here = i === G.spot;
    if (here) {
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, 26);
      g.addColorStop(0, s.accent + 'aa'); g.addColorStop(1, s.accent + '00');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = here ? s.accent : '#33506e';
    ctx.beginPath(); ctx.arc(mx, my, here ? 11 : 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(i + 1), mx, my + 5, 14, here ? '#0a1420' : '#cfe0f4', 900, 'center');
    G.buttons.push({ x: mx - 20, y: my - 20, w: 40, h: 40, action: 'spot:' + i });
  });
  text(ctx, `${spot.name} — ${spot.depth}`, PX + 14, y + 42, 15, '#eaf3ff', 800);

  // --- nightly quests ---
  y += 62;
  sectionLabel(ctx, "TONIGHT'S QUESTS", y, spot.accent);
  y += 8;
  for (const q of G.quests) {
    const done = q.progress >= q.target;
    panelBox(ctx, PX, y, PW, 25, done ? 'rgba(24,58,40,0.9)' : 'rgba(13,22,38,0.88)',
      done ? 'rgba(127,224,168,0.6)' : 'rgba(140,175,220,0.3)');
    text(ctx, done ? '✓' : '○', PX + 12, y + 18, 16, done ? '#7fe0a8' : '#8fb0d4', 900);
    text(ctx, q.text, PX + 34, y + 18, 15, done ? '#c9f2da' : '#eaf3ff', 700);
    const shown = q.metric === 'kg' ? q.progress.toFixed(1) : Math.floor(q.progress);
    text(ctx, `${shown}/${q.target} · +${q.reward}c`, PX + PW - 12, y + 18, 15, '#ffd76d', 800, 'right');
    y += 29;
  }

  // --- catch log, newest first ---
  y += 5;
  sectionLabel(ctx, 'CATCH LOG — counted as landed', y, spot.accent);
  y += 8;
  panelBox(ctx, PX, y, PW, 5 * 19 + 12);
  if (G.log.length === 0) {
    text(ctx, 'No fish counted yet — cast into the lantern light.', PX + 14, y + 30, 14.5, '#8fb0d4', 600);
  }
  G.log.slice(0, 5).forEach((e, i) => {
    const ly = y + 23 + i * 19;
    ctx.fillStyle = RARITIES[e.rarity].color;
    ctx.beginPath(); ctx.arc(PX + 16, ly - 5, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, e.time, PX + 30, ly, 14.5, '#8fb0d4', 700);
    text(ctx, `#${e.n} ${e.name}`, PX + 82, ly, 14.5, '#eaf3ff', 700);
    text(ctx, `${e.kg.toFixed(1)} kg`, PX + PW - 74, ly, 14.5, '#cfe0f4', 700, 'right');
    text(ctx, fmt$(e.value), PX + PW - 12, ly, 14.5, '#7fe0a8', 800, 'right');
  });
  y += 5 * 19 + 20;

  // --- harbour shop: six upgrades + sell / auction ---
  sectionLabel(ctx, 'HARBOUR SHOP — click to buy', y, spot.accent);
  y += 8;
  UPGRADES.forEach((u, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const bx = PX + col * (PW / 2 + 4), by = y + row * 36, bw = PW / 2 - 4;
    const level = G.upgrades[u.id];
    const price = upgradePrice(u, level);
    const afford = G.coins >= price;
    panelBox(ctx, bx, by, bw, 33, 'rgba(16,28,48,0.92)',
      afford ? 'rgba(255,215,109,0.45)' : 'rgba(140,175,220,0.25)');
    text(ctx, `${u.icon} ${u.name}`, bx + 10, by + 15, 14, '#eaf3ff', 800);
    text(ctx, `Lv ${level} · ${price}c`, bx + 10, by + 29, 13.5, afford ? '#ffd76d' : '#7d93ad', 700);
    G.buttons.push({ x: bx, y: by, w: bw, h: 33, action: 'buy:' + u.id });
  });
  y += 3 * 36 + 4;
  // Sell + auction buttons.
  const sellW = PW / 2 - 4;
  panelBox(ctx, PX, y, sellW, 34, 'rgba(24,58,40,0.95)', 'rgba(127,224,168,0.65)');
  text(ctx, `SELL BASKET ${fmt$(G.basketValue)}`, PX + sellW / 2, y + 23, 15, '#c9f2da', 900, 'center');
  G.buttons.push({ x: PX, y, w: sellW, h: 34, action: 'sell' });
  panelBox(ctx, PX + sellW + 8, y, sellW, 34, 'rgba(58,42,16,0.95)', 'rgba(255,215,109,0.65)');
  text(ctx, 'DAWN AUCTION (A)', PX + sellW + 8 + sellW / 2, y + 23, 15, '#ffe9a8', 900, 'center');
  G.buttons.push({ x: PX + sellW + 8, y, w: sellW, h: 34, action: 'auction' });
  y += 44;

  // --- logbook collection grid ---
  const found = G.discovered.size;
  sectionLabel(ctx, `LOGBOOK — ${found}/${SPECIES.length} species`, y, spot.accent);
  y += 8;
  panelBox(ctx, PX, y, PW, 54);
  SPECIES.forEach((sp, i) => {
    const col = i % 9, row = Math.floor(i / 9);
    const cx = PX + 26 + col * ((PW - 40) / 8);
    const cy = y + 16 + row * 26;
    const known = G.discovered.has(i);
    drawFish(ctx, sp, cx, cy, 27, { silhouette: !known, glow: false, alpha: known ? 1 : 0.85 });
    if (known && sp.rarity >= 2) {
      ctx.fillStyle = RARITIES[sp.rarity].color;
      ctx.beginPath(); ctx.arc(cx + 15, cy - 9, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  });
  y += 62;

  // --- controls footer ---
  text(ctx, 'Space cast/hook/reel · 1-5 sail · A auction · P pause · H help', PX, y + 8, 13.5, '#8fb0d4', 600);
  ctx.restore();
}

// Vertical cast-power meter on the scene's right edge.
export function drawPowerMeter(ctx, G) {
  const x = 806, y0 = 150, h = 250, w = 26;
  ctx.save();
  panelBox(ctx, x - 8, y0 - 34, w + 16, h + 88, 'rgba(8,16,30,0.82)');
  text(ctx, 'CAST', x + w / 2, y0 - 14, 14, '#ffe9a8', 900, 'center');
  text(ctx, 'POWER', x + w / 2, y0 + h + 22, 13, '#cfe0f4', 800, 'center');
  const grad = ctx.createLinearGradient(0, y0 + h, 0, y0);
  grad.addColorStop(0, '#57b6ff'); grad.addColorStop(0.6, '#7fe0a8');
  grad.addColorStop(0.85, '#ffd76d'); grad.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.roundRect(x, y0, w, h, 7); ctx.fill();
  const fillH = h * Math.min(1, G.power);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y0 + h - fillH, w, fillH, 7); ctx.fill();
  // Sweet-spot band near the top.
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y0 + h * 0.06, w + 6, h * 0.14);
  text(ctx, Math.round(G.power * 100) + '%', x + w / 2, y0 + h + 46, 16, '#ffffff', 900, 'center');
  ctx.restore();
}

// Fight tension bar: green safe zone, red break zone, live needle.
export function drawTensionBar(ctx, G) {
  const x = 250, y = 64, w = 430, h = 30;
  ctx.save();
  panelBox(ctx, x - 16, y - 38, w + 32, h + 86, 'rgba(8,16,30,0.85)');
  const sp = SPECIES[G.fight.sp];
  text(ctx, `⚔ ${sp.name} · ${G.fight.kg.toFixed(1)} kg`, x, y - 14, 17, RARITIES[sp.rarity].color, 900);
  text(ctx, G.fight.running ? 'IT RUNS — RELEASE!' : 'HOLD TO REEL', x + w, y - 14, 16,
    G.fight.running ? '#ff8a7a' : '#7fe0a8', 900, 'right');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b6ff'); grad.addColorStop(0.45, '#7fe0a8');
  grad.addColorStop(0.72, '#ffd76d'); grad.addColorStop(0.88, '#ff7a5c'); grad.addColorStop(1, '#ff3b30');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(x + w * 0.45, y - 4, 3, h + 8);
  ctx.fillRect(x + w * 0.78, y - 4, 3, h + 8);
  text(ctx, 'SAFE', x + w * 0.6, y + h + 18, 13, '#7fe0a8', 900, 'center');
  text(ctx, 'LINE BREAKS', x + w * 0.93, y + h + 18, 13, '#ff8a7a', 900, 'center');
  const nx = x + w * Math.min(1, Math.max(0, G.fight.tension));
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0a1420'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 22); ctx.lineTo(nx + 9, y - 22);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(nx - 2.5, y - 4, 5, h + 8);
  // Fish stamina + line distance under the bar.
  text(ctx, 'Fish stamina', x, y + h + 38, 14, '#cfe0f4', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 104, y + h + 26, 150, 13, 6); ctx.fill();
  ctx.fillStyle = '#c77dff';
  ctx.beginPath(); ctx.roundRect(x + 104, y + h + 26, 150 * Math.max(0, G.fight.stamina), 13, 6); ctx.fill();
  text(ctx, `Line out ${Math.max(0, G.fight.distance).toFixed(0)} m`, x + w, y + h + 38, 14.5, '#ffe9a8', 800, 'right');
  ctx.restore();
}

// Big counted-catch card after a landed fish.
export function drawCatchCard(ctx, G) {
  const c = G.lastCatch;
  if (!c) return;
  const sp = SPECIES[c.sp];
  const rar = RARITIES[sp.rarity];
  const x = 150, y = 96, w = 560, h = 400;
  ctx.save();
  ctx.fillStyle = 'rgba(4,10,20,0.45)';
  ctx.fillRect(0, 0, 860, 720);
  panelBox(ctx, x, y, w, h, 'rgba(10,20,36,0.96)', rar.color);
  ctx.lineWidth = 3;
  ctx.strokeStyle = rar.color;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  text(ctx, `✓ CATCH #${c.n} COUNTED`, x + w / 2, y + 42, 24, '#7fe0a8', 900, 'center');
  text(ctx, sp.name, x + w / 2, y + 82, 36, '#ffffff', 900, 'center');
  text(ctx, `★ ${rar.name.toUpperCase()} ★`, x + w / 2, y + 112, 19, rar.color, 900, 'center');
  // The fish itself, large, over a ripple pool.
  ctx.fillStyle = 'rgba(87,182,255,0.16)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 228, 215, 62, 0, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, sp, x + w / 2, y + 222, 212, { wag: Math.sin(G.t * 5) * 0.4, bend: 0.25 });
  const stats = [
    [`${c.kg.toFixed(1)} kg`, 'weight'],
    [`${c.cm} cm`, 'length'],
    [fmt$(c.value), 'auction value'],
    [c.record ? 'NEW RECORD!' : `best ${G.records[c.sp].toFixed(1)} kg`, c.record ? 'personal best' : 'your record'],
  ];
  stats.forEach(([v, label], i) => {
    const sx = x + 36 + i * ((w - 72) / 4) + (w - 72) / 8;
    text(ctx, v, sx, y + 322, 22, i === 3 && c.record ? '#ffd76d' : '#ffffff', 900, 'center');
    text(ctx, label, sx, y + 344, 14, '#8fb0d4', 700, 'center');
  });
  text(ctx, `Basket now ${G.basket.length} fish · ${G.basketKg.toFixed(1)} kg · ${fmt$(G.basketValue)} — press Space / click to cast again`,
    x + w / 2, y + 378, 15, '#cfe0f4', 700, 'center');
  ctx.restore();
}

// Dawn Auction modal: the night's basket sold lot by lot, plus the
// logbook grid. Sits over the scene; the ledger stays visible.
export function drawAuction(ctx, G) {
  const x = 24, y = 54, w = 700, h = 612;
  ctx.save();
  ctx.fillStyle = 'rgba(4,10,20,0.5)';
  ctx.fillRect(0, 0, 860, 720);
  panelBox(ctx, x, y, w, h, 'rgba(12,20,36,0.97)', 'rgba(255,215,109,0.8)');
  text(ctx, '☀ DAWN AUCTION — what the night was worth', x + 28, y + 44, 26, '#ffe9a8', 900);
  text(ctx, `${SPOTS[G.spot].name} harbour · ${fmtClock(G.clockMins)} · Night ${G.night}`, x + 28, y + 70, 15, '#8fb0d4', 700);
  const lots = G.auctionLots;
  const colW = (w - 56) / 2;
  lots.slice(0, 16).forEach((e, i) => {
    const col = i >= 8 ? 1 : 0, row = i % 8;
    const lx = x + 28 + col * colW, ly = y + 104 + row * 34;
    panelBox(ctx, lx, ly - 22, colW - 14, 30, 'rgba(16,28,48,0.9)', 'rgba(140,175,220,0.25)');
    ctx.fillStyle = RARITIES[e.rarity].color;
    ctx.beginPath(); ctx.arc(lx + 16, ly - 7, 5.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `#${e.n} ${e.name}`, lx + 30, ly, 14.5, '#eaf3ff', 700);
    text(ctx, `${e.kg.toFixed(1)} kg · ${fmt$(e.value)}`, lx + colW - 26, ly, 14.5, '#7fe0a8', 900, 'right');
  });
  if (lots.length === 0) {
    text(ctx, 'The basket is empty — the auctioneer shrugs and pours tea.', x + 28, y + 120, 16, '#cfe0f4', 700);
  }
  const total = lots.reduce((s, e) => s + e.value, 0);
  const ty = y + 104 + 8 * 34 + 6;
  ctx.strokeStyle = 'rgba(255,215,109,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 28, ty - 24); ctx.lineTo(x + w - 28, ty - 24); ctx.stroke();
  text(ctx, `TOTAL ${lots.length} fish · ${lots.reduce((s, e) => s + e.kg, 0).toFixed(1)} kg`, x + 28, ty + 6, 19, '#ffffff', 900);
  text(ctx, fmt$(total), x + w - 28, ty + 8, 30, '#ffd76d', 900, 'right');
  // Logbook grid, bigger than the panel version.
  const gy = ty + 34;
  text(ctx, `LOGBOOK — ${G.discovered.size}/${SPECIES.length} species discovered`, x + 28, gy, 16, '#7ff2dd', 900);
  SPECIES.forEach((sp, i) => {
    const col = i % 9, row = Math.floor(i / 9);
    const cx = x + 62 + col * ((w - 110) / 8);
    const cy = gy + 34 + row * 52;
    const known = G.discovered.has(i);
    panelBox(ctx, cx - 38, cy - 24, 76, 48, 'rgba(16,28,48,0.85)',
      known ? RARITIES[sp.rarity].color + '88' : 'rgba(140,175,220,0.2)');
    drawFish(ctx, sp, cx, cy, 46, { silhouette: !known, glow: false });
    text(ctx, known ? sp.name.split(' ').slice(-1)[0].slice(0, 9) : '???', cx, cy + 20, 12,
      known ? '#cfe0f4' : '#5d7a9a', 700, 'center');
  });
  text(ctx, 'Press A / Space / click to return to the water', x + w / 2, y + h - 18, 15, '#8fb0d4', 700, 'center');
  ctx.restore();
}

// End-of-night report card with a grade.
export function drawReport(ctx, G) {
  const r = G.report;
  if (!r) return;
  const x = 170, y = 110, w = 520, h = 440;
  ctx.save();
  ctx.fillStyle = 'rgba(4,10,20,0.55)';
  ctx.fillRect(0, 0, 860, 720);
  panelBox(ctx, x, y, w, h, 'rgba(10,20,36,0.97)', 'rgba(255,215,109,0.8)');
  text(ctx, `☀ NIGHT ${r.night} REPORT`, x + w / 2, y + 52, 30, '#ffe9a8', 900, 'center');
  text(ctx, r.grade, x + w / 2, y + 168, 110, r.gradeColor, 900, 'center');
  const rows = [
    ['Fish counted', String(r.catches)],
    ['Total weight', r.kg.toFixed(1) + ' kg'],
    ['Auction value', fmt$(r.value)],
    ['Best fish', r.bestName + ' · ' + fmt$(r.bestValue)],
    ['Species found', `${G.discovered.size}/${SPECIES.length}`],
    ['Coins in purse', G.coins.toLocaleString('en-US')],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 216 + i * 32;
    text(ctx, k, x + 56, ry, 17, '#8fb0d4', 700);
    text(ctx, v, x + w - 56, ry, 17, '#ffffff', 900, 'right');
  });
  text(ctx, 'Press Space for the next night — upgrades and logbook carry over', x + w / 2, y + h - 22, 14.5, '#cfe0f4', 700, 'center');
  ctx.restore();
}

// Scene title banner (idle only, never over staged action) + toasts.
export function drawBanner(ctx, G) {
  if (G.banner && G.t < G.banner.until) {
    ctx.save();
    const a = Math.min(1, (G.banner.until - G.t) / 0.6);
    ctx.globalAlpha = a;
    panelBox(ctx, 230, 26, 400, 52, 'rgba(8,16,30,0.85)', 'rgba(255,215,109,0.6)');
    text(ctx, G.banner.msg, 430, 59, 19, '#ffe9a8', 900, 'center');
    ctx.restore();
  }
  if (G.toast && G.t < G.toast.until) {
    ctx.save();
    panelBox(ctx, 180, 648, 500, 46, 'rgba(10,26,20,0.92)', 'rgba(127,224,168,0.7)');
    text(ctx, G.toast.msg, 430, 677, 17, '#c9f2da', 800, 'center');
    ctx.restore();
  }
}

export function drawHelp(ctx, G) {
  if (!G.showHelp && !G.paused) return;
  ctx.save();
  ctx.fillStyle = 'rgba(4,10,20,0.62)';
  ctx.fillRect(0, 0, 860, 720);
  panelBox(ctx, 150, 130, 560, 430, 'rgba(10,20,36,0.97)', 'rgba(140,175,220,0.6)');
  text(ctx, G.paused ? '❚❚ PAUSED' : 'HOW TO FISH THE LANTERN TIDE', 430, 182, 26, '#ffe9a8', 900, 'center');
  const lines = [
    'HOLD Space / mouse — charge the cast, release to throw.',
    'Wait for the "!" splash, then TAP to set the hook.',
    'FIGHT: HOLD to reel in the green, RELEASE when it runs.',
    'Red tension snaps the line. Empty its stamina to land it.',
    'Every catch is counted, weighed and priced in the ledger.',
    'Sail with 1-5 or the mini-map; each island hides new species.',
    'Sell the basket any time, or open the Dawn Auction (A).',
    'Night runs 19:00 → 05:00. Weather and moon move the bite.',
    'Buy harbour upgrades with coins; finish quests for bonuses.',
    'P pause · M mute · R new night · H this help',
  ];
  lines.forEach((l, i) => text(ctx, l, 430, 228 + i * 32, 16.5, '#eaf3ff', 650, 'center'));
  ctx.restore();
}
