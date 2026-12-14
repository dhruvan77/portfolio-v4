import type { AmbienceId } from './audioConfig';
import { createPannerNode, getStudioBuffers } from './studioDsp';

interface AmbienceBedProfile {
  filterType: BiquadFilterType;
  baseFreq: number;
  q: number;
  bedGain: number;
  lfoRate: number;
  lfoDepth: number;
  eventMinMs: number;
  eventMaxMs: number;
}

const BED_PROFILES: Record<AmbienceId, AmbienceBedProfile> = {
  overview: {
    filterType: 'bandpass',
    baseFreq: 520,
    q: 0.7,
    bedGain: 0.14,
    lfoRate: 0.14,
    lfoDepth: 220,
    eventMinMs: 3800,
    eventMaxMs: 8200,
  },
  workshop: {
    filterType: 'lowpass',
    baseFreq: 380,
    q: 0.9,
    bedGain: 0.1,
    lfoRate: 0.22,
    lfoDepth: 85,
    eventMinMs: 3200,
    eventMaxMs: 7400,
  },
  'digital-city': {
    filterType: 'bandpass',
    baseFreq: 420,
    q: 1.1,
    bedGain: 0.11,
    lfoRate: 0.18,
    lfoDepth: 110,
    eventMinMs: 4000,
    eventMaxMs: 8500,
  },
  library: {
    filterType: 'lowpass',
    baseFreq: 280,
    q: 0.7,
    bedGain: 0.08,
    lfoRate: 0.08,
    lfoDepth: 45,
    eventMinMs: 4200,
    eventMaxMs: 8800,
  },
  'experimental-island': {
    filterType: 'bandpass',
    baseFreq: 640,
    q: 0.65,
    bedGain: 0.15,
    lfoRate: 0.12,
    lfoDepth: 290,
    eventMinMs: 3600,
    eventMaxMs: 7800,
  },
  'story-house': {
    filterType: 'lowpass',
    baseFreq: 340,
    q: 0.8,
    bedGain: 0.1,
    lfoRate: 0.16,
    lfoDepth: 70,
    eventMinMs: 2800,
    eventMaxMs: 6500,
  },
  'connection-station': {
    filterType: 'bandpass',
    baseFreq: 580,
    q: 0.65,
    bedGain: 0.16,
    lfoRate: 0.11,
    lfoDepth: 280,
    eventMinMs: 4600,
    eventMaxMs: 9200,
  },
};

/**
 * Environmental soundscape session combining:
 * 1) A gentle, organically breathing noise-sculpted air/wind/wave bed
 * 2) Randomized, non-repetitive spatialized ambient one-shots (birds, clockwork, page turns, hearth crackles, lighthouse bell)
 */
export class AmbienceSession {
  public readonly ambienceId: AmbienceId;
  public readonly outputGain: GainNode;
  private readonly ctx: AudioContext;
  private readonly profile: AmbienceBedProfile;
  private noiseSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private eventTimeout: number | null = null;
  private disposed = false;

  constructor(ctx: AudioContext, ambienceId: AmbienceId, destination: AudioNode) {
    this.ctx = ctx;
    this.ambienceId = ambienceId;
    this.profile = BED_PROFILES[ambienceId];

    this.outputGain = ctx.createGain();
    this.outputGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.outputGain.connect(destination);
  }

  public start(fadeInSec = 1.8): void {
    if (this.disposed) return;
    const now = this.ctx.currentTime;
    const buffers = getStudioBuffers(this.ctx);

    // Continuous gentle air/wind/ocean bed
    const src = this.ctx.createBufferSource();
    src.buffer = buffers.pinkNoise;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = this.profile.filterType;
    filter.frequency.setValueAtTime(this.profile.baseFreq, now);
    filter.Q.value = this.profile.q;

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = this.profile.lfoRate;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = this.profile.lfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const bedGain = this.ctx.createGain();
    bedGain.gain.value = this.profile.bedGain;

    src.connect(filter);
    filter.connect(bedGain);
    bedGain.connect(this.outputGain);

    src.start(now);
    lfo.start(now);
    this.noiseSource = src;
    this.lfoOsc = lfo;

    this.outputGain.gain.cancelScheduledValues(now);
    this.outputGain.gain.setValueAtTime(0.0001, now);
    this.outputGain.gain.linearRampToValueAtTime(1.0, now + Math.max(0.1, fadeInSec));

    this.scheduleNextEvent(1200 + Math.random() * 1800);
  }

  private scheduleNextEvent(delayOverrideMs?: number): void {
    if (this.disposed) return;
    const delay =
      delayOverrideMs ??
      this.profile.eventMinMs +
        Math.random() * (this.profile.eventMaxMs - this.profile.eventMinMs);

    this.eventTimeout = window.setTimeout(() => {
      if (this.disposed) return;
      if (this.ctx.state === 'running') {
        this.triggerAmbientEvent();
      }
      this.scheduleNextEvent();
    }, delay);
  }

  private triggerAmbientEvent(): void {
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.1;

    switch (this.ambienceId) {
      case 'overview':
        this.playMeadowBird(now, pan);
        break;
      case 'workshop':
        if (Math.random() < 0.55) {
          this.playClockworkTick(now, pan);
        } else {
          this.playSoftSteamPuff(now, pan);
        }
        break;
      case 'digital-city':
        if (Math.random() < 0.6) {
          this.playCityGlassChime(now, pan);
        } else {
          this.playMonorailGlide(now, pan);
        }
        break;
      case 'library':
        if (Math.random() < 0.65) {
          this.playPageTurn(now, pan);
        } else {
          this.playQuietWoodCreak(now, pan);
        }
        break;
      case 'experimental-island':
        if (Math.random() < 0.5) {
          this.playCrystalWindChime(now, pan);
        } else {
          this.playMeadowBird(now, pan, 1.12);
        }
        break;
      case 'story-house':
        this.playHearthCrackle(now, pan);
        break;
      case 'connection-station':
        if (Math.random() < 0.45) {
          this.playDistantHarborBell(now, pan);
        } else {
          this.playSoftSteamPuff(now, pan, 0.7);
        }
        break;
    }
  }

  private playMeadowBird(now: number, pan: number, pitchScale = 1): void {
    const panner = createPannerNode(this.ctx, pan);
    panner.connect(this.outputGain);

    const syllables = Math.random() < 0.5 ? 2 : 3;
    const base = (1350 + Math.random() * 520) * pitchScale;

    for (let i = 0; i < syllables; i++) {
      const start = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * (i === 1 ? 1.15 : 1.0), start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.32, start + 0.055);
      osc.frequency.exponentialRampToValueAtTime(base * 0.96, start + 0.12);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.045, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);

      osc.connect(env);
      env.connect(panner);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  private playClockworkTick(now: number, pan: number): void {
    const panner = createPannerNode(this.ctx, pan);
    panner.connect(this.outputGain);

    const ticks = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < ticks; i++) {
      const t = now + i * 0.18;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 920 : 760, t);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.032, t + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      osc.connect(env);
      env.connect(panner);
      osc.start(t);
      osc.stop(t + 0.055);
    }
  }

  private playSoftSteamPuff(now: number, pan: number, volumeScale = 1): void {
    const buffers = getStudioBuffers(this.ctx);
    const src = this.ctx.createBufferSource();
    src.buffer = buffers.pinkNoise;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(720, now + 0.45);
    bp.Q.value = 1.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055 * volumeScale, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    const panner = createPannerNode(this.ctx, pan);
    src.connect(bp);
    bp.connect(env);
    env.connect(panner);
    panner.connect(this.outputGain);

    src.start(now, Math.random() * 2, 0.55);
  }

  private playCityGlassChime(now: number, pan: number): void {
    const panner = createPannerNode(this.ctx, pan);
    panner.connect(this.outputGain);
    const freqs = [587.33, 880, 1174.66];
    const freq = freqs[Math.floor(Math.random() * freqs.length)];
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.028, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    osc.connect(env);
    env.connect(panner);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  private playMonorailGlide(now: number, pan: number): void {
    const buffers = getStudioBuffers(this.ctx);
    const src = this.ctx.createBufferSource();
    src.buffer = buffers.pinkNoise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.linearRampToValueAtTime(620, now + 0.7);
    bp.frequency.linearRampToValueAtTime(280, now + 1.5);
    bp.Q.value = 2.4;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.05, now + 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

    const panner = createPannerNode(this.ctx, pan);
    src.connect(bp);
    bp.connect(env);
    env.connect(panner);
    panner.connect(this.outputGain);
    src.start(now, Math.random() * 2, 1.65);
  }

  private playPageTurn(now: number, pan: number): void {
    const buffers = getStudioBuffers(this.ctx);
    const src = this.ctx.createBufferSource();
    src.buffer = buffers.pinkNoise;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2200, now);
    hp.frequency.exponentialRampToValueAtTime(3600, now + 0.14);
    hp.Q.value = 1.2;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.048, now + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    const panner = createPannerNode(this.ctx, pan);
    src.connect(hp);
    hp.connect(env);
    env.connect(panner);
    panner.connect(this.outputGain);
    src.start(now, Math.random() * 2, 0.28);
  }

  private playQuietWoodCreak(now: number, pan: number): void {
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.22);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.026, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    const panner = createPannerNode(this.ctx, pan);
    osc.connect(lp);
    lp.connect(env);
    env.connect(panner);
    panner.connect(this.outputGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playCrystalWindChime(now: number, pan: number): void {
    const panner = createPannerNode(this.ctx, pan);
    panner.connect(this.outputGain);
    const notes = [1046.5, 1174.66, 1318.5, 1479.98];
    const count = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const start = now + i * (0.14 + Math.random() * 0.12);
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.032, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
      osc.connect(env);
      env.connect(panner);
      osc.start(start);
      osc.stop(start + 1.2);
    }
  }

  private playHearthCrackle(now: number, pan: number): void {
    const buffers = getStudioBuffers(this.ctx);
    const pops = 2 + Math.floor(Math.random() * 3);
    const panner = createPannerNode(this.ctx, pan * 0.5);
    panner.connect(this.outputGain);

    for (let i = 0; i < pops; i++) {
      const t = now + i * (0.11 + Math.random() * 0.24);
      const src = this.ctx.createBufferSource();
      src.buffer = buffers.whiteNoise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800 + Math.random() * 2400;
      bp.Q.value = 2.2;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.034, t + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);

      src.connect(bp);
      bp.connect(env);
      env.connect(panner);
      src.start(t, Math.random() * 0.8, 0.035);
    }
  }

  private playDistantHarborBell(now: number, pan: number): void {
    const panner = createPannerNode(this.ctx, pan);
    panner.connect(this.outputGain);
    const partials = [
      { f: 440, g: 0.028 },
      { f: 882, g: 0.011 },
    ];
    partials.forEach((p) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(p.g, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
      osc.connect(env);
      env.connect(panner);
      osc.start(now);
      osc.stop(now + 2.2);
    });
  }

  public fadeOutAndDispose(fadeOutSec = 1.8): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.eventTimeout !== null) {
      window.clearTimeout(this.eventTimeout);
      this.eventTimeout = null;
    }

    const now = this.ctx.currentTime;
    const dur = Math.max(0.08, fadeOutSec);
    try {
      this.outputGain.gain.cancelScheduledValues(now);
      this.outputGain.gain.setValueAtTime(Math.max(0.0001, this.outputGain.gain.value), now);
      this.outputGain.gain.linearRampToValueAtTime(0.0001, now + dur);
    } catch {
      // Ignore
    }

    window.setTimeout(() => {
      try {
        this.noiseSource?.stop();
        this.lfoOsc?.stop();
        this.outputGain.disconnect();
      } catch {
        // Ignore
      }
    }, Math.ceil((dur + 0.25) * 1000));
  }

  public disposeImmediate(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.eventTimeout !== null) {
      window.clearTimeout(this.eventTimeout);
      this.eventTimeout = null;
    }
    try {
      this.noiseSource?.stop();
      this.lfoOsc?.stop();
      this.outputGain.disconnect();
    } catch {
      // Ignore
    }
  }
}
