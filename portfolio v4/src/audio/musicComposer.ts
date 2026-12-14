import { MUSIC_TRACK_META, type MusicTrackId } from './audioConfig';
import { createPannerNode, getStudioBuffers, midiToFreq } from './studioDsp';

interface TrackScore {
  bpm: number;
  stepsPerBeat: number; // 2 = eighth notes
  totalSteps: number;
  /** Optional intro progression before looping body */
  isOverture?: boolean;
  renderStep: (
    step: number,
    loopCount: number,
    time: number,
    beatDur: number,
    inst: StudioInstruments
  ) => void;
}

interface StudioInstruments {
  feltPiano: (midi: number, time: number, dur: number, vel?: number, pan?: number) => void;
  strings: (midis: number[], time: number, dur: number, vel?: number) => void;
  celesta: (midi: number, time: number, dur: number, vel?: number, pan?: number) => void;
  harp: (midi: number, time: number, dur: number, vel?: number, pan?: number) => void;
  rhodes: (midi: number, time: number, dur: number, vel?: number, pan?: number) => void;
  bass: (midi: number, time: number, dur: number, vel?: number) => void;
  woodblock: (midi: number, time: number, vel?: number, pan?: number) => void;
  softBrush: (time: number, vel?: number, accent?: boolean) => void;
}

function createInstruments(
  ctx: AudioContext,
  dryBus: AudioNode,
  reverbSend: AudioNode
): StudioInstruments {
  const buffers = getStudioBuffers(ctx);

  const connectVoice = (node: AudioNode, pan: number, reverbAmount: number) => {
    const panner = createPannerNode(ctx, pan);
    node.connect(panner);
    panner.connect(dryBus);
    if (reverbAmount > 0) {
      const wet = ctx.createGain();
      wet.gain.value = reverbAmount;
      panner.connect(wet);
      wet.connect(reverbSend);
    }
  };

  return {
    feltPiano(midi, time, dur, vel = 0.24, pan = 0) {
      const freq = midiToFreq(midi);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(3200, freq * 5.2), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.9), time + dur * 0.85);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + 0.016);
      env.gain.exponentialRampToValueAtTime(vel * 0.34, time + Math.min(0.45, dur * 0.45));
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.25);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, time);
      const g2 = ctx.createGain();
      g2.gain.value = 0.22;

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(env);
      connectVoice(env, pan, 0.36);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.3);
      osc2.stop(time + dur + 0.3);
    },

    strings(midis, time, dur, vel = 0.095) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, time);
      filter.frequency.linearRampToValueAtTime(1650, time + dur * 0.5);
      filter.frequency.linearRampToValueAtTime(980, time + dur + 0.5);

      const env = ctx.createGain();
      const attack = Math.min(0.85, dur * 0.35);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + attack);
      env.gain.setValueAtTime(vel * 0.88, time + Math.max(attack, dur - 0.35));
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.65);

      filter.connect(env);
      connectVoice(env, 0, 0.55);

      const perNoteGain = 1 / Math.max(1, Math.sqrt(midis.length));
      midis.forEach((m, idx) => {
        const freq = midiToFreq(m);
        const detunes = [-5.5, 5.5];
        detunes.forEach((cents) => {
          const osc = ctx.createOscillator();
          osc.type = idx === 0 ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(freq, time);
          osc.detune.setValueAtTime(cents, time);
          const g = ctx.createGain();
          g.gain.value = (idx === 0 ? 0.65 : 0.26) * perNoteGain;
          osc.connect(g);
          g.connect(filter);
          osc.start(time);
          osc.stop(time + dur + 0.72);
        });
      });
    },

    celesta(midi, time, dur, vel = 0.14, pan = 0.15) {
      const freq = midiToFreq(midi);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 3.0, time);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18, time);
      g2.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);
      connectVoice(env, pan, 0.52);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.4);
      osc2.stop(time + dur + 0.4);
    },

    harp(midi, time, dur, vel = 0.18, pan = -0.2) {
      const freq = midiToFreq(midi);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(3600, freq * 6), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.5), time + dur);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.2);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      osc.connect(filter);
      filter.connect(env);
      connectVoice(env, pan, 0.4);

      osc.start(time);
      osc.stop(time + dur + 0.25);
    },

    rhodes(midi, time, dur, vel = 0.17, pan = 0) {
      const freq = midiToFreq(midi);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + 0.012);
      env.gain.exponentialRampToValueAtTime(vel * 0.42, time + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.2);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);

      // Soft warm bell tine harmonic
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 4, time);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.09, time);
      g2.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);
      connectVoice(env, pan, 0.34);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.25);
      osc2.stop(time + dur + 0.25);
    },

    bass(midi, time, dur, vel = 0.18) {
      const freq = midiToFreq(midi);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.15);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      osc.connect(filter);
      filter.connect(env);
      connectVoice(env, 0, 0.12);

      osc.start(time);
      osc.stop(time + dur + 0.2);
    },

    woodblock(midi, time, vel = 0.11, pan = 0.12) {
      const freq = midiToFreq(midi);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.095);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.04, time);
      osc.frequency.exponentialRampToValueAtTime(freq, time + 0.02);

      osc.connect(env);
      connectVoice(env, pan, 0.2);
      osc.start(time);
      osc.stop(time + 0.11);
    },

    softBrush(time, vel = 0.055, accent = false) {
      const src = ctx.createBufferSource();
      src.buffer = buffers.pinkNoise;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = accent ? 4600 : 3400;
      bp.Q.value = 1.6;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vel, time + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, time + (accent ? 0.11 : 0.065));

      src.connect(bp);
      bp.connect(env);
      connectVoice(env, accent ? 0.18 : -0.14, 0.14);

      src.start(time, (time * 0.7) % 2.0, 0.15);
    },
  };
}

/**
 * Eight original animated-film compositions crafted specifically for "The Journey".
 * Each uses 32-step (4-bar) or 64-step (8-bar) musical phrasing with subtle B-section
 * variation across loops so it feels warm, living, and never repetitive.
 */
const SCORES: Record<MusicTrackId, TrackScore> = {
  // 0. CINEMATIC INTRO — "Horizon Overture" (G Major, gentle swell -> warm melody -> full orchestral warmth)
  intro: {
    bpm: MUSIC_TRACK_META.intro.bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    isOverture: true,
    renderStep(step, loopCount, time, beat, inst) {
      const chords: Record<number, { bass: number; pad: number[] }> = {
        0: { bass: 43, pad: [55, 62, 67, 71] }, // Gmaj7
        16: { bass: 40, pad: [52, 59, 64, 67] }, // Em7
        32: { bass: 48, pad: [55, 60, 64, 71] }, // Cmaj7
        48: { bass: 50, pad: [57, 62, 66, 69] }, // D6
      };
      const ch = chords[step];
      if (ch) {
        // Gentle swell from whisper-soft on first loop to rich warm strings by bar 5
        const swell = loopCount === 0 && step === 0 ? 0.065 : 0.115;
        inst.strings(ch.pad, time, beat * 7.6, swell);
        if (step >= 16 || loopCount > 0) {
          inst.bass(ch.bass, time, beat * 4.5, 0.17);
        }
      }

      // Expressive opening melody: starts delicate on felt piano + celesta, blossoms with harp arpeggios
      const melody: Record<number, [number, number]> = {
        2: [71, 1.5], // B4
        6: [74, 2.0], // D5
        10: [76, 1.5], // E5
        14: [74, 1.8], // D5
        18: [71, 1.8], // B4
        22: [67, 2.2], // G4
        26: [69, 1.5], // A4
        30: [71, 1.8], // B4
        34: [72, 2.0], // C5
        38: [74, 1.5], // D5
        42: [76, 2.0], // E5
        46: [79, 2.2], // G5
        50: [78, 2.0], // F#5
        54: [74, 2.2], // D5
        58: [76, 1.8], // E5
        62: [74, 1.6], // D5
      };
      const note = melody[step];
      if (note) {
        inst.feltPiano(note[0], time, beat * note[1], 0.23, -0.1);
        if (step >= 32 || loopCount > 0) {
          inst.celesta(note[0] + 12, time + 0.02, beat * 1.4, 0.085, 0.24);
        }
      }

      // Harp arpeggio shimmer in second half of phrase
      if ((step >= 32 || loopCount > 0) && step % 4 === 0) {
        const arp = [62, 67, 71, 74, 64, 67, 71, 76, 60, 64, 67, 71, 62, 66, 69, 74];
        const idx = Math.floor(step / 4) % arp.length;
        inst.harp(arp[idx], time, beat * 1.2, 0.11, idx % 2 === 0 ? -0.25 : 0.25);
      }
    },
  },

  // 1. MAIN WORLD / OVERVIEW — "Sunlit Archipelago" (G Major, adventure & wonder)
  overview: {
    bpm: MUSIC_TRACK_META.overview.bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    renderStep(step, loopCount, time, beat, inst) {
      const chords: Record<number, { bass: number; pad: number[] }> = {
        0: { bass: 43, pad: [55, 62, 67, 71] }, // G
        16: { bass: 45, pad: [57, 60, 64, 69] }, // Am7
        32: { bass: 48, pad: [55, 60, 64, 71] }, // Cmaj7
        48: { bass: 50, pad: [57, 62, 66, 69] }, // D
      };
      const ch = chords[step];
      if (ch) {
        inst.strings(ch.pad, time, beat * 7.5, 0.095);
        inst.bass(ch.bass, time, beat * 3.8, 0.16);
      }
      if (step % 16 === 8) {
        const root = step < 16 ? 43 : step < 32 ? 45 : step < 48 ? 48 : 50;
        inst.bass(root + 7, time, beat * 2.5, 0.12);
      }

      const melA: Record<number, [number, number]> = {
        0: [74, 1.5],
        4: [76, 1.5],
        8: [79, 2.5],
        14: [76, 1.2],
        16: [74, 1.8],
        20: [72, 1.5],
        24: [71, 2.5],
        32: [72, 1.5],
        36: [76, 1.8],
        40: [74, 2.0],
        44: [71, 1.5],
        48: [69, 2.2],
        54: [71, 1.4],
        58: [74, 2.0],
      };
      const melB: Record<number, [number, number]> = {
        0: [79, 1.8],
        6: [78, 1.4],
        10: [76, 1.8],
        16: [72, 2.0],
        22: [74, 1.5],
        26: [76, 2.0],
        32: [79, 2.2],
        38: [81, 1.5],
        42: [79, 1.8],
        48: [78, 2.4],
        56: [74, 2.0],
      };
      const note = (loopCount % 2 === 0 ? melA : melB)[step];
      if (note) {
        inst.feltPiano(note[0], time, beat * note[1], 0.21, -0.08);
      }

      // Gentle sparkling harp motion
      if (step % 4 === 2) {
        const arp = [67, 71, 74, 71, 64, 69, 72, 69, 64, 67, 72, 71, 66, 69, 74, 69];
        const idx = Math.floor(step / 4) % arp.length;
        inst.harp(arp[idx], time, beat * 1.1, 0.1, idx % 2 === 0 ? 0.28 : -0.28);
      }
      if (step === 8 || step === 40) {
        inst.celesta(step === 8 ? 86 : 83, time, beat * 1.6, 0.08, 0.25);
      }
    },
  },

  // 2. INVENTION WORKSHOP — "Clockwork Curiosity" (D Major, playful rhythmic pulse & inventive motifs)
  workshop: {
    bpm: MUSIC_TRACK_META.workshop.bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    renderStep(step, loopCount, time, beat, inst) {
      // Playful clockwork woodblock & soft brush rhythm
      if (step % 4 === 0) {
        inst.woodblock(step % 8 === 0 ? 69 : 74, time, 0.075, step % 8 === 0 ? -0.18 : 0.18);
      }
      if (step % 4 === 2) {
        inst.softBrush(time, 0.042, step % 8 === 6);
      }

      // Bouncy acoustic plucked chords + bass
      const prog = [
        { bass: 50, triad: [62, 66, 69] }, // D
        { bass: 45, triad: [57, 61, 64] }, // A
        { bass: 47, triad: [59, 62, 66] }, // Bm
        { bass: 43, triad: [55, 59, 62] }, // G
      ];
      const bar = Math.floor(step / 16) % 4;
      const chord = prog[bar];
      const local = step % 16;

      if (local === 0 || local === 10) {
        inst.bass(chord.bass, time, beat * 1.4, 0.17);
      }
      if (local === 4 || local === 12) {
        inst.bass(chord.bass + 7, time, beat * 1.0, 0.12);
      }
      if (local % 4 === 0) {
        const idx = (local / 4) % chord.triad.length;
        inst.harp(chord.triad[idx], time, beat * 0.75, 0.14, -0.2);
      }
      if (local === 0 && loopCount % 2 === 1) {
        inst.strings([chord.triad[0], chord.triad[2], chord.triad[1] + 12], time, beat * 6.5, 0.065);
      }

      // Curious inventor motif on felt piano + celesta answers
      const motif: Record<number, [number, number]> = {
        0: [74, 0.8],
        3: [78, 0.8],
        6: [81, 1.2],
        10: [78, 0.9],
        14: [76, 1.0],
        16: [73, 1.0],
        20: [76, 0.9],
        24: [78, 1.5],
        32: [74, 0.8],
        35: [76, 0.8],
        38: [78, 1.2],
        42: [81, 1.0],
        46: [79, 1.2],
        48: [79, 1.0],
        52: [78, 1.0],
        56: [76, 1.4],
        60: [74, 1.4],
      };
      const note = motif[step];
      if (note) {
        inst.feltPiano(note[0], time, beat * note[1], 0.18, 0.12);
        if (step === 6 || step === 42 || step === 60) {
          inst.celesta(note[0] + 12, time + 0.02, beat * 1.0, 0.075, 0.3);
        }
      }
    },
  },

  // 3. DIGITAL CITY — "Terraces of Light" (Warm modern Rhodes + refined arpeggio, zero harsh cyberpunk)
  'digital-city': {
    bpm: MUSIC_TRACK_META['digital-city'].bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    renderStep(step, loopCount, time, beat, inst) {
      const chords = [
        { bass: 40, notes: [59, 62, 66, 67] }, // Em9
        { bass: 48, notes: [60, 64, 67, 71] }, // Cmaj7
        { bass: 43, notes: [59, 62, 66, 69] }, // Gmaj9
        { bass: 45, notes: [57, 62, 64, 69] }, // Asus4/A
      ];
      const bar = Math.floor(step / 16) % 4;
      const ch = chords[bar];
      const local = step % 16;

      if (local === 0) {
        inst.bass(ch.bass, time, beat * 3.8, 0.18);
        ch.notes.forEach((n, i) => {
          inst.rhodes(n, time + i * 0.025, beat * 5.2, 0.11, (i - 1.5) * 0.16);
        });
        inst.strings([ch.notes[0], ch.notes[2]], time, beat * 7.2, 0.068);
      }

      // Clean architectural pulse
      if (local % 4 === 2) {
        inst.softBrush(time, 0.04, local === 6 || local === 14);
      }
      if (local === 8) {
        inst.bass(ch.bass + 7, time, beat * 2.2, 0.13);
      }

      // Sophisticated crystalline melodic arpeggio
      const arpSteps = [2, 6, 10, 14];
      const arpIdx = arpSteps.indexOf(local);
      if (arpIdx !== -1) {
        const octaveShift = loopCount % 2 === 1 && arpIdx === 3 ? 12 : 0;
        const note = ch.notes[arpIdx % ch.notes.length] + 12 + octaveShift;
        inst.rhodes(note, time, beat * 1.1, 0.125, arpIdx % 2 === 0 ? -0.25 : 0.25);
      }
      if ((step === 12 || step === 44) && loopCount % 2 === 0) {
        inst.celesta(ch.notes[3] + 12, time, beat * 1.6, 0.07, 0.28);
      }
    },
  },

  // 4. KNOWLEDGE LIBRARY — "Quiet Constellations" (F Major, calm felt piano, gentle strings & delicate chimes)
  library: {
    bpm: MUSIC_TRACK_META.library.bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    renderStep(step, loopCount, time, beat, inst) {
      const chords: Record<number, { bass: number; pad: number[] }> = {
        0: { bass: 41, pad: [53, 57, 60, 64] }, // Fmaj7
        16: { bass: 45, pad: [57, 60, 64, 67] }, // Am7
        32: { bass: 46, pad: [58, 62, 65, 69] }, // Bbmaj7
        48: { bass: 48, pad: [55, 60, 62, 67] }, // Csus2
      };
      const ch = chords[step];
      if (ch) {
        inst.strings(ch.pad, time, beat * 7.8, 0.088);
        inst.bass(ch.bass, time, beat * 6.0, 0.13);
      }

      const piano: Record<number, [number, number]> = {
        0: [69, 2.5],
        6: [72, 2.2],
        12: [74, 1.8],
        16: [72, 2.6],
        24: [69, 2.4],
        32: [69, 2.2],
        38: [70, 2.0],
        44: [69, 2.0],
        48: [67, 3.0],
        56: [64, 2.6],
      };
      const note = piano[step];
      if (note) {
        const shift = loopCount % 2 === 1 && step === 48 ? 5 : 0;
        inst.feltPiano(note[0] + shift, time, beat * note[1], 0.19, -0.1);
      }

      // Delicate starry celesta chimes
      if (step === 10 || step === 28 || step === 42 || step === 60) {
        const chimeMap: Record<number, number> = { 10: 84, 28: 81, 42: 86, 60: 79 };
        inst.celesta(chimeMap[step], time, beat * 2.4, 0.08, step % 20 === 10 ? 0.3 : -0.3);
      }
    },
  },

  // 5. EXPERIMENTAL ISLAND — "Floating Hypothesis" (C Lydian #4, dreamlike wonder & light curiosity)
  'experimental-island': {
    bpm: MUSIC_TRACK_META['experimental-island'].bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    renderStep(step, loopCount, time, beat, inst) {
      const chords: Record<number, { bass: number; pad: number[] }> = {
        0: { bass: 48, pad: [60, 64, 66, 71] }, // Cmaj7#11 (Lydian sparkle!)
        16: { bass: 50, pad: [62, 66, 69, 71] }, // D6/C feel
        32: { bass: 45, pad: [57, 60, 64, 67] }, // Am7
        48: { bass: 43, pad: [55, 59, 62, 66] }, // Gmaj7
      };
      const ch = chords[step];
      if (ch) {
        inst.strings(ch.pad, time, beat * 7.6, 0.09);
        inst.bass(ch.bass, time, beat * 5.0, 0.14);
      }

      // Dreamlike floating celesta / harp interplay
      const pattern = [72, 76, 78, 79, 76, 74, 71, 74];
      if (step % 4 === 0) {
        const idx = (Math.floor(step / 4) + loopCount) % pattern.length;
        const pan = ((idx % 4) - 1.5) * 0.24;
        inst.celesta(pattern[idx], time, beat * 1.9, 0.11, pan);
      }
      if (step % 8 === 6) {
        inst.harp(pattern[(step / 2) % pattern.length] - 12, time, beat * 1.5, 0.115, -0.22);
      }
      if (step % 16 === 12) {
        inst.woodblock(78, time, 0.055, 0.25);
      }
    },
  },

  // 6. STORY HOUSE — "Hearth & Notebook" (C Major / A Minor, warm acoustic fingerpicking + gentle piano)
  'story-house': {
    bpm: MUSIC_TRACK_META['story-house'].bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    renderStep(step, loopCount, time, beat, inst) {
      const chords = [
        { bass: 48, pick: [60, 64, 67, 64] }, // C
        { bass: 45, pick: [57, 60, 64, 60] }, // Am
        { bass: 41, pick: [57, 60, 65, 60] }, // F
        { bass: 43, pick: [59, 62, 67, 62] }, // G
      ];
      const bar = Math.floor(step / 16) % 4;
      const ch = chords[bar];
      const local = step % 16;

      if (local === 0) {
        inst.bass(ch.bass, time, beat * 5.5, 0.15);
        inst.strings([ch.pick[0], ch.pick[1], ch.pick[2]], time, beat * 7.2, 0.068);
      }
      // Gentle acoustic guitar fingerpicking pattern
      if (local % 2 === 0) {
        const note = ch.pick[(local / 2) % ch.pick.length];
        inst.harp(note, time, beat * 1.15, 0.135, -0.18);
      }

      // Intimate nostalgic felt piano melody
      const mel: Record<number, [number, number]> = {
        4: [72, 2.0],
        10: [74, 1.8],
        16: [76, 2.5],
        24: [72, 2.0],
        32: [69, 2.2],
        38: [72, 2.0],
        44: [74, 1.8],
        48: [71, 3.0],
        58: [67, 2.2],
      };
      const n = mel[step];
      if (n) {
        const vel = loopCount % 2 === 0 ? 0.185 : 0.21;
        inst.feltPiano(n[0], time, beat * n[1], vel, 0.14);
      }
    },
  },

  // 7. CONNECTION STATION — "Lantern to the Sky" (A Major, emotional, hopeful, restrained orchestral)
  'connection-station': {
    bpm: MUSIC_TRACK_META['connection-station'].bpm,
    stepsPerBeat: 2,
    totalSteps: 64,
    renderStep(step, loopCount, time, beat, inst) {
      const chords: Record<number, { bass: number; pad: number[] }> = {
        0: { bass: 45, pad: [57, 61, 64, 69] }, // A
        16: { bass: 40, pad: [56, 59, 64, 68] }, // E/G# feel
        32: { bass: 42, pad: [57, 61, 66, 69] }, // F#m7
        48: { bass: 50, pad: [57, 62, 66, 69] }, // Dmaj7
      };
      const ch = chords[step];
      if (ch) {
        inst.strings(ch.pad, time, beat * 7.8, 0.115);
        inst.bass(ch.bass, time, beat * 5.2, 0.16);
      }

      const mel: Record<number, [number, number]> = {
        0: [73, 2.0], // C#5
        6: [76, 2.2], // E5
        12: [73, 1.8],
        16: [71, 2.4], // B4
        24: [76, 2.2], // E5
        32: [78, 2.4], // F#5
        40: [76, 2.0], // E5
        48: [74, 2.4], // D5
        54: [73, 1.8], // C#5
        58: [76, 2.4], // E5
      };
      const note = mel[step];
      if (note) {
        inst.feltPiano(note[0], time, beat * note[1], 0.22, -0.06);
        if (loopCount > 0 || step >= 32) {
          inst.celesta(note[0] + 12, time + 0.03, beat * 1.8, 0.075, 0.26);
        }
      }

      if (step % 8 === 4) {
        const arp = [64, 69, 68, 71, 66, 69, 66, 74];
        inst.harp(arp[Math.floor(step / 8) % arp.length], time, beat * 1.8, 0.11, -0.22);
      }
    },
  },
};

/**
 * Self-contained looping Web Audio musical track session with dedicated GainNode
 * so AudioManager can smoothly crossfade between any two tracks with zero clicks.
 */
export class MusicTrackSession {
  public readonly trackId: MusicTrackId;
  public readonly outputGain: GainNode;
  private readonly ctx: AudioContext;
  private readonly dryBus: GainNode;
  private readonly reverbSend: GainNode;
  private readonly instruments: StudioInstruments;
  private readonly score: TrackScore;

  private timerId: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private loopCount = 0;
  private disposed = false;

  constructor(ctx: AudioContext, trackId: MusicTrackId, destination: AudioNode, sharedReverb: AudioNode) {
    this.ctx = ctx;
    this.trackId = trackId;
    this.score = SCORES[trackId];

    this.outputGain = ctx.createGain();
    this.outputGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.outputGain.connect(destination);

    this.dryBus = ctx.createGain();
    this.dryBus.gain.value = 0.88;
    this.dryBus.connect(this.outputGain);

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.48;
    this.reverbSend.connect(sharedReverb);
    // Also route wet balance proportionally through outputGain via local wet return:
    // Actually, to make fade-out smoothly silence reverb tail for THIS track, route through a local wet send:
    this.reverbSend.disconnect();
    this.reverbSend.connect(this.outputGain);
    const localReverb = ctx.createConvolver();
    localReverb.buffer = getStudioBuffers(ctx).reverbImpulse;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.42;
    this.reverbSend.disconnect();
    this.reverbSend.connect(localReverb);
    localReverb.connect(wetGain);
    wetGain.connect(this.outputGain);

    this.instruments = createInstruments(ctx, this.dryBus, this.reverbSend);
  }

  public start(fadeInSec = 1.8): void {
    if (this.disposed) return;
    const now = this.ctx.currentTime;
    this.nextStepTime = now + 0.06;
    this.currentStep = 0;
    this.loopCount = 0;

    this.outputGain.gain.cancelScheduledValues(now);
    this.outputGain.gain.setValueAtTime(Math.max(0.0001, this.outputGain.gain.value), now);
    this.outputGain.gain.linearRampToValueAtTime(1.0, now + Math.max(0.08, fadeInSec));

    this.scheduleAhead();
    this.timerId = window.setInterval(() => this.scheduleAhead(), 90);
  }

  private scheduleAhead(): void {
    if (this.disposed) return;
    if (this.ctx.state !== 'running') return;

    const lookaheadSec = 0.28;
    const beatDur = 60 / this.score.bpm;
    const stepDur = beatDur / this.score.stepsPerBeat;

    // Catch up cleanly if tab was suspended so we never burst-fire dozens of stale notes
    if (this.nextStepTime < this.ctx.currentTime - 0.5) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookaheadSec) {
      this.score.renderStep(
        this.currentStep,
        this.loopCount,
        this.nextStepTime,
        beatDur,
        this.instruments
      );
      this.nextStepTime += stepDur;
      this.currentStep++;
      if (this.currentStep >= this.score.totalSteps) {
        this.currentStep = 0;
        this.loopCount++;
      }
    }
  }

  public fadeOutAndDispose(fadeOutSec = 1.8): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    const now = this.ctx.currentTime;
    const dur = Math.max(0.08, fadeOutSec);
    try {
      this.outputGain.gain.cancelScheduledValues(now);
      this.outputGain.gain.setValueAtTime(Math.max(0.0001, this.outputGain.gain.value), now);
      this.outputGain.gain.linearRampToValueAtTime(0.0001, now + dur);
    } catch {
      // Ignore if context already closing
    }

    window.setTimeout(() => {
      try {
        this.outputGain.disconnect();
        this.dryBus.disconnect();
        this.reverbSend.disconnect();
      } catch {
        // Already disconnected
      }
    }, Math.ceil((dur + 0.35) * 1000));
  }

  public disposeImmediate(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    try {
      this.outputGain.disconnect();
      this.dryBus.disconnect();
      this.reverbSend.disconnect();
    } catch {
      // Ignore
    }
  }
}
