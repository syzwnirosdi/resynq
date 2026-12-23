/**
 * RESYNQ Premium AI Reading Assistant v6.0 Editorial
 * - One click opens the modal AND starts /api/ai/book-research.
 * - Summaries are the actual story/content provided by the existing backend.
 * - Cover lookup is optional and based on title+author (never hardcoded).
 * - Publication fields apply only from a compatible source-linked edition.
 * - Student-authored Backup fields remain untouched (handled by Backup.jsx).
 * - Original AIReadingAssistant.jsx remains available in the optional Notes tab.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import AIReadingAssistant from "./AIReadingAssistant.jsx";
import "./AIReadingAssistantModal.css";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/$/, "");
const METADATA_KEYS = ["publicationYear", "publisher", "pageCount", "isbn"];
const STRINGS = {
  EN: {
    eyebrow: "RESYNQ · SMART READING RESEARCH", launcherEyebrow: "RESYNQ SMART RESEARCH",
    title: "AI Reading Assistant", description: "Discover the story, lesson and source-linked book details.",
    trigger: "Research with AI", subtitle: "Story-based suggestions for your reading record.",
    close: "Close", ready: "Research complete", researching: "Researching this book...",
    sources: "research sources", sourceLinked: "Source-linked suggestions", book: "CURRENT READING MATERIAL",
    incomplete: "Enter a book title, author and language first.",
    noCover: "Cover not available for this book", coverDisclaimer: "Cover varies by edition",
    coverHelp: "A verified cover is not available. You may enter an ISBN or select a catalogue edition.",
    isbnCover: "ISBN-matched edition", selectedCover: "Selected catalogue edition (verify your copy)",
    previewCover: "Cover preview · edition may vary",
    publisherCover: "Publisher catalogue (edition may vary)", isbnConflict: "This edition’s ISBN differs from the ISBN already entered in your form. Select the correct edition.",
    summary: "Suggested Summary", lesson: "Suggested Lesson", metadata: "Suggested Book Details",
    noSummary: "No sufficiently supported story/content summary was found. You can write one yourself.",
    noLesson: "No supported lesson was found. You can write your own reflection.",
    edition: "Select the matching edition", metadataHint: "Only source-linked details are suggested. Check them against your copy.",
    incompatible: "This edition clearly differs from your chosen material type. Its metadata will not be applied.",
    unknownFormat: "This catalogue does not specify paperback, hardcover or eBook. Check your own copy before applying its publication details.",
    verifyEdition: "I confirm this catalogue edition matches my actual book",
    ambiguous: "Choose an edition matching your copy before applying publication details.",
    noMetadata: "No confidently matching publication details were found. You can fill them manually.",
    source: "View source", researchSources: "Research Sources", noSources: "No source links available.",
    cached: "From research cache", retry: "Research again", useNotes: "Use My Notes",
    researchTab: "Research Book", apply: "Apply Suggestions", cancel: "Back to Form",
    applying: "Only empty fields in the Backup form are filled. Nothing is saved automatically.",
    noValues: "No suggestions are available to apply yet.",
    current: "Already filled in form", checkField: "Apply this field", year: "Publication Year",
    publisher: "Publisher", pages: "Page Count", isbn: "ISBN",
    failed: "Could not research this book. Try again or use your own notes.",
    noTitle: "Book title", notesHint: "Your original Use My Notes assistant remains available here.",
    yearShort: "Year", pagesShort: "Pages", previewSource: "Based on cited online sources. Review and edit before saving."
  },
  BM: {
    eyebrow: "RESYNQ · KAJIAN BACAAN PINTAR", launcherEyebrow: "RESYNQ KAJIAN PINTAR",
    title: "Pembantu Bacaan AI", description: "Terokai jalan cerita, pengajaran dan maklumat buku bersumber.",
    trigger: "Kaji dengan AI", subtitle: "Cadangan berdasarkan kisah dan kandungan buku.",
    close: "Tutup", ready: "Kajian selesai", researching: "Mengkaji buku ini...",
    sources: "sumber rujukan", sourceLinked: "Cadangan dengan sumber", book: "BAHAN BACAAN SEMASA",
    incomplete: "Isi tajuk buku, pengarang dan bahasa dahulu.",
    noCover: "Kulit buku tidak tersedia", coverDisclaimer: "Kulit mungkin berbeza mengikut edisi",
    coverHelp: "Kulit buku belum ditemui. Anda boleh isi ISBN atau pilih edisi katalog.",
    isbnCover: "Edisi berdasarkan ISBN", selectedCover: "Kulit edisi katalog (semak naskhah)",
    previewCover: "Contoh kulit buku · edisi mungkin berbeza",
    publisherCover: "Katalog penerbit (edisi mungkin berbeza)", isbnConflict: "ISBN edisi ini tidak sama dengan ISBN yang telah diisi. Pilih edisi yang betul.",
    summary: "Rumusan Dicadangkan", lesson: "Pengajaran Dicadangkan", metadata: "Maklumat Buku Dicadangkan",
    noSummary: "Sumber tidak cukup untuk mengesahkan jalan cerita atau isi buku. Anda boleh menulis sendiri.",
    noLesson: "Tiada pengajaran bersumber ditemui. Tulis refleksi anda sendiri.",
    edition: "Pilih edisi yang sepadan", metadataHint: "Hanya maklumat bersumber dipaparkan. Semak dengan naskhah sebenar.",
    incompatible: "Edisi ini jelas berbeza daripada jenis bahan yang dipilih. Metadata tidak akan digunakan.",
    unknownFormat: "Katalog tidak menyatakan sama ada edisi ini buku fizikal atau eBook. Semak naskhah sebenar sebelum menggunakan butiran penerbitan.",
    verifyEdition: "Saya sahkan edisi katalog ini sepadan dengan buku sebenar saya",
    ambiguous: "Pilih edisi yang sama dengan naskhah anda sebelum menggunakan metadata.",
    noMetadata: "Tiada maklumat penerbitan yang padan dengan yakin. Isi secara manual jika perlu.",
    source: "Lihat sumber", researchSources: "Sumber Kajian", noSources: "Tiada pautan sumber tersedia.",
    cached: "Daripada cache", retry: "Kaji semula", useNotes: "Guna Nota Saya",
    researchTab: "Kaji Buku", apply: "Gunakan Cadangan", cancel: "Kembali ke Borang",
    applying: "Hanya ruangan asal yang kosong akan diisi. Tiada rekod disimpan secara automatik.",
    noValues: "Belum ada cadangan untuk dimasukkan.",
    current: "Sudah diisi dalam borang", checkField: "Masukkan medan ini", year: "Tahun Penerbitan",
    publisher: "Penerbit", pages: "Bilangan Halaman", isbn: "ISBN",
    failed: "Kajian buku gagal. Cuba lagi atau gunakan nota sendiri.",
    noTitle: "Tajuk buku", notesHint: "Fungsi Guna Nota Saya asal masih tersedia di sini.",
    yearShort: "Tahun", pagesShort: "Halaman", previewSource: "Berdasarkan sumber dalam talian. Semak dan sunting sebelum simpan."
  }
};

function BookIcon({ size = 22 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 6c-2.5-1.6-5.6-2.1-9-1.5v14c3.4-.6 6.5-.1 9 1.5m0-14c2.5-1.6 5.6-2.1 9-1.5v14c-3.4-.6-6.5-.1-9 1.5m0-14v14" /></svg>;
}
function ArrowIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>;
}
function CloseIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>;
}
function CheckIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 12 5 5L20 6" /></svg>;
}
function FeatherIcon() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.3 3.7c-3.9-.7-8 .6-11.3 3.9-3.4 3.4-4.6 7.5-3.9 11.3 3.9.8 8.1-.5 11.4-3.8 3.3-3.4 4.6-7.6 3.8-11.4Z"/><path d="m3 21 12-12M7.8 16.2l-1.4-5.3M11.5 12.5l5 1.5"/></svg>;
}
function LayersIcon() {
  return <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><rect x="4" y="3" width="16" height="5" rx="1.5"/><rect x="3" y="10" width="18" height="5" rx="1.5"/><rect x="4" y="17" width="16" height="4" rx="1.5"/></svg>;
}
function LinkIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.4.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.4-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>;
}

function tidy(value) { return String(value ?? "").trim(); }
function normalize(value) {
  return tidy(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
}
function fieldText(field) {
  return tidy(field && typeof field === "object" ? field.value : field);
}
function makeResearchKey(title, author, bookLanguage, materialType) {
  return [title, author, bookLanguage, materialType].map(normalize).join("|");
}
function getToken() {
  return sessionStorage.getItem("resynqToken") || localStorage.getItem("resynqToken") ||
    localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}
function httpsLink(url) {
  try { const u = new URL(String(url)); return u.protocol === "https:" ? u.href : ""; }
  catch { return ""; }
}
function secureCoverUrl(value) {
  try {
    const u = new URL(value);
    if (u.protocol === "http:" && /(^|\.)(books\.google\.com|googleusercontent\.com)$/i.test(u.hostname)) u.protocol = "https:";
    return u.protocol === "https:" ? u.href : "";
  } catch { return ""; }
}
function titleMatches(found, requested) {
  const f = normalize(found); const r = normalize(requested);
  return f && r && (f === r || f.startsWith(`${r} `) || r.startsWith(`${f} `));
}
function authorMatches(foundAuthors, requested) {
  const r = normalize(requested).replace(/\s+/g, "");
  if (r.length < 5) return false;
  return (Array.isArray(foundAuthors) ? foundAuthors : []).some((author) => {
    const f = normalize(author).replace(/\s+/g, "");
    return f === r || (f.length >= 8 && r.includes(f)) || (r.length >= 8 && f.includes(r));
  });
}

// v6.1: A work can have dozens of different jackets. Never pick an arbitrary
// Open Library WORK cover and present it as the student's edition.
// Only an ISBN the student actually entered can identify the edition without
// additional student confirmation. A selected catalogue edition is previewed
// separately below, and its cover is explicitly labelled.
function isbnDigits(value) {
  return String(value ?? "").replace(/[^0-9Xx]/g, "").toUpperCase();
}
function isValidISBN(value) {
  const isbn = isbnDigits(value);
  if (/^\d{13}$/.test(isbn)) return [...isbn].reduce((sum, ch, index) =>
    sum + Number(ch) * (index % 2 ? 3 : 1), 0) % 10 === 0;
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;
  return [...isbn].reduce((sum, ch, index) =>
    sum + Number(ch === "X" ? 10 : ch) * (10 - index), 0) % 11 === 0;
}
// Optional title-and-author preview lookup. This does not select or apply an edition.
// A book may have several jackets. The UI explicitly labels preview images.
// Limit to a single lightweight query per provider per book and cache results.
async function lookupPreviewCover(title, author, signal) {
  const wantedTitle = tidy(title), wantedAuthor = tidy(author);
  if (!wantedTitle || !wantedAuthor) return null;
  const googleUrl = new URL("https://www.googleapis.com/books/v1/volumes");
  googleUrl.searchParams.set("q", `intitle:${wantedTitle} inauthor:${wantedAuthor}`);
  googleUrl.searchParams.set("maxResults", "8");
  googleUrl.searchParams.set("printType", "books");
  try {
    const response = await fetch(googleUrl.href, { signal });
    if (response.ok) {
      const data = await response.json();
      const volume = (Array.isArray(data.items) ? data.items : []).find((item) => {
        const info = item?.volumeInfo || {};
        return titleMatches(info.title, wantedTitle) && authorMatches(info.authors, wantedAuthor) &&
          (info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail);
      });
      if (volume) {
        const raw = volume.volumeInfo.imageLinks.thumbnail || volume.volumeInfo.imageLinks.smallThumbnail;
        const url = secureCoverUrl(raw);
        if (url) return { url, source: "Google Books cover preview (edition may vary)",
          sourceUrl: secureCoverUrl(volume.volumeInfo.infoLink || "") };
      }
    }
  } catch (error) {
    if (error?.name === "AbortError") return null;
  }
  if (signal.aborted) return null;
  const libraryUrl = new URL("https://openlibrary.org/search.json");
  libraryUrl.searchParams.set("title", wantedTitle);
  libraryUrl.searchParams.set("author", wantedAuthor);
  libraryUrl.searchParams.set("limit", "5");
  libraryUrl.searchParams.set("fields", "key,title,author_name,cover_i");
  try {
    const response = await fetch(libraryUrl.href, { signal });
    if (!response.ok) return null;
    const data = await response.json();
    const item = (Array.isArray(data.docs) ? data.docs : []).find((doc) =>
      titleMatches(doc.title, wantedTitle) && authorMatches(doc.author_name, wantedAuthor) &&
      Number.isSafeInteger(doc.cover_i) && doc.cover_i > 0);
    if (!item) return null;
    const sourceUrl = /^\/works\/OL\d+W$/.test(item.key || "") ? `https://openlibrary.org${item.key}` : "";
    return { url: `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg?default=false`,
      source: "Open Library cover preview (edition may vary)", sourceUrl };
  } catch {
    return null;
  }
}

async function lookupExactISBN(isbn, title, signal) {
  if (!isValidISBN(isbn) || !title) return null;
  try {
    const response = await fetch(`https://openlibrary.org/isbn/${encodeURIComponent(isbn)}.json`,
      { signal, headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    const edition = await response.json();
    // Wrong ISBN (or a different book) must not produce a cover.
    if (!titleMatches(edition?.title, title)) return null;
    const coverId = (Array.isArray(edition.covers) ? edition.covers : [])
      .find((n) => Number.isSafeInteger(n) && n > 0);
    if (!coverId) return null;
    return {
      url: `https://covers.openlibrary.org/b/id/${coverId}-M.jpg?default=false`,
      source: "Exact ISBN · Open Library",
      sourceUrl: `https://openlibrary.org/isbn/${encodeURIComponent(isbn)}`,
    };
  } catch (error) {
    if (error?.name !== "AbortError") console.debug("RESYNQ ISBN cover unavailable");
    return null;
  }
}

async function fetchBookResearch({ title, author, bookLanguage, materialType }) {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}/api/ai/book-research`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ title, author, language: bookLanguage, materialType }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || payload?.error || `Research failed (HTTP ${response.status})`);
  }
  // Server currently returns { success: true, research: {...} }.
  const result = payload.research || payload.result || payload;
  if (!result || !Array.isArray(result.sources) || !Array.isArray(result.editionOptions)) {
    throw new Error("Research response has an unexpected format.");
  }
  return result;
}

function pickDefaultEdition(options) {
  const compatible = options.filter((option) => option?.formatMatch === true);
  // Never auto-select if there is more than one potentially conflicting edition.
  return compatible.length === 1 ? String(compatible[0].id) : "";
}

export default function AIReadingAssistantModal({
  title = "", author = "", materialType = "", bookLanguage = "", interfaceLanguage = "EN",
  currentSummary = "", currentLesson = "", currentFields = {}, bookCoverUrl = "", onApply,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState("research");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [selectedEditionId, setSelectedEditionId] = useState("");
  const [confirmedUnknown, setConfirmedUnknown] = useState(false);
  const [checkedFields, setCheckedFields] = useState(() => Object.fromEntries(METADATA_KEYS.map((k) => [k, true])));
  const [summaryDraft, setSummaryDraft] = useState("");
  const [lessonDraft, setLessonDraft] = useState("");
  const [isbnCover, setIsbnCover] = useState(null);
  const [previewCover, setPreviewCover] = useState(null);
  const [brokenCoverUrls, setBrokenCoverUrls] = useState([]);
  const [coverBrokenUrl, setCoverBrokenUrl] = useState("");
  const [editionTouched, setEditionTouched] = useState(false);
  const modalRef = useRef(null);
  const closeButtonRef = useRef(null);
  const launchButtonRef = useRef(null);
  const researchCacheRef = useRef(new Map());
  const runningRef = useRef(new Map());
  const activeKeyRef = useRef("");
  const isbnCoverCacheRef = useRef(new Map());
  const previewCoverCacheRef = useRef(new Map());
  const mountedRef = useRef(true);
  const dialogId = useId();
  const isBM = String(interfaceLanguage).toUpperCase() === "BM";
  const t = STRINGS[isBM ? "BM" : "EN"];
  const titleText = tidy(title);
  const authorText = tidy(author);
  const languageText = tidy(bookLanguage);
  const researchKey = makeResearchKey(titleText, authorText, languageText, materialType);
  const canResearch = titleText.length >= 2 && authorText.length >= 2 && !!languageText;

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const presentResearch = useCallback((data, key) => {
    if (!mountedRef.current || key !== activeKeyRef.current) return;
    setResult(data);
    setStatus("success");
    setError("");
    setSelectedEditionId(pickDefaultEdition(Array.isArray(data.editionOptions) ? data.editionOptions : []));
    setConfirmedUnknown(false);
    setEditionTouched(false);
    setCheckedFields(Object.fromEntries(METADATA_KEYS.map((k) => [k, true])));
    setSummaryDraft(tidy(data.summary).slice(0, 1000));
    setLessonDraft(tidy(data.lesson).slice(0, 1000));
  }, []);

  const requestResearch = useCallback((force = false) => {
    if (!canResearch) {
      setStatus("invalid"); setError(STRINGS[isBM ? "BM" : "EN"].incomplete);
      setResult(null);
      return;
    }
    const key = researchKey;
    if (!force && activeKeyRef.current === key && (status === "loading" || status === "success")) return;
    activeKeyRef.current = key;
    setError("");
    if (!force && researchCacheRef.current.has(key)) {
      presentResearch(researchCacheRef.current.get(key), key);
      return;
    }
    setStatus("loading");
    setResult(null);
    setSelectedEditionId("");
    setConfirmedUnknown(false);
    setEditionTouched(false);
    setSummaryDraft("");
    setLessonDraft("");
    if (!force && runningRef.current.has(key)) return;
    // One API request per book at a time. Closing/reopening doesn't spend again.
    const promise = fetchBookResearch({ title: titleText, author: authorText, bookLanguage: languageText, materialType })
      .then((data) => {
        researchCacheRef.current.set(key, data);
        if (researchCacheRef.current.size > 10) researchCacheRef.current.delete(researchCacheRef.current.keys().next().value);
        presentResearch(data, key);
      })
      .catch((cause) => {
        if (mountedRef.current && key === activeKeyRef.current) {
          setStatus("error");
          setError(cause?.message || STRINGS[isBM ? "BM" : "EN"].failed);
        }
      })
      .finally(() => runningRef.current.delete(key));
    runningRef.current.set(key, promise);
  }, [canResearch, researchKey, status, presentResearch, titleText, authorText, languageText, materialType, isBM]);

  // Exact-ISBN cover only, with a cache and abort guard. No title-only search;
  // those searches can return a completely different jacket for the same work.
  const studentISBN = isbnDigits(currentFields?.isbn);
  useEffect(() => {
    setIsbnCover(null);
    setCoverBrokenUrl("");
    setBrokenCoverUrls([]);
    if (!isOpen || !isValidISBN(studentISBN)) return undefined;
    const key = `${studentISBN}|${normalize(titleText)}`;
    if (isbnCoverCacheRef.current.has(key)) {
      setIsbnCover(isbnCoverCacheRef.current.get(key));
      return undefined;
    }
    const ctrl = new AbortController();
    lookupExactISBN(studentISBN, titleText, ctrl.signal).then((candidate) => {
      if (ctrl.signal.aborted) return;
      isbnCoverCacheRef.current.set(key, candidate);
      setIsbnCover(candidate);
    });
    return () => ctrl.abort();
  }, [isOpen, studentISBN, titleText]);

  // Only search public cover catalogues if backend did not already return one.
  // Never let cover lookup block plot research or consume OpenAI credits.
  useEffect(() => {
    setPreviewCover(null);
    // If the backend's image fails to load, try public cover APIs as a backup.
    const backendUrl = secureCoverUrl(result?.cover?.url || "");
    if (!isOpen || status !== "success" || !titleText || !authorText ||
      (backendUrl && !brokenCoverUrls.includes(backendUrl))) return undefined;
    const key = `${normalize(titleText)}|${normalize(authorText)}`;
    if (previewCoverCacheRef.current.has(key)) {
      setPreviewCover(previewCoverCacheRef.current.get(key));
      return undefined;
    }
    const ctrl = new AbortController();
    lookupPreviewCover(titleText, authorText, ctrl.signal).then((candidate) => {
      if (ctrl.signal.aborted) return;
      previewCoverCacheRef.current.set(key, candidate);
      setPreviewCover(candidate);
    });
    return () => ctrl.abort();
  }, [isOpen, status, titleText, authorText, result?.cover?.url, brokenCoverUrls]);

  // One-click launcher: starts research immediately (no second inner button).
  const openModal = () => {
    setMode("research");
    setIsOpen(true);
    requestResearch();
    // The backend supplies edition options. Exact ISBN lookup is handled by
    // the effect above. Never show a generic title-only jacket here.
  };
  const closeModal = () => setIsOpen(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = original;
      launchButtonRef.current?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function keyboard(event) {
      if (event.key === "Escape") { event.preventDefault(); closeModal(); return; }
      if (event.key !== "Tab") return;
      const controls = [...(modalRef.current?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])') || [])]
        .filter((el) => el.getClientRects().length > 0);
      if (!controls.length) return;
      const first = controls[0]; const last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || !modalRef.current?.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modalRef.current?.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    }
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, [isOpen]);

  // If identity changes while the modal is open, research the new identity safely.
  useEffect(() => {
    if (!isOpen || mode !== "research") return;
    if (activeKeyRef.current !== researchKey) {
      requestResearch();
    }
  }, [isOpen, mode, researchKey, requestResearch]);

  const options = useMemo(() => Array.isArray(result?.editionOptions) ? result.editionOptions : [], [result]);
  const selectedEdition = options.find((option) => String(option.id) === selectedEditionId) || null;
  const unknownSelected = selectedEdition?.format === "unknown";
  const outrightMismatch = !!selectedEdition && selectedEdition.formatMatch === false && !unknownSelected;
  // Existing student ISBN must not silently combine with different edition metadata.
  const selectedISBN = isbnDigits(fieldText(selectedEdition?.fields?.isbn));
  const isbnConflict = !!(isValidISBN(studentISBN) && selectedISBN && studentISBN !== selectedISBN);
  const canUseEdition = !!selectedEdition && !isbnConflict &&
    (selectedEdition.formatMatch === true || (unknownSelected && confirmedUnknown));
  // Show linked fields before verification, but never apply an unknown-format
  // edition until the user confirms it. An actual format mismatch stays blocked.
  const previewFields = selectedEdition && !outrightMismatch ? selectedEdition.fields || {} :
    (options.length ? {} : result?.metadata || {});
  const suggestedFields = canUseEdition ? selectedEdition.fields || {} :
    (options.length ? {} : result?.metadata || {});
  const anyMetadata = METADATA_KEYS.some((key) => fieldText(previewFields[key]));

  // Source priority: exact ISBN > selected catalogue edition > publisher > preview.
  // Preview jacket is strictly DISPLAY-ONLY; it never authorizes edition metadata.
  const editionCover = editionTouched && selectedEdition && !outrightMismatch && !isbnConflict &&
    secureCoverUrl(selectedEdition?.cover?.url)
    ? { ...selectedEdition.cover, url: secureCoverUrl(selectedEdition.cover.url), source: t.selectedCover }
    : null;
  const officialPublisher = result?.cover && /(?:iman shoppe|official publisher|publisher shop|publisher catalogue)/i.test(result.cover.source || "") &&
    secureCoverUrl(result.cover.url)
    ? { ...result.cover, url: secureCoverUrl(result.cover.url), source: t.publisherCover }
    : null;
  const fromResearch = result?.cover && secureCoverUrl(result.cover.url)
    ? { ...result.cover, url: secureCoverUrl(result.cover.url), source: String(result.cover.source || t.previewCover) }
    : null;
  const coverCandidates = [isbnCover, editionCover, officialPublisher, fromResearch, previewCover]
    .filter((item) => item?.url && secureCoverUrl(item.url));
  const cover = coverCandidates.find((item) => !brokenCoverUrls.includes(item.url)) || null;
  const coverBroken = !cover?.url;
  const applyPayload = {
    summary: summaryDraft.trim(),
    lesson: lessonDraft.trim(),
    ...Object.fromEntries(METADATA_KEYS.map((key) => [key, checkedFields[key] && !fieldText(currentFields[key]) ? fieldText(suggestedFields[key]) : ""])),
  };
  const canApply = Object.values(applyPayload).some(Boolean);
  const sourceLinks = (Array.isArray(result?.sources) ? result.sources : []).filter((source) => httpsLink(source?.url));

  const apply = () => {
    if (!canApply) return;
    onApply?.(applyPayload);
    closeModal();
  };

  return (
    <>
      <section className="resynq-v5-launcher" aria-label={t.title}>
        <span className="resynq-v5-launcher__symbol"><BookIcon size={25} /></span>
        <div className="resynq-v5-launcher__copy">
          <small>{t.launcherEyebrow}</small>
          <h3>{t.title}</h3>
          <p>{t.description}</p>
        </div>
        <button className="resynq-v5-launcher__button" ref={launchButtonRef}
          type="button" onClick={openModal} aria-haspopup="dialog" aria-expanded={isOpen} aria-controls={dialogId}>
          <span>{t.trigger}</span><ArrowIcon />
        </button>
      </section>

      {isOpen && createPortal(
        <div className="resynq-v5-root">
          <div className="resynq-v5-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }} />
          <section ref={modalRef} id={dialogId} role="dialog" aria-modal="true"
            aria-labelledby={`${dialogId}-title`} className="resynq-v5-dialog" tabIndex={-1}>
            <header className="resynq-v5-header">
              <span className="resynq-v5-header__symbol"><BookIcon size={25} /></span>
              <div className="resynq-v5-header__text">
                <small>{t.eyebrow}</small>
                <h2 id={`${dialogId}-title`}>{t.title}</h2>
                <p>{t.subtitle}</p>
              </div>
              {/* Gold wave + leather books are cropped from your supplied RESYNQ artwork. */}
              <span className="resynq-v6-header-art" aria-hidden="true" />
              <button ref={closeButtonRef} onClick={closeModal} type="button" className="resynq-v5-header__close" aria-label={t.close}><CloseIcon /></button>
            </header>

            <div className="resynq-v5-body">
              <div className="resynq-v5-book">
                <div className="resynq-v5-book__cover" title={cover ? `${cover.source} · ${t.coverDisclaimer}` : t.noCover}>
                  {cover?.url && !coverBroken ? (
                    <img src={cover.url} alt={`${titleText}: ${cover.source}`} referrerPolicy="no-referrer"
                      onError={() => setBrokenCoverUrls((prev) => prev.includes(cover.url) ? prev : [...prev, cover.url])} />
                  ) : <div className="resynq-v5-book__placeholder"><BookIcon size={28}/><b>RESYNQ</b></div>}
                </div>
                <div className="resynq-v5-book__description">
                  <small>{t.book}</small>
                  <h3>{titleText || t.noTitle}</h3>
                  <p>{authorText || "—"}</p>
                  <div className="resynq-v5-tags">
                    {materialType && <span>{materialType}</span>}
                    {bookLanguage && <span>{bookLanguage}</span>}
                    {cover?.url && !coverBroken && <span className="resynq-v5-tag--soft" title={t.coverDisclaimer}>{cover.source}</span>}
                  </div>
                  {status === "success" && coverBroken && (
                    <p className="resynq-v61-cover-help">{t.coverHelp}</p>
                  )}
                  {cover && /preview|edisi mungkin berbeza|edition may vary/i.test(cover.source) && (
                    <p className="resynq-v63-cover-note">
                      {isBM ? t.coverDisclaimer : (cover.editionNote || t.coverDisclaimer)}
                      {httpsLink(cover.sourceUrl) && (
                        <> · <a className="resynq-v64-cover-link" href={cover.sourceUrl}
                          target="_blank" rel="noopener noreferrer">{t.source}</a></>
                      )}
                    </p>
                  )}

                </div>
                <div className="resynq-v5-book__actions">
                  <button type="button" className={mode === "research" ? "is-selected" : ""} onClick={() => { setMode("research"); if (status === "idle") requestResearch(); }}>{t.researchTab}</button>
                  <button type="button" className={mode === "notes" ? "is-selected" : ""} onClick={() => setMode("notes")}>{t.useNotes}</button>
                </div>
              </div>

              {mode === "notes" ? (
                <div className="resynq-v5-legacy-notes">
                  <p>{t.notesHint}</p>
                  <AIReadingAssistant title={title} author={author} materialType={materialType}
                    bookLanguage={bookLanguage} interfaceLanguage={interfaceLanguage}
                    currentSummary={currentSummary} currentLesson={currentLesson}
                    currentFields={currentFields} onApply={(suggestions) => { onApply?.(suggestions); closeModal(); }} />
                </div>
              ) : (
                <>
                  {status === "loading" && (
                    <div className="resynq-v5-status resynq-v5-status--loading" role="status">
                      <span className="resynq-v5-spinner" />
                      <div><strong>{t.researching}</strong><p>{t.previewSource}</p></div>
                    </div>
                  )}
                  {(status === "error" || status === "invalid") && (
                    <div className="resynq-v5-status resynq-v5-status--error" role="alert">
                      <strong>{status === "invalid" ? t.incomplete : t.failed}</strong><p>{error}</p>
                      {status === "error" && <button type="button" onClick={() => requestResearch(true)}>{t.retry}</button>}
                    </div>
                  )}
                  {status === "success" && result && (
                    <>
                      <div className="resynq-v5-status resynq-v5-status--success" role="status">
                        <span className="resynq-v5-status__check"><CheckIcon /></span>
                        <strong>{t.ready}</strong>
                        <span className="resynq-v5-status__separator" />
                        <span>{sourceLinks.length} {t.sources}</span>
                        {result.fromCache && <span className="resynq-v5-status__cached">{t.cached}</span>}
                        <button type="button" onClick={() => requestResearch(true)}>{t.retry}</button>
                      </div>
                      {result.reason && <p className="resynq-v5-reason">{result.reason}</p>}
                      <div className="resynq-v5-reading-grid">
                        <section className="resynq-v5-reading-field">
                          <label htmlFor={`${dialogId}-summary`}><BookIcon size={24} /> {t.summary}</label>
                          <textarea id={`${dialogId}-summary`} value={summaryDraft} maxLength={1000}
                            placeholder={t.noSummary} onChange={(e) => setSummaryDraft(e.target.value)} />
                          <small>{summaryDraft.length}/1000</small>
                        </section>
                        <section className="resynq-v5-reading-field">
                          <label htmlFor={`${dialogId}-lesson`}><FeatherIcon /> {t.lesson}</label>
                          <textarea id={`${dialogId}-lesson`} value={lessonDraft} maxLength={1000}
                            placeholder={t.noLesson} onChange={(e) => setLessonDraft(e.target.value)} />
                          <small>{lessonDraft.length}/1000</small>
                        </section>
                      </div>
                      <section className="resynq-v5-metadata">
                        <div className="resynq-v5-section-head">
                          <h3><LayersIcon /> {t.metadata}</h3><p>{t.metadataHint}</p>
                        </div>
                        {options.length > 0 && (
                          <div className="resynq-v5-edition">
                            <label htmlFor={`${dialogId}-edition`}>{t.edition}</label>
                            <select id={`${dialogId}-edition`} value={selectedEditionId}
                              onChange={(e) => { setSelectedEditionId(e.target.value); setConfirmedUnknown(false); setEditionTouched(Boolean(e.target.value)); setCoverBrokenUrl(""); setBrokenCoverUrls([]); }}>
                              <option value="">{t.edition}...</option>
                              {options.map((opt) => <option value={String(opt.id)} key={String(opt.id)}>
                                {opt.label || opt.sourceTitle || opt.format || opt.id} · {opt.format || "unknown"}{opt.format === "unknown" ? " (verify edition)" : opt.formatMatch === false ? " (format mismatch)" : ""}
                              </option>)}
                            </select>
                            {outrightMismatch && <p className="resynq-v5-field-warning">{t.incompatible}</p>}
                            {isbnConflict && <p className="resynq-v5-field-warning">{t.isbnConflict}</p>}
                            {unknownSelected && (
                              <div className="resynq-v52-edition-verify">
                                <p>{t.unknownFormat}</p>
                                <label>
                                  <input type="checkbox" checked={confirmedUnknown}
                                    onChange={(event) => setConfirmedUnknown(event.target.checked)} />
                                  <span>{t.verifyEdition}</span>
                                </label>
                              </div>
                            )}
                            {!selectedEdition && <p className="resynq-v5-field-warning">{t.ambiguous}</p>}
                          </div>
                        )}
                        {anyMetadata ? (
                          <div className="resynq-v5-metadata-grid">
                            {METADATA_KEYS.map((key) => {
                              const item = previewFields[key];
                              const value = fieldText(item);
                              if (!value) return null;
                              const label = ({ publicationYear: t.year, publisher: t.publisher, pageCount: t.pages, isbn: t.isbn })[key];
                              const sourceUrl = httpsLink(item?.sourceUrl || selectedEdition?.sourceUrl);
                              const already = fieldText(currentFields[key]);
                              return <label className="resynq-v5-metadata-card" key={key}>
                                <span className="resynq-v5-metadata-card__top">
                                  <input type="checkbox" aria-label={`${t.checkField}: ${label}`}
                                    disabled={!!already || !canUseEdition && options.length > 0} checked={!!checkedFields[key] && !already && (canUseEdition || options.length === 0)}
                                    onChange={(e) => setCheckedFields((previous) => ({ ...previous, [key]: e.target.checked }))} />
                                  <span>{label}</span>
                                </span>
                                <strong>{value}</strong>
                                {already ? <small>{t.current}</small> : sourceUrl ?
                                  <a href={sourceUrl} onClick={(event) => event.stopPropagation()} target="_blank" rel="noopener noreferrer">{t.source} <LinkIcon /></a>
                                  : <small>{t.sourceLinked}</small>}
                              </label>;
                            })}
                          </div>
                        ) : <p className="resynq-v5-no-metadata">{t.noMetadata}</p>}
                      </section>
                      <section className="resynq-v5-sources">
                        <h3><LinkIcon /> {t.researchSources}</h3>
                        {sourceLinks.length ? <ul>
                          {sourceLinks.map((source, index) => <li key={`${source.url}-${index}`}>
                            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title || source.url}</a>
                          </li>)}
                        </ul> : <p>{t.noSources}</p>}
                      </section>
                    </>
                  )}
                </>
              )}
            </div>
            <footer className="resynq-v5-footer">
              <span className="resynq-v6-footer-art" aria-hidden="true" />
              <p><span className="resynq-v6-footer-shield" aria-hidden="true"><CheckIcon /></span>{t.applying}</p>
              <div className="resynq-v5-footer__actions">
                <button type="button" onClick={closeModal} className="resynq-v5-footer__cancel">{t.cancel}</button>
                {mode === "research" && <button type="button" onClick={apply} className="resynq-v5-footer__apply"
                  disabled={status !== "success" || !canApply} title={!canApply ? t.noValues : ""}>
                  <CheckIcon /> {t.apply}
                </button>}
              </div>
            </footer>
          </section>
        </div>, document.body
      )}
    </>
  );
}
