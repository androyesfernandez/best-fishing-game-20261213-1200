// Deterministic screenshot staging (?shot=1..4). Each scene freezes a
// rich, mid-night state — full ledger, counted catches, priced basket —
// at a different island, hour and mechanic, so the four frames together
// prove water, line, fish, counting and value. Normal play never calls
// this; it only seeds the same state object the game itself maintains.

import { SPECIES, QUEST_POOL } from './data.js';

function entry(n, sp, kg, value, time) {
  return {
    n, sp, name: SPECIES[sp].name, rarity: SPECIES[sp].rarity,
    kg, cm: Math.round(28 + kg * 6.4), value, time,
  };
}

function quests(progress) {
  return QUEST_POOL.slice(0, 3).map((q, i) => ({ ...q, progress: progress[i], paid: progress[i] >= q.target }));
}

// Fourteen counted fish worth exactly $1,284 at 86.4 kg: the hero frame.
function heroBasket() {
  const rows = [
    [12, 21.4, 386, '19:42'], [8, 14.8, 244, '20:17'], [10, 11.2, 176, '20:51'],
    [6, 8.6, 128, '21:23'], [11, 6.9, 92, '21:58'], [4, 5.4, 68, '22:14'],
    [7, 4.1, 54, '22:37'], [5, 3.3, 41, '22:59'], [9, 2.7, 33, '23:08'],
    [2, 2.1, 24, '23:19'], [1, 1.8, 16, '23:26'], [3, 1.4, 10, '23:33'],
    [0, 1.2, 7, '23:39'], [6, 1.5, 5, '23:44'],
  ];
  return rows.map(([sp, kg, v, t], i) => entry(i + 1, sp, kg, v, t));
}

function seedCommon(G, basket) {
  G.basket = basket;
  G.basketKg = basket.reduce((s, e) => s + e.kg, 0);
  G.basketValue = basket.reduce((s, e) => s + e.value, 0);
  G.totalCatches = basket.length;
  G.log = [...basket].reverse().slice(0, 5);
  G.records = {};
  for (const e of basket) G.records[e.sp] = Math.max(G.records[e.sp] || 0, e.kg);
  G.upgrades = { rod: 2, line: 3, reel: 1, lantern: 2, bait: 1, hull: 1 };
  G.night = 3;
  G.moonPhase = 0.46;
  G.moonName = 'Full';
  G.spotsFished = new Set([0, 1, 2]);
  G.nightStats = { catches: basket.length, kg: G.basketKg, value: G.basketValue, rarePlus: 4, epicPlus: 1, legendary: 0 };
}

export function applyShot(G, n) {
  G.staged = n;
  if (n === 1) {
    // COVER: Moonmilk Reef, 23:47 — an Aurora Leviathan breaches on a
    // taut line while the ledger shows 14 counted fish worth $1,284.
    seedCommon(G, heroBasket());
    G.spot = 2; G.weather = 'clear'; G.clockMins = 23 * 60 + 47;
    G.coins = 2431;
    G.discovered = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12]);
    G.quests = quests([2, 86.4, 0]);
    G.state = 'fight';
    G.rodBend = 0.95;
    G.fight = {
      sp: 17, kg: 38.6, cm: 264, value: 1480, tension: 0.71, stamina: 0.38,
      distance: 18, running: false, x: 578, y: 358, len: 172, dir: -1, angle: 0.55,
      breach: 1, phase: 1.2,
    };
    G.surfaceFish = null;
    G.bobber.active = false;
  } else if (n === 2) {
    // Ember Shoal at first light: catch #15 counted, an Epic grouper
    // on the card, harbour shop open in the ledger.
    const basket = heroBasket();
    basket.push(entry(15, 14, 17.8, 612, '04:52'));
    seedCommon(G, basket);
    G.spot = 0; G.weather = 'clear'; G.clockMins = 4 * 60 + 52;
    G.coins = 2431;
    G.discovered = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14]);
    G.quests = quests([3, 104.2, 0]);
    G.state = 'caught';
    G.rodBend = 0.25;
    G.lastCatch = { ...basket[14], record: true };
    G.records[14] = 17.8;
    G.bobber.active = false;
    G.surfaceFish = null;
  } else if (n === 3) {
    // Glasswater Cay dawn: the auctioneer sells fourteen lots for
    // $1,412 while a small fish still hangs on the line behind.
    const rows = [
      [13, 19.6, 512, '21:05'], [12, 15.2, 268, '21:44'], [8, 12.4, 184, '22:12'],
      [10, 9.8, 132, '22:40'], [11, 7.6, 98, '23:02'], [6, 5.9, 71, '23:31'],
      [4, 4.4, 46, '00:04'], [7, 3.8, 32, '00:37'], [5, 2.9, 24, '01:09'],
      [9, 2.4, 17, '01:42'], [2, 1.9, 12, '02:15'], [1, 1.6, 8, '02:48'],
      [3, 1.3, 5, '03:21'], [0, 0.9, 3, '04:03'],
    ];
    const lots = rows.map(([sp, kg, v, t], i) => entry(i + 1, sp, kg, v, t));
    seedCommon(G, lots);
    G.auctionLots = lots;
    G.basket = []; G.basketKg = 0; G.basketValue = 0;
    G.spot = 1; G.weather = 'mist'; G.clockMins = 5 * 60;
    G.coins = 3843;
    G.discovered = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13]);
    G.quests = quests([3, 92.7, 0]);
    G.state = 'auction';
    G.rodBend = 0.4;
    G.bobber = { x: 778, y: 434, active: true };
    G.surfaceFish = { sp: 12, x: 784, y: 402, len: 84, dir: -1, angle: 0.55, splash: true };
  } else if (n === 4) {
    // Cinder Atoll in warm rain, 04:12: cast meter nearly full, bobber
    // ringed with ripples, a Rare snapper leaping beside it, quests done.
    const basket = heroBasket().slice(0, 11);
    seedCommon(G, basket);
    G.spot = 3; G.weather = 'rain'; G.clockMins = 4 * 60 + 12;
    G.coins = 1975;
    G.discovered = new Set([0, 1, 3, 4, 6, 7, 9, 10, 11, 14]);
    G.quests = quests([3, 76.3, 1]);
    G.state = 'charging';
    G.power = 0.92;
    G.rodBend = 0.55;
    G.bobber = { x: 636, y: 434, active: true };
    G.surfaceFish = { sp: 10, x: 712, y: 372, len: 138, dir: -1, angle: 0.62, splash: true, noLine: true };
    G.toast = null;
  }
  G.banner = null;
  return G;
}
