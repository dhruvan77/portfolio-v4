import type { ChapterId } from '../data/portfolioData';
import {
  CHAPTER_TO_AMBIENCE,
  CHAPTER_TO_MUSIC,
  MAX_CONCURRENT_SFX,
  MUSIC_TRACK_META,
  SFX_COOLDOWN_MS,
  SFX_DUCK_PROFILE,
  type AmbienceId,
  type FootstepSurface,
  type MusicTrackId,
  type SfxId,
} from './audioConfig';
import {
  clampVolume,
  loadSavedAudioSettings,
  normalizeAudioSettings,
  saveAudioSettings,
  type AudioSettingsState,
} from './AudioSettings';
import { MusicTrackSession } from './musicComposer';
import { AmbienceSession } from './ambienceEngine';
import { synthesizeSfx, type PlaySfxOptions } from './soundLibrary';
import { getStudioBuffers } from './studioDsp';

export interface AudioRuntimeSnapshot {
  settings: AudioSettingsState;
  isUnlocked: boolean;
  audioAvailable: boolean;
  activeTrack: MusicTrackId | null;
  activeAmbience: AmbienceId | null;
  desiredTrack: MusicTrackId;
  desiredAmbience: AmbienceId;
  isPageHidden: boolean;
  /** True if the user had audio enabled in a previous session and just needs a click to unlock */
  needsGestureToResume: boolean;
  /** Telemetry counters for automated verification only (never displayed in UI) */
  stats: {
    musicTransitions: number;
    ambienceTransitions: number;
    sfxPlayed: number;
    sfxThrottled: number;
    footstepsPlayed: number;
  };
}

type AudioListener = (snapshot: AudioRuntimeSnapshot) => void;

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private visibilityGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicBus: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sharedSfxReverb: ConvolverNode | null = null;
  private sharedSfxReverbGain: GainNode | null = null;

  private activeMusic: MusicTrackSession | null = null;
  private fadingMusic: Set<MusicTrackSession> = new Set();
  private activeAmbience: AmbienceSession | null = null;
  private fadingAmbience: Set<AmbienceSession> = new Set();

  private settings: AudioSettingsState = loadSavedAudioSettings();
  private isUnlocked = false;
  private audioAvailable = true;
  private desiredTrack: MusicTrackId = 'intro';
  private desiredAmbience: AmbienceId = 'overview';
  private isPageHidden = typeof document !== 'undefined' ? document.hidden : false;

  private activeSfxCount = 0;
  private lastSfxTimestamp: Map<SfxId, number> = new Map();
  private duckRestoreTimer: number | null = null;
  private listeners: Set<AudioListener> = new Set();

  private stats = {
    musicTransitions: 0,
    ambienceTransitions: 0,
    sfxPlayed: 0,
    sfxThrottled: 0,
    footstepsPlayed: 0,
  };

  private visibilityBound = false;
  private readonly handleVisibilityChange = () => {
    this.isPageHidden = typeof document !== 'undefined' ? document.hidden : false;
    this.applyVisibilityGain();
    this.emit();
  };

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityBound = true;
    }
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__JOURNEY_AUDIO__ = {
        getSnapshot: () => this.getSnapshot(),
        getContextState: () => this.ctx?.state ?? 'uninitialized',
      };
    }
  }

  public getSnapshot(): AudioRuntimeSnapshot {
    return {
      settings: { ...this.settings },
      isUnlocked: this.isUnlocked,
      audioAvailable: this.audioAvailable,
      activeTrack: this.activeMusic?.trackId ?? null,
      activeAmbience: this.activeAmbience?.ambienceId ?? null,
      desiredTrack: this.desiredTrack,
      desiredAmbience: this.desiredAmbience,
      isPageHidden: this.isPageHidden,
      needsGestureToResume: this.settings.preferredEnabled && !this.isUnlocked,
      stats: { ...this.stats },
    };
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  /**
   * Lazily constructs the Web Audio mixing graph ONLY when triggered by an explicit user gesture.
   */
  private initAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      this.audioAvailable = false;
      this.emit();
      return null;
    }

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      const visGain = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.attack.value = 0.008;
      comp.release.value = 0.22;

      const musicBus = ctx.createGain();
      const musicDuck = ctx.createGain();
      const ambBus = ctx.createGain();
      const sfxBus = ctx.createGain();

      const buffers = getStudioBuffers(ctx);
      const sfxReverb = ctx.createConvolver();
      sfxReverb.buffer = buffers.reverbImpulse;
      const sfxReverbGain = ctx.createGain();
      sfxReverbGain.gain.value = 0.34;

      musicBus.connect(musicDuck);
      musicDuck.connect(comp);
      ambBus.connect(comp);
      sfxBus.connect(comp);
      sfxReverb.connect(sfxReverbGain);
      sfxReverbGain.connect(sfxBus);

      comp.connect(visGain);
      visGain.connect(master);
      master.connect(ctx.destination);

      this.masterGain = master;
      this.visibilityGain = visGain;
      this.compressor = comp;
      this.musicBus = musicBus;
      this.musicDuckGain = musicDuck;
      this.ambienceBus = ambBus;
      this.sfxBus = sfxBus;
      this.sharedSfxReverb = sfxReverb;
      this.sharedSfxReverbGain = sfxReverbGain;

      musicDuck.gain.setValueAtTime(1.0, ctx.currentTime);
      visGain.gain.setValueAtTime(this.isPageHidden ? 0.0001 : 1.0, ctx.currentTime);
      this.applyBusVolumes(true);

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      this.audioAvailable = false;
      this.emit();
      return null;
    }
  }

  private applyVisibilityGain(): void {
    if (!this.ctx || !this.visibilityGain) return;
    const now = this.ctx.currentTime;
    const target = this.isPageHidden ? 0.0001 : 1.0;
    const ramp = this.isPageHidden ? 0.35 : 0.55;
    this.visibilityGain.gain.cancelScheduledValues(now);
    this.visibilityGain.gain.setValueAtTime(Math.max(0.0001, this.visibilityGain.gain.value), now);
    this.visibilityGain.gain.linearRampToValueAtTime(target, now + ramp);
  }

  private applyBusVolumes(immediate = false): void {
    if (!this.ctx || !this.masterGain || !this.musicBus || !this.ambienceBus || !this.sfxBus) {
      return;
    }
    const now = this.ctx.currentTime;
    const ramp = immediate ? 0.01 : 0.09;

    const setSmooth = (node: GainNode, val: number) => {
      const safe = Math.max(0.0001, val);
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), now);
      node.gain.linearRampToValueAtTime(safe, now + ramp);
    };

    const masterTarget = this.settings.muted ? 0.0001 : this.settings.masterVolume;
    const musicTarget = this.settings.musicEnabled ? this.settings.musicVolume * 0.86 : 0.0001;
    const ambTarget = this.settings.ambientEnabled ? this.settings.ambientVolume * 0.72 : 0.0001;
    const sfxTarget = this.settings.sfxEnabled ? this.settings.sfxVolume * 0.92 : 0.0001;

    setSmooth(this.masterGain, masterTarget);
    setSmooth(this.musicBus, musicTarget);
    setSmooth(this.ambienceBus, ambTarget);
    setSmooth(this.sfxBus, sfxTarget);
  }

  /**
   * Explicitly enables and unlocks audio after a real visitor gesture (click/tap/key).
   * Starts the desired track (e.g. Cinematic Intro Overture or current chapter soundtrack)
   * and matching environmental ambience seamlessly.
   */
  public enableAudio(): boolean {
    const ctx = this.initAudioGraph();
    if (!ctx) return false;

    this.isUnlocked = true;
    this.settings = {
      ...this.settings,
      muted: false,
      preferredEnabled: true,
    };
    saveAudioSettings(this.settings);
    this.applyBusVolumes();

    if (this.settings.musicEnabled) {
      this.playMusic(this.desiredTrack, 2.0);
    }
    if (this.settings.ambientEnabled) {
      this.playAmbience(this.desiredAmbience, 2.0);
    }
    this.emit();
    return true;
  }

  /**
   * Syncs music and ambience targets whenever the active chapter or intro/exploring mode changes.
   */
  public setChapterAudio(chapter: ChapterId, mode: 'intro' | 'exploring'): void {
    const nextTrack: MusicTrackId = mode === 'intro' ? 'intro' : CHAPTER_TO_MUSIC[chapter];
    const nextAmbience: AmbienceId = CHAPTER_TO_AMBIENCE[chapter];

    const targetsChanged =
      this.desiredTrack !== nextTrack || this.desiredAmbience !== nextAmbience;
    const musicNeedsSync =
      this.isUnlocked &&
      !this.settings.muted &&
      this.settings.musicEnabled &&
      this.activeMusic?.trackId !== nextTrack;
    const ambienceNeedsSync =
      this.isUnlocked &&
      !this.settings.muted &&
      this.settings.ambientEnabled &&
      this.activeAmbience?.ambienceId !== nextAmbience;

    if (!targetsChanged && !musicNeedsSync && !ambienceNeedsSync) {
      return;
    }

    this.desiredTrack = nextTrack;
    this.desiredAmbience = nextAmbience;

    if (musicNeedsSync) {
      this.playMusic(nextTrack);
    }
    if (ambienceNeedsSync) {
      this.playAmbience(nextAmbience);
    }
    if (targetsChanged && !musicNeedsSync && !ambienceNeedsSync) {
      this.emit();
    }
  }

  /**
   * Smoothly crossfades to `trackId` (1.8–2.5s). Cancels/quick-tapers any prior
   * fading tracks if the visitor rapidly switches chapters so audio never stacks.
   */
  public playMusic(trackId: MusicTrackId, crossfadeOverrideSec?: number): void {
    this.desiredTrack = trackId;
    if (!this.isUnlocked || this.settings.muted || !this.settings.musicEnabled) {
      this.emit();
      return;
    }
    const ctx = this.initAudioGraph();
    if (!ctx || !this.musicBus || !this.sharedSfxReverb) return;

    if (this.activeMusic && this.activeMusic.trackId === trackId) {
      return;
    }

    const fadeSec = crossfadeOverrideSec ?? MUSIC_TRACK_META[trackId].crossfadeSec;

    // Rapid-switch protection: quickly retire any older fading sessions so volumes never accumulate
    this.fadingMusic.forEach((old) => {
      old.fadeOutAndDispose(0.28);
    });
    this.fadingMusic.clear();

    if (this.activeMusic) {
      const prev = this.activeMusic;
      this.fadingMusic.add(prev);
      prev.fadeOutAndDispose(fadeSec);
      window.setTimeout(() => {
        this.fadingMusic.delete(prev);
      }, Math.ceil((fadeSec + 0.4) * 1000));
      this.activeMusic = null;
    }

    const session = new MusicTrackSession(ctx, trackId, this.musicBus, this.sharedSfxReverb);
    session.start(fadeSec);
    this.activeMusic = session;
    this.stats.musicTransitions++;
    this.emit();
  }

  /**
   * Smoothly crossfades environmental ambience to `ambienceId`.
   */
  public playAmbience(ambienceId: AmbienceId, crossfadeSec = 1.9): void {
    this.desiredAmbience = ambienceId;
    if (!this.isUnlocked || this.settings.muted || !this.settings.ambientEnabled) {
      this.emit();
      return;
    }
    const ctx = this.initAudioGraph();
    if (!ctx || !this.ambienceBus) return;

    if (this.activeAmbience && this.activeAmbience.ambienceId === ambienceId) {
      return;
    }

    this.fadingAmbience.forEach((old) => {
      old.fadeOutAndDispose(0.25);
    });
    this.fadingAmbience.clear();

    if (this.activeAmbience) {
      const prev = this.activeAmbience;
      this.fadingAmbience.add(prev);
      prev.fadeOutAndDispose(crossfadeSec);
      window.setTimeout(() => {
        this.fadingAmbience.delete(prev);
      }, Math.ceil((crossfadeSec + 0.35) * 1000));
      this.activeAmbience = null;
    }

    const session = new AmbienceSession(ctx, ambienceId, this.ambienceBus);
    session.start(crossfadeSec);
    this.activeAmbience = session;
    this.stats.ambienceTransitions++;
    this.emit();
  }

  /**
   * Plays a refined sound effect with cooldown throttling, concurrency limiting,
   * and optional music ducking for cinematic discovery cues.
   */
  public playSFX(soundId: SfxId, options: PlaySfxOptions = {}): boolean {
    if (!this.isUnlocked || this.settings.muted || !this.settings.sfxEnabled || this.isPageHidden) {
      return false;
    }

    const nowMs = performance.now();
    const cooldown = SFX_COOLDOWN_MS[soundId] ?? 40;
    const lastPlayed = this.lastSfxTimestamp.get(soundId) ?? -Infinity;
    if (nowMs - lastPlayed < cooldown) {
      this.stats.sfxThrottled++;
      return false;
    }

    if (this.activeSfxCount >= MAX_CONCURRENT_SFX) {
      this.stats.sfxThrottled++;
      return false;
    }

    const ctx = this.initAudioGraph();
    if (!ctx || !this.sfxBus || !this.sharedSfxReverb) return false;

    this.lastSfxTimestamp.set(soundId, nowMs);
    this.activeSfxCount++;
    this.stats.sfxPlayed++;

    const duck = SFX_DUCK_PROFILE[soundId];
    if (duck) {
      this.duckMusic(duck.depth, duck.holdMs, duck.releaseMs);
    }

    const durationMs = synthesizeSfx(ctx, this.sfxBus, this.sharedSfxReverb, soundId, options);
    window.setTimeout(() => {
      this.activeSfxCount = Math.max(0, this.activeSfxCount - 1);
    }, Math.max(40, durationMs));

    return true;
  }

  public playFootstep(surface: FootstepSurface, running = false): boolean {
    const id: SfxId =
      surface === 'stone'
        ? 'footstep-stone'
        : surface === 'wood'
          ? 'footstep-wood'
          : surface === 'indoor'
            ? 'footstep-indoor'
            : 'footstep-grass';
    const played = this.playSFX(id, { surface, running });
    if (played) {
      this.stats.footstepsPlayed++;
    }
    return played;
  }

  /**
   * Temporarily dips background music volume slightly so discovery & transition cues
   * breathe naturally, then restores smoothly.
   */
  public duckMusic(depth = 0.68, holdMs = 380, releaseMs = 950): void {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    const safeDepth = Math.max(0.25, Math.min(1, depth));

    this.musicDuckGain.gain.cancelScheduledValues(now);
    this.musicDuckGain.gain.setValueAtTime(Math.max(0.05, this.musicDuckGain.gain.value), now);
    this.musicDuckGain.gain.linearRampToValueAtTime(safeDepth, now + 0.11);

    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
    }
    this.duckRestoreTimer = window.setTimeout(() => {
      this.duckRestoreTimer = null;
      if (!this.ctx || !this.musicDuckGain) return;
      const t = this.ctx.currentTime;
      this.musicDuckGain.gain.cancelScheduledValues(t);
      this.musicDuckGain.gain.setValueAtTime(Math.max(0.05, this.musicDuckGain.gain.value), t);
      this.musicDuckGain.gain.linearRampToValueAtTime(1.0, t + releaseMs / 1000);
    }, holdMs);
  }

  public setMasterVolume(value: number): void {
    this.updateSettings({ masterVolume: clampVolume(value) });
  }

  public setMusicVolume(value: number): void {
    this.updateSettings({ musicVolume: clampVolume(value) });
  }

  public setSFXVolume(value: number): void {
    this.updateSettings({ sfxVolume: clampVolume(value) });
  }

  public setAmbientVolume(value: number): void {
    this.updateSettings({ ambientVolume: clampVolume(value) });
  }

  public setMusicEnabled(enabled: boolean): void {
    this.updateSettings({ musicEnabled: enabled });
  }

  public setSFXEnabled(enabled: boolean): void {
    this.updateSettings({ sfxEnabled: enabled });
  }

  public setAmbientEnabled(enabled: boolean): void {
    this.updateSettings({ ambientEnabled: enabled });
  }

  public muteAll(muted = true): void {
    if (!muted && !this.isUnlocked) {
      this.enableAudio();
      return;
    }
    this.updateSettings({
      muted,
      preferredEnabled: !muted,
    });
  }

  public toggleMute(): void {
    if (this.settings.muted || !this.isUnlocked) {
      this.enableAudio();
    } else {
      this.muteAll(true);
    }
  }

  public updateSettings(patch: Partial<AudioSettingsState>): void {
    const next = normalizeAudioSettings({ ...this.settings, ...patch });
    const unmutingNow = patch.muted === false && !this.isUnlocked;

    this.settings = next;
    if (typeof patch.muted === 'boolean') {
      this.settings.preferredEnabled = !patch.muted;
    }
    saveAudioSettings(this.settings);

    if (unmutingNow) {
      this.enableAudio();
      return;
    }

    this.applyBusVolumes();

    // Start or gracefully stop music/ambience based on updated toggles
    if (this.isUnlocked && !this.settings.muted) {
      if (this.settings.musicEnabled) {
        if (!this.activeMusic) {
          this.playMusic(this.desiredTrack, 1.4);
        }
      } else if (this.activeMusic) {
        this.activeMusic.fadeOutAndDispose(0.6);
        this.activeMusic = null;
      }

      if (this.settings.ambientEnabled) {
        if (!this.activeAmbience) {
          this.playAmbience(this.desiredAmbience, 1.4);
        }
      } else if (this.activeAmbience) {
        this.activeAmbience.fadeOutAndDispose(0.6);
        this.activeAmbience = null;
      }
    } else {
      if (this.activeMusic) {
        this.activeMusic.fadeOutAndDispose(0.45);
        this.activeMusic = null;
      }
      if (this.activeAmbience) {
        this.activeAmbience.fadeOutAndDispose(0.45);
        this.activeAmbience = null;
      }
    }

    this.emit();
  }

  public dispose(): void {
    if (this.visibilityBound && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityBound = false;
    }
    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
    this.activeMusic?.disposeImmediate();
    this.activeMusic = null;
    this.fadingMusic.forEach((s) => s.disposeImmediate());
    this.fadingMusic.clear();

    this.activeAmbience?.disposeImmediate();
    this.activeAmbience = null;
    this.fadingAmbience.forEach((s) => s.disposeImmediate());
    this.fadingAmbience.clear();

    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.visibilityGain = null;
    this.compressor = null;
    this.musicBus = null;
    this.musicDuckGain = null;
    this.ambienceBus = null;
    this.sfxBus = null;
    this.sharedSfxReverb = null;
    this.sharedSfxReverbGain = null;
    this.isUnlocked = false;
  }
}

export const audioManager = new AudioManager();
