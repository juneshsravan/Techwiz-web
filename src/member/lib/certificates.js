// Certificate upload pipeline + storage helpers
import { supabase } from '../supabaseClient';
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES, compressImage, extensionFor } from './image';

export const BUCKET = 'certificates';
export const ACCEPTED_CERT_TYPES = [...ACCEPTED_IMAGE_TYPES, 'application/pdf'];

export function validateCertificateFile(file) {
  if (!file) return 'Please choose a certificate file.';
  if (!ACCEPTED_CERT_TYPES.includes(file.type)) {
    return 'Please upload a JPG, PNG, WebP image or a PDF.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'That file is larger than 5 MB. Please choose a smaller one.';
  }
  return null;
}

// Render page 1 of a PDF to an image (pdf.js is loaded only when a PDF is picked)
async function pdfFirstPageToBlob(file) {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const pdf = await loadingTask.promise;
  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, 1600 / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not read this PDF.');
    return blob;
  } finally {
    loadingTask.destroy();
  }
}

/**
 * Turn the picked file into a compressed full image + small thumbnail.
 * @returns {Promise<{ full: Blob, thumb: Blob, fileType: 'image' | 'pdf' }>}
 */
export async function processCertificateFile(file) {
  const isPdf = file.type === 'application/pdf';
  const source = isPdf ? await pdfFirstPageToBlob(file) : file;

  const full = await compressImage(source, { maxSize: 1600, quality: 0.82 });
  const thumb = await compressImage(source, { maxSize: 480, quality: 0.72 });
  return { full, thumb, fileType: isPdf ? 'pdf' : 'image' };
}

/** Upload both images under {userId}/{certId}... Returns the two storage paths. */
export async function uploadCertificateImages(userId, certId, { full, thumb }) {
  const version = Date.now();
  const filePath = `${userId}/${certId}-${version}.${extensionFor(full)}`;
  const thumbPath = `${userId}/${certId}-${version}-thumb.${extensionFor(thumb)}`;

  const options = (blob) => ({ contentType: blob.type, cacheControl: '31536000', upsert: false });

  const { error: fullError } = await supabase.storage.from(BUCKET).upload(filePath, full, options(full));
  if (fullError) throw fullError;

  const { error: thumbError } = await supabase.storage.from(BUCKET).upload(thumbPath, thumb, options(thumb));
  if (thumbError) {
    await supabase.storage.from(BUCKET).remove([filePath]);
    throw thumbError;
  }

  return { filePath, thumbPath };
}

export async function removeCertificateImages(paths) {
  const list = paths.filter(Boolean);
  if (list.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(list);
  if (error) console.warn('Could not delete old certificate files:', error.message);
}

// ---------- Signed URL cache (private bucket) ----------
const URL_TTL_SECONDS = 60 * 60; // 1 hour
const urlCache = new Map(); // path -> { url, expires }

export async function getSignedUrls(paths) {
  const now = Date.now();
  const result = {};
  const missing = [];

  for (const path of paths.filter(Boolean)) {
    const cached = urlCache.get(path);
    if (cached && cached.expires > now + 60_000) result[path] = cached.url;
    else missing.push(path);
  }

  if (missing.length > 0) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(missing, URL_TTL_SECONDS);
    if (error) {
      console.warn('Could not load certificate images:', error.message);
    } else {
      for (const item of data ?? []) {
        if (item.signedUrl) {
          urlCache.set(item.path, { url: item.signedUrl, expires: now + URL_TTL_SECONDS * 1000 });
          result[item.path] = item.signedUrl;
        }
      }
    }
  }

  return result;
}

export function formatMonthYear(date) {
  if (!date) return null;
  return new Date(`${date}`.length === 10 ? `${date}T00:00:00` : date).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

export function isExpired(expiryDate) {
  if (!expiryDate) return false;
  return new Date(`${expiryDate}T23:59:59`) < new Date();
}

// Stable colour per issuer for the monogram badge
const ISSUER_COLORS = ['#22d3ee', '#a78bfa', '#34d399', '#fb923c', '#f472b6', '#38bdf8', '#facc15'];
export function issuerColor(issuer = '') {
  let hash = 0;
  for (const ch of issuer.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return ISSUER_COLORS[hash % ISSUER_COLORS.length];
}

export const ISSUER_SUGGESTIONS = [
  'Google', 'Meta', 'Amazon Web Services', 'Microsoft', 'IBM', 'Oracle', 'Cisco',
  'NPTEL', 'Infosys Springboard', 'HackerRank', 'Red Hat', 'Salesforce', 'NVIDIA',
];

export const PLATFORM_SUGGESTIONS = [
  'Coursera', 'Udemy', 'edX', 'NPTEL', 'LinkedIn Learning', 'Great Learning',
  'Simplilearn', 'freeCodeCamp', 'Kaggle', 'Credly', 'In-person',
];
