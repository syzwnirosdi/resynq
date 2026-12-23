import ResynqProfileMenu from "../components/ResynqProfileMenu.jsx";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useLocation,
} from "react-router-dom";

import AppSidebar
  from "../components/AppSidebar.jsx";

import LanguageSwitcher
  from "../components/LanguageSwitcher.jsx";

import {
  useLanguage,
} from "../context/LanguageContext.jsx";

import recordsIcon
  from "../assets/dashboard-icons/dashboard-records.png";

import backupIcon
  from "../assets/dashboard-icons/dashboard-backup.png";

import recoveryIcon
  from "../assets/dashboard-icons/dashboard-recovery.png";

import protectionIcon
  from "../assets/dashboard-icons/dashboard-protection.png";

import searchIcon
  from "../assets/dashboard-icons/dashboard-search.png";

import "../styles/dashboard.css";
import "../styles/myRecords.css";


/* =========================================================
   API
   ========================================================= */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";


/* =========================================================
   STORAGE
   ========================================================= */

function safeParseJSON(
  value
) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(
      value
    );
  } catch {
    return null;
  }
}


function getFirstStoredValue(
  keys
) {
  for (
    const key
    of keys
  ) {
    const value =
      localStorage.getItem(
        key
      );

    if (
      value &&
      value.trim()
    ) {
      return value.trim();
    }
  }

  return "";
}


function getAuthToken() {
  return (
    sessionStorage.getItem(
      "resynqToken"
    ) ||

    localStorage.getItem(
      "resynqToken"
    ) ||

    localStorage.getItem(
      "token"
    ) ||

    sessionStorage.getItem(
      "token"
    ) ||

    ""
  );
}


/* =========================================================
   CURRENT USER
   ========================================================= */

function getCurrentUser() {
  const storedUser =
    safeParseJSON(
      localStorage.getItem(
        "resynqUser"
      )
    ) || {};

  const registration =
    safeParseJSON(
      localStorage.getItem(
        "resynqRegistration"
      )
    ) || {};

  const email =
    getFirstStoredValue([
      "resynqUserEmail",
      "email",
    ]) ||

    storedUser.email ||

    registration.email ||

    "";

  const fullName =
    getFirstStoredValue([
      "resynqUserName",
      "resynqFullName",
      "fullName",
      "userName",
    ]) ||

    storedUser.full_name ||
    storedUser.fullName ||
    storedUser.name ||

    registration.fullName ||
    registration.full_name ||

    (
      email
        ? email.split("@")[0]
        : "Student"
    );

  const schoolFromUser =
    typeof storedUser.school ===
    "string"
      ? storedUser.school
      : (
          storedUser.school?.name ||
          storedUser.school?.school_name ||
          ""
        );

  const schoolName =
    getFirstStoredValue([
      "resynqSchoolName",
      "schoolName",
      "selectedSchoolName",
    ]) ||

    storedUser.school_name ||
    storedUser.schoolName ||
    schoolFromUser ||

    registration.schoolName ||

    "PPD Besut";

  return {
    email,
    fullName,
    schoolName,
  };
}


function getInitials(
  fullName
) {
  const parts =
    String(
      fullName ||
      ""
    )
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  if (
    !parts.length
  ) {
    return "ST";
  }

  if (
    parts.length === 1
  ) {
    return parts[0]
      .slice(
        0,
        2
      )
      .toUpperCase();
  }

  return (
    parts[0][0] +
    parts[
      parts.length - 1
    ][0]
  ).toUpperCase();
}


/* =========================================================
   RECORD HELPERS
   ========================================================= */

function normalizeStatus(
  value
) {
  return String(
    value ||
    "DRAFT"
  ).toUpperCase();
}


function normalizeText(
  value
) {
  return String(
    value ||
    ""
  )
    .toLowerCase()
    .normalize(
      "NFD"
    )
    .replace(
      /[\u0300-\u036f]/g,
      ""
    )
    .replace(
      /[^a-z0-9]+/g,
      " "
    )
    .trim();
}


function getRecordDate(
  record
) {
  return (
    record?.updated_at ||
    record?.created_at ||
    null
  );
}


function formatDate(
  value
) {
  if (!value) {
    return "—";
  }

  const date =
    new Date(
      value
    );

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "en-GB",
    {
      day:
        "2-digit",

      month:
        "short",

      year:
        "numeric",
    }
  ).format(
    date
  );
}


function formatTime(
  value
) {
  if (!value) {
    return "";
  }

  const date =
    new Date(
      value
    );

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      hour:
        "numeric",

      minute:
        "2-digit",
    }
  ).format(
    date
  );
}


function getStatusClass(
  status
) {
  const normalized =
    normalizeStatus(
      status
    );

  if (
    normalized ===
    "COMPLETED"
  ) {
    return "completed";
  }

  if (
    normalized ===
    "RECOVERED"
  ) {
    return "recovered";
  }

  return "draft";
}


function getStatusLabel(
  status,
  language
) {
  const normalized =
    normalizeStatus(
      status
    );

  if (
    language === "BM"
  ) {
    if (
      normalized ===
      "COMPLETED"
    ) {
      return "Selesai";
    }

    if (
      normalized ===
      "RECOVERED"
    ) {
      return "Dipulihkan";
    }

    return "Draf";
  }

  if (
    normalized ===
    "COMPLETED"
  ) {
    return "Completed";
  }

  if (
    normalized ===
    "RECOVERED"
  ) {
    return "Recovered";
  }

  return "Draft";
}


/* =========================================================
   ICONS
   ========================================================= */

function ChevronDown() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}


function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}


function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6v5h-5" />
      <path d="M4 18v-5h5" />
      <path d="M18.5 9A7 7 0 0 0 6 6.5L4 9" />
      <path d="M5.5 15A7 7 0 0 0 18 17.5L20 15" />
    </svg>
  );
}


function MoreIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="currentColor"
    >
      <circle
        cx="5"
        cy="12"
        r="1.6"
      />

      <circle
        cx="12"
        cy="12"
        r="1.6"
      />

      <circle
        cx="19"
        cy="12"
        r="1.6"
      />
    </svg>
  );
}


function DocumentIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 2h8l4 4v16H6z" />
      <path d="M14 2v5h5" />
      <path d="M9 12h6M9 16h5" />
    </svg>
  );
}


function ArrowRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m14 7 5 5-5 5" />
    </svg>
  );
}


/* =========================================================
   SMART BOOK COVERS (DISPLAY-ONLY)

   1. Trusted catalog search by ISBN / title / author
   2. Alternate title search for regional book editions
   3. If no credible match, display a custom RESYNQ jacket

   No upload, no change to record status or database.
   ========================================================= */

const COVER_CACHE_PREFIX = "resynqCoverV5:";
const COVER_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const COVER_LOOKUP_TIMEOUT = 7500;
const coverJobs = new Map();
const coverResults = new Map();
const invalidCoverUrls = new Set();
let coverActiveTasks = 0;
const coverPendingTasks = [];

function coverFingerprint(value) {
  // Short deterministic cache key, not a network identifier.
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function getCoverKey(record) {
  return [
    normalizeText(record?.title),
    normalizeText(record?.author),
    String(record?.isbn || "").replace(/[^0-9Xx]/g, "").toUpperCase(),
  ].join("|");
}

function cacheKeyForCover(key) {
  return `${COVER_CACHE_PREFIX}${coverFingerprint(key)}`;
}

function readCachedCover(key) {
  try {
    const raw = localStorage.getItem(cacheKeyForCover(key));
    const data = raw ? JSON.parse(raw) : null;
    if (!data || data.key !== key || !data.url || data.expires < Date.now()) {
      if (raw) localStorage.removeItem(cacheKeyForCover(key));
      return "";
    }
    if (invalidCoverUrls.has(data.url)) return "";
    return safeCoverUrl(data.url);
  } catch {
    return "";
  }
}

function rememberCover(key, url) {
  if (!url) return;
  try {
    localStorage.setItem(cacheKeyForCover(key), JSON.stringify({
      key,
      url,
      expires: Date.now() + COVER_CACHE_TTL,
    }));
  } catch {
    // Storage may be disabled; cover search should still work.
  }
}

function invalidateCover(key, url) {
  if (url) invalidCoverUrls.add(url);
  coverResults.delete(key);
  try {
    localStorage.removeItem(cacheKeyForCover(key));
  } catch {
    // No-op.
  }
}

function safeCoverUrl(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return "";
    // Public book-catalog cover URLs only.
    const hostname = url.hostname.toLowerCase();
    if (
      hostname !== "covers.openlibrary.org" &&
      hostname !== "books.google.com" &&
      hostname !== "books.googleusercontent.com" &&
      !hostname.endsWith(".googleusercontent.com")
    ) return "";
    url.protocol = "https:";
    return url.href;
  } catch {
    return "";
  }
}

function coverTerms(value) {
  const common = new Set([
    "a", "an", "the", "of", "and", "dan", "yang", "di", "ke",
    "to", "for", "in", "dalam", "buku", "novel", "al", "bin", "binti",
  ]);
  return [...new Set(normalizeText(value).split(" ").filter(
    (word) => word.length > 1 && !common.has(word)
  ))];
}

function authorLooksRelated(first, second) {
  if (!first || !second) return null;
  const a = coverTerms(first);
  const b = coverTerms(second);
  if (!a.length || !b.length) return null;
  const overlap = a.filter((term) => b.includes(term)).length;
  return overlap >= Math.min(2, a.length, b.length) &&
    overlap / Math.min(a.length, b.length) >= 0.66;
}

function getTitleVariants(title) {
  const full = String(title || "").trim();
  const beforeSeparator = full.split(/\s*[:–—]\s*/)[0]?.trim() || "";
  const noBrackets = full.replace(/\s*\([^)]*\)/g, "").trim();
  return [...new Set([full, noBrackets, beforeSeparator].filter(Boolean))];
}

function credibleBookMatch(target, candidateTitle, candidateAuthors, isbnMatch = false) {
  if (isbnMatch) return true;
  const candidate = normalizeText(candidateTitle);
  if (!candidate) return false;

  const full = normalizeText(target.title);
  const variantNames = getTitleVariants(target.title).map(normalizeText);
  const authorRelation = authorLooksRelated(target.author, candidateAuthors);
  // Reject a different named author rather than showing a wrong edition.
  if (authorRelation === false) return false;

  if (candidate === full) return true;
  const targetTokens = coverTerms(target.title);
  const candidateTokens = coverTerms(candidateTitle);
  const matching = targetTokens.filter((term) => candidateTokens.includes(term)).length;
  const targetCoverage = matching / Math.max(targetTokens.length, 1);
  const candidateCoverage = matching / Math.max(candidateTokens.length, 1);

  // Most meaningful words in both titles must be present.
  if (matching >= 2 && targetCoverage >= 0.72 && candidateCoverage >= 0.65) {
    return true;
  }

  // Shortened-title matches require confirmation from the author metadata.
  return authorRelation === true && variantNames.slice(1).some(
    (variant) => variant.length >= 10 && candidate === variant
  );
}

function imageFromGoogleInfo(info) {
  const image = info?.imageLinks || {};
  return safeCoverUrl(
    image.extraLarge || image.large || image.medium ||
    image.small || image.thumbnail || image.smallThumbnail || ""
  );
}

async function fetchBookJSON(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), COVER_LOOKUP_TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function googleBooksCover(target, query, byISBN = false) {
  const params = new URLSearchParams({
    q: query,
    maxResults: "20",
    printType: "books",
  });
  const data = await fetchBookJSON(
    `https://www.googleapis.com/books/v1/volumes?${params.toString()}`
  );
  if (!Array.isArray(data?.items)) return "";

  for (const item of data.items) {
    const info = item?.volumeInfo || {};
    const image = imageFromGoogleInfo(info);
    if (!image || invalidCoverUrls.has(image)) continue;
    const authorString = Array.isArray(info.authors) ? info.authors.join(" ") : "";
    const exactISBN = byISBN && Array.isArray(info.industryIdentifiers) &&
      info.industryIdentifiers.some((item) =>
        String(item.identifier || "").replace(/[^0-9Xx]/g, "").toUpperCase() === target.isbn
      );
    if (byISBN && !exactISBN) continue;
    if (credibleBookMatch(target, info.title, authorString, exactISBN)) return image;
  }
  return "";
}

async function openLibraryCover(target, title, withAuthor) {
  const params = new URLSearchParams({ title, limit: "20" });
  if (withAuthor && target.author) params.set("author", target.author);
  const data = await fetchBookJSON(
    `https://openlibrary.org/search.json?${params.toString()}`
  );
  if (!Array.isArray(data?.docs)) return "";

  for (const book of data.docs) {
    if (!book.cover_i) continue;
    const authors = Array.isArray(book.author_name) ? book.author_name.join(" ") : "";
    if (!credibleBookMatch(target, book.title, authors)) continue;
    const url = safeCoverUrl(`https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg`);
    if (url && !invalidCoverUrls.has(url)) return url;
  }
  return "";
}

async function searchCatalogCover(record) {
  const target = {
    title: String(record?.title || "").trim(),
    author: String(record?.author || "").trim(),
    isbn: String(record?.isbn || "").replace(/[^0-9Xx]/g, "").toUpperCase(),
  };
  if (!target.title && !target.isbn) return "";

  if (target.isbn) {
    const isbnCover = await googleBooksCover(target, `isbn:${target.isbn}`, true);
    if (isbnCover) return isbnCover;
  }

  const variants = getTitleVariants(target.title);
  for (const variant of variants.slice(0, 3)) {
    const terms = [`intitle:${variant}`];
    if (target.author) terms.push(`inauthor:${target.author}`);
    const cover = await googleBooksCover(target, terms.join(" "));
    if (cover) return cover;
  }

  for (const variant of variants.slice(0, 3)) {
    const cover = await openLibraryCover(target, variant, true);
    if (cover) return cover;
  }

  // One relaxed Open Library search, but accept only validated results.
  if (target.title && target.author) {
    return openLibraryCover(target, variants[0], false);
  }
  return "";
}

function enqueueCoverJob(task) {
  return new Promise((resolve) => {
    const run = async () => {
      coverActiveTasks += 1;
      try {
        resolve(await task());
      } catch {
        resolve("");
      } finally {
        coverActiveTasks -= 1;
        const next = coverPendingTasks.shift();
        if (next) next();
      }
    };
    if (coverActiveTasks < 3) run();
    else coverPendingTasks.push(run);
  });
}

function resolveRecordCover(record) {
  const key = getCoverKey(record);
  if (!key || key === "||") return Promise.resolve("");
  const cached = coverResults.get(key) || readCachedCover(key);
  if (cached && !invalidCoverUrls.has(cached)) return Promise.resolve(cached);
  if (coverJobs.has(key)) return coverJobs.get(key);

  const job = enqueueCoverJob(async () => {
    const result = await searchCatalogCover(record);
    if (result) {
      coverResults.set(key, result);
      rememberCover(key, result);
    }
    return result;
  });
  coverJobs.set(key, job);
  job.finally(() => coverJobs.delete(key));
  return job;
}

const BOOK_JACKET_PALETTES = [
  { top: "#162d43", bottom: "#071827", gold: "#e4b45e" },
  { top: "#32433b", bottom: "#152923", gold: "#e8c47f" },
  { top: "#58362d", bottom: "#261b20", gold: "#f0c37a" },
  { top: "#3d3155", bottom: "#1b2039", gold: "#e9c48a" },
  { top: "#254250", bottom: "#102430", gold: "#dfbb6c" },
];

function ResynqBookJacket({ record, large }) {
  const title = String(record?.title || "Untitled book");
  const author = String(record?.author || "RESYNQ Library");
  const seed = [...normalizeText(title)].reduce((value, char) => value + char.charCodeAt(0), 0);
  const palette = BOOK_JACKET_PALETTES[seed % BOOK_JACKET_PALETTES.length];
  const style = {
    "--jacket-top": palette.top,
    "--jacket-bottom": palette.bottom,
    "--jacket-gold": palette.gold,
  };
  return (
    <span
      className={`records-book-jacket${large ? " is-large" : ""}`}
      style={style}
      role="img"
      aria-label={`RESYNQ decorative book jacket for ${title}. Not an official cover.`}
      title={`RESYNQ visual placeholder: ${title} (not an official book cover)`}
    >
      <span className="records-book-jacket-brand" aria-hidden="true">R <span>RESYNQ</span></span>
      <span className="records-book-jacket-emblem" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M16 8v17M16 9c-5-4-9-3-12-2v18c5-1 9-1 12 2m0-18c5-4 9-3 12-2v18c-5-1-9-1-12 2" />
          <path d="M8 13h4m8 0h4" />
        </svg>
      </span>
      <span className="records-book-jacket-title">{title}</span>
      <span className="records-book-jacket-author">{author}</span>
      <span className="records-book-jacket-caption" aria-hidden="true">RESYNQ VISUAL</span>
    </span>
  );
}

function BookCover({ record, large = false }) {
  const [coverUrl, setCoverUrl] = useState("");
  const key = getCoverKey(record);

  useEffect(() => {
    let mounted = true;
    setCoverUrl("");
    resolveRecordCover(record).then((resolved) => {
      if (mounted) setCoverUrl(resolved);
    });
    return () => { mounted = false; };
    // Depend on the complete lookup key; avoid repeated searches on render.
  }, [key]);

  if (coverUrl) {
    return (
      <div className={`records-cover-shell${large ? " is-large" : ""}`}>
        <img
          src={coverUrl}
          alt={`Book cover for ${record?.title || "book"} (catalog match)`}
          className="records-book-cover"
          loading="lazy"
          onError={() => {
            invalidateCover(key, coverUrl);
            setCoverUrl("");
          }}
        />
      </div>
    );
  }

  return <ResynqBookJacket record={record} large={large} />;
}


/* =========================================================
   CUSTOM SORT
   ========================================================= */

function RecordsSortPicker({
  value,
  onChange,
  language,
}) {
  const [
    open,
    setOpen,
  ] =
    useState(false);

  const containerRef =
    useRef(null);


  const options = [
    {
      value:
        "NEWEST",

      label:
        language === "BM"
          ? "Terbaru Disimpan"
          : "Date Saved · Newest",
    },

    {
      value:
        "OLDEST",

      label:
        language === "BM"
          ? "Terlama Disimpan"
          : "Date Saved · Oldest",
    },

    {
      value:
        "TITLE",

      label:
        language === "BM"
          ? "Tajuk A–Z"
          : "Title · A–Z",
    },
  ];


  const selected =
    options.find(
      (
        option
      ) =>
        option.value ===
        value
    ) ||
    options[0];


  useEffect(
    () => {

      const closeMenu =
        (
          event
        ) => {

          if (
            containerRef.current &&
            !containerRef.current.contains(
              event.target
            )
          ) {
            setOpen(
              false
            );
          }
        };


      document.addEventListener(
        "mousedown",
        closeMenu
      );


      return () =>
        document.removeEventListener(
          "mousedown",
          closeMenu
        );

    },
    []
  );


  return (
    <div
      ref={containerRef}
      className={[
        "records-sort-picker",

        open
          ? "is-open"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >

      <button
        type="button"
        className="records-sort-trigger"
        onClick={() =>
          setOpen(
            (
              current
            ) =>
              !current
          )
        }
      >

        <span>
          {selected.label}
        </span>

        <ChevronDown />

      </button>


      {
        open && (

          <div className="records-sort-menu">

            {
              options.map(
                (
                  option
                ) => (

                  <button
                    type="button"
                    key={option.value}
                    className={
                      option.value ===
                      value
                        ? "is-selected"
                        : ""
                    }
                    onClick={() => {

                      onChange(
                        option.value
                      );

                      setOpen(
                        false
                      );
                    }}
                  >

                    {option.label}


                    {
                      option.value ===
                        value && (

                        <span>
                          ✓
                        </span>

                      )
                    }

                  </button>

                )
              )
            }

          </div>

        )
      }

    </div>
  );
}


/* =========================================================
   MY RECORDS
   ========================================================= */

function MyRecords() {
  const location =
    useLocation();

  const mainRef =
    useRef(null);

  const searchInputRef =
    useRef(null);

  const {
    language,
  } =
    useLanguage();


  const [
    user,
  ] =
    useState(
      () =>
        getCurrentUser()
    );


  const [
    records,
    setRecords,
  ] =
    useState([]);


  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const [
    error,
    setError,
  ] =
    useState("");


  const initialSearch =
    new URLSearchParams(
      location.search
    ).get(
      "search"
    ) ||
    "";


  const [
    searchQuery,
    setSearchQuery,
  ] =
    useState(
      initialSearch
    );


  const [
    filter,
    setFilter,
  ] =
    useState("ALL");


  const [
    sortOrder,
    setSortOrder,
  ] =
    useState("NEWEST");


  const [
    selectedRecordId,
    setSelectedRecordId,
  ] =
    useState(null);


  const initials =
    useMemo(
      () =>
        getInitials(
          user.fullName
        ),
      [
        user.fullName,
      ]
    );


  /* =======================================================
     SCROLL RESET
     ======================================================= */

  useEffect(
    () => {

      if (
        mainRef.current
      ) {
        mainRef.current.scrollTop =
          0;
      }

      window.scrollTo(
        0,
        0
      );

    },
    []
  );


  /* =======================================================
     CTRL K
     ======================================================= */

  useEffect(
    () => {

      const handleShortcut =
        (
          event
        ) => {

          if (
            (
              event.ctrlKey ||
              event.metaKey
            ) &&
            event.key.toLowerCase() ===
              "k"
          ) {
            event.preventDefault();

            searchInputRef.current
              ?.focus();
          }
        };


      window.addEventListener(
        "keydown",
        handleShortcut
      );


      return () =>
        window.removeEventListener(
          "keydown",
          handleShortcut
        );

    },
    []
  );


  /* =======================================================
     LOAD RECORDS
     ======================================================= */

  const loadRecords =
    useCallback(
      async () => {

        const token =
          getAuthToken();


        if (
          !token
        ) {
          setError(
            language === "BM"
              ? "Sesi RESYNQ tidak tersedia."
              : "RESYNQ session is unavailable."
          );

          setRecords([]);

          setLoading(
            false
          );

          return;
        }


        try {
          setError("");

          const response =
            await fetch(
              `${API_BASE_URL}/api/records`,
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              }
            );


          let data = {};

          try {
            data =
              await response.json();
          } catch {
            data = {};
          }


          if (
            !response.ok ||
            data.success ===
              false
          ) {
            throw new Error(
              data.message ||
              "Unable to load records."
            );
          }


          const nextRecords =
            Array.isArray(
              data.records
            )
              ? data.records
              : [];


          setRecords(
            nextRecords
          );


          setSelectedRecordId(
            (
              current
            ) => {

              if (
                current &&
                nextRecords.some(
                  (
                    record
                  ) =>
                    record.backup_id ===
                    current
                )
              ) {
                return current;
              }


              return (
                nextRecords[0]
                  ?.backup_id ||
                null
              );
            }
          );

        } catch (
          fetchError
        ) {
          console.error(
            "My Records load failed:",
            fetchError
          );


          setError(
            fetchError.message ||
            (
              language === "BM"
                ? "Rekod tidak dapat dimuatkan."
                : "Unable to load records."
            )
          );

        } finally {
          setLoading(
            false
          );
        }
      },
      [
        language,
      ]
    );


  useEffect(
    () => {

      loadRecords();

    },
    [
      loadRecords,
    ]
  );


  /* =======================================================
     AUTO REFRESH
     ======================================================= */

  useEffect(
    () => {

      const handleFocus =
        () => {
          loadRecords();
        };


      const handleVisibility =
        () => {

          if (
            document.visibilityState ===
            "visible"
          ) {
            loadRecords();
          }
        };


      const timer =
        window.setInterval(
          loadRecords,
          10000
        );


      window.addEventListener(
        "focus",
        handleFocus
      );


      document.addEventListener(
        "visibilitychange",
        handleVisibility
      );


      return () => {

        window.clearInterval(
          timer
        );


        window.removeEventListener(
          "focus",
          handleFocus
        );


        document.removeEventListener(
          "visibilitychange",
          handleVisibility
        );
      };

    },
    [
      loadRecords,
    ]
  );


  /* =======================================================
     NEW COMPLETED SYNC EVENT
     ======================================================= */

  useEffect(
    () => {

      const handleRecordsUpdated =
        () => {

          console.log(
            "[RESYNQ My Records] Completed record received. Refreshing..."
          );

          loadRecords();
        };


      window.addEventListener(
        "resynq:records-updated",
        handleRecordsUpdated
      );


      return () => {

        window.removeEventListener(
          "resynq:records-updated",
          handleRecordsUpdated
        );
      };

    },
    [
      loadRecords,
    ]
  );


  /* =======================================================
     COUNTS
     ======================================================= */

  const counts =
    useMemo(
      () => {

        return records.reduce(
          (
            total,
            record
          ) => {

            const status =
              normalizeStatus(
                record.status
              );


            total.ALL +=
              1;


            if (
              Object.prototype.hasOwnProperty.call(
                total,
                status
              )
            ) {
              total[
                status
              ] += 1;
            }


            return total;
          },
          {
            ALL:
              0,

            DRAFT:
              0,

            RECOVERED:
              0,

            COMPLETED:
              0,
          }
        );

      },
      [
        records,
      ]
    );


  /* =======================================================
     SEARCH (ACROSS ALL RECORDS)

     Search is applied first. Status tabs are calculated
     from the search results, independently of active tab.
     ======================================================= */

  const searchMatchedRecords =
    useMemo(
      () => {

        const query =
          searchQuery
            .trim()
            .toLowerCase();

        if (!query) {
          return records;
        }

        return records.filter(
          (record) => {
            const haystack =
              [
                record.title,
                record.author,
                record.category,
                record.material_type,
                record.language,
                record.publisher,
                record.isbn,
                record.summary,
                record.lesson,
              ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return haystack.includes(query);
          }
        );
      },
      [records, searchQuery]
    );

  /* =======================================================
     SEARCH-AWARE COUNTS (TABS ONLY)

     Keep 'counts' unchanged for summary KPI cards.
     ======================================================= */

  const searchCounts =
    useMemo(
      () => {
        return searchMatchedRecords.reduce(
          (total, record) => {
            const status =
              normalizeStatus(record.status);

            total.ALL += 1;

            if (
              Object.prototype.hasOwnProperty.call(
                total,
                status
              )
            ) {
              total[status] += 1;
            }

            return total;
          },
          {
            ALL: 0,
            COMPLETED: 0,
            DRAFT: 0,
            RECOVERED: 0,
          }
        );
      },
      [searchMatchedRecords]
    );

  /* =======================================================
     FILTER / SORT THE MATCHING RECORDS
     ======================================================= */

  const visibleRecords =
    useMemo(
      () => {
        let result =
          searchMatchedRecords.filter(
            (record) =>
              filter === "ALL" ||
              normalizeStatus(record.status) === filter
          );

        result =
          [...result];


        if (
          sortOrder ===
          "OLDEST"
        ) {
          result.sort(
            (
              first,
              second
            ) =>
              new Date(
                getRecordDate(
                  first
                ) ||
                0
              ) -
              new Date(
                getRecordDate(
                  second
                ) ||
                0
              )
          );

        } else if (
          sortOrder ===
          "TITLE"
        ) {
          result.sort(
            (
              first,
              second
            ) =>
              String(
                first.title ||
                ""
              ).localeCompare(
                String(
                  second.title ||
                  ""
                )
              )
          );

        } else {
          result.sort(
            (
              first,
              second
            ) =>
              new Date(
                getRecordDate(
                  second
                ) ||
                0
              ) -
              new Date(
                getRecordDate(
                  first
                ) ||
                0
              )
          );
        }


        return result;

      },
      [
        filter,
        searchMatchedRecords,
        sortOrder,
      ]
    );


  /* =======================================================
     SELECTED RECORD
     ======================================================= */

  useEffect(
    () => {

      if (
        visibleRecords.length ===
        0
      ) {
        setSelectedRecordId(
          null
        );

        return;
      }


      const stillVisible =
        visibleRecords.some(
          (
            record
          ) =>
            record.backup_id ===
            selectedRecordId
        );


      if (
        !stillVisible
      ) {
        setSelectedRecordId(
          visibleRecords[0]
            .backup_id
        );
      }

    },
    [
      selectedRecordId,
      visibleRecords,
    ]
  );


  const selectedRecord =
    useMemo(
      () =>
        visibleRecords.find(
          (record) =>
            record.backup_id === selectedRecordId
        ) ||
        visibleRecords[0] ||
        null,
      [selectedRecordId, visibleRecords]
    );


  const latestRecord =
    useMemo(
      () => {

        if (
          !records.length
        ) {
          return null;
        }


        return [...records]
          .sort(
            (
              first,
              second
            ) =>
              new Date(
                getRecordDate(
                  second
                ) ||
                0
              ) -
              new Date(
                getRecordDate(
                  first
                ) ||
                0
              )
          )[0];

      },
      [
        records,
      ]
    );


  const tabs = [
    {
      id:
        "ALL",

      label:
        language === "BM"
          ? "Semua Rekod"
          : "All Records",

      count:
        searchCounts.ALL,
    },

    {
      id:
        "COMPLETED",

      label:
        language === "BM"
          ? "Selesai"
          : "Completed",

      count:
        searchCounts.COMPLETED,
    },

    {
      id:
        "DRAFT",

      label:
        language === "BM"
          ? "Draf"
          : "Drafts",

      count:
        searchCounts.DRAFT,
    },

    {
      id:
        "RECOVERED",

      label:
        language === "BM"
          ? "Dipulihkan"
          : "Recovered",

      count:
        searchCounts.RECOVERED,
    },
  ];


  const openAins =
    () => {

      window.open(
        "https://ains.moe.gov.my/web/new-record-book",
        "_blank",
        "noopener,noreferrer"
      );
    };


  /* =======================================================
     RENDER
     ======================================================= */

  return (
    <main className="resynq-dashboard records-page">

      <AppSidebar
        activePage="records"
      />


      <section
        ref={mainRef}
        className="dashboard-main records-main"
      >

        {/* =================================================
            TOPBAR
            ================================================= */}

        <header className="dashboard-topbar records-topbar">

          <div className="dashboard-search records-search">

            <img
              src={searchIcon}
              alt=""
              className="dashboard-search-icon"
            />


            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(
                event
              ) =>
                setSearchQuery(
                  event.target.value
                )
              }
              placeholder={
                language === "BM"
                  ? "Cari rekod, buku atau kata kunci..."
                  : "Search your records, books, or keywords..."
              }
            />


            <kbd>
              Ctrl K
            </kbd>

          </div>


          <div className="dashboard-topbar-actions">

            <LanguageSwitcher />


            <button
              type="button"
              className="records-bell-button"
              aria-label="Notifications"
            >

              <BellIcon />

              <span />

            </button>


            <span className="dashboard-topbar-divider" />


            <ResynqProfileMenu user={user} />

          </div>

        </header>


        {/* =================================================
            HERO
            ================================================= */}

        <section className="records-hero">

          <div className="records-hero-background" />

          <div className="records-hero-overlay" />


          <div className="records-hero-copy">

            <span className="records-hero-eyebrow">

              {
                language === "BM"
                  ? "PERPUSTAKAAN RESYNQ ANDA"
                  : "YOUR RESYNQ LIBRARY"
              }

            </span>


            <h1>

              {
                language === "BM"
                  ? (
                      <>
                        Rekod <strong>Saya</strong>
                      </>
                    )
                  : (
                      <>
                        My <strong>Records</strong>
                      </>
                    )
              }

            </h1>


            <p>

              {
                language === "BM"
                  ? "Lihat dan urus semua rekod bacaan yang dilindungi dalam satu ruang yang tersusun."
                  : "View and manage every protected reading record in one beautifully organized space."
              }

            </p>

          </div>


          <div className="records-hero-quote">

            <span>

              {
                language === "BM"
                  ? "ILMU"
                  : "KNOWLEDGE"
              }

            </span>

            <span>

              {
                language === "BM"
                  ? "SENTIASA KEMBALI"
                  : "ALWAYS RETURNS"
              }

            </span>

            <i />

          </div>

        </section>


        <div className="records-content">

          {/* =================================================
              STATS
              ================================================= */}

          <section className="records-stats">

            <article className="records-stat-card records-stat-gold">

              <span className="records-stat-icon">

                <img
                  src={recordsIcon}
                  alt=""
                />

              </span>


              <div className="records-stat-copy">

                <strong>
                  {counts.ALL}
                </strong>

                <b>

                  {
                    language === "BM"
                      ? "Jumlah Rekod"
                      : "Total Records"
                  }

                </b>

                <small>

                  {
                    language === "BM"
                      ? "Dilindungi dalam RESYNQ"
                      : "Protected in RESYNQ"
                  }

                </small>

              </div>

              <ArrowRight />

            </article>


            <article className="records-stat-card records-stat-green">

              <span className="records-stat-icon">

                <img
                  src={protectionIcon}
                  alt=""
                />

              </span>


              <div className="records-stat-copy">

                <strong>
                  {counts.COMPLETED}
                </strong>

                <b>

                  {
                    language === "BM"
                      ? "Selesai"
                      : "Completed"
                  }

                </b>

                <small>

                  {
                    language === "BM"
                      ? "Berjaya dihantar"
                      : "Successfully completed"
                  }

                </small>

              </div>

              <ArrowRight />

            </article>


            <article className="records-stat-card records-stat-blue">

              <span className="records-stat-icon">

                <img
                  src={backupIcon}
                  alt=""
                />

              </span>


              <div className="records-stat-copy">

                <strong>
                  {counts.DRAFT}
                </strong>

                <b>

                  {
                    language === "BM"
                      ? "Draf"
                      : "Drafts"
                  }

                </b>

                <small>

                  {
                    language === "BM"
                      ? "Rekod masih dalam kemajuan"
                      : "Records still in progress"
                  }

                </small>

              </div>

              <ArrowRight />

            </article>


            <article className="records-stat-card records-stat-purple">

              <span className="records-stat-icon">

                <img
                  src={recoveryIcon}
                  alt=""
                />

              </span>


              <div className="records-stat-copy records-last-copy">

                <b>

                  {
                    language === "BM"
                      ? "Kemaskini Terakhir"
                      : "Last Updated"
                  }

                </b>

                <strong>

                  {
                    latestRecord
                      ? formatDate(
                          getRecordDate(
                            latestRecord
                          )
                        )
                      : "—"
                  }

                </strong>

                <small>

                  {
                    latestRecord
                      ? formatTime(
                          getRecordDate(
                            latestRecord
                          )
                        )
                      : ""
                  }

                </small>

              </div>

              <ArrowRight />

            </article>

          </section>


          {/* =================================================
              WORKSPACE
              ================================================= */}

          <section className="records-workspace">

            {/* LEFT */}

            <div className="records-list-card">

              <header className="records-list-header">

                <div className="records-filter-tabs">

                  {
                    tabs.map(
                      (
                        tab
                      ) => (

                        <button
                          type="button"
                          key={tab.id}
                          className={
                            filter ===
                            tab.id
                              ? "is-active"
                              : ""
                          }
                          onClick={() =>
                            setFilter(
                              tab.id
                            )
                          }
                        >

                          {tab.label}

                          <span>
                            {tab.count}
                          </span>

                        </button>

                      )
                    )
                  }

                </div>


                <button
                  type="button"
                  className="records-refresh-button"
                  onClick={loadRecords}
                >

                  <RefreshIcon />

                  {
                    language === "BM"
                      ? "Segar Semula"
                      : "Refresh"
                  }

                </button>

              </header>


              <div className="records-list-controls">

                <span>

                  {
                    language === "BM"
                      ? `Menunjukkan ${visibleRecords.length} rekod`
                      : `Showing ${visibleRecords.length} records`
                  }

                </span>


                <div className="records-sort-wrap">

                  <small>

                    {
                      language === "BM"
                        ? "Susun:"
                        : "Sort by:"
                    }

                  </small>


                  <RecordsSortPicker
                    value={sortOrder}
                    onChange={setSortOrder}
                    language={language}
                  />

                </div>

              </div>


              <div className="records-table-head">

                <span>
                  TITLE
                </span>

                <span>
                  CATEGORY
                </span>

                <span>
                  DATE SAVED
                </span>

                <span>
                  STATUS
                </span>

                <span />

              </div>


              <div className="records-list-body">

                {
                  loading ? (

                    <div className="records-empty-state">

                      <span className="records-loading-ring" />

                      <strong>

                        {
                          language === "BM"
                            ? "Memuatkan rekod..."
                            : "Loading your records..."
                        }

                      </strong>

                    </div>

                  ) : error ? (

                    <div className="records-empty-state is-error">

                      <DocumentIcon />

                      <strong>
                        {error}
                      </strong>

                    </div>

                  ) : visibleRecords.length ===
                    0 ? (

                    <div className="records-empty-state">

                      <DocumentIcon />

                      <strong>

                        {
                          language === "BM"
                            ? "Tiada rekod ditemui"
                            : "No records found"
                        }

                      </strong>

                      <p>

                        {
                          language === "BM"
                            ? "Cuba ubah carian atau penapis rekod."
                            : "Try adjusting your search or record filter."
                        }

                      </p>

                    </div>

                  ) : (

                    visibleRecords.map(
                      (
                        record
                      ) => {

                        const active =
                          record.backup_id ===
                          selectedRecordId;

                        return (
                          <button
                            type="button"
                            key={record.backup_id}
                            className={[
                              "records-row",

                              active
                                ? "is-selected"
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            onClick={() =>
                              setSelectedRecordId(
                                record.backup_id
                              )
                            }
                          >

                            <span className="records-row-title">

                              <BookCover
                                record={record}
                              />


                              <span className="records-title-copy">

                                <strong>

                                  {
                                    record.title ||
                                    (
                                      language === "BM"
                                        ? "Tanpa Tajuk"
                                        : "Untitled"
                                    )
                                  }

                                </strong>


                                <small>

                                  {
                                    record.author ||
                                    (
                                      language === "BM"
                                        ? "Pengarang tidak diberikan"
                                        : "Author not provided"
                                    )
                                  }

                                </small>

                              </span>

                            </span>


                            <span className="records-category-badge">

                              {
                                record.category ||
                                "—"
                              }

                            </span>


                            <span className="records-date-cell">

                              <strong>

                                {
                                  formatDate(
                                    getRecordDate(
                                      record
                                    )
                                  )
                                }

                              </strong>


                              <small>

                                {
                                  formatTime(
                                    getRecordDate(
                                      record
                                    )
                                  )
                                }

                              </small>

                            </span>


                            <span
                              className={[
                                "records-status-badge",

                                getStatusClass(
                                  record.status
                                ),
                              ].join(" ")}
                            >

                              <i />

                              {
                                getStatusLabel(
                                  record.status,
                                  language
                                )
                              }

                            </span>


                            <span className="records-more-button">
                              <MoreIcon />
                            </span>

                          </button>
                        );
                      }
                    )

                  )
                }

              </div>

            </div>


            {/* RIGHT DETAIL PANEL */}

            <aside className="records-detail-card">

              {
                selectedRecord ? (

                  <>

                    <header className="records-detail-header">

                      <BookCover
                        record={selectedRecord}
                        large
                      />


                      <div className="records-detail-heading">

                        <span className="records-detail-eyebrow">

                          {
                            language === "BM"
                              ? "REKOD DIPILIH"
                              : "SELECTED RECORD"
                          }

                        </span>


                        <h2>

                          {
                            selectedRecord.title ||
                            (
                              language === "BM"
                                ? "Tanpa Tajuk"
                                : "Untitled"
                            )
                          }

                        </h2>


                        <p>

                          {
                            selectedRecord.author ||
                            (
                              language === "BM"
                                ? "Pengarang tidak diberikan"
                                : "Author not provided"
                            )
                          }

                        </p>


                        <div className="records-detail-tags">

                          {
                            selectedRecord.category && (

                              <span>
                                {selectedRecord.category}
                              </span>

                            )
                          }


                          {
                            selectedRecord.material_type && (

                              <span>
                                {selectedRecord.material_type}
                              </span>

                            )
                          }

                        </div>

                      </div>


                      <button
                        type="button"
                        className="records-detail-more"
                      >
                        <MoreIcon />
                      </button>

                    </header>


                    <div className="records-detail-status-row">

                      <span
                        className={[
                          "records-status-badge",

                          getStatusClass(
                            selectedRecord.status
                          ),
                        ].join(" ")}
                      >

                        <i />

                        {
                          getStatusLabel(
                            selectedRecord.status,
                            language
                          )
                        }

                      </span>


                      <small>

                        Backup ID #
                        {selectedRecord.backup_id}

                      </small>

                    </div>


                    <div className="records-detail-list">

                      <div>

                        <span>

                          {
                            language === "BM"
                              ? "Tarikh Disimpan"
                              : "Date Saved"
                          }

                        </span>


                        <strong>

                          {
                            formatDate(
                              getRecordDate(
                                selectedRecord
                              )
                            )
                          }

                          {
                            getRecordDate(
                              selectedRecord
                            )
                              ? ", "
                              : ""
                          }

                          {
                            formatTime(
                              getRecordDate(
                                selectedRecord
                              )
                            )
                          }

                        </strong>

                      </div>


                      <div>

                        <span>

                          {
                            language === "BM"
                              ? "Bahasa"
                              : "Language"
                          }

                        </span>


                        <strong>

                          {
                            selectedRecord.language ||
                            (
                              language === "BM"
                                ? "Tidak diberikan"
                                : "Not provided"
                            )
                          }

                        </strong>

                      </div>


                      <div>

                        <span>

                          {
                            language === "BM"
                              ? "Tahun Penerbitan"
                              : "Publication Year"
                          }

                        </span>


                        <strong>

                          {
                            selectedRecord.publication_year ||
                            (
                              language === "BM"
                                ? "Tidak diberikan"
                                : "Not provided"
                            )
                          }

                        </strong>

                      </div>


                      <div>

                        <span>

                          {
                            language === "BM"
                              ? "Bilangan Halaman"
                              : "Pages"
                          }

                        </span>


                        <strong>

                          {
                            selectedRecord.page_count ||
                            (
                              language === "BM"
                                ? "Tidak diberikan"
                                : "Not provided"
                            )
                          }

                        </strong>

                      </div>


                      <div>

                        <span>

                          {
                            language === "BM"
                              ? "Penerbit"
                              : "Publisher"
                          }

                        </span>


                        <strong>

                          {
                            selectedRecord.publisher ||
                            (
                              language === "BM"
                                ? "Tidak diberikan"
                                : "Not provided"
                            )
                          }

                        </strong>

                      </div>


                      <div>

                        <span>
                          ISBN
                        </span>


                        <strong>

                          {
                            selectedRecord.isbn ||
                            (
                              language === "BM"
                                ? "Tidak diperlukan"
                                : "Not required"
                            )
                          }

                        </strong>

                      </div>

                    </div>


                    {
                      selectedRecord.summary && (

                        <div className="records-detail-text">

                          <span>

                            {
                              language === "BM"
                                ? "Rumusan"
                                : "Summary"
                            }

                          </span>


                          <p>
                            {selectedRecord.summary}
                          </p>

                        </div>

                      )
                    }


                    {
                      selectedRecord.lesson && (

                        <div className="records-detail-text">

                          <span>

                            {
                              language === "BM"
                                ? "Pengajaran"
                                : "Lesson"
                            }

                          </span>


                          <p>
                            {selectedRecord.lesson}
                          </p>

                        </div>

                      )
                    }


                    <div className="records-detail-actions">

                      <button
                        type="button"
                        className="records-open-ains"
                        onClick={openAins}
                      >

                        <span>
                          Open AINS
                        </span>

                        <ArrowRight />

                      </button>


                      <button
                        type="button"
                        className="records-refresh-record"
                        onClick={loadRecords}
                      >

                        <RefreshIcon />

                        <span>

                          {
                            language === "BM"
                              ? "Segar Semula Rekod"
                              : "Refresh Record"
                          }

                        </span>

                      </button>

                    </div>

                  </>

                ) : (

                  <div className="records-detail-empty">

                    <DocumentIcon />

                    <strong>

                      {
                        language === "BM"
                          ? "Pilih satu rekod"
                          : "Select a record"
                      }

                    </strong>

                    <p>

                      {
                        language === "BM"
                          ? "Butiran penuh akan muncul di sini."
                          : "Full record details will appear here."
                      }

                    </p>

                  </div>

                )
              }

            </aside>

          </section>


          <p className="records-prototype-note">
            RESYNQ Prototype · Protected reading records for supported AINS workflows.
          </p>

        </div>

      </section>

    </main>
  );
}


export default MyRecords;