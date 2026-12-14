import { BookOpen, ExternalLink } from 'lucide-react';
import { formatIssueDate, type CertificationItem } from '../../data/certificates';

interface CertificateCardProps {
  certificate: CertificationItem;
  /** 'feature' for programmes and ongoing study, 'tile' for individual courses */
  variant: 'feature' | 'tile';
  isActive?: boolean;
  onSelect: (certificate: CertificationItem) => void;
}

export function CertificateCard({ certificate: cert, variant, isActive = false, onSelect }: CertificateCardProps) {
  const completed = cert.status === 'completed';
  const meta = [cert.issuer, formatIssueDate(cert.issueDate)].filter(Boolean).join(' · ');

  return (
    <article
      className={`group flex flex-col rounded-2xl border overflow-hidden transition-all duration-200 ${
        completed ? 'bg-white' : 'bg-[#EEF5F7] border-dashed'
      } ${isActive ? 'border-[#B5692B] ring-2 ring-[#B5692B]/20' : 'border-[#17202A]/12 hover:border-[#17202A]/28 hover:shadow-lg hover:-translate-y-0.5'}`}
    >
      <button type="button" onClick={() => onSelect(cert)} className="flex-1 flex flex-col text-left cursor-pointer">
        <span className="block w-full aspect-[22/17] bg-[#F1ECE1] border-b border-[#17202A]/8 overflow-hidden">
          {cert.thumbnail ? (
            <img
              src={variant === 'feature' ? cert.preview : cert.thumbnail}
              alt=""
              loading="lazy"
              className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <span className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center text-[#1E586B]">
              <BookOpen className="w-7 h-7" aria-hidden="true" />
              <span className="text-xs font-semibold">{completed ? cert.issuer : 'In progress'}</span>
            </span>
          )}
        </span>
        <span className={`block flex-1 ${variant === 'feature' ? 'p-4' : 'p-3'}`}>
          {variant === 'feature' && (
            <span className={`block text-[11px] font-semibold uppercase tracking-wider mb-1 ${completed ? 'text-[#9C5720]' : 'text-[#1E586B]'}`}>
              {completed ? (cert.courses.length ? `${cert.courses.length}-course programme` : 'Programme') : 'Currently learning'}
            </span>
          )}
          <span className={`block font-display font-bold text-[#17202A] leading-snug ${variant === 'feature' ? 'text-base' : 'text-[13px]'}`}>
            {cert.title}
          </span>
          <span className="block text-[11px] text-[#52606D] mt-1">{meta}</span>
        </span>
      </button>
      {variant === 'feature' && cert.credentialUrl && (
        <a
          href={cert.credentialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-4 mb-4 self-start inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#17202A] bg-[#17202A]/6 hover:bg-[#17202A]/12 rounded-lg"
        >
          Verify credential <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </article>
  );
}
