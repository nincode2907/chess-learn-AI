// Sound effects, synthesised with WebAudio: wooden knocks for moves, soft tones for events.
// Nothing here may throw: sound is decoration, the game must never depend on it.
export type SoundKind = 'start' | 'move' | 'capture' | 'check' | 'castle' | 'mistake' | 'brilliant' | 'gameEnd';

const KEY = 'chess-learn-ai.sound';
const MASTER = 0.5;

let enabled = readEnabled();
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function readEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // private window: the choice just doesn't persist
  }
}

function audio(): { ctx: AudioContext; out: GainNode } | null {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = MASTER;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    // Browsers start the context suspended until a user gesture; moves are gestures.
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return master ? { ctx, out: master } : null;
  } catch {
    return null;
  }
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (!noise) {
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.2), c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

/** A piece set down on wood: a pitched thump with a short filtered click on top. */
function knock(c: AudioContext, out: AudioNode, at: number, o: { freq?: number; gain?: number; dur?: number; click?: number } = {}): void {
  const freq = o.freq ?? 190;
  const gain = o.gain ?? 0.55;
  const dur = o.dur ?? 0.08;

  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq * 1.9, at);
  osc.frequency.exponentialRampToValueAtTime(freq, at + 0.028);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.02);

  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = o.click ?? 1700;
  bp.Q.value = 1.1;
  const ng = c.createGain();
  ng.gain.setValueAtTime(gain * 0.5, at);
  ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.035);
  src.connect(bp).connect(ng).connect(out);
  src.start(at);
  src.stop(at + 0.05);
}

/** A soft bell-like note. */
function tone(c: AudioContext, out: AudioNode, at: number, freq: number, dur: number, gain = 0.16, type: OscillatorType = 'sine'): void {
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

export function playSound(kind: SoundKind): void {
  if (!enabled) return;
  try {
    const a = audio();
    if (!a) return;
    const { ctx: c, out } = a;
    const t = c.currentTime + 0.005;
    switch (kind) {
      case 'move':
        knock(c, out, t);
        break;
      case 'capture':
        knock(c, out, t, { freq: 150, gain: 0.7, dur: 0.1, click: 2300 });
        knock(c, out, t + 0.055, { freq: 120, gain: 0.5, dur: 0.11, click: 1200 });
        break;
      case 'castle':
        knock(c, out, t);
        knock(c, out, t + 0.11, { freq: 165, gain: 0.5 });
        break;
      case 'check':
        knock(c, out, t, { gain: 0.5 });
        tone(c, out, t + 0.03, 880, 0.32, 0.11);
        tone(c, out, t + 0.03, 1318.5, 0.26, 0.05);
        break;
      case 'mistake':
        tone(c, out, t, 233.1, 0.26, 0.15, 'triangle');
        tone(c, out, t + 0.16, 174.6, 0.42, 0.15, 'triangle');
        break;
      case 'brilliant':
        [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => tone(c, out, t + i * 0.075, f, 0.5, 0.1));
        break;
      case 'start':
        knock(c, out, t, { freq: 170, gain: 0.4 });
        tone(c, out, t + 0.05, 523.3, 0.3, 0.09);
        tone(c, out, t + 0.17, 784, 0.45, 0.09);
        break;
      case 'gameEnd':
        tone(c, out, t, 392, 0.6, 0.11);
        tone(c, out, t + 0.18, 523.3, 0.6, 0.11);
        tone(c, out, t + 0.36, 659.3, 0.95, 0.12);
        break;
    }
  } catch {
    // never let a sound break a move
  }
}
