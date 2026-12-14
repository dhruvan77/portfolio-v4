import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import {
  CERTIFICATIONS,
  filterCertificates,
  getCertificateIssuers,
  getInProgressCertificates,
  type CertificationItem,
} from '../../data/certificates';
import { CertificateCard } from '../CertificateCard/CertificateCard';

interface CertificateGalleryProps {
  certificates?: CertificationItem[];
  compact?: boolean;
  onSelectCertificate: (certificate: CertificationItem) => void;
}

const PAGE_SIZE = 12;

const chip = (active: boolean) =>
  `px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
    active
      ? 'bg-[#17202A] text-[#FAF8F4] font-semibold'
      : 'bg-white border border-[#17202A]/12 text-[#3F4B58] hover:border-[#17202A]/30'
  }`;

export function CertificateGallery({
  certificates = CERTIFICATIONS,
  compact = false,
  onSelectCertificate,
}: CertificateGalleryProps) {
  const [issuer, setIssuer] = useState('All');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const issuers = useMemo(() => ['All', ...getCertificateIssuers(certificates)], [certificates]);
  const filtered = useMemo(
    () => filterCertificates(certificates, { issuer, query }),
    [certificates, issuer, query]
  );

  const featured = filtered.filter((c) => c.type === 'program' || c.status === 'in-progress');
  const courses = filtered.filter((c) => c.type === 'course' && c.status === 'completed');
  const ongoing = getInProgressCertificates(certificates).length;

  return (
    <div className="space-y-6" data-testid="certificate-gallery">
      <div className="space-y-2.5">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Search certificates"
            placeholder={`Search ${certificates.length} entries...`}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#17202A]/14 rounded-xl text-[#17202A] placeholder:text-[#7B8794] focus:outline-2 focus:outline-[#B5692B]"
          />
        </div>
        <div role="group" aria-label="Filter by issuer" className="flex flex-wrap gap-1.5">
          {issuers.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={issuer === name}
              onClick={() => {
                setIssuer(name);
                setVisibleCount(PAGE_SIZE);
              }}
              className={chip(issuer === name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {featured.length > 0 && (
        <section className="space-y-3" aria-label="Programmes and ongoing study">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52606D]">
            Programmes{ongoing > 0 ? ' & current study' : ''}
          </h3>
          <div className={`grid gap-4 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
            {featured.map((c) => (
              <CertificateCard key={c.id} certificate={c} variant="feature" onSelect={onSelectCertificate} />
            ))}
          </div>
        </section>
      )}

      {courses.length > 0 && (
        <section className="space-y-3" aria-label="Course certificates">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52606D]">
            Course certificates ({courses.length})
          </h3>
          <div className={`grid gap-3 grid-cols-2 ${compact ? '' : 'sm:grid-cols-3 lg:grid-cols-4'}`}>
            {courses.slice(0, visibleCount).map((c) => (
              <CertificateCard key={c.id} certificate={c} variant="tile" onSelect={onSelectCertificate} />
            ))}
          </div>
          {courses.length > visibleCount && (
            <div className="flex justify-center pt-1">
              <button type="button" onClick={() => setVisibleCount((n) => n + PAGE_SIZE)} className={chip(false)}>
                Show more ({courses.length - visibleCount})
              </button>
            </div>
          )}
        </section>
      )}

      {filtered.length === 0 && (
        <div className="bg-white border border-[#17202A]/10 rounded-2xl p-8 text-center">
          <p className="font-display text-base font-bold text-[#17202A]">No matching certificates</p>
          <button
            type="button"
            onClick={() => {
              setIssuer('All');
              setQuery('');
            }}
            className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#17202A] hover:bg-[#2B3948] rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset filters
          </button>
        </div>
      )}
    </div>
  );
}
