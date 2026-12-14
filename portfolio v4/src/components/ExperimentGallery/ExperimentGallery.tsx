import { useMemo, useState } from 'react';
import {
  EXPERIMENTS,
  filterExperiments,
  type ExperimentCategory,
  type ExperimentItem,
} from '../../data/experiments';
import { assetUrl } from '../../data/assets';
import { Lightbox } from '../Lightbox/Lightbox';

interface ExperimentGalleryProps {
  experiments?: ExperimentItem[];
  compact?: boolean;
  activeExperimentId?: string;
  onSelectExperiment?: (exp: ExperimentItem) => void;
}

export function ExperimentImage({ src, title }: { src: string; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Enlarge: ${title}`}
        className="block w-full aspect-[16/10] rounded-xl overflow-hidden border border-[#17202A]/10 cursor-zoom-in"
      >
        <img src={src} alt={`${title} design`} loading="lazy" className="w-full h-full object-cover" />
      </button>
      {open && <Lightbox items={[{ src, caption: `${title} — design concept` }]} onClose={() => setOpen(false)} />}
    </>
  );
}

export function ExperimentGallery({
  experiments = EXPERIMENTS,
  compact = false,
  activeExperimentId,
  onSelectExperiment,
}: ExperimentGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ExperimentCategory>('All');

  // Only offer categories that have at least one item
  const categories = useMemo<Array<'All' | ExperimentCategory>>(
    () => ['All', ...new Set(experiments.map((e) => e.category))],
    [experiments]
  );

  const filtered = useMemo(
    () => filterExperiments(experiments, selectedCategory),
    [experiments, selectedCategory]
  );

  return (
    <div className="space-y-4" data-testid="experiment-gallery">
      <div
        role="tablist"
        aria-label="Filter experiments by category"
        className="flex items-center gap-1.5 overflow-x-auto journey-scroll pb-0.5"
      >
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2F8F77] text-[#FAF8F4] font-semibold'
                  : 'bg-white border border-[#17202A]/12 text-[#3F4B58] hover:text-[#17202A]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div
        className={
          compact
            ? 'grid grid-cols-1 gap-4'
            : 'grid grid-cols-1 md:grid-cols-2 gap-5'
        }
      >
        {filtered.map((exp) => {
          const isActive = activeExperimentId === exp.id;
          return (
            <article
              key={exp.id}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all duration-200 ${
                isActive
                  ? 'border-[#2F8F77] ring-2 ring-[#2F8F77]/20 shadow-md'
                  : 'border-[#17202A]/10 hover:border-[#17202A]/24 hover:shadow-sm'
              }`}
            >
              <div>
                {exp.image && (
                  <div className="mb-3">
                    <ExperimentImage src={assetUrl(exp.image)} title={exp.title} />
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[#2F8F77]">{exp.category}</span>
                  <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#EBF6F2] text-[#226B59]">
                    {exp.maturity}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-[#17202A] mt-2 leading-snug">
                  {exp.title}
                </h3>
                <p className="text-sm text-[#3F4B58] mt-1.5 leading-relaxed">{exp.summary}</p>
              </div>

              <div className="pt-3 border-t border-[#17202A]/8 flex items-center justify-between gap-3 flex-wrap">
                <p className="text-xs text-[#52606D]">{exp.focusAreas.join(' · ')}</p>
                {onSelectExperiment && (
                  <button
                    type="button"
                    onClick={() => onSelectExperiment(exp)}
                    className="px-3 py-1 text-xs font-semibold text-[#FAF8F4] bg-[#2F8F77] hover:bg-[#24735F] rounded-lg transition-colors cursor-pointer"
                  >
                    Inspect Pod
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
