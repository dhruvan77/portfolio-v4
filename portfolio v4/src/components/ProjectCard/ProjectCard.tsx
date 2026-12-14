import { useState } from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import type { ProjectItem, ProjectStatus } from '../../data/projects';
import { useSoundEffects } from '../../audio/hooks/useSoundEffects';
import { ProjectLinks } from '../ProjectDetail/ProjectDetail';

const STATUS_STYLE: Record<ProjectStatus, string> = {
  completed: 'bg-[#E9F5EF] text-[#1F6546]',
  'in-progress': 'bg-[#EAF3F6] text-[#1E586B]',
  prototype: 'bg-[#F8EFE5] text-[#8F4E1A]',
  concept: 'bg-[#F1F3F5] text-[#475569]',
};

export function StatusBadge({ project }: { project: ProjectItem }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold ${STATUS_STYLE[project.status]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {project.statusLabel}
    </span>
  );
}

interface ProjectCardProps {
  project: ProjectItem;
  compact?: boolean;
  isActive?: boolean;
  onInspect?: (project: ProjectItem) => void;
}

export function ProjectCard({ project, compact = false, isActive = false, onInspect }: ProjectCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { playHover } = useSoundEffects();
  const cover = project.screenshots[0];
  const visibleTech = project.technologies.slice(0, 4);
  const extraTechCount = project.technologies.length - visibleTech.length;

  return (
    <article
      className={`group bg-white rounded-2xl border overflow-hidden flex flex-col transition-all duration-200 ${
        isActive
          ? 'border-[#B5692B] ring-2 ring-[#B5692B]/20 shadow-md'
          : 'border-[#17202A]/10 hover:border-[#17202A]/24 hover:shadow-lg hover:-translate-y-0.5'
      }`}
    >
      <button
        type="button"
        onClick={() => onInspect?.(project)}
        aria-label={`Open ${project.title}`}
        tabIndex={-1}
        className="relative block w-full aspect-[16/9] overflow-hidden bg-[#EAE2D3] border-b border-[#17202A]/8 cursor-pointer"
      >
        {cover && !imgFailed ? (
          <img
            src={cover.src}
            alt={`${project.title}: ${cover.caption}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <span className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#17202A]">
            <Layers className="w-6 h-6 text-[#9C5720] mb-2" />
            <span className="font-display text-base font-bold">{project.title}</span>
          </span>
        )}
      </button>

      <div className={`${compact ? 'p-4' : 'p-5'} flex-1 flex flex-col justify-between gap-4`}>
        <div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <StatusBadge project={project} />
            <span className="text-[11px] font-medium text-[#52606D]">{project.category}</span>
          </div>
          <h3 className={`font-display font-bold text-[#17202A] mt-2 leading-snug ${compact ? 'text-lg' : 'text-xl'}`}>
            {project.title}
          </h3>
          <p className="text-xs font-medium text-[#52606D] mt-0.5">{project.subtitle}</p>
          <p className="text-sm text-[#3F4B58] mt-2.5 leading-relaxed line-clamp-3">{project.description}</p>
        </div>

        <div className="pt-3.5 border-t border-[#17202A]/8 space-y-3">
          <p className="text-xs text-[#52606D] leading-relaxed">
            {visibleTech.join(' · ')}
            {extraTechCount > 0 ? ` · +${extraTechCount} more` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {onInspect && (
              <button
                type="button"
                onClick={() => onInspect(project)}
                onMouseEnter={playHover}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#B5692B] hover:bg-[#9C5720] rounded-lg transition-colors cursor-pointer"
              >
                <span>Details</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            <ProjectLinks project={project} />
          </div>
        </div>
      </div>
    </article>
  );
}
