// RESYNQ Malaysian-first identity matching. Pure, testable, no network or DB.
export const clean = (value) => String(value ?? "").trim();
export function normalize(value) {
  return clean(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ").trim();
}
export function authorKey(value) {
  const words = normalize(value).split(" ").filter(Boolean);
  const result = [];
  for (let i = 0; i < words.length;) {
    if (words[i].length === 1) {
      let initials = "";
      while (i < words.length && words[i].length === 1) initials += words[i++];
      result.push(initials);
    } else result.push(words[i++]);
  }
  return result.join(" ");
}
export function isbnKey(value) {
  return clean(value).toUpperCase().replace(/[^0-9X]/g, "");
}
export function languageCode(value) {
  const v = normalize(value);
  if (["ms", "may", "msa", "bahasa melayu", "melayu", "malay"].includes(v)) return "ms";
  if (["en", "eng", "english", "inggeris", "bahasa inggeris"].includes(v)) return "en";
  return "";
}
export function titleScore(expected, found) {
  const a = normalize(expected), b = normalize(found);
  if (!a || !b) return 0;
  if (a === b) return 1;
  // Allow a very small subtitle/punctuation discrepancy, not a generic series title.
  const aa = a.split(" "), bb = b.split(" ");
  const shared = aa.filter((token) => bb.includes(token)).length;
  const coverage = shared / Math.max(aa.length, bb.length);
  const lengthRatio = Math.min(a.length, b.length) / Math.max(a.length, b.length);
  if (coverage >= 0.92 && lengthRatio >= 0.88) return 0.94;
  return 0;
}
export function authorScore(expected, found) {
  const a = authorKey(expected), b = authorKey(found);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const aa = a.split(" "), bb = b.split(" ");
  // One extra forename or honorific is common in library records.
  const shared = aa.filter((word) => bb.includes(word)).length;
  if (shared >= 2 && shared / Math.max(aa.length, bb.length) >= 0.8) return 0.92;
  return 0;
}
export function scoreCandidate(candidate, query) {
  const title = titleScore(query.title, candidate.title);
  const author = authorScore(query.author, candidate.author);
  if (title < 0.92 || author < 0.9) return -1;
  const wantedIsbn = isbnKey(query.isbn);
  const candidateIsbn = isbnKey(candidate.isbn);
  if (wantedIsbn && candidateIsbn && wantedIsbn !== candidateIsbn) return -1;
  const expectedLang = languageCode(query.language);
  const foundLang = languageCode(candidate.language);
  // No silent substitutions from another known language. Unknown is reviewable.
  if (expectedLang && foundLang && expectedLang !== foundLang) return -1;
  let n = 70 * title + 25 * author;
  if (expectedLang && foundLang === expectedLang) n += 5;
  if (wantedIsbn && candidateIsbn === wantedIsbn) n += 10;
  if (candidate.verified) n += 15;
  if (candidate.publisher) n += 2;
  if (candidate.pageCount) n += 1;
  return Math.round(n * 10) / 10;
}
export function rankMatches(items, query, limit = 3) {
  const seen = new Set();
  return items.map((item) => ({ ...item, score: scoreCandidate(item, query) }))
    .filter((item) => item.score >= 85)
    .sort((a, b) => b.score - a.score)
    .filter((item) => {
      const key = `${normalize(item.title)}:${authorKey(item.author)}:${isbnKey(item.isbn)}:${item.publicationYear || ""}:${normalize(item.publisher)}`;
      if (seen.has(key)) return false;
      seen.add(key); return true;
    }).slice(0, limit);
}
