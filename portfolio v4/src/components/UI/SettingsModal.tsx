import { Music, Sliders, Sparkles, Trees, Volume2, VolumeX, X } from 'lucide-react';
import { MUSIC_TRACK_META } from '../../audio/audioConfig';
import { useAudio } from '../../audio/hooks/useAudio';
import type { QualityTier } from '../../utils/worldMath';

interface SettingsModalProps {
  open: boolean;
  reducedMotion: boolean;
  qualityTier: QualityTier;
  onToggleReducedMotion: () => void;
  onSelectQuality: (tier: QualityTier) => void;
  onClose: () => void;
}

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        checked ? 'bg-[#F2B84B]' : 'bg-white/20'
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

function VolumeSlider({
  id,
  label,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}) {
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full h-1.5 rounded-full appearance-none bg-white/15 accent-[#F2B84B] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      />
      <span className="font-mono text-[11px] tabular-nums text-[#FAF6EE]/75 w-9 text-right shrink-0">
        {pct}%
      </span>
    </div>
  );
}

/**
 * Studio Audio & World Settings Panel integrated into The Journey's dark-slate design language.
 * Provides Master, Music, SFX, and Ambient volume sliders + Mute All & independent toggles.
 */
export function SettingsModal({
  open,
  reducedMotion,
  qualityTier,
  onToggleReducedMotion,
  onSelectQuality,
  onClose,
}: SettingsModalProps) {
  const {
    settings,
    isUnlocked,
    audioAvailable,
    activeTrack,
    desiredTrack,
    enableAudio,
    muteAll,
    setMasterVolume,
    setMusicVolume,
    setSFXVolume,
    setAmbientVolume,
    setMusicEnabled,
    setSFXEnabled,
    setAmbientEnabled,
    playSFX,
  } = useAudio();

  if (!open) return null;

  const isAudible = isUnlocked && !settings.muted;
  const trackMeta = MUSIC_TRACK_META[activeTrack ?? desiredTrack];

  const handleToggleChannel = (
    setter: (v: boolean) => void,
    next: boolean
  ) => {
    if (!isUnlocked && next) {
      enableAudio();
    }
    setter(next);
    playSFX(next ? 'ui-toggle-on' : 'ui-toggle-off');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Audio and world settings"
      data-testid="settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1018]/74"
    >
      <div className="w-full max-w-md max-h-[90vh] bg-[#161F2C] border border-white/14 rounded-2xl shadow-2xl overflow-hidden text-[#FAF6EE] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#F2B84B]" />
            <h2 className="font-display text-base font-bold">Audio &amp; World Settings</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playSFX('ui-panel-close');
              onClose();
            }}
            aria-label="Close settings"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#FAF6EE]/70 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-sm overflow-y-auto journey-scroll">
          {/* Soundtrack Header + Master Mute All */}
          <div className="rounded-xl bg-[#0F1621] border border-white/10 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F2B84B]/14 flex items-center justify-center shrink-0">
                  {isAudible ? (
                    <Volume2 className="w-4 h-4 text-[#F2B84B]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#FAF6EE]/60" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#FAF6EE] truncate">
                    {isAudible && settings.musicEnabled
                      ? trackMeta.title
                      : isAudible
                        ? 'Sound Effects & Ambience Active'
                        : 'Audio Paused'}
                  </p>
                  <p className="text-[11px] text-[#FAF6EE]/60 truncate">
                    {audioAvailable
                      ? isAudible
                        ? trackMeta.subtitle
                        : 'Click Enable Sound to start orchestral score'
                      : 'Web Audio unavailable in this browser'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!audioAvailable}
                onClick={() => {
                  if (isAudible) {
                    playSFX('ui-toggle-off');
                    muteAll(true);
                  } else {
                    enableAudio();
                    playSFX('ui-toggle-on');
                  }
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 ${
                  isAudible
                    ? 'bg-white/12 hover:bg-white/20 text-[#FAF6EE]'
                    : 'bg-[#F2B84B] hover:bg-[#F7CA74] text-[#141C27]'
                }`}
              >
                {isAudible ? 'Mute All' : 'Enable Sound'}
              </button>
            </div>

            {/* Master Volume */}
            <div className="pt-2 border-t border-white/8 space-y-1.5">
              <label
                htmlFor="audio-master-vol"
                className="flex items-center justify-between text-xs font-medium text-[#FAF6EE]/85"
              >
                <span>Master Volume</span>
              </label>
              <VolumeSlider
                id="audio-master-vol"
                label="Master Volume"
                value={settings.masterVolume}
                disabled={!audioAvailable || settings.muted}
                onChange={(v) => {
                  setMasterVolume(v);
                  playSFX('ui-slider', { pitch: 0.4 + v * 0.7 });
                }}
              />
            </div>
          </div>

          {/* Independent Channel Mixers */}
          <div className="space-y-4">
            {/* Music */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="audio-music-vol"
                  className="flex items-center gap-2 text-xs font-semibold text-[#FAF6EE]"
                >
                  <Music className="w-3.5 h-3.5 text-[#F2B84B]" />
                  <span>Background Music</span>
                </label>
                <ToggleSwitch
                  checked={isAudible && settings.musicEnabled}
                  disabled={!audioAvailable}
                  ariaLabel="Toggle background music"
                  onChange={(next) => handleToggleChannel(setMusicEnabled, next)}
                />
              </div>
              <VolumeSlider
                id="audio-music-vol"
                label="Music Volume"
                value={settings.musicVolume}
                disabled={!audioAvailable || settings.muted || !settings.musicEnabled}
                onChange={(v) => {
                  setMusicVolume(v);
                  playSFX('ui-slider', { pitch: 0.4 + v * 0.7 });
                }}
              />
            </div>

            {/* Sound Effects */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="audio-sfx-vol"
                  className="flex items-center gap-2 text-xs font-semibold text-[#FAF6EE]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F2B84B]" />
                  <span>Sound Effects &amp; UI</span>
                </label>
                <ToggleSwitch
                  checked={isAudible && settings.sfxEnabled}
                  disabled={!audioAvailable}
                  ariaLabel="Toggle sound effects"
                  onChange={(next) => handleToggleChannel(setSFXEnabled, next)}
                />
              </div>
              <VolumeSlider
                id="audio-sfx-vol"
                label="Sound Effects Volume"
                value={settings.sfxVolume}
                disabled={!audioAvailable || settings.muted || !settings.sfxEnabled}
                onChange={(v) => {
                  setSFXVolume(v);
                  playSFX('ui-slider', { pitch: 0.4 + v * 0.7 });
                }}
              />
            </div>

            {/* Environmental Ambience */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="audio-ambient-vol"
                  className="flex items-center gap-2 text-xs font-semibold text-[#FAF6EE]"
                >
                  <Trees className="w-3.5 h-3.5 text-[#F2B84B]" />
                  <span>Environmental Ambience</span>
                </label>
                <ToggleSwitch
                  checked={isAudible && settings.ambientEnabled}
                  disabled={!audioAvailable}
                  ariaLabel="Toggle environmental ambience"
                  onChange={(next) => handleToggleChannel(setAmbientEnabled, next)}
                />
              </div>
              <VolumeSlider
                id="audio-ambient-vol"
                label="Ambient Volume"
                value={settings.ambientVolume}
                disabled={!audioAvailable || settings.muted || !settings.ambientEnabled}
                onChange={(v) => {
                  setAmbientVolume(v);
                  playSFX('ui-slider', { pitch: 0.4 + v * 0.7 });
                }}
              />
            </div>
          </div>

          {/* Accessibility / Motion */}
          <div className="pt-4 border-t border-white/10">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="block text-xs font-semibold">Reduced Motion</span>
                <span className="block text-[11px] text-[#FAF6EE]/65 mt-0.5">
                  Instant camera framing and paused ambient motion
                </span>
              </div>
              <ToggleSwitch
                checked={reducedMotion}
                ariaLabel="Toggle reduced motion"
                onChange={() => {
                  playSFX(reducedMotion ? 'ui-toggle-off' : 'ui-toggle-on');
                  onToggleReducedMotion();
                }}
              />
            </div>
          </div>

          {/* 3D Display Mode */}
          <div className="pt-4 border-t border-white/10 space-y-2">
            <h3 className="text-xs font-semibold text-[#FAF6EE]/70">Display Mode</h3>
            <div className="grid grid-cols-3 gap-1.5 bg-[#0F151F] p-1 rounded-xl border border-white/10">
              {(
                [
                  { id: 'high', label: 'High 3D' },
                  { id: 'balanced', label: 'Balanced 3D' },
                  { id: 'fallback', label: 'Classic View' },
                ] as Array<{ id: QualityTier; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playSFX('ui-click');
                    onSelectQuality(opt.id);
                  }}
                  className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    qualityTier === opt.id
                      ? 'bg-[#F2B84B] text-[#141C27]'
                      : 'text-[#FAF6EE]/75 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Controls Summary */}
          <div className="pt-4 border-t border-white/10">
            <h3 className="text-xs font-semibold text-[#FAF6EE]/70 mb-1">3D Controls</h3>
            <p className="text-[11px] text-[#FAF6EE]/75 leading-relaxed">
              Click ground to walk · Click any 3D exhibit to inspect · Drag to orbit · Scroll to
              zoom · <span className="font-mono text-[#F2B84B]">WASD</span> / Arrows move ·{' '}
              <span className="font-mono text-[#F2B84B]">Space</span> jump ·{' '}
              <span className="font-mono text-[#F2B84B]">M</span> map
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
