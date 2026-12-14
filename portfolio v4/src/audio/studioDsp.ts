/**
 * Shared studio DSP helpers & cached AudioBuffers.
 * Buffers are generated once per AudioContext and reused across all music,
 * ambience, and SFX voices for minimal memory footprint and zero GC churn.
 */

export interface StudioBuffers {
  reverbImpulse: AudioBuffer;
  pinkNoise: AudioBuffer;
  whiteNoise: AudioBuffer;
}

const bufferCache = new WeakMap<AudioContext, StudioBuffers>();

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Generates a warm, silky studio hall stereo impulse response (~2.1s)
 * with gentle high-frequency damping so orchestral strings, felt piano,
 * and celesta chimes sound lush rather than metallic.
 */
function buildHallImpulse(ctx: AudioContext, durationSec = 2.1, decay = 2.8): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    let seed = ch === 0 ? 19387 : 48271;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 1073741823 - 1;
    };

    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Soft early-reflection swell + smooth exponential tail
      const preDelayEnv = i < sampleRate * 0.018 ? i / (sampleRate * 0.018) : 1;
      const env = preDelayEnv * Math.pow(1 - t, decay);
      const raw = nextRand();
      // One-pole low-pass damping increases over time like real wood/stone halls
      const damp = 0.24 - t * 0.14;
      lp = lp + damp * (raw - lp);
      data[i] = lp * env * 0.65;
    }
  }
  return buffer;
}

/**
 * Warm Paul Kellet pink noise buffer (4 seconds, loopable) for natural wind,
 * waves, brush percussion, paper rustles, and soft organic transients.
 */
function buildPinkNoise(ctx: AudioContext, durationSec = 4.0): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let seed = ch === 0 ? 7331 : 29173;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 1073741823 - 1;
    };

    for (let i = 0; i < length; i++) {
      const white = nextRand();
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
      b6 = white * 0.115926;
    }

    // Crossfade loop ends (64ms) for seamless click-free looping
    const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.064), Math.floor(length / 4));
    for (let i = 0; i < fadeSamples; i++) {
      const w = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      data[i] = data[i] * w + data[tailIdx] * (1 - w);
    }
  }
  return buffer;
}

function buildWhiteNoise(ctx: AudioContext, durationSec = 1.5): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 91823;
  for (let i = 0; i < length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed - 1) / 1073741823 - 1;
  }
  return buffer;
}

export function getStudioBuffers(ctx: AudioContext): StudioBuffers {
  const cached = bufferCache.get(ctx);
  if (cached) return cached;
  const created: StudioBuffers = {
    reverbImpulse: buildHallImpulse(ctx),
    pinkNoise: buildPinkNoise(ctx),
    whiteNoise: buildWhiteNoise(ctx),
  };
  bufferCache.set(ctx, created);
  return created;
}

export function createPannerNode(ctx: AudioContext, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    return panner;
  }
  return ctx.createGain();
}
