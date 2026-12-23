import test from "node:test";
import assert from "node:assert/strict";
import { normalize, authorKey, languageCode, rankMatches } from "../services/bookSearchMatching.js";
import { createBookSearchService } from "../services/bookSearchService.js";

test("Malay punctuation and author initials normalization", () => {
  assert.equal(normalize("Suri Hati Mr. Pilot"), "suri hati mr pilot");
  assert.equal(authorKey("J. K. Rowling"), authorKey("jk rowling"));
  assert.equal(languageCode("Bahasa Melayu"), "ms");
});
test("do not choose an arbitrary book from a series", () => {
  const books = [{ title: "Harry Potter and the Order of the Phoenix", author: "J. K. Rowling", language: "en", isbn: "", source: "Mock" }];
  assert.equal(rankMatches(books, { title: "Harry Potter", author: "jk rowling", language: "en" }).length, 0);
  assert.equal(rankMatches(books, { title: "Harry Potter and the Order of the Phoenix", author: "jk rowling", language: "en" }).length, 1);
});
test("no wrong-language match", () => {
  const books = [{ title: "Arkitek Jalanan", author: "Teme Abdullah", language: "en", source: "Mock" }];
  assert.equal(rankMatches(books, { title: "Arkitek Jalanan", author: "Teme Abdullah", language: "ms" }).length, 0);
});
test("verified Malay catalogue is returned without calling external providers", async () => {
  let fetches = 0;
  const pool = { query: async () => ({ rows: [{ book_id: 1, title: "Suri Hati Mr. Pilot", author: "Dila Dyna", language_code: "ms", publication_year: 2016, publisher: "Penerbitan Kaki Novel", isbn: "9789670874258", page_count: null, source_name: "Verified reference", source_url: "" }] }) };
  const service = createBookSearchService({ pool, fetchFn: async () => { fetches++; throw new Error("External network must not be called"); } });
  const result = await service.search({ title: "Suri Hati Mr Pilot", author: "Dila Dyna", language: "Bahasa Melayu" });
  assert.equal(result.matches[0]?.publicationYear, "2016");
  assert.equal(result.matches[0]?.pageCount, "");
  assert.equal(result.matches[0]?.verified, true);
  assert.equal(fetches, 0);
});
test("Google API success is still used when Open Library is rate-limited, cache works", async () => {
  let fetches = 0;
  const fetchFn = async (url) => {
    fetches++;
    if (url.includes("googleapis.com")) return { ok: true, json: async () => ({ items: [{ id: "vol123", volumeInfo: { title: "Harry Potter and the Order of the Phoenix", authors: ["J. K. Rowling"], publishedDate: "2003", publisher: "Example Publisher", pageCount: 870, language: "en" } }] }) };
    return { ok: false, status: 429, headers: { get: () => "30" } };
  };
  const pool = { query: async () => ({ rows: [] }) };
  const service = createBookSearchService({ pool, fetchFn });
  const query = { title: "Harry Potter and the Order of the Phoenix", author: "jk rowling", language: "English" };
  const one = await service.search(query);
  assert.equal(one.matches.length, 1);
  assert.equal(one.sourceStatus.openLibrary, "rate_limited");
  const two = await service.search(query);
  assert.equal(two.fromCache, true);
  assert.equal(fetches, 2);
});
test("missing book_catalog table still allows remote lookup", async () => {
  const pool = { query: async () => { const err = new Error("missing"); err.code = "42P01"; throw err; } };
  const fetchFn = async () => ({ ok: true, json: async () => ({ items: [], docs: [] }) });
  const service = createBookSearchService({ pool, fetchFn });
  const result = await service.search({ title: "Arkitek Jalanan", author: "Teme Abdullah", language: "ms" });
  assert.equal(result.success, true);
  assert.equal(result.matches.length, 0);
});
test("query validation blocks missing language", async () => {
  const service = createBookSearchService({ pool: { query: async () => ({ rows: [] }) } });
  await assert.rejects(service.search({ title: "Arkitek Jalanan", author: "Teme Abdullah" }), /language/);
});

test("Open Library bare work IDs are accepted, work year is not misused as edition year", async () => {
  const pool = { query: async () => ({ rows: [] }) };
  let olEditionCalls = 0;
  const fetchFn = async (url) => {
    if (url.includes("googleapis.com")) return { ok: true, json: async () => ({ items: [] }) };
    if (url.includes("editions.json")) {
      olEditionCalls++;
      return { ok: true, json: async () => ({ entries: [{ key: "/books/OL9988M", title: "Arkitek Jalanan", languages: [{key:"/languages/may"}], publish_date: "2017", publishers: ["Example Imprint"], isbn_13: ["9789832423430"], number_of_pages: 328 }] }) };
    }
    return { ok: true, json: async () => ({ docs: [{ key: "OL1234W", title: "Arkitek Jalanan", author_name: ["Teme Abdullah"], first_publish_year: 1900, language: ["may"] }] }) };
  };
  const service = createBookSearchService({ pool, fetchFn, sleep: async () => {} });
  const result = await service.search({ title: "Arkitek Jalanan", author: "Teme Abdullah", language: "ms" });
  assert.equal(result.matches[0].publicationYear, "2017");
  assert.equal(result.matches[0].pageCount, "328");
  assert.equal(olEditionCalls, 1);
});

test("dynamic lookup works for arbitrary Malay books without any seeded book row", async () => {
  let sqlCount = 0;
  const seenQueries = [];
  const pool = { query: async (sql) => { sqlCount++; assert.match(sql, /verified\s*=\s*TRUE/); return { rows: [] }; } };
  const fetchFn = async (rawUrl) => {
    const url = new URL(rawUrl);
    seenQueries.push(url);
    if (url.hostname === "www.googleapis.com") {
      assert.equal(url.searchParams.get("q"), "Misteri Ombak Senja");
      return { ok: true, json: async () => ({ items: [{
        id: "some-new-volume", volumeInfo: {
          title: "Misteri Ombak Senja", authors: ["Nur Salsabila"],
          language: "ms", publisher: "Penerbit Contoh", publishedDate: "2024",
          pageCount: 241, industryIdentifiers: [{type:"ISBN_13", identifier:"9781234567890"}],
        },
      }] }) };
    }
    return { ok: true, json: async () => ({ docs: [] }) };
  };
  const service = createBookSearchService({ pool, fetchFn, sleep: async () => {} });
  const found = await service.search({ title: "Misteri Ombak Senja", author: "Nur Salsabila", language: "ms" });
  assert.equal(sqlCount, 1);
  assert.equal(found.matches.length, 1);
  assert.equal(found.matches[0].publisher, "Penerbit Contoh");
  assert.equal(found.matches[0].verified, false); // external suggestion, not verified local record
  assert.equal(seenQueries.length, 2);
});

test("no match means no invented metadata for an unavailable book", async () => {
  const pool = { query: async () => ({ rows: [] }) };
  const fetchFn = async () => ({ ok:true, json: async () => ({items:[],docs:[]}) });
  const service = createBookSearchService({ pool, fetchFn, sleep: async () => {} });
  const result = await service.search({ title:"Buku Yang Tidak Wujud", author:"Pengarang Ujian", language:"ms" });
  assert.deepEqual(result.matches, []);
});

test("rejects a different book even if it shares part of the Malay title", async () => {
  const pool = { query: async () => ({ rows: [] }) };
  const fetchFn = async (url) => url.includes("googleapis.com")
    ? { ok:true, json: async () => ({ items:[{id:"other",volumeInfo:{title:"Arkitek Jalanan: Satu Lagi Perjalanan",authors:["Teme Abdullah"],language:"ms"}}] }) }
    : { ok:true, json: async () => ({ docs:[] }) };
  const service = createBookSearchService({ pool, fetchFn, sleep: async () => {} });
  const result = await service.search({ title:"Arkitek Jalanan", author:"Teme Abdullah", language:"ms" });
  assert.equal(result.matches.length, 0);
});
