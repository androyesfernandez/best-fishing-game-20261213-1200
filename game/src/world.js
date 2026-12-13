// Scene renderer: layered night seascape for the 860 px stage left of
// the ledger panel — star sky and moon phase, the island landmark on the
// horizon, lantern-lit surface water, strata of deep water with kelp,
// coral and swimming fish, plus the dock, boat and fisher silhouette.

import { SPOTS, SPECIES, makeRng } from './data.js';
import { drawFish } from './fish.js';

export const SCENE_W = 860;
export const SURFACE_Y = 434;

// Fixed starfield per spot so the sky is stable between frames.
const starFields = SPOTS.map((_, i) => {
  const rng = makeRng(9000 + i * 137);
  return Array.from({ length: 150 }, () => ({
    x: rng() * SCENE_W, y: rng() * 360, r: 0.6 + rng() * 1.7, tw: rng() * 6.28,
  }));
});

// Kelp and coral anchors along the seabed, also fixed per spot.
const seabeds = SPOTS.map((_, i) => {
  const rng = makeRng(4200 + i * 311);
  return {
    kelp: Array.from({ length: 16 }, () => ({ x: 30 + rng() * 800, h: 46 + rng() * 96, sway: rng() * 6.28 })),
    coral: Array.from({ length: 12 }, () => ({ x: 24 + rng() * 812, r: 9 + rng() * 20, hue: rng() })),
    rocks: Array.from({ length: 9 }, () => ({ x: rng() * SCENE_W, w: 40 + rng() * 90, h: 12 + rng() * 26 })),
  };
});

// Ambient fish that cruise the underwater strata at each island.
export function makeAmbient(spotIdx, rng) {
  const pool = SPECIES.map((s, i) => i).filter((i) => SPECIES[i].spots.includes(spotIdx));
  return Array.from({ length: 9 }, (_, k) => ({
    sp: pool[Math.floor(rng() * pool.length)],
    x: 120 + rng() * 700,
    y: 478 + rng() * 190,
    len: 34 + rng() * 62,
    dir: rng() > 0.5 ? 1 : -1,
    speed: 9 + rng() * 20,
    phase: rng() * 6.28,
    depth: k / 9,
  }));
}

export function stepAmbient(G, dt) {
  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    f.phase += dt * 2.2;
    if (f.x > SCENE_W + 90) { f.x = -90; }
    if (f.x < -90) { f.x = SCENE_W + 90; }
  }
}

// Rod tip position; bend 0..1 pulls the tip down and toward the water
// when a fish is on. The line is always drawn from here.
export function rodTip(bend = 0) {
  return { x: 322 - bend * 34, y: 272 + bend * 66 };
}
export const HAND_POS = { x: 196, y: 356 };

function drawSky(ctx, G) {
  const spot = SPOTS[G.spot];
  const dawn = Math.max(0, Math.min(1, (G.clockMins - 270) / 30)); // 04:30→05:00 glow
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, spot.sky[0]);
  g.addColorStop(0.62, spot.sky[1]);
  g.addColorStop(1, spot.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SURFACE_Y);
  if (dawn > 0) {
    const dg = ctx.createRadialGradient(700, SURFACE_Y, 20, 700, SURFACE_Y, 520);
    dg.addColorStop(0, `rgba(255,170,90,${0.5 * dawn})`);
    dg.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, SCENE_W, SURFACE_Y);
  }
  // Stars fade as dawn approaches.
  ctx.save();
  for (const s of starFields[G.spot]) {
    const a = (0.35 + 0.65 * Math.abs(Math.sin(G.t * 0.9 + s.tw))) * (1 - dawn * 0.85);
    ctx.fillStyle = `rgba(235,242,255,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Moon with phase shadow; the phase name lives in the ledger.
  const mx = 742, my = 92, mr = 40;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.1);
  halo.addColorStop(0, 'rgba(240,244,255,0.34)');
  halo.addColorStop(1, 'rgba(240,244,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
  ctx.fillStyle = '#f2ead2';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,178,148,0.55)';
  for (const [cx, cy, cr] of [[-14, -8, 8], [12, 14, 6], [18, -16, 5], [-4, 20, 4]]) {
    ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2); ctx.fill();
  }
  const phase = G.moonPhase; // 0 new .. 0.5 full .. 1 new
  const shadowX = mx + Math.cos(phase * Math.PI * 2) * mr * 1.15;
  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = spot.sky[0];
  ctx.globalAlpha = 0.88;
  ctx.beginPath(); ctx.arc(shadowX, my - 4, mr * 0.94, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  // Meteor weather: streaking falling stars.
  if (G.weather === 'meteor') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,244,200,0.9)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const p = ((G.t * 0.24 + i * 0.23) % 1);
      const sx = 120 + i * 160 - p * 190, sy = 30 + i * 26 + p * 150;
      ctx.globalAlpha = Math.sin(p * Math.PI);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 54, sy - 30); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawLandmark(ctx, G) {
  const spot = SPOTS[G.spot];
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,30,0.82)';
  const base = SURFACE_Y + 2;
  if (spot.landmark === 'volcano') {
    ctx.beginPath();
    ctx.moveTo(468, base); ctx.lineTo(618, 252); ctx.lineTo(660, 252); ctx.lineTo(836, base);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,60,0.85)';
    ctx.beginPath(); ctx.ellipse(639, 254, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,70,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(632, 258); ctx.quadraticCurveTo(612, 330, 626, 420); ctx.stroke();
    ctx.fillStyle = 'rgba(200,205,215,0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(640 + i * 16 + Math.sin(G.t * 0.6 + i) * 4, 228 - i * 22, 16 + i * 7, 9 + i * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spot.landmark === 'bell') {
    ctx.beginPath();
    ctx.moveTo(560, base); ctx.lineTo(560, 300); ctx.lineTo(596, 252); ctx.lineTo(632, 300); ctx.lineTo(632, base);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(584, 222, 24, 34);
    ctx.beginPath(); ctx.moveTo(578, 224); ctx.lineTo(596, 196); ctx.lineTo(614, 224); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.92)';
    ctx.beginPath(); ctx.arc(596, 332, 13, Math.PI, 0); ctx.lineTo(609, 368); ctx.lineTo(583, 368); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(10,16,30,0.82)';
    ctx.beginPath(); ctx.moveTo(470, base); ctx.quadraticCurveTo(596, 392, 730, base); ctx.closePath(); ctx.fill();
  } else if (spot.landmark === 'spires') {
    for (const [sx, sh, sw] of [[520, 150, 30], [580, 205, 38], [652, 168, 30], [716, 118, 24], [462, 96, 22]]) {
      ctx.beginPath();
      ctx.moveTo(sx - sw / 2, base); ctx.lineTo(sx, base - sh); ctx.lineTo(sx + sw / 2, base);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(127,242,221,0.28)';
      ctx.beginPath();
      ctx.moveTo(sx, base - sh); ctx.lineTo(sx + sw / 2, base); ctx.lineTo(sx + sw * 0.12, base);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(10,16,30,0.82)';
    }
  } else if (spot.landmark === 'chimneys') {
    for (const [sx, sh, sw] of [[540, 128, 34], [616, 172, 42], [700, 112, 30], [768, 80, 24]]) {
      ctx.fillRect(sx - sw / 2, base - sh, sw, sh);
      ctx.fillStyle = 'rgba(255,150,80,0.9)';
      ctx.beginPath(); ctx.ellipse(sx, base - sh, sw * 0.42, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(10,16,30,0.82)';
    }
    ctx.beginPath(); ctx.moveTo(430, base); ctx.quadraticCurveTo(640, 386, 860, base); ctx.closePath(); ctx.fill();
  } else { // reef arch
    ctx.beginPath();
    ctx.moveTo(452, base);
    ctx.quadraticCurveTo(640, 250, 842, base);
    ctx.lineTo(764, base);
    ctx.quadraticCurveTo(646, 338, 534, base);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(223,232,255,0.5)';
    for (let i = 0; i < 7; i++) {
      const ax = 520 + i * 42, ay = 356 - Math.sin((i / 6) * Math.PI) * 58;
      ctx.beginPath(); ctx.arc(ax, ay, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Far headland on the left behind the dock.
  ctx.fillStyle = 'rgba(10,16,30,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, base); ctx.quadraticCurveTo(120, 372, 300, base); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWater(ctx, G) {
  const spot = SPOTS[G.spot];
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, 720);
  g.addColorStop(0, spot.water[0]);
  g.addColorStop(0.35, spot.water[1]);
  g.addColorStop(1, '#050b18');
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, 720 - SURFACE_Y);
  // Depth strata bands.
  ctx.save();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.028 + i * 0.008})`;
    ctx.fillRect(0, SURFACE_Y + 52 + i * 62, SCENE_W, 26);
  }
  // Lantern light column under the boat and moon glitter path.
  const lg = ctx.createRadialGradient(196, SURFACE_Y, 8, 196, SURFACE_Y + 60, 300);
  lg.addColorStop(0, 'rgba(255,190,100,0.30)');
  lg.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, SURFACE_Y, 520, 286);
  ctx.strokeStyle = 'rgba(240,244,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const y = SURFACE_Y + 8 + i * 9;
    const w = 14 + i * 3.4 + Math.sin(G.t * 2 + i * 1.7) * 10;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.34 - i * 0.01;
    ctx.beginPath(); ctx.moveTo(742 - w / 2, y); ctx.lineTo(742 + w / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Surface sparkle line.
  ctx.strokeStyle = spot.accent;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= SCENE_W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + G.t * 2.4) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawSeabed(ctx, G) {
  const bed = seabeds[G.spot];
  ctx.save();
  ctx.fillStyle = 'rgba(6,12,24,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, 720); ctx.lineTo(0, 694);
  for (let x = 0; x <= SCENE_W; x += 60) ctx.lineTo(x, 690 + Math.sin(x * 0.02 + G.spot) * 9);
  ctx.lineTo(SCENE_W, 720); ctx.closePath(); ctx.fill();
  for (const r of bed.rocks) {
    ctx.beginPath(); ctx.ellipse(r.x, 706, r.w / 2, r.h / 2, 0, Math.PI, 0); ctx.fill();
  }
  // Coral fans in spot accent hues.
  for (const c of bed.coral) {
    ctx.strokeStyle = c.hue > 0.5 ? 'rgba(255,140,120,0.75)' : 'rgba(120,220,200,0.7)';
    ctx.lineWidth = 3;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.moveTo(c.x, 702);
      ctx.quadraticCurveTo(c.x + b * c.r * 0.5, 702 - c.r * 0.8, c.x + b * c.r * 0.85, 702 - c.r * 1.25);
      ctx.stroke();
    }
  }
  // Kelp ribbons swaying with the current.
  ctx.strokeStyle = 'rgba(52,160,110,0.8)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const k of bed.kelp) {
    const sway = Math.sin(G.t * 0.9 + k.sway) * 13;
    ctx.beginPath();
    ctx.moveTo(k.x, 706);
    ctx.quadraticCurveTo(k.x + sway * 0.4, 706 - k.h * 0.55, k.x + sway, 706 - k.h);
    ctx.stroke();
    ctx.fillStyle = 'rgba(80,200,140,0.75)';
    ctx.beginPath(); ctx.ellipse(k.x + sway, 706 - k.h, 6, 11, sway * 0.02, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawAmbient(ctx, G) {
  const sorted = [...G.ambient].sort((a, b) => a.depth - b.depth);
  for (const f of sorted) {
    const y = f.y + Math.sin(f.phase * 0.7) * 7;
    drawFish(ctx, SPECIES[f.sp], f.x, y, f.len, {
      dir: f.dir, wag: Math.sin(f.phase * 2.4) * 0.55, bend: Math.sin(f.phase) * 0.16,
      alpha: 0.5 + f.depth * 0.5, glow: false,
    });
  }
  // Rising bubbles from the reef.
  ctx.save();
  ctx.strokeStyle = 'rgba(210,238,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const bx = (i * 173 + G.spot * 61) % SCENE_W;
    const by = 700 - ((G.t * (16 + (i % 5) * 5) + i * 47) % 240);
    ctx.beginPath(); ctx.arc(bx + Math.sin(G.t * 2 + i) * 4, by, 1.6 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// Dock, lantern boat and the fisher. The rod bends with G.rodBend and
// the lantern throws the warm pool of light the game is named for.
export function drawBoat(ctx, G) {
  const bob = Math.sin(G.t * 1.4) * 3;
  ctx.save();
  // Dock planks and posts on the far left.
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(0, 448, 128, 12);
  ctx.fillStyle = '#3d2d1e';
  for (let i = 0; i < 5; i++) ctx.fillRect(4 + i * 26, 448, 20, 12);
  ctx.fillStyle = '#241a12';
  ctx.fillRect(16, 460, 10, 66); ctx.fillRect(96, 460, 10, 66);
  // Crates and a coiled rope on the dock: the day's worth, waiting.
  ctx.fillStyle = '#54402a'; ctx.fillRect(8, 416, 34, 32);
  ctx.fillStyle = '#66502f'; ctx.fillRect(44, 424, 28, 24);
  ctx.strokeStyle = '#8a6d42'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(112, 442, 13, 5, 0, 0, Math.PI * 2); ctx.stroke();

  // Boat hull with lantern mast.
  const hullY = 452 + bob;
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.moveTo(108, hullY - 26);
  ctx.quadraticCurveTo(196, hullY + 30, 292, hullY - 30);
  ctx.lineTo(276, hullY - 44);
  ctx.lineTo(124, hullY - 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d4a2c';
  ctx.fillRect(122, hullY - 46, 156, 8);
  ctx.strokeStyle = 'rgba(255,190,110,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(116, hullY - 22); ctx.quadraticCurveTo(196, hullY + 22, 286, hullY - 26); ctx.stroke();
  // Mast + hanging lantern.
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(132, hullY - 44); ctx.lineTo(132, hullY - 150); ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(132, hullY - 150); ctx.lineTo(168, hullY - 138); ctx.stroke();
  const lx = 168, ly = hullY - 118 + Math.sin(G.t * 1.9) * 2.5;
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120);
  glow.addColorStop(0, 'rgba(255,205,110,0.65)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 122, ly - 122, 244, 244);
  ctx.strokeStyle = '#1c130c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(168, hullY - 138); ctx.lineTo(lx, ly - 14); ctx.stroke();
  ctx.fillStyle = '#ffca6d';
  ctx.beginPath(); ctx.ellipse(lx, ly, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(lx, ly, 5.5, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4a1c'; ctx.lineWidth = 2;
  ctx.strokeRect(lx - 11, ly - 15, 22, 30);

  // Fisher silhouette: coat, hat, arms to the rod grip.
  const fx = 196, fy = hullY - 46;
  ctx.fillStyle = '#141c2c';
  ctx.beginPath(); // coat
  ctx.moveTo(fx - 17, fy); ctx.quadraticCurveTo(fx - 20, fy - 62, fx - 6, fy - 84);
  ctx.lineTo(fx + 13, fy - 84); ctx.quadraticCurveTo(fx + 22, fy - 50, fx + 18, fy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b98a'; // face in lantern light
  ctx.beginPath(); ctx.arc(fx + 3, fy - 96, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24304a'; // wide harbour hat
  ctx.beginPath(); ctx.ellipse(fx + 3, fy - 104, 24, 6.5, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(fx + 2, fy - 110, 13, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c9573f'; // scarf
  ctx.fillRect(fx - 8, fy - 86, 24, 8);
  // Arms reaching to the grip; the grip point is HAND_POS.
  ctx.strokeStyle = '#141c2c'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 72); ctx.lineTo(HAND_POS.x + 14, HAND_POS.y + bob * 0.4 + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 2, fy - 66); ctx.lineTo(HAND_POS.x - 8, HAND_POS.y + bob * 0.4 + 20); ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(HAND_POS.x + 12, HAND_POS.y + bob * 0.4 + 12, 6, 0, Math.PI * 2); ctx.fill();

  // Rod: a quadratic spine from butt through grip to the bent tip.
  const tip = rodTip(G.rodBend);
  const butt = { x: HAND_POS.x - 34, y: HAND_POS.y + 30 + bob * 0.4 };
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(butt.x, butt.y);
  ctx.quadraticCurveTo(HAND_POS.x + 66, HAND_POS.y - 52 + G.rodBend * 30, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#c98d4d'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(HAND_POS.x + 30, HAND_POS.y - 26);
  ctx.quadraticCurveTo(HAND_POS.x + 80, HAND_POS.y - 58 + G.rodBend * 34, tip.x, tip.y);
  ctx.stroke();
  // Reel drum under the grip.
  ctx.fillStyle = '#2c3648';
  ctx.beginPath(); ctx.arc(HAND_POS.x + 16, HAND_POS.y + 26 + bob * 0.4, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9fb4cc'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(HAND_POS.x + 16, HAND_POS.y + 26 + bob * 0.4, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  return tip;
}

// The fishing line itself: thick, bright, impossible to miss. Taut lines
// run straight and hum; slack lines sag toward the water.
export function drawLine(ctx, from, to, taut = 0.5) {
  ctx.save();
  ctx.strokeStyle = 'rgba(10,18,30,0.55)';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  const sag = (1 - taut) * 90;
  const midX = (from.x + to.x) / 2, midY = (from.y + to.y) / 2 + sag;
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.quadraticCurveTo(midX, midY, to.x, to.y); ctx.stroke();
  ctx.strokeStyle = taut > 0.75 ? '#ffe9a8' : '#f4f8ff';
  ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.quadraticCurveTo(midX, midY, to.x, to.y); ctx.stroke();
  ctx.restore();
}

export function drawWeather(ctx, G) {
  ctx.save();
  if (G.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.5)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const rx = ((i * 97 + G.t * 260) % (SCENE_W + 80)) - 40;
      const ry = (i * 61 + G.t * 620) % 720;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22); ctx.stroke();
    }
    // Rain rings on the surface.
    ctx.strokeStyle = 'rgba(210,238,255,0.4)';
    for (let i = 0; i < 16; i++) {
      const rx = (i * 131 + 40) % SCENE_W;
      const p = ((G.t * 1.4 + i * 0.31) % 1);
      ctx.beginPath(); ctx.ellipse(rx, SURFACE_Y + 6 + (i % 4) * 9, 4 + p * 15, 1.4 + p * 4, 0, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (G.weather === 'mist') {
    for (let i = 0; i < 7; i++) {
      const my = 300 + i * 34;
      const off = Math.sin(G.t * 0.24 + i * 1.4) * 60;
      const g = ctx.createLinearGradient(0, my - 26, 0, my + 26);
      g.addColorStop(0, 'rgba(220,232,242,0)');
      g.addColorStop(0.5, 'rgba(220,232,242,0.20)');
      g.addColorStop(1, 'rgba(220,232,242,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-80 + off, my - 26, SCENE_W + 160, 52);
    }
  }
  ctx.restore();
}

// Full scene pass; main.js draws line, bobber, hero fish and HUD on top.
export function drawScene(ctx, G) {
  drawSky(ctx, G);
  drawLandmark(ctx, G);
  drawWater(ctx, G);
  drawAmbient(ctx, G);
  drawSeabed(ctx, G);
  const tip = drawBoat(ctx, G);
  drawWeather(ctx, G);
  return tip;
}
