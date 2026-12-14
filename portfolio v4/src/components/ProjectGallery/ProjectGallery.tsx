import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import {
  PROJECTS,
  filterProjects,
  getProjectCategories,
  type ProjectItem,
  type ProjectStatus,
} from '../../data/projects';
import { ProjectCard } from '../ProjectCard/ProjectCard';

interface ProjectGalleryProps {
  projects?: ProjectItem[];
  compact?: boolean;
  activeProjectId?: string;
  onSelectProject?: (project: ProjectItem) => void;
}

const PAGE_SIZE = 9;

export function ProjectGallery({
  projects = PROJECTS,
  compact = false,
  activeProjectId,
  onSelectProject,
}: ProjectGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<'all' | ProjectStatus>('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const categories = useMemo(() => ['All', ...getProjectCategories(projects)], [projects]);

  // Only offer the statuses that actually occur
  const statusOptions = useMemo(
    () =>
      (
        [
          { id: 'all', label: 'All' },
          { id: 'completed', label: 'Completed' },
          { id: 'in-progress', label: 'In progress' },
          { id: 'prototype', label: 'Prototype' },
          { id: 'concept', label: 'Concept' },
        ] as const
      ).filter((o) => o.id === 'all' || projects.some((p) => p.status === o.id)),
    [projects]
  );

  const filtered = useMemo(
    () =>
      filterProjects(projects, {
        category: selectedCategory,
        status: selectedStatus,
        query,
      }),
    [projects, selectedCategory, selectedStatus, query]
  );

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;
  const hasActiveFilter =
    selectedCategory !== 'All' || selectedStatus !== 'all' || query.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedStatus('all');
    setQuery('');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="space-y-5" data-testid="project-gallery">
      {/* Filter & Search Toolbar */}
      <div className="space-y-3">
        <div
          className={`flex flex-col gap-2.5 ${
            compact ? '' : 'sm:flex-row sm:items-center sm:justify-between sm:gap-3'
          }`}
        >
          {/* Search input */}
          <div className={`relative flex-1 ${compact ? 'w-full' : 'max-w-sm'}`}>
            <Search
              className="w-4 h-4 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-label="Search projects"
              placeholder={`Search ${projects.length} projects or technologies...`}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-[#17202A]/14 rounded-xl text-[#17202A] placeholder:text-[#7B8794] focus:outline-2 focus:outline-[#B5692B]"
            />
          </div>

          {/* Status filter */}
          <div
            role="group"
            aria-label="Filter projects by status"
            className="flex flex-wrap items-center gap-1 bg-[#EFEAE0] p-1 rounded-xl self-start sm:self-auto"
          >
            {statusOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedStatus(opt.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  selectedStatus === opt.id
                    ? 'bg-[#17202A] text-[#FAF8F4] font-semibold'
                    : 'text-[#3F4B58] hover:text-[#17202A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category tabs */}
        <div
          role="tablist"
          aria-label="Project categories"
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
                onClick={() => {
                  setSelectedCategory(cat);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#B5692B] text-[#FAF8F4] font-semibold'
                    : 'bg-white border border-[#17202A]/12 text-[#3F4B58] hover:text-[#17202A] hover:border-[#17202A]/25'
                }`}
              >
                {cat}
              </button>
            );
          })}

          <span className="ml-auto text-xs text-[#52606D] tabular-nums whitespace-nowrap pl-2">
            {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
          </span>
        </div>
      </div>

      {/* Results Grid */}
      {visibleItems.length > 0 ? (
        <>
          <div
            className={
              compact
                ? 'grid grid-cols-1 gap-4'
                : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }
          >
            {visibleItems.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                compact={compact}
                isActive={activeProjectId === project.id}
                onInspect={onSelectProject}
              />
            ))}
          </div>

          {hasMore && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className="px-5 py-2.5 text-xs font-semibold text-[#17202A] bg-white hover:bg-[#EFE9DC] border border-[#17202A]/15 rounded-xl transition-colors cursor-pointer"
              >
                Load More Projects ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white border border-[#17202A]/10 rounded-2xl p-8 text-center">
          <p className="font-display text-base font-bold text-[#17202A]">No matching projects</p>
          <p className="text-xs text-[#52606D] mt-1">
            Try clearing your search term or switching category and status filters.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#17202A] hover:bg-[#2B3948] rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
