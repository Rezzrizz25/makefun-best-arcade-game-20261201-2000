// Everything the player sees: the night sky, the falling things, Pip the
// ember moth, the HUD, and the title / pause / game-over screens. One canvas,
// no images, no fonts from the network — every sprite is drawn in code.
import { FIELD, PALETTE, PLAYER, WAVES } from './config.js';
import { KIND_FEATHER, KIND_FROST, KIND_MOTE, KIND_SHARD, comboMultiplier } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

const STARS = [];
{
  let s = 1234567;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 90; i += 1) {
    STARS.push({ x: next() * FIELD.width, y: next() * 420, r: 0.6 + next() * 1.5, tw: next() * Math.PI * 2 });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5b73' : 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const star of STARS) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + star.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon, top right, with a soft halo.
  ctx.save();
  ctx.shadowColor = PALETTE.moon;
  ctx.shadowBlur = 42;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(822, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(200,170,90,0.5)';
  ctx.beginPath();
  ctx.arc(812, 84, 7, 0, Math.PI * 2);
  ctx.arc(832, 100, 5, 0, Math.PI * 2);
  ctx.fill();

  // Two hill ridges along the bottom, framing the play field.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.lineTo(0, 592);
  ctx.quadraticCurveTo(180, 540, 360, 586);
  ctx.quadraticCurveTo(560, 626, 760, 578);
  ctx.quadraticCurveTo(880, 552, FIELD.width, 590);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.lineTo(0, 616);
  ctx.quadraticCurveTo(240, 586, 480, 612);
  ctx.quadraticCurveTo(720, 636, FIELD.width, 606);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function drawMote(ctx, item) {
  const flicker = 0.75 + 0.25 * Math.sin(item.age * 9 + item.phase);
  ctx.save();
  ctx.shadowColor = PALETTE.mote;
  ctx.shadowBlur = 18 * flicker;
  ctx.fillStyle = PALETTE.mote;
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.moteCore;
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.spin * item.age);
  ctx.shadowColor = PALETTE.shard;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.shard;
  ctx.beginPath();
  ctx.moveTo(0, -item.r - 4);
  ctx.lineTo(item.r * 0.7, 0);
  ctx.lineTo(0, item.r + 4);
  ctx.lineTo(-item.r * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -item.r * 0.45);
  ctx.lineTo(item.r * 0.32, 0);
  ctx.lineTo(0, item.r * 0.45);
  ctx.lineTo(-item.r * 0.32, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx, item) {
  const sway = Math.sin(item.age * 3 + item.phase) * 0.35;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(sway);
  ctx.shadowColor = PALETTE.feather;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.feather;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, 24);
  ctx.stroke();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.ellipse(-3, -6, 4, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFrost(ctx, item) {
  ctx.save();
  ctx.shadowColor = PALETTE.frost;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.frost;
  ctx.beginPath();
  ctx.moveTo(item.x, item.y - 16);
  ctx.quadraticCurveTo(item.x + 12, item.y + 2, item.x, item.y + 12);
  ctx.quadraticCurveTo(item.x - 12, item.y + 2, item.x, item.y - 16);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(item.x - 3, item.y + 1, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawItem(ctx, item) {
  if (item.kind === KIND_MOTE) drawMote(ctx, item);
  else if (item.kind === KIND_SHARD) drawShard(ctx, item);
  else if (item.kind === KIND_FEATHER) drawFeather(ctx, item);
  else if (item.kind === KIND_FROST) drawFrost(ctx, item);
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  const flap = Math.sin(t * 14) * 0.5;
  const blink = p.invulnerable > 0 && Math.floor(t * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, PLAYER.y);
  if (blink) ctx.globalAlpha = 0.35;
  // Warm glow under the moth, so the eye always finds it.
  ctx.save();
  ctx.shadowColor = PALETTE.mothGlow;
  ctx.shadowBlur = 26;
  ctx.fillStyle = 'rgba(255,207,94,0.9)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Wings, flapping, with a darker rim so they read against the sky.
  ctx.fillStyle = PALETTE.mothWing;
  ctx.beginPath();
  ctx.ellipse(-26, -12 - flap * 8, 26, 15 + flap * 6, -0.5 - flap * 0.25, 0, Math.PI * 2);
  ctx.ellipse(26, -12 - flap * 8, 26, 15 + flap * 6, 0.5 + flap * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,50,0,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-26, -14 - flap * 8, 12, 6, -0.5, 0, Math.PI * 2);
  ctx.ellipse(26, -14 - flap * 8, 12, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, -6, 11, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.arc(-4, -18, 2.2, 0, Math.PI * 2);
  ctx.arc(4, -18, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -24);
  ctx.quadraticCurveTo(-10, -34, -14, -32);
  ctx.moveTo(4, -24);
  ctx.quadraticCurveTo(10, -34, 14, -32);
  ctx.stroke();
  // Shield ring when a frost shield is held.
  if (state.shield > 0) {
    ctx.strokeStyle = 'rgba(127,227,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -6, 46, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Dash cooldown pip under the moth.
  const frac = 1 - state.player.cooldown / PLAYER.dashCooldown;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, p.x - 26, PLAYER.y + 34, 52, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = frac >= 1 ? '#ffd166' : '#8f7fc9';
  roundRect(ctx, p.x - 26, PLAYER.y + 34, 52 * Math.max(0, frac), 5, 2.5);
  ctx.fill();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, dead centre at the top, big and amber.
  ctx.fillStyle = 'rgba(10,6,26,0.45)';
  roundRect(ctx, FIELD.width / 2 - 130, 10, 260, 56, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 28);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 58);

  // Lives as hearts, top-left corner.
  for (let i = 0; i < WAVES.startLives; i += 1) {
    drawHeart(ctx, 30 + i * 30, 34, 22, i < state.lives);
  }
  // Shield pips beside the hearts.
  for (let i = 0; i < state.shield; i += 1) {
    ctx.fillStyle = PALETTE.frost;
    ctx.beginPath();
    ctx.arc(126 + i * 20, 34, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', 18, 62);

  // Wave number, top-right corner, in a pill.
  ctx.fillStyle = 'rgba(10,6,26,0.45)';
  roundRect(ctx, FIELD.width - 158, 10, 140, 40, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 88, 38);

  // Combo meter under the score, only while a streak is alive.
  if (state.combo >= 2) {
    const mult = comboMultiplier(state.combo);
    ctx.fillStyle = '#ffb62e';
    ctx.font = '800 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO x${mult}  ·  ${state.combo} IN A ROW`, FIELD.width / 2, 92);
  }

  // Wave banner across the middle when a new wave begins — only while
  // playing, so it never collides with the game-over panel.
  if (state.banner > 0 && state.screen === 'play') {
    const a = Math.min(1, state.banner / 0.6);
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '800 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, FIELD.height / 2 - 40);
    ctx.fillStyle = '#ffb62e';
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`faster sky — sharper cinders  ·  wave bonus +${state.waveBonus}`, FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,26,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb62e';
  ctx.font = '800 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBER RUSH', FIELD.width / 2, 190);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Pip the ember moth harvests the falling fire.', FIELD.width / 2, 232);
  ctx.fillText('Catch the gold motes. Dodge the red cinders.', FIELD.width / 2, 262);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '400 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('← → or A / D to fly  ·  move the mouse to steer  ·  SPACE or CLICK to dash', FIELD.width / 2, 316);
  ctx.fillText('Dash through a cinder to shatter it (+25).  A golden feather is worth 250.', FIELD.width / 2, 344);
  ctx.fillText('Frost drops grant a shield.  Miss a mote and your combo breaks.', FIELD.width / 2, 372);
  ctx.fillStyle = '#ffb62e';
  ctx.font = '800 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK TO FLY', FIELD.width / 2, 440);
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST  ${state.best}`, FIELD.width / 2, 480);
  }
  ctx.fillStyle = 'rgba(201,184,240,0.8)';
  ctx.font = '400 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('P pause  ·  M mute  ·  an original game — its own art, sounds and names', FIELD.width / 2, 596);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,6,26,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 48px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P or click to keep flying', FIELD.width / 2, FIELD.height / 2 + 30);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,26,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5b73';
  ctx.font = '800 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 210);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('THE NIGHT KEEPS THE LAST EMBER', FIELD.width / 2, 246);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 310);
  ctx.fillStyle = '#ffb62e';
  ctx.font = '800 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 372);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${state.wave}  ·  ${state.motesCaught} MOTES  ·  BEST COMBO x${comboMultiplier(state.maxCombo)}`, FIELD.width / 2, 414);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#7fe3ff';
    ctx.font = '800 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('★ NEW BEST ★', FIELD.width / 2, 452);
  } else {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST  ${state.best}`, FIELD.width / 2, 452);
  }
  ctx.fillStyle = '#ffb62e';
  ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 512);
}

/** Draw one frame of the game at time `t` (seconds). */
export function drawScene(ctx, state, t) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 7;
    ctx.translate((Math.sin(t * 91) * s) | 0, (Math.cos(t * 113) * s) | 0);
  }
  drawBackground(ctx, t);
  for (const item of state.items) drawItem(ctx, item);
  drawParticles(ctx, state);
  if (state.screen !== SCREEN_TITLE) drawPlayer(ctx, state, t);
  drawHud(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (state.screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
  ctx.restore();
}
