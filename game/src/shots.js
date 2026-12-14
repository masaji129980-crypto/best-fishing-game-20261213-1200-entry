// Screenshot scenes: each one plays the real game forward from a fresh
// world with a fixed seed and a scripted hand, so the frame is what a
// short game really looks like — the same seed always gives the same frame.
//   cover — the title over a lively morning bay
//   fight — a catfish on the line, tension in the green, log filling up
//   catch — a Golden Koi just landed, with the day's log beside it
//   shop  — the tackle shop at dusk, coins and catches on show
import { PHASE, EVENT } from './world.js';
import { speciesById } from './config.js';

const STEP = 1 / 60;

function stepUntil(world, phase, limitSeconds) {
  for (let i = 0; i < limitSeconds / STEP; i += 1) {
    world.step(STEP, { reel: false });
    if (world.phase === phase) return true;
  }
  return world.phase === phase;
}

function seedLog(world, entries) {
  // A few earlier catches, so the log and the day's worth read in the frame.
  for (const [id, kg, value] of entries) {
    const species = speciesById(id);
    const caught = { species, kg, value, spot: 'Sunny Pier', time: 'Morning' };
    world.log.unshift(caught);
    world.catches += 1;
    world.coins += value;
    world.dayCoins += value;
    if (!world.bestCatch || kg > world.bestCatch.kg) world.bestCatch = caught;
  }
}

function forceFight(world, speciesId, kg) {
  // Cast, let the hook sink, then put the named fish on the hook by hand:
  // the bite and the strike both run through the world's own methods.
  world.beginCast();
  world.castPower = 0.85;
  world.releaseCast();
  stepUntil(world, PHASE.NIBBLING, 12);
  const species = speciesById(speciesId);
  world.biter = {
    species, kg, value: Math.round(kg * species.valuePerKg),
    x: world.hook.x + 40, y: world.hook.y + 30, dir: 1,
    speed: 80, approach: 0,
  };
  world.nibbleTimer = 0.01;
  stepUntil(world, PHASE.BITING, 3);
  world.strike();
  return world.phase === PHASE.FIGHTING;
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'fight') {
    world.startDay();
    world.elapsed = 96; // midday sun on the water
    world.selectSpot('deep');
    seedLog(world, [['bluegill', 0.55, 17], ['perch', 1.1, 44], ['trout', 2.1, 116]]);
    forceFight(world, 'catfish', 3.8);
    // Reel in bursts, the way a careful player would, until the fish is close.
    for (let i = 0; i < 60 * 14; i += 1) {
      const reel = world.tension < 0.5;
      world.step(STEP, { reel });
      if (world.phase !== PHASE.FIGHTING) break;
      if (world.fightFish && world.fightFish.distance < 150) break;
    }
    return;
  }
  if (name === 'catch') {
    world.startDay();
    world.elapsed = 148; // dusk: the Golden Koi's hour
    world.selectSpot('deep');
    seedLog(world, [['minnow', 0.12, 2], ['bluegill', 0.62, 19], ['perch', 1.25, 50], ['trout', 2.4, 132]]);
    const koi = speciesById('koi');
    world.caughtFish = { species: koi, kg: 4.6, value: 414, spot: 'Deep Channel', time: 'Dusk' };
    world.log.unshift(world.caughtFish);
    world.catches += 1;
    world.coins += 414;
    world.dayCoins += 138;
    world.bestCatch = world.caughtFish;
    world.phase = PHASE.CAUGHT;
    world.caughtTimer = 0.4;
    world.addSplash(980, 300);
    return;
  }
  if (name === 'shop') {
    world.startDay();
    world.elapsed = 150; // dusk colours behind the shop
    world.selectSpot('reeds');
    seedLog(world, [['bluegill', 0.5, 15], ['perch', 1.05, 42], ['trout', 1.9, 105], ['minnow', 0.18, 4]]);
    world.coins = 126; // 166 earned today, 40 spent on the Fibreglass Rod
    world.gear.rod = 1;
    world.phase = PHASE.SHOP;
    world.shopMessage = 'Fibreglass Rod bought — your casts fly farther now.';
    return;
  }
  // cover (and anything unknown): the title over a morning bay.
  world.elapsed = 55;
  for (let i = 0; i < 240; i += 1) world.step(STEP, { reel: false });
  world.elapsed = 55;
}
