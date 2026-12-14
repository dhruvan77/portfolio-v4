/**
 * Content builder. Turns the folders in public/content/ into src/data/generated/content.json.
 *
 *   public/content/projects/<slug>/project.json         + screenshots (+ optional diagram-*.webp)
 *   public/content/certificates/<slug>/certificate.json + certificate.pdf (or .png / .jpg)
 *   public/content/achievements.json
 *
 * Runs automatically before `dev`, `build` and `test`, and again whenever a content file
 * changes while the dev server is running. Certificate previews are rendered once and cached
 * next to the original; delete preview.webp and thumb.webp to re-render them.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'public/content');
const OUT = path.join(ROOT, 'src/data/generated/content.json');
const IMAGE = /\.(png|jpe?g|webp|avif|gif)$/i;
const LARGE_IMAGE_BYTES = 700 * 1024;

const PROJECT_STATUS = ['completed', 'in-progress', 'prototype', 'concept'];
const CERT_STATUS = ['completed', 'in-progress'];
const CERT_TYPE = ['program', 'course'];

const url = (...parts) => ['content', ...parts].map(encodeURIComponent).join('/');
const humanize = (file) =>
  file.replace(/\.[^.]+$/, '').replace(/^diagram-|^\d+[-_ ]*/g, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

function readJson(file, errors) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${path.relative(ROOT, file)}: ${error.message}`);
    return null;
  }
}

function folders(kind) {
  const dir = path.join(CONTENT, kind);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
    .map((e) => e.name)
    .sort();
}

function checkFields(where, data, required, errors) {
  for (const key of required) {
    if (typeof data[key] !== 'string' || !data[key].trim()) errors.push(`${where}: "${key}" is required`);
  }
}

function checkUrl(where, value, errors) {
  if (value !== undefined && !/^https?:\/\//.test(value)) errors.push(`${where}: "${value}" must start with http:// or https://`);
}

async function renderPreview(source, dir) {
  const require = createRequire(import.meta.url);
  const { createCanvas, loadImage } = require('@napi-rs/canvas');
  let page;
  if (/\.pdf$/i.test(source)) {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const assets = path.dirname(require.resolve('pdfjs-dist/package.json'));
    const task = pdfjs.getDocument({
      data: new Uint8Array(readFileSync(source)),
      standardFontDataUrl: pathToFileURL(path.join(assets, 'standard_fonts/')).href,
      cMapUrl: pathToFileURL(path.join(assets, 'cmaps/')).href,
      cMapPacked: true,
      verbosity: 0,
    });
    const pdf = await task.promise;
    const first = await pdf.getPage(1);
    const viewport = first.getViewport({ scale: 1800 / first.getViewport({ scale: 1 }).width });
    page = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
    await first.render({ canvas: page, canvasContext: page.getContext('2d'), viewport }).promise;
    await task.destroy();
  } else {
    page = await loadImage(source);
  }
  for (const [name, maxWidth] of [['preview.webp', 1800], ['thumb.webp', 560]]) {
    const scale = Math.min(1, maxWidth / page.width);
    const canvas = createCanvas(Math.round(page.width * scale), Math.round(page.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(page, 0, 0, canvas.width, canvas.height);
    writeFileSync(path.join(dir, name), await canvas.encode('webp', 86));
  }
}

export async function buildContent({ log = console.log } = {}) {
  const errors = [];
  const warnings = [];

  const projects = [];
  for (const slug of folders('projects')) {
    const dir = path.join(CONTENT, 'projects', slug);
    const file = path.join(dir, 'project.json');
    const where = `projects/${slug}`;
    if (!existsSync(file)) {
      warnings.push(`${where}: no project.json, folder skipped`);
      continue;
    }
    const data = readJson(file, errors);
    if (!data || data.draft) continue;
    checkFields(where, data, ['title', 'description'], errors);
    const status = data.status ?? 'completed';
    if (!PROJECT_STATUS.includes(status)) errors.push(`${where}: status must be one of ${PROJECT_STATUS.join(', ')}`);
    const links = data.links ?? {};
    for (const value of Object.values(links)) checkUrl(where, value, errors);

    const images = readdirSync(dir).filter((f) => IMAGE.test(f)).sort();
    for (const f of images) {
      if (statSync(path.join(dir, f)).size > LARGE_IMAGE_BYTES) warnings.push(`${where}/${f}: larger than 700 KB, consider saving it as WebP`);
    }
    const listed = new Map((data.diagrams ?? []).map((d) => [d.file, d.caption]));
    for (const f of listed.keys()) if (!images.includes(f)) errors.push(`${where}: diagram "${f}" does not exist`);
    const isDiagram = (f) => listed.has(f) || f.startsWith('diagram-');
    const media = (f, caption) => ({ src: url('projects', slug, f), caption: caption ?? humanize(f) });

    projects.push({
      id: slug,
      title: data.title,
      subtitle: data.subtitle ?? '',
      description: data.description,
      problem: data.problem ?? '',
      category: data.category ?? 'Other',
      status,
      statusLabel: data.statusLabel ?? { completed: 'Completed', 'in-progress': 'In progress', prototype: 'Prototype', concept: 'Concept' }[status],
      role: data.role ?? '',
      note: data.note ?? '',
      features: data.features ?? [],
      technologies: data.technologies ?? [],
      links,
      featured: data.featured ?? true,
      order: data.order ?? 1000,
      ...(data.exhibitStyle ? { exhibitStyle: data.exhibitStyle } : {}),
      screenshots: images.filter((f) => !isDiagram(f)).map((f) => media(f, data.captions?.[f])),
      diagrams: images.filter(isDiagram).map((f) => media(f, listed.get(f))),
    });
  }

  const certificates = [];
  for (const slug of folders('certificates')) {
    const dir = path.join(CONTENT, 'certificates', slug);
    const file = path.join(dir, 'certificate.json');
    const where = `certificates/${slug}`;
    if (!existsSync(file)) {
      warnings.push(`${where}: no certificate.json, folder skipped`);
      continue;
    }
    const data = readJson(file, errors);
    if (!data || data.draft) continue;
    checkFields(where, data, ['title', 'issuer'], errors);
    const status = data.status ?? 'completed';
    const type = data.type ?? 'course';
    if (!CERT_STATUS.includes(status)) errors.push(`${where}: status must be one of ${CERT_STATUS.join(', ')}`);
    if (!CERT_TYPE.includes(type)) errors.push(`${where}: type must be one of ${CERT_TYPE.join(', ')}`);
    if (data.issueDate && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(data.issueDate)) errors.push(`${where}: issueDate must look like 2026-11-12`);
    checkUrl(where, data.credentialUrl, errors);

    const original = ['certificate.pdf', 'certificate.png', 'certificate.jpg', 'certificate.jpeg'].find((f) => existsSync(path.join(dir, f)));
    if (original && !(existsSync(path.join(dir, 'preview.webp')) && existsSync(path.join(dir, 'thumb.webp')))) {
      try {
        await renderPreview(path.join(dir, original), dir);
        log(`content: rendered preview for ${where}`);
      } catch (error) {
        warnings.push(`${where}: could not render a preview (${error.message}). The original file is still linked.`);
      }
    }
    if (!original && status === 'completed') warnings.push(`${where}: no certificate file yet`);
    const has = (f) => existsSync(path.join(dir, f));

    certificates.push({
      id: slug,
      title: data.title,
      shortTitle: data.shortTitle ?? data.title,
      issuer: data.issuer,
      platform: data.platform ?? '',
      type,
      status,
      issueDate: data.issueDate ?? '',
      credentialUrl: data.credentialUrl ?? '',
      partOf: data.partOf ?? '',
      courses: data.courses ?? [],
      skills: data.skills ?? [],
      description: data.description ?? '',
      file: original ? url('certificates', slug, original) : '',
      preview: has('preview.webp') ? url('certificates', slug, 'preview.webp') : '',
      thumbnail: has('thumb.webp') ? url('certificates', slug, 'thumb.webp') : '',
    });
  }
  const ids = new Set(certificates.map((c) => c.id));
  for (const c of certificates) if (c.partOf && !ids.has(c.partOf)) errors.push(`certificates/${c.id}: partOf "${c.partOf}" does not exist`);

  const achievementsFile = path.join(CONTENT, 'achievements.json');
  const achievements = existsSync(achievementsFile) ? readJson(achievementsFile, errors) ?? [] : [];
  achievements.forEach((a, i) => checkFields(`achievements[${i}]`, a, ['title', 'kind'], errors));

  for (const w of warnings) log(`content warning: ${w}`);
  if (errors.length) throw new Error(`Content problems:\n  - ${errors.join('\n  - ')}`);

  const json = JSON.stringify({ projects, certificates, achievements }, null, 2) + '\n';
  mkdirSync(path.dirname(OUT), { recursive: true });
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== json) writeFileSync(OUT, json);
  log(`content: ${projects.length} projects, ${certificates.length} certificates, ${achievements.length} achievements`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildContent().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
