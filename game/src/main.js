// LANTERN TIDE — main loop and game systems.
// A night runs 19:00 → 05:00 across five islands: charge a cast, hook
// on the splash, fight the tension bar, count every catch in the
// ledger, then sell the basket at the Dawn Auction and buy upgrades.
// Canvas 1280x720, fully offline, procedural art and WebAudio only.

import { SPOTS, SPECIES, RARITIES, UPGRADES, QUEST_POOL, WEATHERS, upgradePrice, makeRng, fmt$, fmtClock } from './data.js';
import { drawFish, drawSplash, drawRipples } from './fish.js';
import { drawScene, drawLine, rodTip, makeAmbient, stepAmbient, SURFACE_Y } from './world.js';
import { drawPanel, drawPowerMeter, drawTensionBar, drawCatchCard, drawAuction, drawReport, drawBanner, drawHelp, text } from './ui.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;
const statusEl = document.getElementById('status');
const rng = makeRng((Date.now() % 100000) + 77);
const MOONS = ['New', 'Crescent', 'Half', 'Gibbous', 'Full', 'Gibbous', 'Half', 'Crescent'];

// ---------------------------------------------------------------- state
const G = {
  t: 0, state: 'idle', staged: 0, paused: false, showHelp: false, muted: false,
  spot: 2, weather: 'clear', weatherTimer: 0,
  clockMins: 19 * 60, nightElapsed: 0, night: 1,
  moonPhase: 0.46, moonName: 'Full',
  coins: 240, basket: [], basketKg: 0, basketValue: 0,
  totalCatches: 0, log: [], discovered: new Set(), records: {},
  upgrades: { rod: 0, line: 0, reel: 0, lantern: 0, bait: 0, hull: 0 },
  quests: [], spotsFished: new Set([2]),
  nightStats: { catches: 0, kg: 0, value: 0, rarePlus: 0, epicPlus: 0, legendary: 0 },
  ambient: [], rodBend: 0.12, power: 0, powerDir: 1, holding: false,
  bobber: { x: 640, y: SURFACE_Y, active: false },
  castAnim: null, biteTimer: 0, biteWindow: 0, fight: null,
  lastCatch: null, auctionLots: [], report: null, surfaceFish: null,
  banner: null, toast: null, buttons: [],
};
G.ambient = makeAmbient(G.spot, rng);
drawQuests();

function drawQuests() {
  const pool = [...QUEST_POOL];
  G.quests = [];
  for (let i = 0; i < 3; i++) {
    const q = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    G.quests.push({ ...q, progress: 0, paid: false });
  }
  // Always offer the legendary quest on the first night: it teaches the goal.
  if (G.night === 1) G.quests[2] = { ...QUEST_POOL[2], progress: 0, paid: false };
}

function announce(msg) { if (statusEl) statusEl.textContent = msg; }
function banner(msg, secs = 2.6) { G.banner = { msg, until: G.t + secs }; }
function toast(msg, secs = 3.2) { G.toast = { msg, until: G.t + secs }; }

// ---------------------------------------------------------------- audio
let audioCtx = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.05, slide = 0) {
  if (G.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audioCtx.currentTime + dur);
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* audio is decoration; never break the game for it */ }
}
const sfx = {
  cast: () => beep(520, 0.22, 'sine', 0.04, 380),
  splash: () => beep(240, 0.18, 'triangle', 0.05, -140),
  bite: () => { beep(880, 0.1, 'square', 0.035); setTimeout(() => beep(1174, 0.12, 'square', 0.035), 90); },
  hook: () => beep(660, 0.14, 'triangle', 0.06, 220),
  snap: () => beep(160, 0.3, 'sawtooth', 0.05, -90),
  catch: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.055), i * 95)),
  coin: () => { beep(1318, 0.09, 'square', 0.03); setTimeout(() => beep(1760, 0.14, 'square', 0.03), 70); },
  quest: () => [784, 988, 1318].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'sine', 0.05), i * 85)),
};

// ------------------------------------------------------------- economy
function syncBasket() {
  G.basketKg = G.basket.reduce((s, e) => s + e.kg, 0);
  G.basketValue = G.basket.reduce((s, e) => s + e.value, 0);
}
function basketCapacity() { return 12 + G.upgrades.hull * 4; }

function refreshQuests() {
  const m = {
    rarePlus: G.nightStats.rarePlus, kg: G.nightStats.kg, legendary: G.nightStats.legendary,
    catches: G.nightStats.catches, spotsFished: G.spotsFished.size, epicPlus: G.nightStats.epicPlus,
  };
  for (const q of G.quests) {
    q.progress = m[q.metric] ?? q.progress;
    if (!q.paid && q.progress >= q.target) {
      q.paid = true;
      G.coins += q.reward;
      toast(`✓ Quest complete: ${q.text}  +${q.reward} coins`);
      sfx.quest();
    }
  }
}

function sellBasket(atAuction) {
  if (G.basket.length === 0 && !atAuction) { toast('Basket is empty — catch something first.'); return; }
  G.auctionLots = [...G.basket];
  const total = G.basketValue;
  G.coins += total;
  G.basket = [];
  syncBasket();
  if (total > 0) { sfx.coin(); announce(`Sold the basket for ${fmt$(total)}.`); }
  if (atAuction) G.state = 'auction';
  else toast(`Sold basket for ${fmt$(total)} — purse now ${G.coins.toLocaleString('en-US')} coins`);
}

function buyUpgrade(id) {
  const u = UPGRADES.find((x) => x.id === id);
  const price = upgradePrice(u, G.upgrades[id]);
  if (G.coins < price) { toast(`${u.name} costs ${price} coins — purse holds ${G.coins}.`); return; }
  G.coins -= price;
  G.upgrades[id]++;
  sfx.coin();
  toast(`${u.icon} ${u.name} → Lv ${G.upgrades[id]} (${u.effect})`);
}

function sailTo(i) {
  if (i === G.spot) return;
  G.spot = i;
  G.spotsFished.add(i);
  G.ambient = makeAmbient(i, rng);
  G.state = 'idle';
  G.bobber.active = false;
  G.fight = null;
  G.surfaceFish = null;
  banner(`⛵ ${SPOTS[i].name} — ${SPOTS[i].blurb}`);
  announce(`Sailed to ${SPOTS[i].name}.`);
  refreshQuests();
}

// -------------------------------------------------------------- fishing
function pickSpecies() {
  const pool = SPECIES.map((s, i) => i).filter((i) => SPECIES[i].spots.includes(G.spot));
  const baitBoost = 1 + G.upgrades.bait * 0.35 + (G.weather === 'meteor' ? 0.5 : 0);
  const weights = RARITIES.map((r, ri) => r.weight * (ri >= 2 ? baitBoost : 1));
  let roll = rng() * weights.reduce((a, b) => a + b, 0);
  let rarity = 0;
  while (roll > weights[rarity]) { roll -= weights[rarity]; rarity++; }
  let candidates = pool.filter((i) => SPECIES[i].rarity === rarity);
  while (candidates.length === 0 && rarity > 0) { rarity--; candidates = pool.filter((i) => SPECIES[i].rarity === rarity); }
  return candidates[Math.floor(rng() * candidates.length)];
}

function rollFish(spIdx) {
  const sp = SPECIES[spIdx];
  const t = Math.pow(rng(), 1.35); // big fish are rarer within the range
  const kg = sp.kg[0] + t * (sp.kg[1] - sp.kg[0]);
  const cm = Math.round(20 + Math.sqrt(kg) * 34 + rng() * 6);
  const value = Math.max(2, Math.round(sp.price * (0.55 + t * 1.15) * (1 + G.upgrades.hull * 0.04)));
  return { sp: spIdx, kg, cm, value };
}

function startCharge() {
  if (G.basket.length >= basketCapacity()) {
    toast(`Icebox full (${basketCapacity()} fish) — sell the basket or buy Icebox Hull.`);
    return;
  }
  G.state = 'charging';
  G.power = 0;
  G.powerDir = 1;
}

function releaseCast() {
  const reach = 370 + G.power * (430 + G.upgrades.rod * 22);
  const tip = rodTip(0.3);
  G.castAnim = { t: 0, dur: 0.72, fromX: tip.x, fromY: tip.y, toX: Math.min(828, reach), toY: SURFACE_Y };
  G.state = 'casting';
  G.bobber.active = false;
  sfx.cast();
}

function scheduleBite() {
  const w = WEATHERS.find((x) => x.id === G.weather);
  const lantern = 1 + G.upgrades.lantern * 0.16 + (G.clockMins < 300 ? 0.15 : 0);
  const rate = SPOTS[G.spot].biteRate * w.bite * lantern;
  G.biteTimer = (2.2 + rng() * 4.2) / rate;
}

function hookFish() {
  const f = rollFish(pickSpecies());
  const sp = SPECIES[f.sp];
  G.fight = {
    ...f, tension: 0.42, stamina: 1, running: false, runTimer: 1.4 + rng(),
    distance: Math.max(9, (G.bobber.x - 300) / 13),
    x: G.bobber.x, y: SURFACE_Y + 26, len: 62 + Math.sqrt(f.kg) * 26,
    dir: -1, angle: 0.4, breach: 0, phase: rng() * 6.28,
  };
  G.state = 'fight';
  G.bobber.active = false;
  sfx.hook();
  banner(`Hooked: ${sp.name} (${RARITIES[sp.rarity].name}) — hold to reel!`);
  announce(`Hooked a ${sp.name}.`);
}

function landFish() {
  const f = G.fight;
  const sp = SPECIES[f.sp];
  G.totalCatches++;
  const record = f.kg > (G.records[f.sp] || 0);
  if (record) G.records[f.sp] = f.kg;
  G.discovered.add(f.sp);
  const entry = {
    n: G.totalCatches, sp: f.sp, name: sp.name, rarity: sp.rarity,
    kg: f.kg, cm: f.cm, value: f.value, time: fmtClock(G.clockMins),
  };
  G.basket.push(entry);
  syncBasket();
  G.log.unshift(entry);
  G.log = G.log.slice(0, 8);
  G.nightStats.catches++;
  G.nightStats.kg += f.kg;
  G.nightStats.value += f.value;
  if (sp.rarity >= 2) G.nightStats.rarePlus++;
  if (sp.rarity >= 3) G.nightStats.epicPlus++;
  if (sp.rarity >= 4) G.nightStats.legendary++;
  G.lastCatch = { ...entry, record };
  G.fight = null;
  G.state = 'caught';
  sfx.catch();
  announce(`Catch ${entry.n} counted: ${sp.name}, ${f.kg.toFixed(1)} kilograms, worth ${fmt$(f.value)}.`);
  refreshQuests();
}

function loseFish(reason) {
  const name = G.fight ? SPECIES[G.fight.sp].name : 'fish';
  G.fight = null;
  G.state = 'idle';
  G.bobber.active = false;
  sfx.snap();
  toast(reason === 'snap'
    ? `✂ The line snapped — the ${name} is gone. Release when it runs!`
    : `The ${name} shook the hook. Cast again.`);
}

// ------------------------------------------------------------ night flow
function endNight() {
  const unsold = G.basketValue;
  const best = [...G.basket].sort((a, b) => b.value - a.value)[0];
  const score = G.nightStats.value + G.nightStats.catches * 18 + G.nightStats.legendary * 300;
  const grade = score >= 1600 ? 'S' : score >= 1000 ? 'A' : score >= 550 ? 'B' : 'C';
  G.report = {
    night: G.night, catches: G.nightStats.catches, kg: G.nightStats.kg,
    value: G.nightStats.value, grade,
    gradeColor: { S: '#ffd76d', A: '#7fe0a8', B: '#57b6ff', C: '#cfe0f4' }[grade],
    bestName: best ? best.name : '—', bestValue: best ? best.value : 0,
  };
  if (unsold > 0) { G.coins += unsold; G.basket = []; syncBasket(); }
  G.state = 'report';
  sfx.catch();
}

function newNight() {
  G.night++;
  G.nightElapsed = 0;
  G.clockMins = 19 * 60;
  G.nightStats = { catches: 0, kg: 0, value: 0, rarePlus: 0, epicPlus: 0, legendary: 0 };
  G.spotsFished = new Set([G.spot]);
  G.log = [];
  G.moonPhase = (G.moonPhase + 0.13) % 1;
  G.moonName = MOONS[Math.floor(G.moonPhase * 8) % 8];
  G.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)].id;
  drawQuests();
  G.state = 'idle';
  G.bobber.active = false;
  banner(`☾ Night ${G.night} — ${G.moonName} moon over ${SPOTS[G.spot].name}`);
}

// ---------------------------------------------------------------- update
function update(dt) {
  G.t += dt;
  stepAmbient(G, dt);
  if (G.staged || G.paused) return; // staged frames hold their pose

  // Clock: a full night (19:00→05:00) plays in about five minutes.
  if (G.state !== 'report') {
    G.nightElapsed += dt / 0.5;
    G.clockMins = (19 * 60 + G.nightElapsed) % 1440;
    if (G.nightElapsed >= 600) { endNight(); return; }
  }
  G.weatherTimer -= dt;
  if (G.weatherTimer <= 0) {
    G.weatherTimer = 42 + rng() * 40;
    const next = WEATHERS[Math.floor(rng() * WEATHERS.length)];
    if (next.id !== G.weather) {
      G.weather = next.id;
      toast(`Weather turns: ${next.name} — ${next.note} (bite ×${next.bite})`);
    }
  }

  const bendTarget = G.state === 'fight' ? 0.45 + G.fight.tension * 0.55
    : G.state === 'charging' ? 0.3 + G.power * 0.35
    : G.state === 'bite' ? 0.6 : 0.12;
  G.rodBend += (bendTarget - G.rodBend) * Math.min(1, dt * 7);

  if (G.state === 'charging') {
    G.power += G.powerDir * dt * 1.15;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.state === 'casting' && G.castAnim) {
    const a = G.castAnim;
    a.t += dt;
    const p = Math.min(1, a.t / a.dur);
    G.bobber.x = a.fromX + (a.toX - a.fromX) * p;
    G.bobber.y = a.fromY + (a.toY - a.fromY) * p - Math.sin(p * Math.PI) * 150;
    G.bobber.active = true;
    if (p >= 1) {
      G.state = 'waiting';
      G.bobber.y = SURFACE_Y;
      sfx.splash();
      scheduleBite();
    }
  } else if (G.state === 'waiting') {
    G.biteTimer -= dt;
    if (G.biteTimer <= 0) {
      G.state = 'bite';
      G.biteWindow = 0.85 + G.upgrades.rod * 0.12;
      sfx.bite();
    }
  } else if (G.state === 'bite') {
    G.biteWindow -= dt;
    if (G.biteWindow <= 0) {
      G.state = 'waiting';
      toast('Too slow — it stole the bait. Still fishing…');
      scheduleBite();
    }
  } else if (G.state === 'fight' && G.fight) {
    const f = G.fight;
    const sp = SPECIES[f.sp];
    f.phase += dt;
    f.runTimer -= dt;
    if (f.runTimer <= 0) {
      f.running = !f.running;
      f.runTimer = f.running ? 0.9 + rng() * 0.9 + sp.rarity * 0.22 : 1.3 + rng() * 1.4;
    }
    const lineStrength = 1 + G.upgrades.line * 0.14;
    if (G.holding) {
      f.tension += dt * (f.running ? 0.62 : 0.3) / lineStrength;
      const inSafe = f.tension > 0.28 && f.tension < 0.84;
      if (inSafe) {
        f.stamina -= dt * (0.085 + G.upgrades.reel * 0.02) * (1.25 - sp.rarity * 0.13);
        f.distance -= dt * (2.6 + G.upgrades.reel * 0.7);
      } else if (f.tension <= 0.28) {
        f.distance -= dt * 1.1;
      }
    } else {
      f.tension -= dt * 0.42;
      if (f.running) f.distance += dt * 2.2;
    }
    f.tension = Math.max(0, f.tension);
    if (f.tension >= 1) { loseFish('snap'); return; }
    if (f.stamina <= 0 || f.distance <= 1.5) { landFish(); return; }
    // Fish position: breaches in arcs, dives between them.
    const targetX = 345 + Math.max(0, f.distance) * 12.5;
    f.x += (Math.min(800, targetX) - f.x) * Math.min(1, dt * 2.4);
    const cycle = (f.phase % 2.6) / 2.6;
    f.breach = cycle < 0.42 ? Math.sin((cycle / 0.42) * Math.PI) : 0;
    f.y = SURFACE_Y + 30 - f.breach * (86 + sp.rarity * 16);
    f.angle = 0.15 + f.breach * 0.5 * (f.running ? 1.15 : 0.8);
  }
}

// ---------------------------------------------------------------- render
function drawBobber(ctx, x, y, exclaim) {
  drawRipples(ctx, x, SURFACE_Y + 4, G.t, 44);
  ctx.save();
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5484d';
  ctx.beginPath(); ctx.arc(x, y, 9, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(10,18,30,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd76d';
  ctx.beginPath(); ctx.arc(x, y - 12, 3.4, 0, Math.PI * 2); ctx.fill();
  if (exclaim) {
    const bounce = Math.abs(Math.sin(G.t * 9)) * 10;
    ctx.fillStyle = '#ffd76d';
    ctx.strokeStyle = '#0a1420'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 26, y - 52 - bounce, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, '!', x + 26, y - 44 - bounce, 26, '#0a1420', 900, 'center');
  }
  ctx.restore();
}

function fishMouth(f) {
  const sp = SPECIES[f.sp];
  const half = (f.len * sp.shape.len) / 2;
  return {
    x: f.x + f.dir * half * Math.cos(f.angle),
    y: f.y + f.dir * half * Math.sin(f.angle),
  };
}

function drawSceneOverlays(tip) {
  const spot = SPOTS[G.spot];
  // Spot name plate, top-left of the stage.
  ctx.save();
  ctx.fillStyle = 'rgba(8,16,30,0.72)';
  ctx.beginPath(); ctx.roundRect(18, 18, 252, 56, 12); ctx.fill();
  ctx.strokeStyle = spot.accent + '88'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, `⚓ ${spot.name}`, 34, 44, 19, '#ffffff', 900);
  text(ctx, `${fmtClock(G.clockMins)} · ${WEATHERS.find((w) => w.id === G.weather).name} · ${spot.depth}`, 34, 66, 14, '#cfe0f4', 700);
  ctx.restore();

  if (G.state === 'charging' && !G.staged) {
    // Dotted cast preview arc to the landing ring.
    const targetX = Math.min(828, 370 + G.power * (430 + G.upgrades.rod * 22));
    ctx.save();
    ctx.fillStyle = 'rgba(255,233,168,0.85)';
    for (let i = 1; i < 14; i++) {
      const p = i / 14;
      const px = tip.x + (targetX - tip.x) * p;
      const py = tip.y + (SURFACE_Y - tip.y) * p - Math.sin(p * Math.PI) * 150;
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(targetX, SURFACE_Y + 4, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  if (G.bobber.active && ['casting', 'waiting', 'bite', 'charging', 'auction'].includes(G.state)) {
    const bobY = G.state === 'casting' ? G.bobber.y : SURFACE_Y + Math.sin(G.t * 2.6) * 3;
    drawLine(ctx, tip, { x: G.bobber.x, y: bobY }, G.state === 'bite' ? 0.85 : 0.35);
    drawBobber(ctx, G.bobber.x, bobY, G.state === 'bite');
  }

  if (G.surfaceFish) {
    const f = G.surfaceFish;
    if (f.splash) drawSplash(ctx, f.x + 18, SURFACE_Y + 2, 58, G.t);
    if (!f.noLine) drawLine(ctx, tip, { x: f.x - f.len * 0.42, y: f.y - 14 }, 0.8);
    drawFish(ctx, SPECIES[f.sp], f.x, f.y, f.len, {
      dir: f.dir, angle: f.angle, wag: Math.sin(G.t * 6) * 0.6, bend: 0.3,
    });
  }

  if (G.state === 'fight' && G.fight) {
    const f = G.fight;
    const sp = SPECIES[f.sp];
    if (f.breach > 0.12 || G.staged) drawSplash(ctx, f.x + 26, SURFACE_Y + 2, 44 + sp.rarity * 14, G.t);
    const mouth = fishMouth(f);
    drawLine(ctx, tip, mouth, 0.55 + f.tension * 0.45);
    drawFish(ctx, sp, f.x, f.y, f.len, {
      dir: f.dir, angle: f.angle, wag: Math.sin(G.t * 7 + f.phase) * 0.65, bend: 0.32,
    });
    // Hook glint at the mouth.
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(mouth.x, mouth.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (G.state === 'charging' || (G.staged === 4)) drawPowerMeter(ctx, G);
  if (G.state === 'fight' && G.fight) drawTensionBar(ctx, G);

  // Context hint along the bottom of the stage.
  const hints = {
    idle: 'HOLD Space / mouse to charge your cast — release to throw into the lantern light',
    charging: 'Release to cast — land in the ring, deeper water hides rarer fish',
    casting: '…the glow bait arcs over the reef…',
    waiting: 'Watch the bobber — tap Space / click the instant the "!" splashes',
    bite: 'NOW! Tap Space / click to set the hook!',
    fight: G.fight && G.fight.running ? 'IT RUNS — release, or the line snaps in the red!' : 'HOLD to reel through the green safe zone',
    caught: 'Counted in the ledger — Space / click to cast again',
    auction: 'The harbour bids at dawn — A / Space to return to the water',
    report: 'Space to sail into the next night',
  };
  if (hints[G.state] && !G.staged) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,16,30,0.78)';
    ctx.beginPath(); ctx.roundRect(96, 668, 668, 38, 10); ctx.fill();
    text(ctx, hints[G.state], 430, 692, 16, '#eaf3ff', 750, 'center');
    ctx.restore();
  }
  if (G.staged) {
    const captions = {
      1: 'FIGHT — Aurora Leviathan on a taut line · 14 counted · basket $1,284',
      2: 'CATCH #15 COUNTED — Epic Cinderjaw Grouper at first light',
      3: 'DAWN AUCTION — fourteen lots, $1,412, logbook 13/18',
      4: 'CINDER ATOLL RAIN — cast at 92%, Rare snapper leaping',
    };
    ctx.save();
    ctx.fillStyle = 'rgba(8,16,30,0.82)';
    ctx.beginPath(); ctx.roundRect(120, 668, 620, 38, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,109,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, captions[G.staged], 430, 692, 15.5, '#ffe9a8', 800, 'center');
    ctx.restore();
  }
}

function render() {
  G.buttons = [];
  const tip = drawScene(ctx, G);
  drawSceneOverlays(tip);
  drawPanel(ctx, G);
  if (G.state === 'caught') drawCatchCard(ctx, G);
  if (G.state === 'auction') drawAuction(ctx, G);
  if (G.state === 'report') drawReport(ctx, G);
  drawBanner(ctx, G);
  drawHelp(ctx, G);
}

// ----------------------------------------------------------------- input
function pressDown() {
  if (G.staged || G.paused) return;
  G.holding = true;
  if (G.state === 'idle') startCharge();
  else if (G.state === 'bite') hookFish();
  else if (G.state === 'caught') { G.state = 'idle'; }
  else if (G.state === 'auction') { G.state = 'idle'; G.surfaceFish = null; }
  else if (G.state === 'report') newNight();
}
function pressUp() {
  G.holding = false;
  if (G.staged || G.paused) return;
  if (G.state === 'charging') releaseCast();
}

function handleAction(action) {
  if (action.startsWith('spot:')) sailTo(Number(action.slice(5)));
  else if (action.startsWith('buy:')) buyUpgrade(action.slice(4));
  else if (action === 'sell') sellBasket(false);
  else if (action === 'auction') {
    if (G.state === 'auction') { G.state = 'idle'; G.surfaceFish = null; }
    else sellBasket(true);
  }
}

function toGameCoords(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (1280 / r.width), y: (e.clientY - r.top) * (720 / r.height) };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = toGameCoords(e);
  const btn = G.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn && !G.staged) { handleAction(btn.action); return; }
  if (p.x < 860) pressDown();
});
canvas.addEventListener('pointerup', pressUp);
canvas.addEventListener('pointerleave', pressUp);

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); pressDown(); }
  else if (k >= '1' && k <= '5') sailTo(Number(k) - 1);
  else if (k === 'a') handleAction('auction');
  else if (k === 's') sellBasket(false);
  else if (k === 'p') { G.paused = !G.paused; }
  else if (k === 'm') { G.muted = !G.muted; toast(G.muted ? 'Sound muted' : 'Sound on'); }
  else if (k === 'h') { G.showHelp = !G.showHelp; }
  else if (k === 'r') { G.basket = []; syncBasket(); G.state = 'idle'; newNight(); G.night--; banner('☾ A fresh night begins at 19:00'); }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') pressUp();
});

// ------------------------------------------------------------------ boot
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  applyShot(G, shot);
  G.ambient = makeAmbient(G.spot, makeRng(500 + shot));
  syncBasket();
  if (shot === 3) { G.basketKg = 0; G.basketValue = 0; }
} else {
  banner('☾ LANTERN TIDE — hold Space to cast into the lantern light', 4);
}
announce('Lantern Tide. Hold space to charge a cast, release to throw.');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
