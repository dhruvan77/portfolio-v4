import { SKILL_CATEGORIES, type SkillCategory, type SkillLevel } from '../../data/skills';

const LEVELS: SkillLevel[] = ['Working experience', 'Project experience', 'Familiar'];

/** Skills of one category grouped by how much they have been used. No percentage bars. */
export function SkillLevels({ category }: { category: SkillCategory }) {
  return (
    <dl className="space-y-3">
      {LEVELS.map((level) => {
        const skills = category.skills.filter((s) => s.level === level);
        if (!skills.length) return null;
        return (
          <div key={level}>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#52606D] mb-1.5">{level}</dt>
            <dd className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill.name}
                  className={`px-2 py-1 rounded-md text-xs font-medium ${
                    skill.learning
                      ? 'border border-dashed border-[#256D85]/60 text-[#1E586B]'
                      : level === 'Working experience'
                        ? 'bg-[#17202A] text-[#FAF8F4]'
                        : level === 'Project experience'
                          ? 'bg-[#EAE2D3] text-[#17202A]'
                          : 'border border-[#17202A]/18 text-[#3F4B58]'
                  }`}
                >
                  {skill.name}
                  {skill.learning ? ' (learning)' : ''}
                </span>
              ))}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function SkillSection({ categories = SKILL_CATEGORIES }: { categories?: SkillCategory[] }) {
  return (
    <div data-testid="skill-section" className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {categories.map((cat) => (
        <article key={cat.id} className="bg-white rounded-2xl border border-[#17202A]/10 p-5 space-y-4">
          <div>
            <span className="inline-block w-8 h-1 rounded-full" style={{ backgroundColor: cat.accentHex }} aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#17202A] mt-2 leading-snug">{cat.districtRole}</h3>
            <p className="text-xs text-[#52606D] mt-1 leading-relaxed">{cat.summary}</p>
          </div>
          <SkillLevels category={cat} />
        </article>
      ))}
    </div>
  );
}
