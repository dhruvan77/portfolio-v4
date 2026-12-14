import { useContext } from 'react';
import { AudioContextReact, type AudioContextValue } from '../AudioProvider';

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContextReact);
  if (!ctx) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return ctx;
}
