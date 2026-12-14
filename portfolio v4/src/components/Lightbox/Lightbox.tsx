import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useDialog } from './useDialog';

export interface LightboxItem {
  src: string;
  caption: string;
  /** Original document, e.g. a certificate PDF */
  file?: string;
  verifyUrl?: string;
}

interface LightboxProps {
  items: LightboxItem[];
  startIndex?: number;
  onClose: () => void;
}

const buttonClass =
  'inline-flex items-center justify-center gap-1.5 h-9 min-w-9 px-2.5 rounded-lg text-xs font-semibold text-[#FAF6EE] bg-white/10 hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F2BE63]';

export function Lightbox({ items, startIndex = 0, onClose }: LightboxProps) {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const touchX = useRef<number | null>(null);

  const step = (delta: number) => {
    setZoomed(false);
    setIndex((i) => (i + delta + items.length) % items.length);
  };
  const ref = useDialog<HTMLDivElement>(onClose, step);
  const item = items[index];
  if (!item) return null;

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      tabIndex={-1}
      data-testid="lightbox"
      className="fixed inset-0 z-[70] flex flex-col bg-[#0B1119]/96 outline-none animate-fade-in"
    >
      <div className="flex items-center justify-between gap-3 px-3 sm:px-5 py-3 shrink-0">
        <p className="min-w-0 text-sm font-medium text-[#FAF6EE] leading-snug">
          {item.caption}
          {items.length > 1 && (
            <span className="ml-2 text-xs text-[#FAF6EE]/55 tabular-nums">
              {index + 1} / {items.length}
            </span>
          )}
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          {item.verifyUrl && (
            <a href={item.verifyUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>
              <ExternalLink className="w-4 h-4" />
              <span className="hidden sm:inline">Verify</span>
            </a>
          )}
          {item.file && (
            <a href={item.file} target="_blank" rel="noopener noreferrer" className={buttonClass}>
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Original file</span>
            </a>
          )}
          <button type="button" onClick={() => setZoomed((z) => !z)} aria-label={zoomed ? 'Fit to screen' : 'Zoom in'} className={buttonClass}>
            {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
          </button>
          <button type="button" onClick={onClose} aria-label="Close viewer" className={buttonClass}>
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-h-0">
        <div
          className={`absolute inset-0 overflow-auto journey-scroll ${zoomed ? '' : 'flex items-center justify-center px-3 pb-4 sm:px-14'}`}
          onClick={(e) => e.target === e.currentTarget && onClose()}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (zoomed || touchX.current === null || items.length < 2) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) step(dx > 0 ? -1 : 1);
            touchX.current = null;
          }}
        >
          <img
            key={item.src}
            src={item.src}
            alt={item.caption}
            onClick={() => setZoomed((z) => !z)}
            className={
              zoomed
                ? 'max-w-none w-[1800px] cursor-zoom-out'
                : 'max-w-full max-h-full object-contain rounded-lg shadow-2xl cursor-zoom-in'
            }
          />
        </div>

        {items.length > 1 && !zoomed && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous image" className={`${buttonClass} absolute left-2 top-1/2 -translate-y-1/2 bg-black/45`}>
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next image" className={`${buttonClass} absolute right-2 top-1/2 -translate-y-1/2 bg-black/45`}>
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
