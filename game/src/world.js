// The whole game state and its rules: spawning, falling, catching, dying,
// waves, combos and the dash. Rendering never touches these numbers except
// to draw them, and input never touches them except through stepWorld.
import { CHANCE, FALL, FIELD, PLAYER, SCORE, SPAWN, WAVES } from './config.js';
import { chance, range } from './random.js';

export const KIND_MOTE = 'mote';
export const KIND_SHARD = 'shard';
export const KIND_FEATHER = 'feather';
export const KIND_FROST = 'frost';

export const EVENT_NONE = 0;
export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_FEATHER = 4;
export const EVENT_FROST = 8;
export const EVENT_DEFLECT = 16;
export const EVENT_WAVE = 32;
export const EVENT_OVER = 64;
export const EVENT_DASH = 128;
export const EVENT_MISS = 256;

const CATCH_BAND = 34;

/** The score multiplier for a combo streak: +1 every 8 catches, capped at 5x. */
export function comboMultiplier(combo) {
  return Math.min(1 + Math.floor(combo / SCORE.comboStep), SCORE.comboMax);
}

export function createWorld(rng) {
  const state = {
    screen: 'title',
    score: 0,
    best: 0,
    lives: WAVES.startLives,
    shield: 0,
    wave: 1,
    waveTime: 0,
    banner: 0,
    waveBonus: 0,
    combo: 0,
    maxCombo: 0,
    player: { x: FIELD.width / 2, vx: 0, dash: 0, cooldown: 0, invulnerable: 0 },
    items: [],
    particles: [],
    spawnTimer: 0.6,
    shake: 0,
    time: 0,
    motesCaught: 0,
    shardsHit: 0,
    feathersCaught: 0,
  };
  state.rng = rng;
  return state;
}

export function resetWorld(state) {
  const best = state.best;
  const fresh = createWorld(state.rng);
  Object.assign(state, fresh);
  state.best = best;
  state.screen = 'play';
}

function spawnItem(state) {
  const rng = state.rng;
  const wave = state.wave;
  const roll = rng();
  let kind = KIND_MOTE;
  const shardChance = Math.min(CHANCE.shardBase + CHANCE.shardPerWave * (wave - 1), CHANCE.shardMax);
  if (roll < shardChance) kind = KIND_SHARD;
  else if (wave >= 2 && roll < shardChance + CHANCE.feather) kind = KIND_FEATHER;
  else if (state.shield < WAVES.maxShield && roll < shardChance + CHANCE.feather + CHANCE.frost) kind = KIND_FROST;

  let vy;
  if (kind === KIND_SHARD) vy = FALL.shardBase + FALL.shardPerWave * (wave - 1) + range(rng, 0, 60);
  else if (kind === KIND_FEATHER) vy = FALL.feather;
  else if (kind === KIND_FROST) vy = FALL.frost;
  else vy = FALL.moteBase + FALL.motePerWave * (wave - 1) + range(rng, 0, 50);

  state.items.push({
    kind,
    x: range(rng, SPAWN.edgeMargin, FIELD.width - SPAWN.edgeMargin),
    y: -24,
    vy,
    vx: kind === KIND_MOTE ? range(rng, -14, 14) : 0,
    r: kind === KIND_FEATHER ? 20 : kind === KIND_SHARD ? 16 : 12,
    phase: range(rng, 0, Math.PI * 2),
    spin: range(rng, -1.4, 1.4),
    age: 0,
  });
}

function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng() * Math.PI * 2;
    const v = range(state.rng, speed * 0.3, speed);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: range(state.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(state.rng, 2, 5),
      color,
    });
  }
}

/** Advance the world one frame. `steer` is -1/0/1 or a target x; returns events. */
export function stepWorld(state, dt, steer, wantDash) {
  const rng = state.rng;
  let events = EVENT_NONE;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 2.4);

  const p = state.player;
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);

  // Steering: keys give a direction, the mouse gives a target to chase.
  let targetVx = 0;
  if (typeof steer === 'number' && Math.abs(steer) > 1.5) {
    const dx = steer - p.x;
    targetVx = Math.max(-PLAYER.speed, Math.min(PLAYER.speed, dx * 9));
  } else if (steer === -1 || steer === 1) {
    targetVx = steer * PLAYER.speed;
  }
  if (p.dash > 0) {
    p.dash -= dt;
    const dir = targetVx !== 0 ? Math.sign(targetVx) : (p.vx !== 0 ? Math.sign(p.vx) : 1);
    p.vx = dir * PLAYER.dashSpeed;
  } else {
    const accel = 4200;
    if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + accel * dt);
    else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - accel * dt);
  }
  if (wantDash && p.cooldown <= 0 && p.dash <= 0) {
    p.dash = PLAYER.dashTime;
    p.cooldown = PLAYER.dashCooldown;
    p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.08);
    events |= EVENT_DASH;
  }
  p.x = Math.max(PLAYER.width / 2, Math.min(FIELD.width - PLAYER.width / 2, p.x + p.vx * dt));

  // Waves: every 30 seconds the sky gets faster and meaner — and surviving
  // one pays a bonus, so pushing through a hard wave is worth the risk.
  state.waveTime += dt;
  if (state.waveTime >= WAVES.seconds) {
    state.waveTime -= WAVES.seconds;
    state.wave += 1;
    state.waveBonus = 25 * state.wave;
    state.score += state.waveBonus;
    state.banner = WAVES.bannerTime;
    events |= EVENT_WAVE;
  }
  state.banner = Math.max(0, state.banner - dt);

  // Spawning quickens with the wave.
  const interval = Math.max(SPAWN.minInterval, SPAWN.baseInterval - SPAWN.perWave * (state.wave - 1));
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnItem(state);
    state.spawnTimer = interval * range(rng, 0.75, 1.25);
  }

  // Falling, wobbling, catching, missing.
  const catchY = PLAYER.y - CATCH_BAND;
  const halfW = PLAYER.width / 2;
  for (let i = state.items.length - 1; i >= 0; i -= 1) {
    const item = state.items[i];
    item.age += dt;
    item.y += item.vy * dt;
    item.x += (item.vx + Math.sin(item.age * 2.2 + item.phase) * FALL.wobble * 0.4) * dt;
    if (item.x < 12) item.x = 12;
    if (item.x > FIELD.width - 12) item.x = FIELD.width - 12;

    const inBand = item.y > catchY - item.r && item.y < PLAYER.y + 18;
    const inReach = Math.abs(item.x - p.x) < halfW + item.r;
    if (inBand && inReach) {
      if (item.kind === KIND_SHARD) {
        if (p.dash > 0 || p.invulnerable > 0) {
          state.score += SCORE.deflect * comboMultiplier(state.combo);
          burst(state, item.x, item.y, '#ff8a94', 14, 260);
          state.items.splice(i, 1);
          events |= EVENT_DEFLECT;
        } else if (state.shield > 0) {
          state.shield -= 1;
          p.invulnerable = 1.1;
          burst(state, item.x, item.y, '#7fe3ff', 16, 240);
          state.items.splice(i, 1);
          events |= EVENT_FROST;
        } else {
          state.lives -= 1;
          state.shardsHit += 1;
          state.combo = 0;
          state.shake = 1;
          p.invulnerable = 1.4;
          burst(state, p.x, PLAYER.y - 10, '#ff3b4e', 26, 340);
          state.items.splice(i, 1);
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.screen = 'over';
            state.best = Math.max(state.best, state.score);
            events |= EVENT_OVER;
          }
        }
      } else if (item.kind === KIND_MOTE) {
        state.combo += 1;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.motesCaught += 1;
        state.score += SCORE.mote * comboMultiplier(state.combo);
        burst(state, item.x, item.y, '#ffcf5e', 8, 180);
        state.items.splice(i, 1);
        events |= EVENT_CATCH;
      } else if (item.kind === KIND_FEATHER) {
        state.feathersCaught += 1;
        state.score += SCORE.feather * comboMultiplier(state.combo);
        burst(state, item.x, item.y, '#fff0b0', 22, 300);
        state.items.splice(i, 1);
        events |= EVENT_FEATHER;
      } else if (item.kind === KIND_FROST) {
        if (state.shield >= WAVES.maxShield) {
          // A shield already full melts the frost into points instead.
          state.score += 50 * comboMultiplier(state.combo);
          burst(state, item.x, item.y, '#7fe3ff', 12, 200);
          events |= EVENT_FROST;
        } else {
          state.shield = Math.min(WAVES.maxShield, state.shield + 1);
          burst(state, item.x, item.y, '#7fe3ff', 12, 200);
          events |= EVENT_FROST;
        }
        state.items.splice(i, 1);
      }
      continue;
    }
    if (item.y > FIELD.height + 30) {
      if (item.kind === KIND_MOTE) {
        state.combo = 0;
        events |= EVENT_MISS;
      }
      state.items.splice(i, 1);
    }
  }

  // Particles drift and fade.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  return events;
}

/** A fresh title-screen backdrop: a few motes drifting, nothing to catch. */
export function seedTitleBackdrop(state) {
  resetWorld(state);
  state.screen = 'title';
  for (let i = 0; i < 7; i += 1) {
    state.items.push({
      kind: i % 3 === 0 ? KIND_SHARD : KIND_MOTE,
      x: range(state.rng, 60, FIELD.width - 60),
      y: range(state.rng, 40, 420),
      vy: 40,
      vx: 0,
      r: 12,
      phase: range(state.rng, 0, Math.PI * 2),
      spin: 0,
      age: 0,
    });
  }
}
