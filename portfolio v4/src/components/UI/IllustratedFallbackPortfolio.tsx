import { useEffect, useState } from 'react';
import { Check, Code2, Compass, Copy, FileText, Mail, Send } from 'lucide-react';
import {
  CHAPTERS,
  CONTACT_CHANNELS,
  DEVELOPER_PROFILE,
  EXPERIMENTS,
  HERO_WORLD_IMAGE,
  PROJECTS,
  SKILL_CATEGORIES,
  STORY_ROOMS,
  type ChapterId,
  type CertificationItem,
  type ProjectItem,
} from '../../data/portfolioData';
import { ProjectGallery } from '../ProjectGallery/ProjectGallery';
import { SkillSection } from '../SkillSection/SkillSection';
import { CertificateGallery } from '../CertificateGallery/CertificateGallery';
import { ExperimentGallery } from '../ExperimentGallery/ExperimentGallery';

import { Modal } from '../Lightbox/Modal';
import { ProjectDetail } from '../ProjectDetail/ProjectDetail';
import { CertificateDetail } from '../CertificateDetail/CertificateDetail';
import { Milestones } from '../Milestones/Milestones';

const secondary =
  'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#17202A] bg-white hover:bg-[#EFE9DC] border border-[#17202A]/14 rounded-xl transition-colors';

interface IllustratedFallbackPortfolioProps {
  webglUnavailable: boolean;
  onReturnTo3D?: () => void;
  activeChapterAnchor?: ChapterId;
}

/**
 * Classic Portfolio & WebGL Fallback Experience.
 * Powered by the exact same scalable data files and reusable gallery components
 * as the 3D world—adding projects, certificates, skills, or experiments automatically
 * updates every section with filtering, search, and pagination.
 */
export function IllustratedFallbackPortfolio({
  webglUnavailable,
  onReturnTo3D,
  activeChapterAnchor,
}: IllustratedFallbackPortfolioProps) {
  const [openProject, setOpenProject] = useState<ProjectItem | null>(null);
  const [openCert, setOpenCert] = useState<CertificationItem | null>(null);

  // Arriving from a 3D chapter lands on the matching section
  useEffect(() => {
    if (activeChapterAnchor && activeChapterAnchor !== 'overview') {
      document.getElementById(`chapter-${activeChapterAnchor}`)?.scrollIntoView();
    }
  }, []);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setFormError('Please provide both a subject and message before launching your email draft.');
      return;
    }
    setFormError('');
    window.location.href = `mailto:${DEVELOPER_PROFILE.email}?subject=${encodeURIComponent(
      subject.trim()
    )}&body=${encodeURIComponent(message.trim())}`;
  };

  return (
    <main
      data-testid="illustrated-portfolio-view"
      className="fixed inset-0 top-14 overflow-y-auto journey-scroll bg-[#FAF8F4] text-[#17202A]"
    >
      {/* Hero Archipelago Panorama */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#9C5720]">{DEVELOPER_PROFILE.roleLine}</p>
            <h1
              className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#17202A] mt-2 leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              {DEVELOPER_PROFILE.name}
            </h1>
            <p className="mt-2 text-sm font-semibold text-[#3F4B58]">{DEVELOPER_PROFILE.status}</p>
            <p className="mt-3 text-base text-[#52606D] leading-relaxed max-w-xl">{DEVELOPER_PROFILE.bioSummary}</p>
            <p className="mt-2 text-sm text-[#52606D] leading-relaxed max-w-xl">{DEVELOPER_PROFILE.lookingFor}</p>

            {webglUnavailable && (
              <p className="mt-4 text-xs text-[#52606D] bg-[#EFE9DC] px-3.5 py-2.5 rounded-lg">
                Showing the illustrated 2.5D edition optimized for your device’s graphics setup.
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a href="#chapter-workshop" className="px-5 py-2.5 text-sm font-semibold text-[#FAF8F4] bg-[#B5692B] hover:bg-[#9C5720] rounded-xl transition-colors">
                See projects ({PROJECTS.length})
              </a>
              <a href={DEVELOPER_PROFILE.resumeUrl} target="_blank" rel="noopener noreferrer" className={secondary}>
                <FileText className="w-4 h-4" /> Résumé
              </a>
              <a href={DEVELOPER_PROFILE.github} target="_blank" rel="noopener noreferrer" className={secondary}>
                <Code2 className="w-4 h-4" /> GitHub
              </a>
              {!webglUnavailable && onReturnTo3D && (
                <button type="button" onClick={onReturnTo3D} className={`${secondary} cursor-pointer`}>
                  <Compass className="w-4 h-4" /> 3D world
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="w-full h-full min-h-[240px] aspect-[16/10] lg:aspect-auto rounded-2xl overflow-hidden border border-[#17202A]/12 bg-[#DCEBF2] shadow-sm">
              <img
                src={HERO_WORLD_IMAGE}
                alt="Illustrated panorama of Dhruvan S S's six-chapter portfolio archipelago"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Chapter Jump Strip */}
        <nav
          aria-label="Portfolio chapters"
          className="mt-10 pt-6 border-t border-[#17202A]/10 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#52606D]"
        >
          {CHAPTERS.filter((c) => c.id !== 'overview').map((ch) => (
            <a
              key={ch.id}
              href={`#chapter-${ch.id}`}
              className="hover:text-[#17202A] transition-colors whitespace-nowrap"
            >
              <span className="tabular-nums text-[#9C5720] mr-1">{ch.chapterNumber}.</span>
              {ch.title}
            </a>
          ))}
        </nav>
      </section>

      {/* Chapter 01 — The Invention Workshop (Scalable Project Gallery) */}
      <section
        id="chapter-workshop"
        className="max-w-6xl mx-auto px-5 sm:px-8 py-12 border-t border-[#17202A]/10"
      >
        <p className="text-xs font-semibold text-[#9C5720] tabular-nums">Chapter 01</p>
        <h2 className="font-display text-3xl font-bold text-[#17202A] mt-1">
          The Invention Workshop
        </h2>
        <p className="text-sm text-[#52606D] mt-1 max-w-2xl">
          AI systems and web applications, with screenshots, architecture and honest status.
        </p>

        <div className="mt-8">
          <ProjectGallery onSelectProject={setOpenProject} />
        </div>
      </section>

      {/* Chapter 02 — The Digital City (Dynamic Skill Categories) */}
      <section
        id="chapter-digital-city"
        className="max-w-6xl mx-auto px-5 sm:px-8 py-12 border-t border-[#17202A]/10"
      >
        <p className="text-xs font-semibold text-[#256D85] tabular-nums">Chapter 02</p>
        <h2 className="font-display text-3xl font-bold text-[#17202A] mt-1">
          The Digital City
        </h2>
        <p className="text-sm text-[#52606D] mt-1 max-w-2xl">
          Every skill is backed by project work and grouped by how much I have used it.
        </p>

        <div className="mt-8">
          <SkillSection categories={SKILL_CATEGORIES} />
        </div>
      </section>

      {/* Chapter 03 — The Knowledge Library (Scalable Certificate Gallery) */}
      <section
        id="chapter-library"
        className="max-w-6xl mx-auto px-5 sm:px-8 py-12 border-t border-[#17202A]/10"
      >
        <p className="text-xs font-semibold text-[#B68938] tabular-nums">Chapter 03</p>
        <h2 className="font-display text-3xl font-bold text-[#17202A] mt-1">
          The Knowledge Library
        </h2>
        <p className="text-sm text-[#52606D] mt-1 max-w-2xl">
          Professional programmes first, then individual courses. Open any one to read and verify it.
        </p>

        <div className="mt-8">
          <CertificateGallery onSelectCertificate={setOpenCert} />
        </div>
      </section>

      {/* Chapter 04 — The Experimental Island */}
      <section
        id="chapter-experimental-island"
        className="max-w-6xl mx-auto px-5 sm:px-8 py-12 border-t border-[#17202A]/10"
      >
        <p className="text-xs font-semibold text-[#2F8F77] tabular-nums">Chapter 04</p>
        <h2 className="font-display text-3xl font-bold text-[#17202A] mt-1">
          The Experimental Island
        </h2>
        <p className="text-sm text-[#52606D] mt-1 max-w-2xl">
          Ideas I have explored and design concepts, kept separate from the projects.
        </p>

        <div className="mt-8">
          <ExperimentGallery experiments={EXPERIMENTS} />
        </div>
      </section>

      {/* Chapter 05 — The Story House */}
      <section
        id="chapter-story-house"
        className="max-w-6xl mx-auto px-5 sm:px-8 py-12 border-t border-[#17202A]/10"
      >
        <p className="text-xs font-semibold text-[#B95C42] tabular-nums">Chapter 05</p>
        <h2 className="font-display text-3xl font-bold text-[#17202A] mt-1">
          The Story House
        </h2>
        <p className="text-sm text-[#52606D] mt-1 max-w-2xl">
          The developer, learning journey, and ambitions behind the projects.
        </p>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {STORY_ROOMS.map((room) => (
            <div
              key={room.id}
              className="bg-white border border-[#17202A]/10 rounded-2xl p-5 hover:border-[#17202A]/22 transition-colors"
            >
              <p className="text-xs font-semibold text-[#B95C42]">{room.theme}</p>
              <h3 className="font-display text-lg font-bold text-[#17202A] mt-1">{room.title}</h3>
              <p className="text-sm text-[#3F4B58] mt-2 leading-relaxed">{room.narrative}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 max-w-2xl">
          <h3 className="font-display text-lg font-bold text-[#17202A] mb-4">Milestones</h3>
          <Milestones onSelectProject={setOpenProject} />
        </div>
      </section>

      {/* Chapter 06 — The Connection Station */}
      <section
        id="chapter-connection-station"
        className="max-w-6xl mx-auto px-5 sm:px-8 py-12 border-t border-[#17202A]/10 pb-20"
      >
        <p className="text-xs font-semibold text-[#3B6E8C] tabular-nums">Chapter 06</p>
        <h2 className="font-display text-3xl font-bold text-[#17202A] mt-1">
          The Connection Station
        </h2>
        <p className="text-sm text-[#52606D] mt-1 max-w-2xl">
          {DEVELOPER_PROFILE.lookingFor}
        </p>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 divide-y divide-[#17202A]/10 border-t border-b border-[#17202A]/10">
            {CONTACT_CHANNELS.map((ch) => (
              <div key={ch.id} className="py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#52606D]">{ch.label}</p>
                  <a
                    href={ch.href}
                    target={ch.external ? '_blank' : undefined}
                    rel={ch.external ? 'noopener noreferrer' : undefined}
                    className="text-sm font-semibold text-[#17202A] hover:text-[#B5692B] underline underline-offset-4 break-all"
                  >
                    {ch.value}
                  </a>
                  <p className="text-xs text-[#52606D] mt-0.5">{ch.description}</p>
                </div>
                {ch.copyable && (
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#17202A] bg-[#EAE2D3] hover:bg-[#DFD4C0] rounded-lg cursor-pointer shrink-0"
                  >
                    {copiedEmail ? (
                      <Check className="w-3.5 h-3.5 text-[#2B7A57]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleComposeSubmit}
            noValidate
            className="lg:col-span-6 bg-white border border-[#17202A]/10 rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#17202A] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#B5692B]" />
              <span>Send a Direct Note</span>
            </h3>
            <div>
              <label htmlFor="fallback-subject" className="block text-xs text-[#52606D] mb-1">
                Subject
              </label>
              <input
                id="fallback-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Collaboration or engineering opportunity"
                className="w-full px-3 py-2 text-sm border border-[#17202A]/15 rounded-lg focus:outline-2 focus:outline-[#B5692B]"
              />
            </div>
            <div>
              <label htmlFor="fallback-message" className="block text-xs text-[#52606D] mb-1">
                Message
              </label>
              <textarea
                id="fallback-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a brief message..."
                className="w-full px-3 py-2 text-sm border border-[#17202A]/15 rounded-lg focus:outline-2 focus:outline-[#B5692B] resize-none"
              />
            </div>
            {formError && (
              <p role="alert" className="text-xs text-[#A63A2B] font-medium">
                {formError}
              </p>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FAF8F4] bg-[#17202A] hover:bg-[#2B3948] rounded-xl cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Open Email Draft</span>
            </button>
          </form>
        </div>

        <footer className="mt-14 pt-6 border-t border-[#17202A]/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#52606D]">
          <span>Dhruvan S S · The Journey Portfolio</span>
          <a href={`mailto:${DEVELOPER_PROFILE.email}`} className="hover:text-[#17202A]">
            {DEVELOPER_PROFILE.email}
          </a>
        </footer>
      </section>

      {openProject && (
        <Modal label={openProject.title} onClose={() => setOpenProject(null)}>
          <ProjectDetail key={openProject.id} project={openProject} />
        </Modal>
      )}
      {openCert && (
        <Modal label={openCert.title} onClose={() => setOpenCert(null)}>
          <CertificateDetail key={openCert.id} certificate={openCert} onSelectCertificate={setOpenCert} />
        </Modal>
      )}
    </main>
  );
}
