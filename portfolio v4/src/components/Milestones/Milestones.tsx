import { ACHIEVEMENTS } from '../../data/achievements';
import { PROJECTS, type ProjectItem } from '../../data/projects';

/** Hackathons and presentations. Deliberately quiet: these are milestones, not trophies. */
export function Milestones({ onSelectProject }: { onSelectProject: (project: ProjectItem) => void }) {
  if (!ACHIEVEMENTS.length) return null;
  return (
    <ul data-testid="milestones" className="border-l-2 border-[#B95C42]/30 space-y-4">
      {ACHIEVEMENTS.map((a) => {
        const project = PROJECTS.find((p) => p.id === a.projectId);
        return (
          <li key={a.title} className="pl-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B95C42]">
              {[a.kind, a.date].filter(Boolean).join(' · ')}
            </p>
            <p className="text-sm font-bold text-[#17202A] mt-0.5">{a.title}</p>
            {a.description && <p className="text-sm text-[#3F4B58] leading-relaxed">{a.description}</p>}
            {project && (
              <button type="button" onClick={() => onSelectProject(project)} className="text-xs font-semibold underline underline-offset-4 text-[#17202A] mt-1 cursor-pointer">
                See {project.title}
              </button>
            )}
            {a.url && (
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="ml-3 text-xs font-semibold underline underline-offset-4 text-[#17202A]">
                Reference
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
