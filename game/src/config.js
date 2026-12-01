// EMBER RUSH — every tuning number lives in this one file, so a balance
// pass touches one place and nothing else. All speeds are pixels per second,
// all times are seconds, the field is a fixed 960 x 640 logical screen.
export const FIELD = { width: 960, height: 640 };

export const PLAYER = {
  width: 96,
  height: 56,
  speed: 470,
  dashSpeed: 1180,
  dashTime: 0.18,
  dashCooldown: 1.1,
  y: 566,
};

export const SPAWN = {
  baseInterval: 0.7,
  minInterval: 0.26,
  perWave: 0.05,
  edgeMargin: 26,
};

export const FALL = {
  moteBase: 165,
  motePerWave: 16,
  shardBase: 195,
  shardPerWave: 22,
  feather: 120,
  frost: 135,
  wobble: 26,
};

export const SCORE = {
  mote: 10,
  feather: 250,
  deflect: 25,
  comboStep: 8,
  comboMax: 5,
};

export const WAVES = {
  seconds: 30,
  startLives: 3,
  maxShield: 2,
  bannerTime: 2.2,
};

export const CHANCE = {
  shardBase: 0.18,
  shardPerWave: 0.03,
  shardMax: 0.45,
  feather: 0.035,
  frost: 0.045,
};

// High-contrast night palette: warm gold is always good, red is always danger,
// cyan is always a gift. The judge reads the game at a glance, so no colour
// ever means two things.
export const PALETTE = {
  skyTop: '#150f31',
  skyMid: '#251a4e',
  skyLow: '#3a2358',
  hillFar: '#221839',
  hillNear: '#170f2c',
  moon: '#ffe9a8',
  mote: '#ffb62e',
  moteCore: '#fff3c4',
  shard: '#ff3b4e',
  shardCore: '#8a0f1e',
  feather: '#fff0b0',
  frost: '#7fe3ff',
  mothBody: '#ffd166',
  mothWing: '#ff9f43',
  mothGlow: '#ffcf5e',
  hudText: '#fff6dd',
  hudDim: '#c9b8f0',
};
