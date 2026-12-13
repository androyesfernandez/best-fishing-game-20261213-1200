// LANTERN TIDE — data tables: archipelago spots, species catalogue,
// rarity ladder, harbour upgrades and nightly quests. All names, prices
// and silhouettes are original to this game.

export const RARITIES = [
  { name: 'Common',    color: '#b8c7d9', mult: 1,   weight: 46 },
  { name: 'Uncommon',  color: '#7fe0a8', mult: 2.2, weight: 28 },
  { name: 'Rare',      color: '#57b6ff', mult: 5,   weight: 15 },
  { name: 'Epic',      color: '#c77dff', mult: 12,  weight: 8 },
  { name: 'Legendary', color: '#ffc94d', mult: 30,  weight: 3 },
];

// Five named islands. Each carries its own night palette (sky top, sky
// horizon, surface water, deep water, accent light) and a landmark the
// renderer draws on the horizon: bell tower, volcano cone, glass spires,
// ember chimneys or a reef arch.
export const SPOTS = [
  {
    id: 'ember', name: 'Ember Shoal', landmark: 'chimneys',
    blurb: 'Warm shallows over old lava chimneys',
    sky: ['#2b1635', '#8a3b4f', '#e88a5a'], water: ['#7a3b4a', '#2e1a33'],
    accent: '#ffb37a', biteRate: 1.15, depth: 'Shallows 6 m',
  },
  {
    id: 'glass', name: 'Glasswater Cay', landmark: 'spires',
    blurb: 'Teal lagoon ringed by glass spires',
    sky: ['#06222e', '#0d4a56', '#3fa08f'], water: ['#14606b', '#062a38'],
    accent: '#7ff2dd', biteRate: 1.0, depth: 'Lagoon 14 m',
  },
  {
    id: 'moon', name: 'Moonmilk Reef', landmark: 'arch',
    blurb: 'Pale reef where the moon pours in',
    sky: ['#0a1030', '#27356e', '#7d8fd0'], water: ['#2c4478', '#0d1838'],
    accent: '#dfe8ff', biteRate: 0.9, depth: 'Reef drop 32 m',
  },
  {
    id: 'cinder', name: 'Cinder Atoll', landmark: 'volcano',
    blurb: 'Rain-washed ring around a sleeping cone',
    sky: ['#141a26', '#33404f', '#6d7f8c'], water: ['#2c4453', '#101d28'],
    accent: '#ffd28a', biteRate: 1.05, depth: 'Crater shelf 21 m',
  },
  {
    id: 'bell', name: 'The Drowned Bell', landmark: 'bell',
    blurb: 'A sunken chapel bell tolls under the tide',
    sky: ['#0d0a24', '#2c2150', '#5d4a8a'], water: ['#33275e', '#120e2e'],
    accent: '#c9a8ff', biteRate: 0.8, depth: 'Chapel trench 48 m',
  },
];

// Eighteen original species. shape drives the procedural silhouette:
// len = body length factor, depth = belly depth, tail = fork|fan|sickle|
// ribbon, fin = dorsal style, pattern = stripes|spots|bands|plain|stars.
// spots lists which islands the species haunts (indices into SPOTS).
export const SPECIES = [
  { name: 'Pale Minnow',       rarity: 0, kg: [0.1, 0.6],   price: 4,   spots: [0, 1, 2, 3, 4],
    body: '#aebfd2', belly: '#e8f0f8', accent: '#7d93ad', shape: { len: 0.8, depth: 0.24, tail: 'fork', fin: 'small', pattern: 'plain' } },
  { name: 'Dockside Sprat',    rarity: 0, kg: [0.2, 0.9],   price: 6,   spots: [0, 1, 3],
    body: '#8fb8c9', belly: '#dff2f2', accent: '#4d7d94', shape: { len: 0.9, depth: 0.26, tail: 'fork', fin: 'small', pattern: 'stripes' } },
  { name: 'Lantern Fry',       rarity: 0, kg: [0.1, 0.5],   price: 9,   spots: [1, 2, 4],
    body: '#f2c46d', belly: '#fff3cf', accent: '#c97e2c', shape: { len: 0.7, depth: 0.34, tail: 'fan', fin: 'round', pattern: 'spots' } },
  { name: 'Mudskipper Eel',    rarity: 0, kg: [0.4, 1.8],   price: 11,  spots: [0, 3],
    body: '#7a8a5a', belly: '#cdd8a8', accent: '#4c5a36', shape: { len: 1.5, depth: 0.16, tail: 'ribbon', fin: 'none', pattern: 'bands' } },
  { name: 'Copper Dace',       rarity: 1, kg: [0.6, 2.4],   price: 18,  spots: [0, 3, 4],
    body: '#c97e4d', belly: '#f7dcbb', accent: '#8a4a24', shape: { len: 1.0, depth: 0.3, tail: 'fork', fin: 'tall', pattern: 'stripes' } },
  { name: 'Glassfin Tetra',    rarity: 1, kg: [0.3, 1.2],   price: 22,  spots: [1, 2],
    body: '#9fe8e0', belly: '#eafffb', accent: '#2c9a94', shape: { len: 0.85, depth: 0.36, tail: 'fan', fin: 'round', pattern: 'bands' } },
  { name: 'Reef Runner',       rarity: 1, kg: [1.2, 4.5],   price: 30,  spots: [1, 2, 3],
    body: '#4d9ec9', belly: '#d8f2ff', accent: '#1f5a80', shape: { len: 1.2, depth: 0.28, tail: 'sickle', fin: 'tall', pattern: 'stripes' } },
  { name: 'Ashen Mullet',      rarity: 1, kg: [0.9, 3.6],   price: 26,  spots: [0, 3],
    body: '#9aa3ad', belly: '#e6ebef', accent: '#5d6771', shape: { len: 1.05, depth: 0.32, tail: 'fork', fin: 'small', pattern: 'plain' } },
  { name: 'Moonmilk Koi',      rarity: 2, kg: [2.0, 7.5],   price: 74,  spots: [2, 4],
    body: '#f4ead8', belly: '#fffaf0', accent: '#d08a4d', shape: { len: 1.1, depth: 0.4, tail: 'fan', fin: 'round', pattern: 'spots' } },
  { name: 'Storm Lanternfish', rarity: 2, kg: [0.8, 3.0],   price: 88,  spots: [3, 4],
    body: '#3d4a7a', belly: '#8a9ad0', accent: '#ffe27a', shape: { len: 0.95, depth: 0.42, tail: 'fork', fin: 'small', pattern: 'stars' } },
  { name: 'Ember Snapper',     rarity: 2, kg: [2.5, 9.0],   price: 96,  spots: [0, 3],
    body: '#d95d43', belly: '#ffd9b8', accent: '#8a2c1c', shape: { len: 1.05, depth: 0.44, tail: 'fan', fin: 'tall', pattern: 'bands' } },
  { name: 'Bellwether Cod',    rarity: 2, kg: [3.0, 11.0],  price: 110, spots: [4, 2],
    body: '#6d7f94', belly: '#dfe8f2', accent: '#c9a8ff', shape: { len: 1.25, depth: 0.38, tail: 'fan', fin: 'round', pattern: 'spots' } },
  { name: 'Aurora Pike',       rarity: 3, kg: [5.0, 16.0],  price: 240, spots: [1, 2],
    body: '#2c8a7a', belly: '#c8f7e2', accent: '#7ff2c9', shape: { len: 1.45, depth: 0.26, tail: 'sickle', fin: 'tall', pattern: 'stripes' } },
  { name: 'Vesper Manta Pup',  rarity: 3, kg: [6.0, 19.0],  price: 310, spots: [1, 4],
    body: '#4a3d7a', belly: '#cfc4f2', accent: '#9a7fff', shape: { len: 1.15, depth: 0.2, tail: 'ribbon', fin: 'wing', pattern: 'stars' } },
  { name: 'Cinderjaw Grouper', rarity: 3, kg: [7.0, 22.0],  price: 360, spots: [0, 3],
    body: '#5a3d33', belly: '#d8b89a', accent: '#ff9a4d', shape: { len: 1.1, depth: 0.52, tail: 'fan', fin: 'tall', pattern: 'spots' } },
  { name: 'Tideglass Marlin',  rarity: 3, kg: [9.0, 28.0],  price: 430, spots: [1, 2, 4],
    body: '#2c6dc9', belly: '#e2f2ff', accent: '#57e0ff', shape: { len: 1.6, depth: 0.24, tail: 'sickle', fin: 'tall', pattern: 'stripes' } },
  { name: 'The Drowned Cantor', rarity: 4, kg: [18.0, 42.0], price: 980, spots: [4],
    body: '#3a2c5e', belly: '#b8a8e8', accent: '#ffd76d', shape: { len: 1.5, depth: 0.4, tail: 'fan', fin: 'wing', pattern: 'stars' } },
  { name: 'Aurora Leviathan',  rarity: 4, kg: [22.0, 55.0], price: 1250, spots: [2, 1],
    body: '#1f7a8a', belly: '#d8fff2', accent: '#a8ffd8', shape: { len: 1.7, depth: 0.36, tail: 'sickle', fin: 'wing', pattern: 'stars' } },
];

// Six harbour upgrades sold from the ledger panel. Each level raises the
// price; effects feed the cast, fight, bite and basket systems.
export const UPGRADES = [
  { id: 'rod',     name: 'Emberwood Rod',    icon: '⌁', base: 120, effect: '+cast distance, +hook window' },
  { id: 'line',    name: 'Moonthread Line',  icon: '∿', base: 90,  effect: '+line strength in the fight' },
  { id: 'reel',    name: 'Harbour Reel',     icon: '◎', base: 140, effect: '+reel speed, drains stamina' },
  { id: 'lantern', name: 'Storm Lantern',    icon: '✦', base: 80,  effect: '+bite rate after midnight' },
  { id: 'bait',    name: 'Glow Bait Jar',    icon: '◍', base: 70,  effect: '+rare species odds' },
  { id: 'hull',    name: 'Icebox Hull',      icon: '▣', base: 160, effect: '+basket capacity and price' },
];

export const upgradePrice = (u, level) => Math.round(u.base * Math.pow(1.85, level));

// Three quests are drawn each night; progress is counted live and the
// reward lands in coins the moment the target is met.
export const QUEST_POOL = [
  { id: 'rare3',  text: 'Land 3 Rare-or-better fish', target: 3,  reward: 150, metric: 'rarePlus' },
  { id: 'kg25',   text: 'Haul 25 kg in one night',    target: 25, reward: 120, metric: 'kg' },
  { id: 'legend', text: 'Hook 1 Legendary',           target: 1,  reward: 400, metric: 'legendary' },
  { id: 'tails12', text: 'Count 12 catches',          target: 12, reward: 100, metric: 'catches' },
  { id: 'spots3', text: 'Fish 3 different islands',   target: 3,  reward: 90,  metric: 'spotsFished' },
  { id: 'epic1',  text: 'Land 1 Epic-or-better fish', target: 1,  reward: 220, metric: 'epicPlus' },
];

export const WEATHERS = [
  { id: 'clear',  name: 'Clear',       bite: 1.0,  note: 'stars out, fish curious' },
  { id: 'mist',   name: 'Sea mist',    bite: 1.15, note: 'mist hides the boat' },
  { id: 'rain',   name: 'Warm rain',   bite: 1.3,  note: 'rain rings wake the reef' },
  { id: 'meteor', name: 'Meteor fall', bite: 1.45, note: 'falling stars, bold fish' },
];

// Deterministic RNG so staged screenshots and replays are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const fmt$ = (n) => '$' + Math.round(n).toLocaleString('en-US');
export const fmtClock = (mins) => {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
