# ✦ LANTERN TIDE — Night Archipelago Auction Fisher

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200) [![rank](https://make.fun/badge/best-fishing-game-20261213-1200/androyesfernandez/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200) [![reward](https://make.fun/badge/best-fishing-game-20261213-1200/androyesfernandez/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

You are the lantern-boat fisher of a five-island night archipelago. Every
night runs **19:00 → 05:00**: sail between Ember Shoal, Glasswater Cay,
Moonmilk Reef, Cinder Atoll and The Drowned Bell, cast glow bait into the
lantern light, fight whatever takes it, and watch every catch get
**counted, weighed and priced** in the always-visible harbour ledger.
At dawn the basket goes under the hammer at the **Dawn Auction** — what
the night was worth, lot by lot.

## What's in the game

- **5 named islands**, each with its own night palette, horizon landmark
  (lava chimneys, glass spires, a moonlit reef arch, a sleeping volcano,
  a sunken chapel bell), depth and species pool. Sail with keys **1–5**
  or by clicking the archipelago mini-map in the ledger.
- **18 original species** across 5 rarities (Common → Legendary), each
  drawn procedurally on canvas from its own silhouette table — body
  length/depth, fork/fan/sickle/ribbon tail, dorsal fin, stripes, spots,
  bands or star patterns, rarity glow for Epic and Legendary. No image
  assets anywhere; the whole game is offline static files.
- **Full fishing mechanics**: hold to charge the cast-power meter with a
  dotted landing preview, release to throw; wait for the "!" splash and
  tap to hook; then fight on a **tension bar** — hold to reel through
  the green safe zone, release while the fish runs, or the line snaps in
  the red. The hooked fish breaches out of the water on the taut line,
  its stamina draining until it is landed.
- **Counted catches**: every landed fish gets a catch card (number,
  species, rarity, kg, cm, auction value, personal record) and a line in
  the ledger's catch log with the clock time it was counted.
- **A living ledger panel** that never leaves the screen: coins, basket
  count/kg/dollar value, clock, weather, moon phase, three nightly
  quests with live progress, the last five log entries, the harbour shop
  and the species logbook grid (discovered silhouettes fill in colour).
- **Economy**: sell the basket any time or open the **Dawn Auction**
  (key **A**) to see each lot priced and totalled; spend coins on **6
  harbour upgrades** — Emberwood Rod, Moonthread Line, Harbour Reel,
  Storm Lantern, Glow Bait Jar, Icebox Hull — each with levels and real
  effects on cast reach, hook window, line strength, reel speed, bite
  rate, rare odds, basket capacity and price.
- **Night systems**: a running clock, moon phases, and weather that turns
  between clear, sea mist, warm rain and meteor fall — each shifting the
  bite rate. Ambient fish cruise the underwater strata over kelp, coral
  and seabed; bubbles rise; the lantern throws a pool of light.
- **End-of-night report** with a grade (S/A/B/C), totals, best fish and
  species count; coins, upgrades, records and the logbook carry into the
  next night.
- Keyboard + mouse throughout, pause (**P**), mute (**M**), help (**H**),
  new night (**R**), and WebAudio oscillator sound effects. Screen-reader
  status announcements for casts, hooks and counted catches.

## How to play

1. **HOLD** Space or mouse — the cast meter charges and a dotted arc
   previews the landing ring. **Release** to throw.
2. Watch the bobber. When the **"!"** splashes, **tap** Space/click to
   set the hook before the window closes.
3. **FIGHT**: hold to reel while tension sits in the green; when the
   banner says **IT RUNS — RELEASE!**, let go or the line snaps.
4. The catch card counts the fish into your basket. Repeat, sail to new
   islands for new species, finish quests, and sell at the Dawn Auction
   before 05:00 — or keep fishing and let dawn settle the basket.

## What the screenshots show

1. **1-cover.jpg** — Moonmilk Reef, 23:47: a Legendary **Aurora
   Leviathan** breaches on a taut line from the bent rod, tension needle
   in the amber, stamina bar draining; the ledger shows 14 counted fish,
   an 86.4 kg basket worth **$1,284**, quest progress and five log lines.
2. **2-catch-counted.jpg** — Ember Shoal at first light: **Catch #15
   counted**, an Epic Cinderjaw Grouper card with weight, length, value
   and a new-record flag, harbour shop open in the ledger.
3. **3-dawn-auction.jpg** — Glasswater Cay at 05:00: the **Dawn Auction**
   sells fourteen lots for **$1,412** above the logbook grid (13/18
   species), a small fish still hanging on the line behind the card.
4. **4-rain-cast.jpg** — Cinder Atoll in warm rain, 04:12: cast power at
   **92%**, bobber ringed with ripples, a Rare Ember Snapper leaping
   beside it, all three quests ticked complete.

Screenshots are staged deterministically with `?shot=1..4` on
`game/index.html`; normal play needs no query string. Serve the folder
with `node serve.ts` and open http://localhost:8080 — everything runs
offline in desktop Chrome.
