/**
 * Optional, title + author Google Books cover lookup for RESYNQ.
 * Returns DISPLAY-ONLY cover preview. It must never set publication metadata.
 * Uses the public Google Books volumes endpoint and validates the returned title
 * and author. Failure is quiet; AI research remains functional.
 */
const GOOGLE_ENDPOINT = 'https://www.googleapis.com/books/v1/volumes';
const WAIT_MS = 6500;

function norm(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}
function compact(value) { return norm(value).replace(/\s+/g, ''); }
function titleMatch(actual, expected) {
  const a = norm(actual), e = norm(expected);
  // Avoid matching "7 Hari Mencintaiku" to "7 Hari Mencintaiku 2".
  return !!a && !!e && compact(a) === compact(e);
}
function authorMatch(authors, expected) {
  const e = compact(expected);
  return e.length >= 5 && (Array.isArray(authors) ? authors : [])
    .some((author) => compact(author) === e);
}
function safeImage(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value.startsWith('//') ? `https:${value}` : value);
    if (url.protocol === 'http:') url.protocol = 'https:';
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    const trusted = host === 'books.google.com' || host === 'books.googleusercontent.com' ||
      host === 'books.google.co.uk' || host === 'books.google.com.my' ||
      host === 'lh3.googleusercontent.com' || host === 'books.googleusercontent.com';
    if (!trusted) return '';
    return url.href;
  } catch { return ''; }
}
function sourceUrl(info, volumeId) {
  const value = info?.infoLink || (volumeId ? `https://books.google.com/books?id=${encodeURIComponent(volumeId)}` : '');
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && /(^|\.)books\.google\.com$/i.test(parsed.hostname) ? parsed.href : '';
  } catch { return ''; }
}
export function coverFromGoogleVolumes(data, { title, author } = {}) {
  const items = Array.isArray(data?.items) ? data.items : [];
  for (const entry of items) {
    const info = entry?.volumeInfo;
    if (!info || !titleMatch(info.title, title) || !authorMatch(info.authors, author)) continue;
    const image = safeImage(info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '');
    if (!image) continue;
    return {
      url: image,
      source: 'Google Books cover preview (edition may vary)',
      sourceUrl: sourceUrl(info, entry?.id),
      editionNote: 'Preview only. The book you own may have a different cover.',
    };
  }
  return null;
}
export async function findGoogleBooksCover({ title = '', author = '' } = {}, fetchFn = fetch) {
  if (norm(title).length < 3 || norm(author).length < 5) return null;
  const url = new URL(GOOGLE_ENDPOINT);
  url.searchParams.set('q', `intitle:"${String(title).trim()}" inauthor:"${String(author).trim()}"`);
  url.searchParams.set('maxResults', '10');
  url.searchParams.set('printType', 'books');
  try {
    const response = await fetchFn(url.href, {
      method: 'GET', headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(WAIT_MS),
      redirect: 'error',
    });
    if (!response?.ok) return null;
    const data = await response.json();
    return coverFromGoogleVolumes(data, { title, author });
  } catch { return null; }
}
