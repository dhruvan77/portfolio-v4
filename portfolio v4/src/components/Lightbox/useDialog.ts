import { useEffect, useRef } from 'react';

/**
 * Behaviour shared by full-screen dialogs: focus moves in and is trapped, Escape closes, focus
 * returns on close, and no key press reaches the world (so arrows never move the explorer).
 */
export function useDialog<T extends HTMLElement>(onClose: () => void, onArrow?: (step: -1 | 1) => void) {
  const ref = useRef<T>(null);
  const handlers = useRef({ onClose, onArrow });
  handlers.current = { onClose, onArrow };

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      // Only the top-most dialog reacts
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== ref.current) return;
      event.stopImmediatePropagation();

      if (event.key === 'Escape') {
        event.preventDefault();
        handlers.current.onClose();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        handlers.current.onArrow?.(event.key === 'ArrowLeft' ? -1 : 1);
      } else if (event.key === 'Tab' && ref.current) {
        const items = ref.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || active === ref.current)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      previous?.focus?.();
    };
  }, []);

  return ref;
}
