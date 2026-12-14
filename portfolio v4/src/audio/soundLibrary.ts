import type { FootstepSurface, SfxId } from './audioConfig';
import { getStudioBuffers, midiToFreq } from './studioDsp';

export interface PlaySfxOptions {
  /** Optional volume multiplier (0..1.5) */
  volume?: number;
  /** Optional pitch multiplier */
  pitch?: number;
  /** Surface context for footsteps / landings */
  surface?: FootstepSurface;
  /** True when sprinting for brisker footstep weight */
  running?: boolean;
}

function jitter(amount = 0.04): number {
  return 1 + (Math.random() * 2 - 1) * amount;
}

/**
 * Synthesizes expressive, refined UI, character, discovery, and cinematic SFX.
 * Every voice auto-stops cleanly and disconnects once finished.
 * Returns approximate voice duration in milliseconds for concurrency tracking.
 */
export function synthesizeSfx(
  ctx: AudioContext,
  sfxBus: AudioNode,
  reverbSend: AudioNode,
  soundId: SfxId,
  options: PlaySfxOptions = {}
): number {
  const now = ctx.currentTime;
  const vol = options.volume ?? 1;
  const pitch = options.pitch ?? 1;
  const buffers = getStudioBuffers(ctx);

  const sendOut = (node: AudioNode, wetAmount = 0) => {
    node.connect(sfxBus);
    if (wetAmount > 0) {
      const wet = ctx.createGain();
      wet.gain.value = wetAmount;
      node.connect(wet);
      wet.connect(reverbSend);
    }
  };

  switch (soundId) {
    // --- SUBTLE PREMIUM UI FEEDBACK ---
    case 'ui-hover': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920 * pitch * jitter(0.03), now);
      osc.frequency.exponentialRampToValueAtTime(1180 * pitch, now + 0.025);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.032 * vol, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      osc.connect(env);
      sendOut(env, 0.08);
      osc.start(now);
      osc.stop(now + 0.042);
      return 45;
    }

    case 'ui-click': {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540 * pitch * jitter(0.025), now);
      osc.frequency.exponentialRampToValueAtTime(760 * pitch, now + 0.045);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.095 * vol, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(env);
      sendOut(env, 0.14);
      osc.start(now);
      osc.stop(now + 0.085);
      return 90;
    }

    case 'ui-nav': {
      const notes = [523.25, 659.25];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.038;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * pitch, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.075 * vol, t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(env);
        sendOut(env, 0.22);
        osc.start(t);
        osc.stop(t + 0.16);
      });
      return 200;
    }

    case 'ui-panel-open': {
      const src = ctx.createBufferSource();
      src.buffer = buffers.pinkNoise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(650, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.16);
      bp.Q.value = 1.4;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.06 * vol, now + 0.04);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      src.connect(bp);
      bp.connect(nEnv);
      sendOut(nEnv, 0.15);
      src.start(now, 0.3, 0.2);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now + 0.03);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + 0.03);
      env.gain.linearRampToValueAtTime(0.065 * vol, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.connect(env);
      sendOut(env, 0.28);
      osc.start(now + 0.03);
      osc.stop(now + 0.27);
      return 280;
    }

    case 'ui-panel-close': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.13);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.062 * vol, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(env);
      sendOut(env, 0.18);
      osc.start(now);
      osc.stop(now + 0.17);
      return 180;
    }

    case 'ui-toggle-on':
    case 'ui-toggle-off': {
      const rising = soundId === 'ui-toggle-on';
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(rising ? 460 : 640, now);
      osc.frequency.exponentialRampToValueAtTime(rising ? 720 : 420, now + 0.065);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.09 * vol, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      osc.connect(env);
      sendOut(env, 0.12);
      osc.start(now);
      osc.stop(now + 0.095);
      return 100;
    }

    case 'ui-map-select': {
      // Soft parchment tap + compass harmonic ping
      const src = ctx.createBufferSource();
      src.buffer = buffers.pinkNoise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.055 * vol, now + 0.01);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      src.connect(bp);
      bp.connect(nEnv);
      sendOut(nEnv, 0.1);
      src.start(now, 0.6, 0.1);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(784, now + 0.015);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + 0.015);
      env.gain.linearRampToValueAtTime(0.075 * vol, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(env);
      sendOut(env, 0.3);
      osc.start(now + 0.015);
      osc.stop(now + 0.26);
      return 270;
    }

    case 'ui-external-link': {
      const notes = [659.25, 880, 1046.5];
      notes.forEach((f, i) => {
        const t = now + i * 0.045;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.065 * vol, t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(env);
        sendOut(env, 0.3);
        osc.start(t);
        osc.stop(t + 0.25);
      });
      return 340;
    }

    case 'ui-slider': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 + (pitch - 0.5) * 320, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.045 * vol, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(env);
      sendOut(env, 0.06);
      osc.start(now);
      osc.stop(now + 0.048);
      return 50;
    }

    // --- SURFACE-AWARE CHARACTER FOOTSTEPS & FOLEY ---
    case 'footstep-grass':
    case 'footstep-stone':
    case 'footstep-wood':
    case 'footstep-indoor': {
      const sprintGain = options.running ? 1.28 : 1.0;
      const surface: FootstepSurface =
        soundId === 'footstep-stone'
          ? 'stone'
          : soundId === 'footstep-wood'
            ? 'wood'
            : soundId === 'footstep-indoor'
              ? 'indoor'
              : 'grass';

      // Low body step thump
      const bodyOsc = ctx.createOscillator();
      bodyOsc.type = surface === 'wood' ? 'triangle' : 'sine';
      const baseHz =
        surface === 'stone'
          ? 175
          : surface === 'wood'
            ? 148
            : surface === 'indoor'
              ? 162
              : 112;
      bodyOsc.frequency.setValueAtTime(baseHz * jitter(0.08), now);
      bodyOsc.frequency.exponentialRampToValueAtTime(54, now + 0.055);
      const bodyEnv = ctx.createGain();
      bodyEnv.gain.setValueAtTime(0.0001, now);
      bodyEnv.gain.linearRampToValueAtTime(0.072 * vol * sprintGain, now + 0.005);
      bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
      bodyOsc.connect(bodyEnv);
      sendOut(bodyEnv, surface === 'indoor' ? 0.22 : 0.06);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.08);

      // Surface texture transient
      const src = ctx.createBufferSource();
      src.buffer = buffers.pinkNoise;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value =
        surface === 'stone'
          ? 1650 * jitter(0.1)
          : surface === 'wood'
            ? 820 * jitter(0.08)
            : surface === 'indoor'
              ? 1250 * jitter(0.08)
              : 2400 * jitter(0.12);
      filt.Q.value = surface === 'grass' ? 0.9 : 1.8;

      const texEnv = ctx.createGain();
      texEnv.gain.setValueAtTime(0.0001, now);
      texEnv.gain.linearRampToValueAtTime(
        (surface === 'grass' ? 0.075 : 0.095) * vol * sprintGain,
        now + 0.004
      );
      texEnv.gain.exponentialRampToValueAtTime(0.0001, now + (surface === 'grass' ? 0.075 : 0.048));

      src.connect(filt);
      filt.connect(texEnv);
      sendOut(texEnv, surface === 'indoor' ? 0.18 : 0.04);
      src.start(now, Math.random() * 2.5, 0.09);
      return 95;
    }

    case 'character-jump': {
      // Playful airy spring upward whoosh
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240 * jitter(0.04), now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.095 * vol, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(env);
      sendOut(env, 0.18);
      osc.start(now);
      osc.stop(now + 0.2);

      const src = ctx.createBufferSource();
      src.buffer = buffers.pinkNoise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(750, now);
      bp.frequency.exponentialRampToValueAtTime(1900, now + 0.12);
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.055 * vol, now + 0.02);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      src.connect(bp);
      bp.connect(nEnv);
      sendOut(nEnv, 0.1);
      src.start(now, 0.2, 0.16);
      return 210;
    }

    case 'character-land': {
      const surface = options.surface ?? 'grass';
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(surface === 'wood' ? 132 : 118, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.095);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.135 * vol, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(env);
      sendOut(env, surface === 'indoor' ? 0.2 : 0.08);
      osc.start(now);
      osc.stop(now + 0.13);

      const src = ctx.createBufferSource();
      src.buffer = buffers.pinkNoise;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = surface === 'stone' ? 1800 : 1200;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.08 * vol, now + 0.006);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(lp);
      lp.connect(nEnv);
      sendOut(nEnv, 0.08);
      src.start(now, 0.8, 0.11);
      return 140;
    }

    case 'character-wave': {
      const notes = [587.33, 783.99];
      notes.forEach((f, i) => {
        const t = now + i * 0.085;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.94, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.06, t + 0.1);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.085 * vol, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(env);
        sendOut(env, 0.3);
        osc.start(t);
        osc.stop(t + 0.24);
      });
      return 340;
    }

    case 'character-celebrate': {
      const notes = [659.25, 783.99, 987.77];
      notes.forEach((f, i) => {
        const t = now + i * 0.06;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.072 * vol, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
        osc.connect(env);
        sendOut(env, 0.34);
        osc.start(t);
        osc.stop(t + 0.28);
      });
      return 420;
    }

    case 'character-interact': {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.06);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.085 * vol, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(env);
      sendOut(env, 0.22);
      osc.start(now);
      osc.stop(now + 0.14);
      return 150;
    }

    case 'door-open': {
      // Warm timber latch click + gentle low wood swing
      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(280, now);
      osc1.frequency.exponentialRampToValueAtTime(160, now + 0.07);
      const env1 = ctx.createGain();
      env1.gain.setValueAtTime(0.0001, now);
      env1.gain.linearRampToValueAtTime(0.09 * vol, now + 0.006);
      env1.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      osc1.connect(env1);
      sendOut(env1, 0.18);
      osc1.start(now);
      osc1.stop(now + 0.095);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(210, now + 0.06);
      osc2.frequency.linearRampToValueAtTime(255, now + 0.28);
      const env2 = ctx.createGain();
      env2.gain.setValueAtTime(0.0001, now + 0.06);
      env2.gain.linearRampToValueAtTime(0.045 * vol, now + 0.12);
      env2.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc2.connect(env2);
      sendOut(env2, 0.26);
      osc2.start(now + 0.06);
      osc2.stop(now + 0.32);
      return 340;
    }

    // --- PORTFOLIO DISCOVERY & CINEMATIC EVENTS ---
    case 'discover-project': {
      // Warm inventive marimba + celesta arpeggio reveal (Dmaj9)
      const midis = [69, 74, 78, 81];
      midis.forEach((m, i) => {
        const t = now + i * 0.055;
        const osc = ctx.createOscillator();
        osc.type = i < 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime((i === 3 ? 0.09 : 0.075) * vol, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        osc.connect(env);
        sendOut(env, 0.42);
        osc.start(t);
        osc.stop(t + 0.6);
      });
      return 780;
    }

    case 'discover-certificate': {
      // Refined scholarly harp/celesta harmonic chord (Fmaj9)
      const midis = [65, 72, 76, 81];
      midis.forEach((m, i) => {
        const t = now + i * 0.068;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.078 * vol, t + 0.018);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        osc.connect(env);
        sendOut(env, 0.48);
        osc.start(t);
        osc.stop(t + 0.78);
      });
      return 980;
    }

    case 'discover-experiment': {
      // Magical Lydian shimmer pulse (C - G - F# - B)
      const midis = [72, 79, 78, 83];
      midis.forEach((m, i) => {
        const t = now + i * 0.06;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.07 * vol, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
        osc.connect(env);
        sendOut(env, 0.54);
        osc.start(t);
        osc.stop(t + 0.66);
      });
      return 860;
    }

    case 'discover-story': {
      // Warm acoustic home triad (Cadd9)
      const midis = [60, 67, 74, 76];
      midis.forEach((m, i) => {
        const t = now + i * 0.06;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.075 * vol, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
        osc.connect(lp);
        lp.connect(env);
        sendOut(env, 0.36);
        osc.start(t);
        osc.stop(t + 0.6);
      });
      return 780;
    }

    case 'chapter-transition': {
      // Soft cinematic breeze swell + warm orchestral triad cue
      const src = ctx.createBufferSource();
      src.buffer = buffers.pinkNoise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.38);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.72);
      bp.Q.value = 1.1;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.072 * vol, now + 0.24);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
      src.connect(bp);
      bp.connect(nEnv);
      sendOut(nEnv, 0.35);
      src.start(now, 0.5, 0.8);

      const midis = [62, 67, 71, 74];
      midis.forEach((m, i) => {
        const t = now + 0.08 + i * 0.07;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.068 * vol, t + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
        osc.connect(env);
        sendOut(env, 0.45);
        osc.start(t);
        osc.stop(t + 0.72);
      });
      return 1020;
    }

    case 'station-arrival': {
      // Hopeful lighthouse horizon cadence (A major)
      const midis = [69, 73, 76, 81];
      midis.forEach((m, i) => {
        const t = now + i * 0.09;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.085 * vol, t + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
        osc.connect(env);
        sendOut(env, 0.55);
        osc.start(t);
        osc.stop(t + 1.12);
      });
      return 1350;
    }

    case 'journey-start': {
      // Warm adventurous opening flourish launching the explorer into the world
      const midis = [67, 71, 74, 79, 83];
      midis.forEach((m, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        osc.type = i < 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.082 * vol, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        osc.connect(env);
        sendOut(env, 0.5);
        osc.start(t);
        osc.stop(t + 0.96);
      });
      return 1250;
    }
  }
}
