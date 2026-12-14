import { useState } from 'react';
import { Code2, ExternalLink, Expand, PlayCircle } from 'lucide-react';
import type { ProjectItem } from '../../data/projects';
import { useSoundEffects } from '../../audio/hooks/useSoundEffects';
import { Lightbox } from '../Lightbox/Lightbox';
import { StatusBadge } from '../ProjectCard/ProjectCard';

const section = 'pt-4 border-t border-[#17202A]/10 space-y-2';
const heading = 'text-xs font-semibold uppercase tracking-wider text-[#52606D]';

export function ProjectLinks({ project }: { project: ProjectItem }) {
  const { playSFX } = useSoundEffects();
  const links = [
    { href: project.links.live, label: 'Live demo', Icon: ExternalLink },
    { href: project.links.video, label: 'Demo video', Icon: PlayCircle },
    { href: project.links.github, label: 'View code', Icon: Code2 },
  ].filter((l) => l.href);

  return (
    <>
      {links.map(({ href, label, Icon }, i) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => playSFX('ui-external-link')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            i === 0
              ? 'text-[#FAF8F4] bg-[#17202A] hover:bg-[#2B3948]'
              : 'text-[#17202A] bg-[#EAE2D3] hover:bg-[#DFD4C0]'
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
          <span>{label}</span>
        </a>
      ))}
    </>
  );
}

export function ProjectDetail({ project }: { project: ProjectItem }) {
  const [shot, setShot] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const media = [...project.screenshots, ...project.diagrams];
  const current = project.screenshots[shot] ?? project.screenshots[0];

  return (
    <div className="space-y-5" data-testid="project-detail">
      {current && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setViewer(shot)}
            aria-label={`Enlarge: ${current.caption}`}
            className="group relative block w-full aspect-[16/9] rounded-xl overflow-hidden bg-[#EAE2D3] border border-[#17202A]/10 cursor-zoom-in"
          >
            <img src={current.src} alt={current.caption} className="w-full h-full object-cover object-top" />
            <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#141C27]/85 text-[#FAF6EE] text-[11px] font-semibold">
              <Expand className="w-3 h-3" /> Enlarge
            </span>
          </button>
          <p className="text-xs text-[#52606D]">{current.caption}</p>
          {project.screenshots.length > 1 && (
            <div className="flex gap-2 overflow-x-auto journey-scroll p-0.5">
              {project.screenshots.map((m, i) => (
                <button
                  key={m.src}
                  type="button"
                  onClick={() => setShot(i)}
                  aria-label={`Show: ${m.caption}`}
                  aria-pressed={i === shot}
                  className={`w-20 aspect-[16/10] shrink-0 rounded-md overflow-hidden border-2 cursor-pointer ${
                    i === shot ? 'border-[#B5692B]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={m.src} alt="" loading="lazy" className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div>
        <StatusBadge project={project} />
        <h2 className="font-display text-2xl font-bold text-[#17202A] mt-2">{project.title}</h2>
        <p className="text-xs font-medium text-[#52606D] mt-0.5">
          {[project.subtitle, project.role].filter(Boolean).join(' · ')}
        </p>
        <p className="text-sm text-[#3F4B58] mt-2.5 leading-relaxed">{project.description}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <ProjectLinks project={project} />
        </div>
      </div>

      {project.problem && (
        <div className={section}>
          <h3 className={heading}>Problem</h3>
          <p className="text-sm text-[#3F4B58] leading-relaxed">{project.problem}</p>
        </div>
      )}

      {project.features.length > 0 && (
        <div className={section}>
          <h3 className={heading}>What it does</h3>
          <ul className="space-y-1.5 text-sm text-[#3F4B58] list-disc pl-4 marker:text-[#B5692B]">
            {project.features.map((f) => (
              <li key={f} className="leading-relaxed">{f}</li>
            ))}
          </ul>
        </div>
      )}

      {project.technologies.length > 0 && (
        <div className={section}>
          <h3 className={heading}>Built with</h3>
          <ul className="flex flex-wrap gap-1.5">
            {project.technologies.map((t) => (
              <li key={t} className="px-2 py-1 rounded-md bg-[#17202A]/6 text-xs font-medium text-[#17202A]">{t}</li>
            ))}
          </ul>
        </div>
      )}

      {project.diagrams.length > 0 && (
        <div className={section}>
          <h3 className={heading}>How it works</h3>
          {project.diagrams.map((d, i) => (
            <button
              key={d.src}
              type="button"
              onClick={() => setViewer(project.screenshots.length + i)}
              aria-label={`Enlarge diagram: ${d.caption}`}
              className="block w-full rounded-xl overflow-hidden bg-white border border-[#17202A]/10 p-3 cursor-zoom-in hover:border-[#17202A]/30"
            >
              <img src={d.src} alt={d.caption} loading="lazy" className="w-full max-h-56 object-contain" />
              <span className="block mt-2 text-xs text-[#52606D]">{d.caption}</span>
            </button>
          ))}
        </div>
      )}

      {project.note && (
        <p className="text-xs text-[#52606D] bg-[#F2ECE1] p-3.5 rounded-xl leading-relaxed">{project.note}</p>
      )}

      {viewer !== null && (
        <Lightbox
          items={media.map((m) => ({ src: m.src, caption: `${project.title} — ${m.caption}` }))}
          startIndex={viewer}
          onClose={() => setViewer(null)}
        />
      )}
    </div>
  );
}
