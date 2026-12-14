import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { audioManager, type AudioRuntimeSnapshot } from './AudioManager';
import type { ChapterId } from '../data/portfolioData';
import type { AmbienceId, FootstepSurface, MusicTrackId, SfxId } from './audioConfig';
import type { AudioSettingsState } from './AudioSettings';
import type { PlaySfxOptions } from './soundLibrary';

export interface AudioContextValue extends AudioRuntimeSnapshot {
  enableAudio: () => boolean;
  playMusic: (trackId: MusicTrackId, crossfadeSec?: number) => void;
  playAmbience: (ambienceId: AmbienceId, crossfadeSec?: number) => void;
  playSFX: (soundId: SfxId, options?: PlaySfxOptions) => boolean;
  playFootstep: (surface: FootstepSurface, running?: boolean) => boolean;
  setChapterAudio: (chapter: ChapterId, mode: 'intro' | 'exploring') => void;
  setMasterVolume: (value: number) => void;
  setMusicVolume: (value: number) => void;
  setSFXVolume: (value: number) => void;
  setAmbientVolume: (value: number) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setSFXEnabled: (enabled: boolean) => void;
  setAmbientEnabled: (enabled: boolean) => void;
  muteAll: (muted?: boolean) => void;
  toggleMute: () => void;
  updateSettings: (patch: Partial<AudioSettingsState>) => void;
}

export const AudioContextReact = createContext<AudioContextValue | null>(null);

const STABLE_AUDIO_ACTIONS: Omit<AudioContextValue, keyof AudioRuntimeSnapshot> = {
  enableAudio: () => audioManager.enableAudio(),
  playMusic: (trackId, crossfadeSec) => audioManager.playMusic(trackId, crossfadeSec),
  playAmbience: (ambienceId, crossfadeSec) => audioManager.playAmbience(ambienceId, crossfadeSec),
  playSFX: (soundId, options) => audioManager.playSFX(soundId, options),
  playFootstep: (surface, running) => audioManager.playFootstep(surface, running),
  setChapterAudio: (chapter, mode) => audioManager.setChapterAudio(chapter, mode),
  setMasterVolume: (v) => audioManager.setMasterVolume(v),
  setMusicVolume: (v) => audioManager.setMusicVolume(v),
  setSFXVolume: (v) => audioManager.setSFXVolume(v),
  setAmbientVolume: (v) => audioManager.setAmbientVolume(v),
  setMusicEnabled: (b) => audioManager.setMusicEnabled(b),
  setSFXEnabled: (b) => audioManager.setSFXEnabled(b),
  setAmbientEnabled: (b) => audioManager.setAmbientEnabled(b),
  muteAll: (m) => audioManager.muteAll(m),
  toggleMute: () => audioManager.toggleMute(),
  updateSettings: (patch) => audioManager.updateSettings(patch),
};

export function AudioProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AudioRuntimeSnapshot>(() =>
    audioManager.getSnapshot()
  );

  useEffect(() => {
    const unsub = audioManager.subscribe(setSnapshot);
    return () => {
      unsub();
    };
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({
      ...snapshot,
      ...STABLE_AUDIO_ACTIONS,
    }),
    [snapshot]
  );

  return (
    <AudioContextReact.Provider value={value}>{children}</AudioContextReact.Provider>
  );
}
