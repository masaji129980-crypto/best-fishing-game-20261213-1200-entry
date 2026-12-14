// The world: one fishing day at Golden Bay. The state machine is
// title -> idle -> casting -> sinking -> nibbling -> biting -> fighting
// -> caught -> idle ... -> shop -> dayover. Fish swim under the water,
// approach the hook, and fight with surges once hooked. Everything the
// renderer draws comes from this state, and nothing here touches the DOM.

import {
  BITE, DAY_SECONDS, FIGHT, MAX_CATCHES_PER_DAY, SPECIES, SPOTS,
  spotById, speciesById, timeOfDay, WATER_Y,
} from './config.js';
import { mulberry32, pickWeighted, range } from './random.js';

export const PHASE = {
  TITLE: 'title', IDLE: 'idle', CASTING: 'casting', SINKING: 'sinking',
  NIBBLING: 'nibbling', BITING: 'biting', FIGHTING: 'fighting',
  CAUGHT: 'caught', SHOP: 'shop', DAYOVER: 'dayover',
};

export const EVENT = {
  NONE: 0, CAST: 1, SPLASH: 2, NIBBLE: 4, BITE: 8, HOOK: 16,
  CATCH: 32, SNAP: 64, ESCAPE: 128, BUY: 256, DENIED: 512, DAYEND: 1024,
};

const SURFACE_FISH = 5; // ambient fish always visible under the water

export class World {
  constructor(seed = 20261213) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.reset();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.phase = PHASE.TITLE;
    this.elapsed = 0; // seconds into the day
    this.day = 1;
    this.coins = 0;
    this.dayCoins = 0;
    this.catches = 0;
    this.log = []; // {name, kg, value, spot, time}
    this.bestCatch = null;
    this.spot = SPOTS[0];
    this.gear = { rod: 0, line: 0, bait: 0 }; // shop levels 0..2
    this.castPower = 0;
    this.castCharging = false;
    this.castX = 0;
    this.hook = { x: 0, y: WATER_Y, depth: 0, targetDepth: 0, vx: 0, vy: 0 };
    this.bobber = { x: 0, y: WATER_Y, dip: 0 };
    this.tension = 0;
    this.slackTime = 0;
    this.fightFish = null; // the hooked fish, with distance and stamina
    this.nibbleTimer = 0;
    this.biteTimer = 0;
    this.caughtFish = null;
    this.caughtTimer = 0;
    this.shopMessage = '';
    this.dayMessage = '';
    this.splashes = [];
    this.ripples = [];
    this.fish = []; // ambient swimmers
    this.biter = null; // the fish investigating the hook
    this.time = 0;
    this.spawnAmbientFish();
  }

  // --- ambient fish -------------------------------------------------------
  spawnAmbientFish() {
    this.fish = [];
    for (let i = 0; i < SURFACE_FISH; i += 1) {
      const species = SPECIES[Math.floor(this.rng() * 4)];
      this.fish.push(this.makeSwimmer(species));
    }
  }

  makeSwimmer(species) {
    const dir = this.rng() < 0.5 ? 1 : -1;
    return {
      species, dir,
      x: range(this.rng, 500, 1250),
      y: WATER_Y + range(this.rng, 40, 340),
      speed: range(this.rng, 14, 42) * (species.fight * 0.7 + 0.5),
      wobble: range(this.rng, 0, Math.PI * 2),
      size: species.length * range(this.rng, 0.8, 1.25),
    };
  }

  // --- day clock ----------------------------------------------------------
  get timeLabel() {
    return timeOfDay(this.elapsed).label;
  }

  get timeFraction() {
    return Math.min(1, this.elapsed / DAY_SECONDS);
  }

  get dayOver() {
    return this.elapsed >= DAY_SECONDS || this.catches >= MAX_CATCHES_PER_DAY;
  }

  // --- flow ---------------------------------------------------------------
  startDay() {
    this.phase = PHASE.IDLE;
    this.elapsed = 0;
    this.dayCoins = 0;
    this.catches = 0;
    this.log = [];
    this.bestCatch = null;
    this.dayMessage = '';
    this.spawnAmbientFish();
  }

  selectSpot(id) {
    if (this.phase !== PHASE.IDLE && this.phase !== PHASE.SHOP) return false;
    this.spot = spotById(id);
    return true;
  }

  openShop() {
    if (this.phase !== PHASE.IDLE) return false;
    this.phase = PHASE.SHOP;
    this.shopMessage = '';
    return true;
  }

  closeShop() {
    if (this.phase !== PHASE.SHOP) return false;
    this.phase = PHASE.IDLE;
    return true;
  }

  buyGear(kind) {
    if (this.phase !== PHASE.SHOP) return EVENT.NONE;
    const gear = { rod: 0, line: 1, bait: 2 }[kind];
    const def = [
      { costs: [40, 120] }, { costs: [35, 100] }, { costs: [30, 90] },
    ][gear];
    const level = this.gear[kind];
    if (level >= 2) { this.shopMessage = 'Already the best there is.'; return EVENT.DENIED; }
    const cost = def.costs[level];
    if (this.coins < cost) { this.shopMessage = `Need ${cost} coins — you have ${this.coins}.`; return EVENT.DENIED; }
    this.coins -= cost;
    this.gear[kind] += 1;
    this.shopMessage = 'Bought! It is yours for the rest of the day — and every day after.';
    return EVENT.BUY;
  }

  // --- casting ------------------------------------------------------------
  beginCast() {
    if (this.phase !== PHASE.IDLE) return false;
    this.phase = PHASE.CASTING;
    this.castPower = 0;
    this.castCharging = true;
    return true;
  }

  releaseCast() {
    if (this.phase !== PHASE.CASTING) return EVENT.NONE;
    this.castCharging = false;
    const power = 0.25 + 0.75 * this.castPower;
    const rodBonus = [0, 90, 190][this.gear.rod];
    this.castX = 300 + power * 620 + this.spot.castBonus + rodBonus;
    this.castX = Math.min(1180, this.castX);
    this.hook.x = this.castX;
    this.hook.y = WATER_Y;
    this.hook.targetDepth = WATER_Y + 40 + power * this.spot.depth;
    this.hook.vx = 0;
    this.hook.vy = 0;
    this.phase = PHASE.SINKING;
    this.addRipple(this.castX, WATER_Y, 26);
    return EVENT.CAST;
  }

  /** Cancel the current cast and go back to idle (line reeled in). */
  reelIn() {
    if ([PHASE.SINKING, PHASE.NIBBLING, PHASE.BITING].includes(this.phase)) {
      this.phase = PHASE.IDLE;
      this.biter = null;
      return true;
    }
    return false;
  }

  // --- the bite -----------------------------------------------------------
  chooseBiter() {
    const time = timeOfDay(this.elapsed);
    const rarityBonus = [0, 0.25, 0.55][this.gear.bait];
    const entries = [];
    for (const sp of SPECIES) {
      if (!sp.spots.includes(this.spot.id)) continue;
      if (!sp.times.includes(time.id)) continue;
      const inRange = this.hook.targetDepth - WATER_Y >= sp.depth[0] * 0.6
        && this.hook.targetDepth - WATER_Y <= sp.depth[1] * 1.4;
      if (!inRange) continue;
      let weight = 1 / sp.fight;
      if (sp.id === 'koi') weight = 0.12 + this.spot.rarity + rarityBonus;
      else if (sp.id === 'catfish') weight = 0.35 + this.spot.rarity * 0.5;
      else weight *= 1 + this.spot.rarity * 0.6 + rarityBonus * 0.5;
      entries.push([sp, weight * time.bite]);
    }
    if (entries.length === 0) entries.push([SPECIES[0], 1]);
    const species = pickWeighted(this.rng, entries);
    const kg = range(this.rng, species.minKg, species.maxKg);
    return {
      species, kg,
      value: Math.max(1, Math.round(kg * species.valuePerKg)),
      x: this.hook.x + range(this.rng, -260, 260),
      y: WATER_Y + range(this.rng, 60, 300),
      dir: 1, speed: 60 + species.fight * 40,
      approach: 0,
    };
  }

  strike() {
    if (this.phase === PHASE.BITING) {
      if (this.rng() < BITE.hookChance) {
        const fish = this.biter;
        this.biter = null;
        this.fightFish = {
          species: fish.species, kg: fish.kg, value: fish.value,
          distance: Math.max(60, this.hook.y - WATER_Y + 120),
          stamina: 1, surging: 0, surgeTimer: range(this.rng, 1.2, 2.6),
          jumpTimer: range(this.rng, 2.5, 5),
          x: this.hook.x, y: this.hook.y,
        };
        this.tension = 0.35;
        this.slackTime = 0;
        this.phase = PHASE.FIGHTING;
        return EVENT.HOOK;
      }
      this.phase = PHASE.IDLE;
      this.biter = null;
      return EVENT.ESCAPE;
    }
    if (this.phase === PHASE.NIBBLING) {
      // Struck too early: the fish spooks and swims off.
      this.phase = PHASE.IDLE;
      this.biter = null;
      return EVENT.ESCAPE;
    }
    return EVENT.NONE;
  }

  // --- the fight ----------------------------------------------------------
  updateFight(dt, reeling) {
    const fish = this.fightFish;
    const safeBonus = [0, 0.12, 0.24][this.gear.line];
    const safeLow = FIGHT.safeLow;
    const safeHigh = Math.min(0.92, FIGHT.safeHigh + safeBonus);

    fish.surgeTimer -= dt;
    if (fish.surgeTimer <= 0) {
      fish.surging = range(this.rng, 0.7, 1.4);
      fish.surgeTimer = range(this.rng, 1.6, 3.2);
    }
    if (fish.surging > 0) fish.surging -= dt;
    fish.jumpTimer -= dt;
    if (fish.jumpTimer <= 0) {
      fish.jumpTimer = range(this.rng, 3, 6);
      this.addSplash(fish.x, WATER_Y);
    }

    if (reeling) this.tension += FIGHT.reelGain * dt * (0.7 + fish.species.fight * 0.3);
    else this.tension -= FIGHT.relaxRate * dt;
    if (fish.surging > 0) this.tension += FIGHT.surgeGain * dt;
    this.tension = Math.max(0, Math.min(1.15, this.tension));

    if (this.tension >= FIGHT.snapAt) {
      this.fightFish = null;
      this.phase = PHASE.IDLE;
      return EVENT.SNAP;
    }
    if (this.tension < 0.08) {
      this.slackTime += dt;
      if (this.slackTime > FIGHT.slackEscape) {
        this.fightFish = null;
        this.phase = PHASE.IDLE;
        return EVENT.ESCAPE;
      }
    } else this.slackTime = 0;

    // Reeling in only works inside the safe zone: too slack and the line
    // slips, too tight and the fish holds its ground.
    const inZone = this.tension >= safeLow && this.tension <= safeHigh;
    if (inZone && reeling) {
      fish.distance -= FIGHT.pullSpeed * dt * (1.1 - fish.species.fight * 0.22);
      fish.stamina -= dt * 0.12;
    }
    fish.distance = Math.max(0, fish.distance);
    // The fish swims and pulls the hook around while it still has fight.
    const pull = fish.surging > 0 ? 90 : 30;
    fish.x += Math.sin(this.time * 2.2) * pull * dt * fish.species.fight * 0.4;
    fish.x = Math.max(320, Math.min(1220, fish.x));
    fish.y = WATER_Y + 40 + (fish.distance / 420) * 300 + Math.sin(this.time * 3) * 8;
    this.hook.x = fish.x;
    this.hook.y = fish.y;

    if (fish.distance <= 0) {
      const caught = {
        species: fish.species, kg: fish.kg, value: fish.value,
        spot: this.spot.name, time: this.timeLabel,
      };
      this.caughtFish = caught;
      this.caughtTimer = 0;
      this.catches += 1;
      this.coins += caught.value;
      this.dayCoins += caught.value;
      this.log.unshift(caught);
      if (!this.bestCatch || caught.kg > this.bestCatch.kg) this.bestCatch = caught;
      this.fightFish = null;
      this.phase = PHASE.CAUGHT;
      this.addSplash(fish.x, WATER_Y);
      return EVENT.CATCH;
    }
    return EVENT.NONE;
  }

  // --- per-frame update ----------------------------------------------------
  step(dt, input) {
    this.time += dt;
    const events = EVENT.NONE;
    let out = events;

    // Ambient fish always swim, whatever the phase.
    for (const f of this.fish) {
      f.wobble += dt * 2;
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(f.wobble) * 12 * dt;
      if (f.x > 1300) { f.x = 1180; f.dir = -1; }
      if (f.x < 420) { f.x = 460; f.dir = 1; }
    }
    for (const s of this.splashes) { s.life -= dt; s.r += dt * 60; }
    this.splashes = this.splashes.filter((s) => s.life > 0);
    for (const r of this.ripples) { r.life -= dt; r.r += dt * 46; }
    this.ripples = this.ripples.filter((r) => r.life > 0);

    if (this.phase === PHASE.TITLE || this.phase === PHASE.DAYOVER) return out;

    // The day clock runs whenever play has started.
    if (this.phase !== PHASE.SHOP || true) {
      this.elapsed += dt;
      if (this.dayOver && this.phase !== PHASE.DAYOVER) {
        this.phase = PHASE.DAYOVER;
        this.dayMessage = this.catches === 0
          ? 'The sun sets on an empty creel. Tomorrow the bay is still there.'
          : `A fine day: ${this.catches} fish, ${this.dayCoins} coins earned.`;
        return EVENT.DAYEND;
      }
    }

    switch (this.phase) {
      case PHASE.CASTING: {
        if (this.castCharging) {
          this.castPower += dt / 1.1;
          if (this.castPower >= 1) this.castPower = 1;
        }
        break;
      }
      case PHASE.SINKING: {
        this.hook.y += 260 * dt;
        this.bobber.x = this.hook.x;
        this.bobber.y = WATER_Y + Math.sin(this.time * 2) * 3;
        if (this.hook.y >= this.hook.targetDepth) {
          this.hook.y = this.hook.targetDepth;
          this.biter = this.chooseBiter();
          this.nibbleTimer = range(this.rng, BITE.nibbleMin, BITE.nibbleMax);
          this.phase = PHASE.NIBBLING;
        }
        break;
      }
      case PHASE.NIBBLING: {
        this.nibbleTimer -= dt;
        this.bobber.dip = Math.max(0, this.bobber.dip - dt * 3);
        if (this.biter) {
          // The fish closes in on the hook, circling.
          const dx = this.hook.x - this.biter.x;
          const dy = this.hook.y - this.biter.y;
          const d = Math.hypot(dx, dy) || 1;
          const speed = this.biter.speed * dt;
          this.biter.x += (dx / d) * speed;
          this.biter.y += (dy / d) * speed * 0.7;
          if (d < 70 && this.rng() < dt * 1.5) {
            this.bobber.dip = 1;
            out |= EVENT.NIBBLE;
          }
        }
        if (this.nibbleTimer <= 0) {
          this.phase = PHASE.BITING;
          this.biteTimer = BITE.strikeWindow;
          this.bobber.dip = 1;
          out |= EVENT.BITE;
        }
        break;
      }
      case PHASE.BITING: {
        this.biteTimer -= dt;
        this.bobber.dip = 0.6 + Math.sin(this.time * 18) * 0.4;
        if (this.biteTimer <= 0) {
          // Too slow: the fish takes the bait and leaves.
          this.phase = PHASE.IDLE;
          this.biter = null;
          out |= EVENT.ESCAPE;
        }
        break;
      }
      case PHASE.FIGHTING: {
        out |= this.updateFight(dt, !!input.reel);
        break;
      }
      case PHASE.CAUGHT: {
        this.caughtTimer += dt;
        if (this.caughtTimer > 2.6) this.phase = PHASE.IDLE;
        break;
      }
      default:
        break;
    }

    // Casting input is handled by the caller through beginCast/releaseCast;
    // the strike key is handled through strike().
    return out;
  }

  addSplash(x, y) {
    this.splashes.push({ x, y, r: 6, life: 0.7 });
    this.addRipple(x, y, 18);
  }

  addRipple(x, y, r) {
    this.ripples.push({ x, y, r, life: 1.1 });
  }

  // --- what the HUD and the log show ---------------------------------------
  get safeZone() {
    const safeBonus = [0, 0.12, 0.24][this.gear.line];
    return { low: FIGHT.safeLow, high: Math.min(0.92, FIGHT.safeHigh + safeBonus) };
  }

  get gearName() {
    return [
      ['Bamboo Rod', 'Fibreglass Rod', 'Carbon Pro Rod'][this.gear.rod],
      ['Cotton Line', 'Braided Line', 'Titanium Line'][this.gear.line],
      ['Plain Bait', 'Glow Grubs', 'Golden Lure'][this.gear.bait],
    ];
  }

  summary() {
    return {
      day: this.day, catches: this.catches, coins: this.coins,
      dayCoins: this.dayCoins, best: this.bestCatch, log: this.log,
    };
  }
}
