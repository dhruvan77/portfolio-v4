/**
 * Backward-compatible facade forwarding to the centralized src/audio/AudioManager engine.
 */
import { audioManager } from '../audio/AudioManager';
import type { AudioSettingsState } from '../audio/AudioSettings';

export type AudioSettings = AudioSettingsState;

export const soundEngine = {
  getSettings: () => audioManager.getSnapshot().settings,
  updateSettings: (next: Partial<AudioSettingsState>) => audioManager.updateSettings(next),
  playUiClick: () => audioManager.playSFX('ui-click'),
  playChapterChime: () => audioManager.playSFX('chapter-transition'),
  playFootstep: () => audioManager.playFootstep('grass', false),
  playCharacterWave: () => audioManager.playSFX('character-wave'),
  dispose: () => audioManager.dispose(),
};
