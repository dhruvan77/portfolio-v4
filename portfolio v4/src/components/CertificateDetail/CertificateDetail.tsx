import { useState } from 'react';
import { BookOpen, Check, Expand, ExternalLink, FileText } from 'lucide-react';
import { CERTIFICATIONS, formatIssueDate, type CertificationItem } from '../../data/certificates';
import { useSoundEffects } from '../../audio/hooks/useSoundEffects';
import { Lightbox } from '../Lightbox/Lightbox';

interface CertificateDetailProps {
  certificate: CertificationItem;
  onSelectCertificate: (certificate: CertificationItem) => void;
}

export function toLightboxItem(c: CertificationItem) {
  return { src: c.preview, caption: `${c.title} — ${c.issuer}`, file: c.file, verifyUrl: c.credentialUrl };
}

const heading = 'text-xs font-semibold uppercase tracking-wider text-[#52606D]';

export function CertificateDetail({ certificate: cert, onSelectCertificate }: CertificateDetailProps) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const { playSFX } = useSoundEffects();
  const completed = cert.status === 'completed';
  const parent = CERTIFICATIONS.find((c) => c.id === cert.partOf);
  const children = CERTIFICATIONS.filter((c) => c.partOf === cert.id);
  const courseRows = cert.courses.map((name) => ({ name, cert: children.find((c) => c.title === name) }));
  for (const child of children) {
    if (!cert.courses.includes(child.title)) courseRows.push({ name: child.title, cert: child });
  }

  return (
    <div className="space-y-5" data-testid="certificate-detail">
      {cert.preview && (
        <button
          type="button"
          onClick={() => setViewerOpen(true)}
          aria-label={`Enlarge certificate: ${cert.title}`}
          className="relative block w-full rounded-xl overflow-hidden bg-white border border-[#17202A]/12 shadow-sm cursor-zoom-in"
        >
          <img src={cert.preview} alt={`Certificate for ${cert.title}, ${cert.issuer}`} className="w-full h-auto" />
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#141C27]/85 text-[#FAF6EE] text-[11px] font-semibold">
            <Expand className="w-3 h-3" /> Enlarge
          </span>
        </button>
      )}

      <div>
        <p className="text-xs font-semibold text-[#9C5720]">
          {[
            completed ? (cert.type === 'program' ? 'Professional programme' : 'Course certificate') : 'Currently learning',
            cert.issuer,
            cert.platform,
            formatIssueDate(cert.issueDate),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <h2 className="font-display text-2xl font-bold text-[#17202A] mt-1 leading-tight">{cert.title}</h2>
        {cert.description && <p className="text-sm text-[#3F4B58] mt-2 leading-relaxed">{cert.description}</p>}
        {parent && (
          <p className="text-sm text-[#3F4B58] mt-2">
            Part of{' '}
            <button type="button" onClick={() => onSelectCertificate(parent)} className="font-semibold underline underline-offset-4 cursor-pointer">
              {parent.title}
            </button>
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {cert.credentialUrl && (
            <a
              href={cert.credentialUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSFX('ui-external-link')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#17202A] hover:bg-[#2B3948] rounded-lg"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Verify credential
            </a>
          )}
          {cert.file && (
            <a
              href={cert.file}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#17202A] bg-[#EAE2D3] hover:bg-[#DFD4C0] rounded-lg"
            >
              <FileText className="w-3.5 h-3.5" /> Original PDF
            </a>
          )}
        </div>
      </div>

      {courseRows.length > 0 && (
        <div className="pt-4 border-t border-[#17202A]/10 space-y-2">
          <h3 className={heading}>Courses in this programme ({courseRows.length})</h3>
          <ul className="space-y-1">
            {courseRows.map(({ name, cert: child }) => (
              <li key={name}>
                {child ? (
                  <button
                    type="button"
                    onClick={() => onSelectCertificate(child)}
                    className="w-full flex items-center gap-2 text-left px-3 py-2 rounded-lg text-sm bg-[#17202A]/5 hover:bg-[#17202A]/10 text-[#17202A] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 text-[#2B7A57] shrink-0" /> {name}
                  </button>
                ) : (
                  <span className="flex items-center gap-2 px-3 py-2 text-sm text-[#3F4B58]">
                    <BookOpen className="w-3.5 h-3.5 text-[#52606D] shrink-0" /> {name}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {cert.skills.length > 0 && (
        <div className="pt-4 border-t border-[#17202A]/10 space-y-2">
          <h3 className={heading}>Areas covered</h3>
          <ul className="flex flex-wrap gap-1.5">
            {cert.skills.map((s) => (
              <li key={s} className="px-2 py-1 rounded-md bg-[#17202A]/6 text-xs font-medium text-[#17202A]">{s}</li>
            ))}
          </ul>
        </div>
      )}

      {viewerOpen && <Lightbox items={[toLightboxItem(cert)]} onClose={() => setViewerOpen(false)} />}
    </div>
  );
}
