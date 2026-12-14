// Golden Bay — Hook & Tide. The main loop: read the input edges, drive
// the world one step at a time, play the sounds the world asks for, and
// draw every frame. With ?shot=<name> in the URL it stages one fixed
// scene instead (see shots.js) and draws a single frame for screenshots.
import { World, PHASE, EVENT } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261213');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = new World(seed);
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();

function playEvents(events) {
  if (events & EVENT.CAST) sounds.cast();
  if (events & EVENT.SPLASH) sounds.splash();
  if (events & EVENT.NIBBLE) sounds.nibble();
  if (events & EVENT.BITE) sounds.bite();
  if (events & EVENT.HOOK) sounds.hook();
  if (events & EVENT.CATCH) { sounds.catchFanfare(); sounds.coin(); }
  if (events & EVENT.SNAP) sounds.snap();
  if (events & EVENT.ESCAPE) sounds.escape();
  if (events & EVENT.BUY) sounds.buy();
  if (events & EVENT.DENIED) sounds.denied();
}

function announce() {
  if (!status) return;
  const phase = world.phase;
  const line = phase === PHASE.FIGHTING && world.fightFish
    ? `Fighting a ${world.fightFish.species.name}, ${world.fightFish.kg.toFixed(2)} kilograms, tension ${Math.round(world.tension * 100)} percent.`
    : phase === PHASE.CAUGHT && world.caughtFish
      ? `Caught a ${world.caughtFish.species.name}, ${world.caughtFish.kg.toFixed(2)} kilograms, worth ${world.caughtFish.value} coins.`
      : `${phase}. ${world.catches} fish, ${world.coins} coins, ${world.timeLabel}.`;
  if (status.textContent !== line) status.textContent = line;
}

function handleInput() {
  const key = input.key;
  if (key === 'm') {
    sounds.ensure();
    sounds.toggleMute();
    return;
  }
  switch (world.phase) {
    case PHASE.TITLE:
      if (input.pressed) { sounds.ensure(); world.startDay(); }
      break;
    case PHASE.IDLE:
      if (key === '1' || key === '2' || key === '3') world.selectSpot(['pier', 'reeds', 'deep'][Number(key) - 1]);
      else if (key === 's') world.openShop();
      else if (input.pressed) world.beginCast();
      break;
    case PHASE.CASTING:
      if (input.released) playEvents(world.releaseCast());
      break;
    case PHASE.SINKING:
    case PHASE.NIBBLING:
      if (key === 'r') world.reelIn();
      else if (input.pressed) playEvents(world.strike());
      break;
    case PHASE.BITING:
      if (input.pressed) playEvents(world.strike());
      break;
    case PHASE.SHOP:
      if (key === 's' || key === 'escape') world.closeShop();
      else if (key === '4') playEvents(world.buyGear('rod'));
      else if (key === '5') playEvents(world.buyGear('line'));
      else if (key === '6') playEvents(world.buyGear('bait'));
      break;
    case PHASE.DAYOVER:
      if (input.pressed) { world.day += 1; world.startDay(); }
      break;
    default:
      break;
  }
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleInput();
  const events = world.step(dt, { reel: input.reel });
  playEvents(events);
  renderer.draw(world);
  announce();
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage one fixed scene and draw it once.
  stageShot(shotName, world);
  renderer.draw(world);
  announce();
} else {
  window.addEventListener('resize', () => renderer.resize());
  requestAnimationFrame(frame);
}
