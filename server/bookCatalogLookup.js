/**
 * RESYNQ Open Library edition lookup (optional, public catalogue data).
 * Never conflates a work's first publication with an edition's publication year.
 * Only returns details from an individual /books/<edition>.json record.
 * Title and author must match the searched work, and the edition must belong
 * to that work. The user's physical book/eBook selection is checked by UI.
 * No OpenAI credits and no KPM/private integrations.
 */
const HOST = 'https://openlibrary.org';
const TIMEOUT_MS = 6500;
const SEARCH_LIMIT = 5;
const MAX_EDITIONS = 3;
// Open Library's default anonymous request rate is about 1 request/second.
// Space only REAL network calls; injected test fetchers do not need delays.
let nextRequestSlot = 0;
async function respectRateLimit(fetchFn) {
  if (fetchFn !== fetch) return;
  const now = Date.now();
  const slot = Math.max(now, nextRequestSlot);
  nextRequestSlot = slot + 1100;
  const delay = slot - now;
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
}

function norm(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}
const compact = (value) => norm(value).replace(/\s+/g, '');
function matchesTitle(found, asked) {
  const f = norm(found), a = norm(asked);
  return !!f && !!a && (
    f === a || compact(f) === compact(a) ||
    // Series/edition suffixes may be appended in catalogue titles.
    (f.startsWith(`${a} `) && f.length - a.length <= 48)
  );
}
function matchesAuthor(authors, asked) {
  const a = compact(asked);
  if (a.length < 5 || !Array.isArray(authors)) return false;
  return authors.some((author) => {
    const f = compact(author);
    // Allow punctuation and spacing variants, not broad single-name matches.
    return f.length >= 5 && (f === a || (f.includes(a) && a.length >= 8) || (a.includes(f) && f.length >= 8));
  });
}
function isbnDigits(value) { return String(value ?? '').replace(/[^0-9Xx]/g, '').toUpperCase(); }
function validISBN(value) {
  const isbn = isbnDigits(value);
  if (/^\d{13}$/.test(isbn)) return [...isbn].reduce((s, n, i) => s + Number(n) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;
  return [...isbn].reduce((s, n, i) => s + (10 - i) * (n === 'X' ? 10 : Number(n)), 0) % 11 === 0;
}
function editionId(value) {
  const s = String(value ?? '');
  const m = s.match(/(?:^|\/)\b(OL\d+M)\b/);
  return m ? m[1] : '';
}
function workId(value) {
  const s = String(value ?? '');
  const m = s.match(/(?:^|\/)\b(OL\d+W)\b/);
  return m ? m[1] : '';
}
async function loadJSON(url, fetchFn) {
  try {
    await respectRateLimit(fetchFn);
    const response = await fetchFn(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return null;
    if (response.url && new URL(response.url).hostname !== 'openlibrary.org') return null;
    return await response.json();
  } catch { return null; }
}
function physicalFormat(edition) {
  const v = norm(edition.physical_format || edition.format || '');
  if (/(^| )(hardcover|hardback)( |$)/.test(v)) return 'hardcover';
  if (/(^| )(paperback|softcover|softback)( |$)/.test(v)) return 'paperback';
  if (/(^| )(ebook|e book|digital)( |$)/.test(v)) return 'ebook';
  return 'unknown';
}
function formatMatches(format, requested) {
  if (requested === 'physical') return format === 'paperback' || format === 'hardcover';
  if (requested === 'ebook') return format === 'ebook';
  return true;
}
function asYear(value) {
  const years = [...String(value ?? '').matchAll(/\b(1[5-9]\d{2}|20\d{2}|21\d{2})\b/g)]
    .map((m) => m[1]);
  return years.length === 1 ? years[0] : '';
}
function asPublisher(value) {
  const raw = Array.isArray(value) ? value[0] : null;
  const name = typeof raw === 'string' ? raw : raw?.name;
  return typeof name === 'string' && name.trim().length >= 2 && name.length <= 120 ? name.trim() : '';
}
function asPages(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 5000 ? String(n) : '';
}
function asISBN(edition) {
  for (const value of [...(edition.isbn_13 || []), ...(edition.isbn_10 || [])]) {
    if (validISBN(value)) return isbnDigits(value);
  }
  return '';
}
function coverId(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
function coverFromId(id, sourceUrl, label) {
  const cover = coverId(id);
  return cover ? {
    url: `https://covers.openlibrary.org/b/id/${cover}-M.jpg?default=false`,
    source: label, sourceUrl,
  } : null;
}
function supportedFields(edition, sourceUrl) {
  const year = asYear(edition.publish_date);
  const publisher = asPublisher(edition.publishers);
  const pageCount = asPages(edition.number_of_pages);
  const isbn = asISBN(edition);
  const raw = { publicationYear: year, publisher, pageCount, isbn };
  return Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, value ? {
    value, sourceUrl, evidence: `${key}: ${value} (Open Library edition record)`,
  } : null]));
}
function cleanEdition(edition, editionKey, workKey, title, requestedFormat) {
  if (!edition || !matchesTitle(edition.title || title, title)) return null;
  const works = (edition.works || []).map((item) => workId(item.key));
  // If edition explicitly lists works, it must belong to the matched work.
  if (works.length && !works.includes(workKey)) return null;
  const id = editionId(editionKey);
  const sourceUrl = `${HOST}/books/${id}`;
  const format = physicalFormat(edition);
  const fields = supportedFields(edition, sourceUrl);
  if (!Object.values(fields).some(Boolean)) return null;
  const editionCover = coverFromId(edition.covers?.[0], sourceUrl, 'Open Library edition');
  return {
    id: `ol-${id}`, label: `${edition.title || title}${edition.publish_date ? ` (${edition.publish_date})` : ''}`,
    format, formatMatch: formatMatches(format, requestedFormat),
    sourceTitle: 'Open Library edition', sourceUrl, fields,
    cover: editionCover,
  };
}
/**
 * search -> verify work title/author -> fetch at most 3 edition records.
 * All operations are optional; failures yield an empty result, not a broken AI.
 */
export async function findCatalogEditions({ title = '', author = '', bookFormat = 'any' }, fetchFn = fetch) {
  const empty = { options: [], cover: null };
  if (String(title).trim().length < 2 || String(author).trim().length < 2) return empty;
  const query = new URL(`${HOST}/search.json`);
  query.searchParams.set('title', String(title).trim());
  query.searchParams.set('author', String(author).trim());
  query.searchParams.set('limit', String(SEARCH_LIMIT));
  query.searchParams.set('fields', 'key,title,author_name,edition_key,cover_edition_key,cover_i');
  const response = await loadJSON(query.toString(), fetchFn);
  const work = (Array.isArray(response?.docs) ? response.docs : [])
    .find((item) => matchesTitle(item.title, title) && matchesAuthor(item.author_name, author) && workId(item.key));
  if (!work) return empty;
  const workKey = workId(work.key);
  let ids = [...new Set([work.cover_edition_key, ...(work.edition_key || [])].map(editionId).filter(Boolean))].slice(0, MAX_EDITIONS);
  if (!ids.length) {
    const listing = await loadJSON(`${HOST}/works/${workKey}/editions.json?limit=${MAX_EDITIONS}`, fetchFn);
    ids = [...new Set((listing?.entries || []).map((item) => editionId(item.key)).filter(Boolean))].slice(0, MAX_EDITIONS);
  }
  const options = [];
  for (const id of ids) {
    // Limit catalogue traffic to avoid causing avoidable provider 429s.
    // One search + a few specific edition reads, not an unbounded crawl.
    const edition = await loadJSON(`${HOST}/books/${id}.json`, fetchFn);
    const candidate = cleanEdition(edition, id, workKey, title, bookFormat);
    if (candidate) options.push(candidate);
    // Stop after a reasonably complete record; different ISBNs are never merged.
    if (options.length >= 2) break;
  }
  // Edition cover has priority. A matching work cover may be a different edition:
  // label it explicitly so students know to check the jacket.
  const cover = options.map((option) => option.cover).find(Boolean)
    || coverFromId(work.cover_i, `${HOST}/works/${workKey}`, 'Open Library work (edition may vary)');
  return { options, cover };
}
