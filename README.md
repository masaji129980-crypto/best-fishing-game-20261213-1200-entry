# Golden Bay — Hook & Tide

A complete, original 2D fishing game that plays offline in a desktop browser from its own static files. One fishing day at Golden Bay: cast from the pier, read the bite, fight the fish without snapping the line, sell your catch, and spend the coins on better tackle before the sun sets.

## How to play

- **SPACE or click (hold):** charge the cast, release to throw the line — a fuller bar casts farther, into deeper water.
- **Wait for the bite:** fish nibble first (do not strike yet!). When the bobber dips and the big **STRIKE!** prompt appears, press SPACE or click within the window to hook the fish.
- **The fight:** hold SPACE / mouse to reel, release to ease off. Keep the tension marker inside the green zone of the meter — too tight and the line snaps, too slack and the fish slips away. Fish surge and jump while they still have fight in them.
- **1 / 2 / 3:** pick a fishing spot — Sunny Pier (calm, small fish), Reed Bank (bigger fish), Deep Channel (the monsters, including the Golden Koi, which only bites at dusk).
- **S:** open the tackle shop. Spend coins on a better rod (longer casts), stronger line (a wider safe zone), and luckier bait (rarer fish investigate).
- **R:** reel in and cast again. **M:** mute.

## What makes a day

- **Spots and times matter:** the sky moves from dawn to dusk across the 3-minute day, and each species keeps its own hours and depths — the Golden Koi only comes out at dusk, the Mud Catfish only in deep water.
- **A catch that needs reading, not mashing:** the nibble-then-bite timing, the tension meter, and the fish's surges mean every fight is different.
- **The day is worth something:** every catch is counted in the Catch Log with its species, weight and coin value, the day's total is always on screen, and the day ends with a full summary of what the day was worth.

## Files

- `game/index.html` — the page; `game/src/main.js` — the loop and input wiring
- `game/src/world.js` — the day, the state machine, fish AI, the fight, the shop
- `game/src/render.js` — everything drawn: sky, water, pier, angler, line, fish, HUD
- `game/src/config.js` — spots, species, gear, times of day, fight tuning
- `game/src/input.js` — keyboard and mouse, reduced to the game's verbs
- `game/src/audio.js` — all sound synthesised with WebAudio, no audio files
- `game/src/random.js` — the seeded random generator behind replays and screenshots
- `game/src/shots.js` — the four screenshot scenes, played forward by the real game
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — `node serve.ts` serves `game/` on http://localhost:8080 to play locally

## Play it

```
node serve.ts
# open http://localhost:8080
```

## Make.fun

![Best fishing game](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/masaji129980-crypto/best-fishing-game-20261213-1200-entry/rank.svg)
![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/masaji129980-crypto/best-fishing-game-20261213-1200-entry/reward.svg)

[See this entry on make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200)
