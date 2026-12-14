import content from './generated/content.json';
import { assetUrl } from './assets';
import type { Vec3Tuple } from './profile';

export type CertificateStatus = 'completed' | 'in-progress';

export interface CertificationItem {
  /** Folder name under public/content/certificates/ */
  id: string;
  title: string;
  shortTitle: string;
  issuer: string;
  platform: string;
  /** A "program" is a multi-course professional certificate or specialization */
  type: 'program' | 'course';
  status: CertificateStatus;
  /** ISO date, e.g. 2026-11-12. Empty when unknown. */
  issueDate: string;
  credentialUrl: string;
  /** id of the program this course belongs to */
  partOf: string;
  /** Course names listed on a program certificate */
  courses: string[];
  skills: string[];
  description: string;
  /** Original certificate file, plus rendered previews */
  file: string;
  preview: string;
  thumbnail: string;
  worldPosition?: Vec3Tuple;
}

export type Certificate = CertificationItem;

/**
 * Balanced 3D Knowledge Library podium slots surrounding the sunlit rotunda.
 * Up to 6 certificates appear directly on 3D terrace podiums, while ALL certificates
 * (even 20–30+) automatically appear in the searchable Certificate Gallery!
 */
export const LIBRARY_PODIUM_SLOTS: Vec3Tuple[] = [
  { x: 14.5, y: 0, z: -22.5 },
  { x: 18.0, y: 0, z: -25.5 },
  { x: 21.5, y: 0, z: -22.5 },
  { x: 18.0, y: 0, z: -17.5 },
  { x: 13.8, y: 0, z: -18.5 },
  { x: 22.2, y: 0, z: -18.5 },
];

/**
 * Programs first, then in-progress study, then courses (newest first).
 */
export function sortCertificates(list: CertificationItem[]): CertificationItem[] {
  const rank = (c: CertificationItem) => (c.status === 'in-progress' ? 1 : c.type === 'program' ? 0 : 2);
  return [...list].sort(
    (a, b) => rank(a) - rank(b) || b.issueDate.localeCompare(a.issueDate) || a.title.localeCompare(b.title)
  );
}

/**
 * All certificates, built from public/content/certificates/<slug>/.
 * To add one, create a folder there (see CONTENT_GUIDE.md). Do not edit this list by hand.
 */
export const CERTIFICATIONS: CertificationItem[] = sortCertificates(
  (content.certificates as unknown as CertificationItem[]).map((c) => ({
    ...c,
    file: assetUrl(c.file),
    preview: assetUrl(c.preview),
    thumbnail: assetUrl(c.thumbnail),
  }))
);

export interface AllocatedLibraryPodium {
  certificate: CertificationItem;
  worldPosition: Vec3Tuple;
}

export function formatIssueDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year) return '';
  if (!month) return String(year);
  return new Date(Date.UTC(year, month - 1, day || 1)).toLocaleDateString('en-GB', {
    day: day ? 'numeric' : undefined,
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getCompletedCertificates(
  list: CertificationItem[] = CERTIFICATIONS
): CertificationItem[] {
  return list.filter((c) => c.status === 'completed');
}

export function getInProgressCertificates(
  list: CertificationItem[] = CERTIFICATIONS
): CertificationItem[] {
  return list.filter((c) => c.status === 'in-progress');
}

/**
 * Pure filter helper powering CertificateGallery status tabs, issuer filter and search.
 */
export function filterCertificates(
  list: CertificationItem[],
  options: {
    status?: 'all' | CertificateStatus;
    issuer?: string;
    query?: string;
  }
): CertificationItem[] {
  const q = (options.query ?? '').trim().toLowerCase();
  return list.filter((c) => {
    if (options.status && options.status !== 'all' && c.status !== options.status) return false;
    if (options.issuer && options.issuer !== 'All' && c.issuer !== options.issuer) return false;
    if (q) {
      const hay = `${c.title} ${c.issuer} ${c.description} ${c.skills.join(' ')} ${c.courses.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getCertificateIssuers(list: CertificationItem[] = CERTIFICATIONS): string[] {
  return Array.from(new Set(list.map((c) => c.issuer)));
}

/**
 * Allocates up to `maxPodiums` certificates onto the 3D Knowledge Library terrace
 * so the 3D plaza remains balanced even when the archive grows to 30+ credentials.
 */
export function getLibraryPodiumAllocations(
  list: CertificationItem[] = CERTIFICATIONS,
  maxPodiums = LIBRARY_PODIUM_SLOTS.length
): AllocatedLibraryPodium[] {
  return sortCertificates(list)
    .slice(0, maxPodiums)
    .map((certificate, idx) => ({
      certificate,
      worldPosition: certificate.worldPosition ?? LIBRARY_PODIUM_SLOTS[idx % LIBRARY_PODIUM_SLOTS.length],
    }));
}
