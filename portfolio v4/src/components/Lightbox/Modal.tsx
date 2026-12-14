import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useDialog } from './useDialog';

/** Centred detail sheet used by the classic portfolio view (the 3D world uses the side drawer). */
export function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useDialog<HTMLDivElement>(onClose);
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#0B1119]/60 sm:p-6 animate-fade-in"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-testid="detail-modal"
        className="relative w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden bg-[#FAF8F4] rounded-t-2xl sm:rounded-2xl shadow-2xl outline-none animate-fade-up"
      >
        <div className="flex justify-end px-3 py-2 border-b border-[#17202A]/10 bg-[#F4EFE6] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-[#52606D] hover:text-[#17202A] hover:bg-[#17202A]/8 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto journey-scroll p-5 sm:p-7 space-y-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}
