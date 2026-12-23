import { clean, normalize, authorKey, isbnKey, languageCode, rankMatches } from "./bookSearchMatching.js";

// Dynamic discovery, NOT a fixed list of book titles.
// Optional verified PostgreSQL catalogue FIRST, then live catalogue queries.
// Read-only. No edits to student records. Provider cooldown + result cache.
const RESULTS_TTL_MS = 60 * 60 * 1000;
const EMPTY_TTL_MS = 3 * 60 * 1000;
const PROVIDER_TIMEOUT_MS = 8_000;
const MAX_CACHE_ENTRIES = 200;
const OL_INTERVAL_MS = 1_100; // Non-identified Open Library rate: <= 1 request/s

function yearOf(value) {
  const found = clean(value).match(/(?:^|\D)(1[5-9]\d{2}|20\d{2})(?:\D|$)/);
  return found ? found[1] : "";
}
function fromGoogle(data) {
  return (Array.isArray(data?.items) ? data.items : []).map((entry) => {
    const info = entry?.volumeInfo || {};
    const ids = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
    const isbn = ids.find((x) => x.type === "ISBN_13")?.identifier || ids.find((x) => x.type === "ISBN_10")?.identifier || "";
    return {
      id: `google:${clean(entry.id)}`, title: clean(info.title),
      author: Array.isArray(info.authors) ? info.authors.join(", ") : "",
      language: languageCode(info.language), publicationYear: yearOf(info.publishedDate),
      publisher: clean(info.publisher), pageCount: Number.isInteger(info.pageCount) && info.pageCount > 0 ? String(info.pageCount) : "",
      isbn: isbnKey(isbn), source: "Google Books", verified: false,
      sourceUrl: /^https:\/\//.test(clean(info.infoLink)) ? info.infoLink : "",
    };
  }).filter((x) => x.title && x.author && x.id !== "google:");
}
function fromOpenLibrary(data) {
  return (Array.isArray(data?.docs) ? data.docs : []).map((book) => {
    const rawKey = clean(book.key);
    const workKey = /^OL\d+W$/.test(rawKey) ? `/works/${rawKey}` : rawKey;
    return ({
    id: `ol:${workKey}`, title: clean(book.title),
    author: Array.isArray(book.author_name) ? clean(book.author_name[0]) : "",
    language: Array.isArray(book.language) ? languageCode(book.language.find((v) => ["eng","may","msa","en","ms"].includes(v)) || "") : "",
    // OL search results describe works, not a particular edition. Never fill
    // work-level first_publish_year/pages as if they were edition metadata.
    publicationYear: "", publisher: "", pageCount: "", isbn: "",
    source: "Open Library (work match)", verified: false,
    sourceUrl: /^\/works\/OL\d+W$/.test(workKey) ? `https://openlibrary.org${workKey}` : "",
    workKey: /^\/works\/OL\d+W$/.test(workKey) ? workKey : "",
  }); }).filter((x) => x.title && x.author && x.workKey);
}
function fromEdition(edition, work, query) {
  const langKeys = Array.isArray(edition.languages) ? edition.languages.map((x) => clean(x?.key).split("/").at(-1)) : [];
  const language = langKeys.includes("may") || langKeys.includes("msa") ? "ms" : langKeys.includes("eng") ? "en" : "";
  return {
    id: `ol-ed:${clean(edition.key)}`, title: clean(edition.title) || work.title,
    author: work.author, language,
    publicationYear: yearOf(edition.publish_date),
    publisher: Array.isArray(edition.publishers) ? clean(edition.publishers[0]) : "",
    pageCount: Number.isInteger(edition.number_of_pages) && edition.number_of_pages > 0 ? String(edition.number_of_pages) : "",
    isbn: isbnKey(edition.isbn_13?.[0] || edition.isbn_10?.[0]),
    source: "Open Library (edition)", verified: false,
    sourceUrl: /^\/books\/OL\d+M$/.test(clean(edition.key)) ? `https://openlibrary.org${edition.key}` : "",
  };
}
function fromCatalogue(rows) {
  return rows.map((row) => ({
    id: `local:${row.book_id}`, title: clean(row.title), author: clean(row.author),
    language: languageCode(row.language_code), publicationYear: row.publication_year ? String(row.publication_year) : "",
    publisher: clean(row.publisher), pageCount: row.page_count ? String(row.page_count) : "",
    isbn: isbnKey(row.isbn), source: clean(row.source_name) || "RESYNQ verified catalogue",
    verified: true, sourceUrl: clean(row.source_url),
  }));
}
function errorKind(error) {
  if (error?.code === "RATE_LIMIT") return "rate_limited";
  if (error?.name === "AbortError" || error?.code === "TIMEOUT") return "timeout";
  return "unavailable";
}
export function createBookSearchService({ pool, fetchFn = fetch, now = Date.now, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) }) {
  const cache = new Map(), pending = new Map();
  const cooldown = { google: 0, openLibrary: 0 };
  let nextOlTime = 0;

  async function fetchJSON(url, provider) {
    if (now() < cooldown[provider]) {
      const err = new Error("Provider cooling down"); err.code = "RATE_LIMIT"; throw err;
    }
    if (provider === "openLibrary") {
      const wait = Math.max(0, nextOlTime - now());
      nextOlTime = Math.max(now(), nextOlTime) + OL_INTERVAL_MS;
      if (wait) await sleep(wait);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
    try {
      const headers = { Accept: "application/json" };
      // Only identify the app if the maintainer configured a real contact.
      if (provider === "openLibrary" && process.env.RESYNQ_CONTACT_EMAIL) {
        headers["User-Agent"] = `RESYNQ/1.0 (${process.env.RESYNQ_CONTACT_EMAIL})`;
      }
      const response = await fetchFn(url, { signal: controller.signal, headers });
      if (response.status === 429) {
        const retry = Number(response.headers?.get?.("retry-after"));
        cooldown[provider] = now() + (Number.isFinite(retry) && retry > 0 ? Math.min(retry, 120) * 1000 : 60_000);
        const err = new Error("Rate limited"); err.code = "RATE_LIMIT"; throw err;
      }
      if (!response.ok) throw new Error(`Provider HTTP ${response.status}`);
      return await response.json();
    } finally { clearTimeout(timer); }
  }

  async function loadLocal(query) {
    if (!pool) return [];
    try {
      // Scope to curated / verified book metadata, never the student's records.
      // Candidate retrieval must be BROADER than exact title matching.
      // A strict identity check happens later in rankMatches() in JavaScript.
      // SQL parameters prevent interpolation of user-controlled text.
      const firstWord = normalize(query.title).split(" ").find(Boolean) || "";
      const pattern = `%${firstWord.replace(/[\\%_]/g, "\\$&")}%`;
      const res = await pool.query(
        `SELECT book_id, title, author, language_code, publication_year, publisher,
                page_count, isbn, source_name, source_url
         FROM public.book_catalog
         WHERE verified = TRUE AND LOWER(title) LIKE LOWER($1) ESCAPE '\\'
         ORDER BY updated_at DESC LIMIT 120`, [pattern]
      );
      return fromCatalogue(res.rows);
    } catch (err) {
      // Migration is optional for the first backend smoke test.
      if (err.code === "42P01") return [];
      throw err;
    }
  }
  async function searchUncached(query) {
    const local = rankMatches(await loadLocal(query), query, 3);
    if (local.length) return { success: true, matches: local, sourceStatus: { catalogue: "matched", google: "skipped", openLibrary: "skipped" }, fromCache: false };

    const g = new URL("https://www.googleapis.com/books/v1/volumes");
    g.search = new URLSearchParams({ q: query.title, printType: "books", maxResults: "20" }).toString();
    if (process.env.GOOGLE_BOOKS_API_KEY) g.searchParams.set("key", process.env.GOOGLE_BOOKS_API_KEY);
    const o = new URL("https://openlibrary.org/search.json");
    // No hard-coded titles, no restrictive language filter (lang is a preference).
    // Query title only and verify author + language LOCALLY after retrieval.
    o.search = new URLSearchParams({ q: query.title, lang: query.language, limit: "25", fields: "key,title,author_name,language" }).toString();
    const settled = await Promise.allSettled([fetchJSON(g.toString(), "google"), fetchJSON(o.toString(), "openLibrary")]);
    const statuses = { catalogue: "no_match", google: "ok", openLibrary: "ok" };
    if (settled[0].status === "rejected") statuses.google = errorKind(settled[0].reason);
    if (settled[1].status === "rejected") statuses.openLibrary = errorKind(settled[1].reason);
    const google = settled[0].status === "fulfilled" ? fromGoogle(settled[0].value) : [];
    const works = settled[1].status === "fulfilled" ? fromOpenLibrary(settled[1].value) : [];
    let matches = rankMatches([...google, ...works], query, 5);
    // Only ONE additional Open Library work-to-edition request if Google has no
    // usable metadata, to avoid a large sequence of requests per user search.
    if (!matches.some((x) => x.publisher || x.isbn || x.pageCount) && works.length) {
      const bestWork = rankMatches(works, query, 1)[0];
      if (bestWork?.workKey) {
        try {
          const url = `https://openlibrary.org${bestWork.workKey}/editions.json?limit=40`;
          const detail = await fetchJSON(url, "openLibrary");
          const editions = (Array.isArray(detail.entries) ? detail.entries : []).map((entry) => fromEdition(entry, bestWork, query));
          matches = rankMatches([...editions, ...matches], query, 3);
        } catch (err) { statuses.openLibrary = errorKind(err); }
      }
    }
    return { success: true, matches: rankMatches(matches, query, 3), sourceStatus: statuses, fromCache: false };
  }

  async function search(raw) {
    const query = { title: clean(raw.title), author: clean(raw.author), language: languageCode(raw.language), isbn: isbnKey(raw.isbn) };
    if (query.title.length < 3 || query.title.length > 180 || query.author.length < 2 || query.author.length > 120 || !query.language || query.isbn.length > 13) {
      const err = new Error("Provide a valid book title, author and language (ms/en)."); err.status = 400; throw err;
    }
    const key = `${normalize(query.title)}|${authorKey(query.author)}|${query.language}|${query.isbn}`;
    const saved = cache.get(key);
    if (saved && saved.expires > now()) return { ...saved.value, fromCache: true };
    if (pending.has(key)) return pending.get(key);
    const promise = searchUncached(query).then((value) => {
      const providerFailed = ["google", "openLibrary"].some((id) => !["ok", "skipped"].includes(value.sourceStatus[id]));
      // Don't cache empty results when a provider was unavailable.
      const duration = value.matches.length ? RESULTS_TTL_MS : (providerFailed ? 0 : EMPTY_TTL_MS);
      if (duration) {
        if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
        cache.set(key, { value, expires: now() + duration });
      }
      return value;
    }).finally(() => pending.delete(key));
    pending.set(key, promise);
    return promise;
  }
  return { search };
}
