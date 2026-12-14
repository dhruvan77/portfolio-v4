import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Hand,
  LayoutGrid,
  Mail,
  Send,
  X,
} from 'lucide-react';
import {
  CERTIFICATIONS,
  CITY_BUILDINGS,
  CONTACT_CHANNELS,
  DEVELOPER_PROFILE,
  EXPERIMENTS,
  PROJECTS,
  STORY_ROOMS,
  assetUrl,
  getSortedProjects,
} from '../../data/portfolioData';
import type { SelectedWorldItem } from '../World/JourneyCanvas';
import { ProjectGallery } from '../ProjectGallery/ProjectGallery';
import { CertificateGallery } from '../CertificateGallery/CertificateGallery';
import { useSoundEffects } from '../../audio/hooks/useSoundEffects';
import { ProjectDetail } from '../ProjectDetail/ProjectDetail';
import { CertificateDetail } from '../CertificateDetail/CertificateDetail';
import { SkillLevels } from '../SkillSection/SkillSection';
import { Milestones } from '../Milestones/Milestones';
import { ExperimentImage } from '../ExperimentGallery/ExperimentGallery';

interface DetailDrawerProps {
  selectedItem: SelectedWorldItem | null;
  reducedMotion?: boolean;
  onClose: () => void;
  onSelectItem: (item: SelectedWorldItem) => void;
  onTriggerFarewell: () => void;
}

export function DetailDrawer({
  selectedItem,
  reducedMotion = false,
  onClose,
  onSelectItem,
  onTriggerFarewell,
}: DetailDrawerProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [noteSubject, setNoteSubject] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteError, setNoteError] = useState('');

  const { playSFX, playClick } = useSoundEffects();

  const isGalleryView =
    selectedItem?.kind === 'projects-gallery' || selectedItem?.kind === 'certificates-gallery';

  const handleCopyEmail = async () => {
    playClick();
    try {
      await navigator.clipboard.writeText(DEVELOPER_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = noteSubject.trim();
    const cleanBody = noteBody.trim();
    if (!cleanSubject || !cleanBody) {
      setNoteError(
        'Please enter both a subject and a short message before opening your mail draft.'
      );
      return;
    }
    setNoteError('');
    playSFX('ui-external-link');
    const mailto = `mailto:${DEVELOPER_PROFILE.email}?subject=${encodeURIComponent(
      cleanSubject
    )}&body=${encodeURIComponent(cleanBody)}`;
    window.location.href = mailto;
  };

  if (!selectedItem) return null;

  return (
    <aside
      key={`${selectedItem.kind}-${selectedItem.id}`}
      aria-label="Selected exhibit details"
      data-testid="detail-drawer"
      className={`fixed z-30 top-16 right-3 bottom-28 ${
        isGalleryView
          ? 'w-[min(560px,calc(100vw-24px))]'
          : 'w-[min(448px,calc(100vw-24px))]'
      } ${reducedMotion ? '' : 'animate-drawer-in'} bg-[#FAF8F4] border border-[#17202A]/14 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-[width] duration-200`}
    >
          {/* Header bar */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#17202A]/10 bg-[#F4EFE6] shrink-0">
            <span className="text-xs font-semibold text-[#52606D] tracking-tight">
              {(selectedItem.kind === 'project' || selectedItem.kind === 'projects-gallery') &&
                'Chapter 01 · The Invention Workshop'}
              {selectedItem.kind === 'building' && 'Chapter 02 · The Digital City'}
              {(selectedItem.kind === 'certification' ||
                selectedItem.kind === 'certificates-gallery') &&
                'Chapter 03 · The Knowledge Library'}
              {selectedItem.kind === 'experiment' && 'Chapter 04 · The Experimental Island'}
              {selectedItem.kind === 'story' && 'Chapter 05 · The Story House'}
              {selectedItem.kind === 'contact' && 'Chapter 06 · The Connection Station'}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail panel"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#52606D] hover:text-[#17202A] hover:bg-[#17202A]/8 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto journey-scroll p-5 sm:p-6 space-y-5">
            {selectedItem.kind === 'projects-gallery' && (
              <>
                <div>
                  <p className="text-xs font-semibold text-[#9C5720]">
                    Workshop Showcase · {PROJECTS.length} Projects
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1">
                    All Projects
                  </h2>
                  <p className="text-sm text-[#3F4B58] mt-1.5 leading-relaxed">
                    Select a project to see its screenshots and how it works.
                  </p>
                </div>

                <ProjectGallery
                  projects={PROJECTS}
                  compact
                  onSelectProject={(project) =>
                    onSelectItem({ kind: 'project', id: project.id, label: project.title })
                  }
                />
              </>
            )}

            {selectedItem.kind === 'certificates-gallery' && (
              <>
                <div>
                  <p className="text-xs font-semibold text-[#9C5720]">
                    Knowledge Library Archive
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1">
                    Certifications &amp; Learning
                  </h2>
                  <p className="text-sm text-[#3F4B58] mt-1.5 leading-relaxed">
                    Open any certificate to read it full size and verify it on Coursera.
                  </p>
                </div>

                <CertificateGallery
                  compact
                  onSelectCertificate={(cert) =>
                    onSelectItem({ kind: 'certification', id: cert.id, label: cert.title })
                  }
                />
              </>
            )}

            {selectedItem.kind === 'project' &&
              (() => {
                const project = PROJECTS.find((p) => p.id === selectedItem.id);
                if (!project) return null;
                return (
                  <>
                    <ProjectDetail project={project} />
                    <div className="pt-4 border-t border-[#17202A]/10">
                      <button
                        type="button"
                        onClick={() => onSelectItem({ kind: 'projects-gallery', id: 'all-projects', label: 'All Projects' })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#17202A] bg-white hover:bg-[#EFE9DC] border border-[#17202A]/14 rounded-lg cursor-pointer"
                      >
                        <LayoutGrid className="w-3.5 h-3.5 text-[#9C5720]" />
                        <span>All {PROJECTS.length} projects</span>
                      </button>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {getSortedProjects(PROJECTS).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onSelectItem({ kind: 'project', id: p.id, label: p.title })}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                              p.id === project.id
                                ? 'bg-[#B5692B] text-[#FAF8F4]'
                                : 'bg-[#17202A]/6 text-[#17202A] hover:bg-[#17202A]/12'
                            }`}
                          >
                            {p.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}

            {selectedItem.kind === 'building' &&
              (() => {
                const building = CITY_BUILDINGS.find((b) => b.id === selectedItem.id);
                if (!building) return null;

                return (
                  <>
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-6 h-1 rounded-full"
                          style={{ backgroundColor: building.accentHex }}
                          aria-hidden="true"
                        />
                        <p className="text-xs font-semibold text-[#256D85]">
                          {building.districtRole}
                        </p>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1.5">
                        {building.title}
                      </h2>
                      <p className="text-sm text-[#3F4B58] mt-2 leading-relaxed">
                        {building.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#17202A]/10">
                      <SkillLevels category={building} />
                    </div>

                    <div className="pt-4 border-t border-[#17202A]/10">
                      <p className="text-xs font-medium text-[#52606D] mb-2">
                        Other City Districts
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {CITY_BUILDINGS.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() =>
                              onSelectItem({ kind: 'building', id: b.id, label: b.title })
                            }
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                              b.id === building.id
                                ? 'bg-[#17202A] text-[#FAF8F4]'
                                : 'bg-[#17202A]/6 text-[#17202A] hover:bg-[#17202A]/12'
                            }`}
                          >
                            {b.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}

            {selectedItem.kind === 'certification' &&
              (() => {
                const cert = CERTIFICATIONS.find((c) => c.id === selectedItem.id);
                if (!cert) return null;
                return (
                  <>
                    <CertificateDetail
                      certificate={cert}
                      onSelectCertificate={(c) => onSelectItem({ kind: 'certification', id: c.id, label: c.title })}
                    />
                    <div className="pt-4 border-t border-[#17202A]/10">
                      <button
                        type="button"
                        onClick={() => onSelectItem({ kind: 'certificates-gallery', id: 'all-certificates', label: 'All Certifications' })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#17202A] bg-white hover:bg-[#EFE9DC] border border-[#17202A]/14 rounded-lg cursor-pointer"
                      >
                        <LayoutGrid className="w-3.5 h-3.5 text-[#9C5720]" />
                        <span>All certificates</span>
                      </button>
                    </div>
                  </>
                );
              })()}

            {selectedItem.kind === 'experiment' &&
              (() => {
                const exp = EXPERIMENTS.find((e) => e.id === selectedItem.id);
                if (!exp) return null;

                return (
                  <>
                    {exp.image && <ExperimentImage src={assetUrl(exp.image)} title={exp.title} />}
                    <div>
                      <p className="text-xs font-semibold text-[#2F8F77]">
                        {exp.category} · {exp.maturity}
                      </p>
                      <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1">
                        {exp.title}
                      </h2>
                      <p className="text-sm text-[#3F4B58] mt-2 leading-relaxed">{exp.summary}</p>
                    </div>

                    <div className="pt-4 border-t border-[#17202A]/10 space-y-1.5">
                      <h3 className="text-xs font-semibold text-[#17202A]">Focus Areas</h3>
                      <p className="text-sm text-[#3F4B58]">{exp.focusAreas.join(' · ')}</p>
                    </div>

                    <p className="text-xs text-[#52606D] bg-[#F2ECE1] p-3.5 rounded-xl leading-relaxed">
                      Note: Items on the Experimental Island represent ongoing technical
                      explorations, early prototypes, and future concepts—distinct from completed
                      projects in the Invention Workshop.
                    </p>

                    <div className="pt-3 border-t border-[#17202A]/10 flex flex-wrap gap-1.5">
                      {EXPERIMENTS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onSelectItem({ kind: 'experiment', id: item.id, label: item.title })
                          }
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            item.id === exp.id
                              ? 'bg-[#2F8F77] text-[#FAF8F4]'
                              : 'bg-[#17202A]/6 text-[#17202A] hover:bg-[#17202A]/12'
                          }`}
                        >
                          {item.title}
                        </button>
                      ))}
                    </div>
                  </>
                );
              })()}

            {selectedItem.kind === 'story' &&
              (() => {
                const room = STORY_ROOMS.find((r) => r.id === selectedItem.id) ?? STORY_ROOMS[0];

                return (
                  <>
                    <div>
                      <p className="text-xs font-semibold text-[#B95C42]">{room.theme}</p>
                      <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1">
                        {room.title}
                      </h2>
                      <p className="text-sm text-[#3F4B58] mt-2 leading-relaxed">
                        {room.narrative}
                      </p>
                    </div>

                    {room.highlights.length > 0 && (
                      <div className="pt-4 border-t border-[#17202A]/10 space-y-2">
                        <h3 className="text-xs font-semibold text-[#17202A]">Highlights</h3>
                        <ul className="space-y-1.5 text-sm text-[#3F4B58]">
                          {room.highlights.map((h) => (
                            <li key={h} className="leading-relaxed">
                              • {h}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {room.id === 'room-ambitions' && (
                      <Milestones
                        onSelectProject={(p) => onSelectItem({ kind: 'project', id: p.id, label: p.title })}
                      />
                    )}

                    <div className="pt-4 border-t border-[#17202A]/10">
                      <p className="text-xs font-medium text-[#52606D] mb-2">Explore Rooms</p>
                      <div className="flex flex-col gap-1">
                        {STORY_ROOMS.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() =>
                              onSelectItem({ kind: 'story', id: r.id, label: r.title })
                            }
                            className={`text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              r.id === room.id
                                ? 'bg-[#17202A] text-[#FAF8F4]'
                                : 'bg-[#17202A]/5 text-[#17202A] hover:bg-[#17202A]/10'
                            }`}
                          >
                            {r.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}

            {selectedItem.kind === 'contact' && (
              <>
                <div>
                  <p className="text-xs font-semibold text-[#3B6E8C]">
                    End of the Archipelago · Stay in Touch
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1">
                    Connect with {DEVELOPER_PROFILE.name}
                  </h2>
                  <p className="text-sm text-[#3F4B58] mt-2 leading-relaxed">
                    {DEVELOPER_PROFILE.lookingFor}
                  </p>
                </div>

                {/* Contact channels */}
                <div className="divide-y divide-[#17202A]/10 border-t border-b border-[#17202A]/10">
                  {CONTACT_CHANNELS.map((ch) => (
                    <div key={ch.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#52606D]">{ch.label}</p>
                        <a
                          href={ch.href}
                          target={ch.external ? '_blank' : undefined}
                          rel={ch.external ? 'noopener noreferrer' : undefined}
                          onClick={() => playSFX('ui-external-link')}
                          className="text-sm font-semibold text-[#17202A] hover:text-[#B5692B] underline underline-offset-4 break-all"
                        >
                          {ch.value}
                        </a>
                        <p className="text-xs text-[#52606D] mt-0.5 leading-relaxed">
                          {ch.description}
                        </p>
                      </div>

                      {ch.copyable ? (
                        <button
                          type="button"
                          onClick={handleCopyEmail}
                          aria-label="Copy email address"
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#17202A] bg-[#17202A]/6 hover:bg-[#17202A]/12 rounded-lg cursor-pointer"
                        >
                          {copiedEmail ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#2B7A57]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <a
                          href={ch.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => playSFX('ui-external-link')}
                          aria-label={`Open ${ch.label}`}
                          className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-[#3F4B58] hover:text-[#17202A] hover:bg-[#17202A]/8"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>

                {/* Direct Mailto Postcard Form */}
                <form onSubmit={handleSendNote} className="space-y-3" noValidate>
                  <h3 className="text-xs font-semibold text-[#17202A] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Compose a Quick Email Draft</span>
                  </h3>
                  <div>
                    <label htmlFor="note-subject" className="block text-xs text-[#52606D] mb-1">
                      Subject
                    </label>
                    <input
                      id="note-subject"
                      type="text"
                      value={noteSubject}
                      onChange={(e) => setNoteSubject(e.target.value)}
                      placeholder="Project collaboration or role inquiry"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#17202A]/16 rounded-lg text-[#17202A] focus:outline-2 focus:outline-[#B5692B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="note-body" className="block text-xs text-[#52606D] mb-1">
                      Message
                    </label>
                    <textarea
                      id="note-body"
                      rows={3}
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      placeholder="Hi Dhruvan, I explored your portfolio and would love to connect..."
                      className="w-full px-3 py-2 text-sm bg-white border border-[#17202A]/16 rounded-lg text-[#17202A] focus:outline-2 focus:outline-[#B5692B] resize-none"
                    />
                  </div>
                  {noteError && (
                    <p role="alert" className="text-xs text-[#A63A2B] font-medium">
                      {noteError}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#17202A] hover:bg-[#2B3948] rounded-lg transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Open Email Draft</span>
                    </button>
                    <button
                      type="button"
                      onClick={onTriggerFarewell}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#17202A] bg-[#EAE2D3] hover:bg-[#DFD4C0] rounded-lg transition-colors cursor-pointer"
                    >
                      <Hand className="w-3.5 h-3.5" />
                      <span>Wave Farewell</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </aside>
  );
}
