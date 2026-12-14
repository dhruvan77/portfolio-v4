export interface AudioSettingsState {
  /** Global instant mute switch */
  muted: boolean;
  /** Master output volume (0..1) */
  masterVolume: number;
  /** Background music volume (0..1) */
  musicVolume: number;
  /** UI, character, and interaction SFX volume (0..1) */
  sfxVolume: number;
  /** Environmental ambience volume (0..1) */
  ambientVolume: number;
  /** Independent toggle for orchestral background music */
  musicEnabled: boolean;
  /** Independent toggle for UI & character sound effects */
  sfxEnabled: boolean;
  /** Independent toggle for environmental soundscapes */
  ambientEnabled: boolean;
  /** Whether the visitor previously opted in to audio (still awaits user gesture on reload) */
  preferredEnabled: boolean;
}

export const AUDIO_STORAGE_KEY = 'the_journey_audio_settings_v2';

export const DEFAULT_AUDIO_SETTINGS: AudioSettingsState = {
  muted: true,
  masterVolume: 0.78,
  musicVolume: 0.68,
  sfxVolume: 0.76,
  ambientVolume: 0.62,
  musicEnabled: true,
  sfxEnabled: true,
  ambientEnabled: true,
  preferredEnabled: false,
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function normalizeAudioSettings(
  partial: Partial<AudioSettingsState> | null | undefined
): AudioSettingsState {
  if (!partial) return { ...DEFAULT_AUDIO_SETTINGS };
  return {
    muted: typeof partial.muted === 'boolean' ? partial.muted : DEFAULT_AUDIO_SETTINGS.muted,
    masterVolume:
      typeof partial.masterVolume === 'number'
        ? clampVolume(partial.masterVolume)
        : DEFAULT_AUDIO_SETTINGS.masterVolume,
    musicVolume:
      typeof partial.musicVolume === 'number'
        ? clampVolume(partial.musicVolume)
        : DEFAULT_AUDIO_SETTINGS.musicVolume,
    sfxVolume:
      typeof partial.sfxVolume === 'number'
        ? clampVolume(partial.sfxVolume)
        : DEFAULT_AUDIO_SETTINGS.sfxVolume,
    ambientVolume:
      typeof partial.ambientVolume === 'number'
        ? clampVolume(partial.ambientVolume)
        : DEFAULT_AUDIO_SETTINGS.ambientVolume,
    musicEnabled:
      typeof partial.musicEnabled === 'boolean'
        ? partial.musicEnabled
        : DEFAULT_AUDIO_SETTINGS.musicEnabled,
    sfxEnabled:
      typeof partial.sfxEnabled === 'boolean'
        ? partial.sfxEnabled
        : DEFAULT_AUDIO_SETTINGS.sfxEnabled,
    ambientEnabled:
      typeof partial.ambientEnabled === 'boolean'
        ? partial.ambientEnabled
        : DEFAULT_AUDIO_SETTINGS.ambientEnabled,
    preferredEnabled:
      typeof partial.preferredEnabled === 'boolean'
        ? partial.preferredEnabled
        : DEFAULT_AUDIO_SETTINGS.preferredEnabled,
  };
}

/**
 * Loads saved user preferences while ALWAYS enforcing autoplay compliance:
 * on fresh page load `muted` starts true until an explicit user gesture unlocks audio,
 * while `preferredEnabled` remembers whether they had audio active in a prior session.
 */
export function loadSavedAudioSettings(storage?: Pick<Storage, 'getItem'>): AudioSettingsState {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return { ...DEFAULT_AUDIO_SETTINGS };

  try {
    const raw = store.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettingsState>;
    const normalized = normalizeAudioSettings(parsed);
    return {
      ...normalized,
      // Strict browser autoplay compliance: never start unmuted before explicit interaction
      muted: true,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(
  settings: AudioSettingsState,
  storage?: Pick<Storage, 'setItem'>
): void {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return;

  try {
    store.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore private-browsing quota errors gracefully
  }
}
