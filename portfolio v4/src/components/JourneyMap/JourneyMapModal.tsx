import { useEffect, useState } from 'react';
import { ArrowRight, Compass, X } from 'lucide-react';
import { CHAPTERS, type ChapterId } from '../../data/portfolioData';
import { useSoundEffects } from '../../audio/hooks/useSoundEffects';

interface JourneyMapModalProps {
  open: boolean;
  activeChapter: ChapterId;
  visitedChapters: ChapterId[];
  onClose: () => void;
  onTravelToChapter: (chapter: ChapterId) => void;
}

export function JourneyMapModal({
  open,
  activeChapter,
  visitedChapters,
  onClose,
  onTravelToChapter,
}: JourneyMapModalProps) {
  const [highlighted, setHighlighted] = useState<ChapterId>(activeChapter);
  const { playSFX, playHover } = useSoundEffects();

  useEffect(() => {
    if (open) {
      setHighlighted(activeChapter);
    }
  }, [open, activeChapter]);

  if (!open) return null;

  const selectedMeta = CHAPTERS.find((c) => c.id === highlighted) ?? CHAPTERS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Illustrated Journey Map"
      data-testid="journey-map-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F1722]/70"
    >
      <div className="w-full max-w-4xl bg-[#FAF8F4] border border-[#17202A]/16 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#17202A]/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#17202A]">
              Journey Map — The Archipelago
            </h2>
            <p className="text-xs text-[#52606D] mt-0.5 tabular-nums">
              {visitedChapters.length} of {CHAPTERS.length} landmarks discovered · Select any
              location to travel there
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Journey Map"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#52606D] hover:text-[#17202A] hover:bg-[#17202A]/8 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: Illustrated SVG Map + Selected Landmark Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto journey-scroll">
          {/* Interactive Illustrated Archipelago Map */}
          <div className="lg:col-span-8 p-4 sm:p-6 bg-[#DCEBF2] relative flex items-center justify-center border-b lg:border-b-0 lg:border-r border-[#17202A]/10">
            <svg
              viewBox="0 0 1000 840"
              className="w-full h-auto max-h-[520px] select-none"
              role="img"
              aria-label="Illustrated map of all six portfolio chapters"
            >
              {/* Soft ocean contour rings */}
              <ellipse cx="480" cy="470" rx="440" ry="340" fill="#CEE3EE" />
              <ellipse cx="480" cy="470" rx="370" ry="285" fill="#C0DAE8" />

              {/* Main Island Silhouette */}
              <path
                d="M 210 590 C 145 505, 165 365, 255 280 C 330 215, 415 215, 455 155 C 475 95, 535 85, 560 155 C 585 215, 685 215, 745 295 C 795 360, 770 480, 740 595 C 715 700, 625 775, 495 765 C 350 755, 260 665, 210 590 Z"
                fill="#8EB36C"
                stroke="#E4D2AD"
                strokeWidth="16"
                strokeLinejoin="round"
              />

              {/* Experimental Island (East across bridge) */}
              <path
                d="M 755 470 C 785 430, 865 430, 895 495 C 915 545, 875 615, 810 615 C 755 615, 725 530, 755 470 Z"
                fill="#7AA46A"
                stroke="#E4D2AD"
                strokeWidth="12"
              />

              {/* Dashed Cobblestone Walking Trails */}
              <g
                fill="none"
                stroke="#F4EDE1"
                strokeWidth="7"
                strokeDasharray="12 10"
                strokeLinecap="round"
              >
                <path d="M 495 690 Q 355 645 240 550" />
                <path d="M 240 550 Q 250 420 310 310" />
                <path d="M 310 310 Q 500 280 675 315" />
                <path d="M 675 315 Q 715 445 805 525" />
                <path d="M 495 690 Q 600 725 695 725" />
                <path d="M 500 295 L 500 135" />
              </g>

              {/* Timber Footbridge to Experimental Island */}
              <line
                x1="712"
                y1="520"
                x2="762"
                y2="525"
                stroke="#8D5A36"
                strokeWidth="14"
                strokeLinecap="round"
              />

              {/* Compass Rose (bottom-left decorative orientation) */}
              <g transform="translate(105, 745)" opacity="0.72">
                <circle cx="0" cy="0" r="34" fill="none" stroke="#17202A" strokeWidth="2" />
                <polygon points="0,-28 7,0 0,6 -7,0" fill="#B5692B" />
                <polygon points="0,28 7,0 0,-6 -7,0" fill="#17202A" />
                <text
                  x="0"
                  y="-40"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fill="#17202A"
                >
                  N
                </text>
              </g>

              {/* Interactive Landmark Pins */}
              {CHAPTERS.map((ch) => {
                const isSelected = highlighted === ch.id;
                const isCurrent = activeChapter === ch.id;
                const isVisited = visitedChapters.includes(ch.id);

                return (
                  <g
                    key={ch.id}
                    transform={`translate(${ch.mapCoords.x}, ${ch.mapCoords.y})`}
                    onClick={() => {
                      setHighlighted(ch.id);
                      playSFX('ui-map-select');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setHighlighted(ch.id);
                        playSFX('ui-map-select');
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${ch.title}`}
                    className="cursor-pointer focus:outline-none"
                  >
                    {isSelected && (
                      <circle
                        cx="0"
                        cy="0"
                        r="38"
                        fill="none"
                        stroke="#17202A"
                        strokeWidth="3.5"
                        strokeDasharray="6 4"
                      />
                    )}
                    <circle
                      cx="0"
                      cy="0"
                      r={isSelected ? 26 : 21}
                      fill={isSelected ? '#17202A' : ch.accentHex}
                      stroke="#FAF8F4"
                      strokeWidth="4"
                    />
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#FAF8F4"
                    >
                      {ch.chapterNumber}
                    </text>

                    {/* Crisp Landmark Label */}
                    <rect
                      x="-78"
                      y="30"
                      width="156"
                      height="26"
                      rx="6"
                      fill="#FAF8F4"
                      fillOpacity="0.94"
                      stroke="#17202A"
                      strokeOpacity="0.16"
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="47"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight={isSelected || isCurrent ? '700' : '600'}
                      fill="#17202A"
                    >
                      {ch.shortLabel}
                      {isCurrent ? ' ★' : isVisited ? ' ·' : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right Column: Selected Destination Card */}
          <div className="lg:col-span-4 p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-[#9C5720] tabular-nums">
                Chapter {selectedMeta.chapterNumber} · {selectedMeta.subtitle}
              </p>
              <h3 className="font-display text-2xl font-bold text-[#17202A] mt-1">
                {selectedMeta.title}
              </h3>
              <p className="text-sm text-[#3F4B58] mt-3 leading-relaxed">
                {selectedMeta.description}
              </p>

              <div className="mt-5 pt-4 border-t border-[#17202A]/10">
                <p className="text-xs font-medium text-[#52606D] mb-2">All Destinations</p>
                <div className="flex flex-col gap-1">
                  {CHAPTERS.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onMouseEnter={playHover}
                      onClick={() => {
                        setHighlighted(ch.id);
                        playSFX('ui-map-select');
                      }}
                      className={`text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                        highlighted === ch.id
                          ? 'bg-[#17202A] text-[#FAF8F4]'
                          : 'text-[#3F4B58] hover:bg-[#17202A]/6 hover:text-[#17202A]'
                      }`}
                    >
                      <span>
                        <span className="tabular-nums opacity-70 mr-1.5">{ch.chapterNumber}</span>
                        {ch.title}
                      </span>
                      {activeChapter === ch.id && (
                        <Compass className="w-3.5 h-3.5 shrink-0 opacity-80" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onTravelToChapter(selectedMeta.id);
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#FAF8F4] bg-[#B5692B] hover:bg-[#9C5720] rounded-xl transition-colors cursor-pointer"
            >
              <span>Travel to {selectedMeta.shortLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
