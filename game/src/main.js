// EMBER RUSH — entry point. Owns the canvas, the frame loop and the screen
// state machine; the rules live in world.js, the drawing in render.js, the
// sound in audio.js and the controls in input.js.
//
// Screenshot hook: ?shot=start|play|risk|end&seed=N stages one real scene
// and freezes it, so a screenshot is always the same frame for a seed.
import { FIELD } from './config.js';
import { makeRng } from './random.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import {
  EVENT_CATCH,
  EVENT_DASH,
  EVENT_DEFLECT,
  EVENT_FEATHER,
  EVENT_FROST,
  EVENT_HIT,
  EVENT_OVER,
  EVENT_WAVE,
  createWorld,
  resetWorld,
  seedTitleBackdrop,
  stepWorld,
} from './world.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '20261201', 10) || 20261201;
const shotName = params.get('shot');
const rng = makeRng(seed);

const sfx = createSoundBank();
const input = createInput(canvas);
const world = createWorld(rng);
world.best = loadBest();

let frozen = false;
if (shotName !== null) {
  const staged = stageShot(shotName, world);
  world.screen = staged.screen;
  frozen = true;
} else {
  seedTitleBackdrop(world);
}

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('ember-rush-best') || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem('ember-rush-best', String(world.best));
  } catch {
    // Private mode or file:// — the best score just does not persist.
  }
}

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * dpr);
  canvas.height = Math.round(FIELD.height * scale * dpr);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Losing the tab mid-flight pauses the game instead of letting the sky
// fall while nobody is watching.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && world.screen === 'play') world.screen = 'paused';
});

function startGame() {
  sfx.unlock();
  sfx.start();
  resetWorld(world);
  world.best = Math.max(world.best, loadBest());
}

function handleEvents(events) {
  if (events & EVENT_CATCH) sfx.catchMote(world.combo);
  if (events & EVENT_DEFLECT) sfx.deflectShard();
  if (events & EVENT_HIT) sfx.hitShard();
  if (events & EVENT_FEATHER) sfx.feather();
  if (events & EVENT_FROST) sfx.frost();
  if (events & EVENT_DASH) sfx.dash();
  if (events & EVENT_WAVE) sfx.waveStart(world.wave);
  if (events & EVENT_OVER) {
    sfx.gameOver();
    saveBest();
  }
}

function drainActions() {
  let action;
  while ((action = input.takeAction()) !== null) {
    if (action === 'mute') {
      sfx.toggleMute();
    } else if (action === 'pause') {
      if (world.screen === 'play') world.screen = 'paused';
      else if (world.screen === 'paused') world.screen = 'play';
    } else if (action === 'restart') {
      if (world.screen === 'over' || world.screen === 'play' || world.screen === 'paused') startGame();
    } else if (action === 'confirm') {
      if (world.screen === 'title' || world.screen === 'over') startGame();
      else if (world.screen === 'paused') world.screen = 'play';
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  const t = now / 1000;

  if (!frozen) {
    drainActions();
    if (world.screen === 'play') {
      const steer = input.keyAxis() !== 0 ? input.keyAxis() : input.mouseX();
      const events = stepWorld(world, dt, steer, input.dashQueued());
      handleEvents(events);
      sfx.musicTick(true);
    } else {
      sfx.musicTick(false);
      // The title backdrop keeps drifting so the menu feels alive.
      if (world.screen === 'title') {
        for (const item of world.items) {
          item.y += 40 * dt;
          if (item.y > FIELD.height + 30) item.y = -24;
        }
      }
    }
  }
  drawScene(ctx, world, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
