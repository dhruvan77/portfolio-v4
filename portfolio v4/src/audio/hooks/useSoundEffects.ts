import { useCallback } from 'react';
import { useAudio } from './useAudio';
import type { SfxId } from '../audioConfig';
import type { PlaySfxOptions } from '../soundLibrary';

export function useSoundEffects() {
  const { settings, isUnlocked, playSFX, playFootstep, setSFXVolume, setSFXEnabled } = useAudio();

  const playHover = useCallback(() => {
    playSFX('ui-hover');
  }, [playSFX]);

  const playClick = useCallback(() => {
    playSFX('ui-click');
  }, [playSFX]);

  const playNav = useCallback(() => {
    playSFX('ui-nav');
  }, [playSFX]);

  const trigger = useCallback(
    (id: SfxId, options?: PlaySfxOptions) => playSFX(id, options),
    [playSFX]
  );

  return {
    sfxVolume: settings.sfxVolume,
    sfxEnabled: settings.sfxEnabled,
    isActive: isUnlocked && !settings.muted && settings.sfxEnabled,
    playSFX: trigger,
    playHover,
    playClick,
    playNav,
    playFootstep,
    setSFXVolume,
    setSFXEnabled,
  };
}
