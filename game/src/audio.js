// All sound is synthesised with WebAudio oscillators — no audio files, no
// network, nothing to download. The context only starts after the player's
// first gesture, so browsers never block it, and M mutes everything.
const PENTA = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0];

export function createSoundBank() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicStep = 0;
  let nextNoteAt = 0;

  function ensure() {
    if (ctx !== null) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      nextNoteAt = ctx.currentTime + 0.1;
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, delay) {
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    const amp = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    amp.gain.value = gain;
    src.buffer = buffer;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    /** Catch blip: pitch climbs with the combo, so a hot streak sounds hot. */
    catchMote(combo) {
      if (!ensure()) return;
      const step = Math.min(combo, 24);
      tone(520 + step * 22, 0.12, 'sine', 0.22, 920 + step * 22);
    },
    deflectShard() {
      if (!ensure()) return;
      tone(180, 0.1, 'square', 0.16, 90);
      noise(0.08, 0.14, 0);
    },
    hitShard() {
      if (!ensure()) return;
      tone(140, 0.35, 'sawtooth', 0.3, 55);
      noise(0.25, 0.28, 0);
    },
    feather() {
      if (!ensure()) return;
      tone(660, 0.12, 'sine', 0.2, 660);
      tone(880, 0.12, 'sine', 0.2, 880, 0.09);
      tone(1320, 0.22, 'sine', 0.2, 1320, 0.18);
    },
    frost() {
      if (!ensure()) return;
      tone(980, 0.16, 'triangle', 0.18, 1560);
    },
    dash() {
      if (!ensure()) return;
      noise(0.14, 0.12, 0);
      tone(300, 0.14, 'sine', 0.1, 720);
    },
    waveStart(wave) {
      if (!ensure()) return;
      const base = 392 + Math.min(wave, 8) * 12;
      tone(base, 0.14, 'triangle', 0.2, base);
      tone(base * 1.5, 0.2, 'triangle', 0.2, base * 1.5, 0.12);
    },
    gameOver() {
      if (!ensure()) return;
      tone(392, 0.3, 'triangle', 0.22, 392);
      tone(311, 0.3, 'triangle', 0.22, 311, 0.28);
      tone(233, 0.55, 'triangle', 0.24, 220, 0.56);
    },
    start() {
      if (!ensure()) return;
      tone(523, 0.12, 'triangle', 0.2, 523);
      tone(784, 0.18, 'triangle', 0.2, 784, 0.1);
    },
    /** A soft pentatonic pluck every beat while playing; called each frame. */
    musicTick(playing) {
      if (ctx === null || muted || !playing) return;
      if (ctx.currentTime < nextNoteAt) return;
      const note = PENTA[musicStep % PENTA.length];
      musicStep += 1;
      tone(note, 0.5, 'sine', 0.05, note);
      if (musicStep % 4 === 0) tone(note / 2, 0.7, 'sine', 0.035, note / 2);
      nextNoteAt = ctx.currentTime + 0.42;
    },
  };
}
