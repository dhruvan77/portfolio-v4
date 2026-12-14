import { useAudio } from './useAudio';

export function useMusic() {
  const {
    activeTrack,
    desiredTrack,
    settings,
    isUnlocked,
    playMusic,
    setMusicVolume,
    setMusicEnabled,
  } = useAudio();

  return {
    activeTrack,
    desiredTrack,
    musicVolume: settings.musicVolume,
    musicEnabled: settings.musicEnabled,
    isPlaying: isUnlocked && !settings.muted && settings.musicEnabled && activeTrack !== null,
    playMusic,
    setMusicVolume,
    setMusicEnabled,
  };
}
