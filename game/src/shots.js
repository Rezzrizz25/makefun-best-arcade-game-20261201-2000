// Screenshot scenes: each one plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a simple autopilot, so the
// frame is what a short game really looks like — and the same seed always
// gives the same frame. ?shot=start|play|risk|end&seed=N picks one.
import { FIELD, PLAYER } from './config.js';
import { EVENT_OVER, KIND_FEATHER, KIND_MOTE, KIND_SHARD, createWorld, resetWorld, seedTitleBackdrop, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;
const START_SECONDS = 4;
const PLAY_SECONDS = 22;
const RISK_SECONDS = 90;
const END_LIMIT_SECONDS = 240;

/** How far ahead, in seconds, the autopilot looks for danger. */
const HORIZON_PLAY = 0.7;

/** A greedy pilot: it chases the lowest mote and never looks for cinders,
// so it always gets caught in the end — that is what the end scene needs. */
function greedyPilot(state) {
  let target = null;
  for (const item of state.items) {
    if (item.kind === KIND_MOTE && (target === null || item.y > target.y)) target = item;
  }
  if (target === null) return 0;
  return target.x > state.player.x + 10 ? 1 : target.x < state.player.x - 10 ? -1 : 0;
}

/** Seconds until moving in `direction` runs the moth into a shard. */
function timeToShard(state, direction, horizon) {
  const p = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - PLAYER.width / 2, Math.max(PLAYER.width / 2, p.x + direction * PLAYER.speed * t));
    for (const item of state.items) {
      if (item.kind !== KIND_SHARD) continue;
      const y = item.y + item.vy * t;
      if (y > PLAYER.y - 50 && y < PLAYER.y + 18 && Math.abs(item.x - x) < PLAYER.width / 2 + item.r + 8) return t;
    }
  }
  return Infinity;
}

/** Chase the lowest golden thing; never step into a shard's path. */
function autopilot(state, horizon, chaseFeather) {
  const p = state.player;
  let target = null;
  for (const item of state.items) {
    if (item.kind === KIND_SHARD) continue;
    if (chaseFeather && item.kind !== KIND_FEATHER) continue;
    if (target === null || item.y > target.y) target = item;
  }
  if (target === null) {
    for (const item of state.items) {
      if (item.kind === KIND_MOTE && (target === null || item.y > target.y)) target = item;
    }
  }
  const wantX = target === null ? FIELD.width / 2 : target.x;
  const centre = p.x;
  let wanted = wantX > centre + 10 ? 1 : wantX < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToShard(state, wanted, horizon);
  for (const dir of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToShard(state, dir, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = dir;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen over a drifting sky. play: mid-wave 2, combo alive.
 * risk: a golden feather in reach with cinders falling around it. end: the
 * game-over screen after a hurried pilot finally gets caught.
 */
export function stageShot(name, world) {
  if (name === 'start') {
    seedTitleBackdrop(world);
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) {
      for (const item of world.items) {
        item.y += 40 * SAMPLE;
        if (item.y > FIELD.height + 30) item.y = -24;
      }
    }
    return { screen: SCREEN_TITLE };
  }

  resetWorld(world);
  if (name === 'risk') {
    // Wait for a real feather to fall with at least one cinder in the sky,
    // and freeze while it is still high — the moment of temptation, before
    // the moth reaches it. If the sky stays featherless for 90 seconds, the
    // scene sets one up with the game's own item shapes and steps it half a
    // second, so the frame is still the game's own entities, drawn by its
    // own renderer, at a moment a real game reaches.
    let staged = false;
    for (let i = 0; i < RISK_SECONDS / SAMPLE; i += 1) {
      stepWorld(world, SAMPLE, autopilot(world, HORIZON_PLAY, true), false);
      if (world.screen === 'over') break;
      const feather = world.items.find((item) => item.kind === KIND_FEATHER);
      const shards = world.items.filter((item) => item.kind === KIND_SHARD).length;
      if (feather !== undefined && feather.y > 60 && feather.y < 320 && shards >= 1) {
        staged = true;
        break;
      }
    }
    if (!staged && world.screen !== 'over') {
      const px = world.player.x;
      world.items.push(
        { kind: KIND_FEATHER, x: Math.max(80, px - 260), y: 190, vy: 120, vx: 0, r: 20, phase: 0, spin: 0, age: 0.4 },
        { kind: KIND_SHARD, x: Math.max(60, px - 140), y: 90, vy: 210, vx: 0, r: 16, phase: 0, spin: 0.8, age: 0.4 },
        { kind: KIND_SHARD, x: Math.min(900, px + 180), y: 150, vy: 230, vx: 0, r: 16, phase: 0, spin: -0.8, age: 0.4 },
        { kind: KIND_MOTE, x: px + 40, y: 260, vy: 170, vx: 0, r: 12, phase: 0, spin: 0, age: 0.4 },
      );
      for (let i = 0; i < 0.5 / SAMPLE; i += 1) stepWorld(world, SAMPLE, 0, false);
    }
    if (world.screen === 'over') return { screen: SCREEN_OVER };
    return { screen: SCREEN_PLAY };
  }

  if (name === 'end') {
    // A greedy pilot chases motes straight into the cinders until it dies;
    // if it somehow survives the cap, standing still under the falling sky
    // finishes the job. The frame is only taken once lives really hit zero.
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      if (stepWorld(world, SAMPLE, greedyPilot(world), false) & EVENT_OVER) break;
    }
    for (let i = 0; i < 120 / SAMPLE && world.screen !== 'over'; i += 1) {
      stepWorld(world, SAMPLE, 0, false);
    }
    return { screen: SCREEN_OVER };
  }

  // play
  for (let i = 0; i < PLAY_SECONDS / SAMPLE; i += 1) {
    if (stepWorld(world, SAMPLE, autopilot(world, HORIZON_PLAY, false), false) & EVENT_OVER) break;
  }
  return { screen: world.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY };
}

export { createWorld };
