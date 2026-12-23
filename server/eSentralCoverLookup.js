/**
 * Optional cover preview lookup from public E-Sentral product pages that the AI
 * already cited. No unsupported search endpoint, no API key and no guessed ISBN.
 *
 * The cover is DISPLAY-ONLY. An E-Sentral eBook image must never be used to
 * populate ISBN, publicationYear, pageCount or publisher of a physical edition.
 *
 * Returns { url, source, sourceUrl, editionNote } or null.
 */
const SITE_HOSTS = new Set(['www.e-sentral.com', 'e-sentral.com']);
const MAX_SOURCES = 4;
const MAX_HTML_LENGTH = 800_000;
const REQUEST_TIMEOUT_MS = 4500;

function normalize(input) {
  return String(input ?? '').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}
function compact(input) { return normalize(input).replace(/\s/g, ''); }
function matchTitle(found, desired) {
  const wanted = normalize(desired);
  const raw = String(found ?? '').trim();
  if (!wanted || wanted.length < 3 || !raw) return false;
  // A suffix such as "2" can mean a DIFFERENT novel, not an edition.
  // Match the separate catalogue-title segment, not a broad prefix.
  const titlePart = raw.split(/\s+[|–—]\s+|\s+-\s+/)[0].trim();
  return normalize(titlePart) === wanted || compact(titlePart) === compact(wanted);
}
function matchAuthor(found, desired) {
  const got = compact(found), wanted = compact(desired);
  if (!got || wanted.length < 5) return false;
  return got === wanted || (got.includes(wanted) && wanted.length >= 7);
}
function productUrl(value) {
  try {
    const url = new URL(value);
    const matched = /^\/book\/info\/\d+(?:\/[\w%-]+)?\/?$/i.test(url.pathname);
    if (url.protocol !== 'https:' || !SITE_HOSTS.has(url.hostname.toLowerCase()) || !matched ||
      url.username || url.password) return '';
    // Remove tracking values. Keep only the canonical allowlisted page path.
    return `${url.origin}${url.pathname.replace(/\/$/, '')}`;
  } catch { return ''; }
}
function coverUrl(value) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value.startsWith('//') ? `https:${value}` : value, 'https://www.e-sentral.com');
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    const host = url.hostname.toLowerCase();
    // Actual publisher-hosted E-Sentral image CDN and same-site images only.
    const known = host === 'e-sentral-images.fra1.cdn.digitaloceanspaces.com'
      || SITE_HOSTS.has(host)
      || /^e-sentral-images\.[a-z0-9-]+\.cdn\.digitaloceanspaces\.com$/.test(host);
    if (!known || !/\.(jpe?g|png|webp|avif)$/i.test(url.pathname)) return '';
    if (/\b(logo|avatar|icon|banner|default|placeholder)\b/i.test(url.pathname)) return '';
    return url.href;
  } catch { return ''; }
}
function decodeHtml(value) {
  return String(value || '').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Math.min(0x10ffff, Number(num))));
}
function tagAttribute(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const hit = re.exec(tag);
  return decodeHtml(hit?.[1] || hit?.[2] || hit?.[3] || '');
}
function metaValue(html, key) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const k = tagAttribute(tag, 'property') || tagAttribute(tag, 'name');
    if (k.toLowerCase() === key.toLowerCase()) return tagAttribute(tag, 'content');
  }
  return '';
}
function stripTags(html) {
  return decodeHtml(String(html).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '));
}
function officialIdentity(html, title, author) {
  const headTitle = metaValue(html, 'og:title') ||
    decodeHtml(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '');
  // E-Sentral search listings with merely a recommendation for the same book
  // must not count. Require correct product-page identity.
  const h = stripTags(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i.exec(html)?.[1] || '');
  if (!matchTitle(headTitle, title) && !matchTitle(h, title)) return false;
  // Author identity is in E-Sentral's product title and/or Author field.
  const body = stripTags(html);
  return matchAuthor(headTitle, author) ||
    new RegExp(`\\bAuthor\\b`, 'i').test(body) && matchAuthor(body, author);
}
function getCoverFromHtml(html, title) {
  const metaImage = [metaValue(html, 'og:image'), metaValue(html, 'twitter:image')]
    .map(coverUrl).find(Boolean);
  if (metaImage) return metaImage;
  // Some catalogues omit OG tags. Accept image element only if ALT equals the
  // matched book title; otherwise it might be a different recommended book.
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    if (!matchTitle(tagAttribute(tag, 'alt'), title)) continue;
    const src = tagAttribute(tag, 'src') || tagAttribute(tag, 'data-src');
    const value = coverUrl(src);
    if (value) return value;
  }
  return '';
}

export function extractESentralCover(html, { title, author, sourceUrl } = {}) {
  const page = productUrl(sourceUrl);
  if (!page || typeof html !== 'string' || !officialIdentity(html, title, author)) return null;
  const image = getCoverFromHtml(html, title);
  if (!image) return null;
  return {
    url: image, source: 'E-Sentral · eBook cover preview', sourceUrl: page,
    editionNote: 'Preview only. The physical edition may use a different jacket.',
  };
}

export async function findESentralCitedCover({ title = '', author = '', sources = [] } = {}, fetchFn = fetch) {
  const pages = [...new Set((Array.isArray(sources) ? sources : [])
    .map((source) => productUrl(source?.url)).filter(Boolean))].slice(0, MAX_SOURCES);
  if (!String(title).trim() || !String(author).trim()) return null;
  for (const page of pages) {
    try {
      const response = await fetchFn(page, {
        method: 'GET', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { Accept: 'text/html' }, redirect: 'error',
      });
      if (!response?.ok) continue;
      const length = Number(response.headers?.get?.('content-length') || '0');
      if (length > MAX_HTML_LENGTH) continue;
      const contentType = response.headers?.get?.('content-type') || '';
      if (contentType && !/text\/html/i.test(contentType)) continue;
      const html = String(await response.text()).slice(0, MAX_HTML_LENGTH);
      const found = extractESentralCover(html, { title, author, sourceUrl: page });
      if (found) return found;
    } catch { /* Optional provider may throttle or block bots; keep story results. */ }
  }
  return null;
}
