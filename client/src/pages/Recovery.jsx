import ResynqProfileMenu from "../components/ResynqProfileMenu.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import AppSidebar from "../components/AppSidebar.jsx";
import LanguageSwitcher from "../components/LanguageSwitcher.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import searchIcon from "../assets/dashboard-icons/dashboard-search.png";
import recoveryIcon from "../assets/dashboard-icons/dashboard-recovery.png";

// Reuse the EXACT established My Records sidebar / cream-white topbar.
// This CSS is already present in your RESYNQ project.
import "../styles/dashboard.css";
import "../styles/myRecords.css";
import "../styles/recovery.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const PAGE_SIZE = 5;

function getAuthToken() {
  return (
    sessionStorage.getItem("resynqToken") ||
    localStorage.getItem("resynqToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    ""
  );
}

function parseJSON(value) {
  try {
    return value ? JSON.parse(value) : {};
  } catch {
    return {};
  }
}

function getCurrentUser() {
  const account = parseJSON(localStorage.getItem("resynqUser"));
  const registration = parseJSON(localStorage.getItem("resynqRegistration"));
  const schoolObject = typeof account.school === "object" ? account.school : {};
  const email =
    localStorage.getItem("resynqUserEmail") ||
    account.email ||
    registration.email ||
    "";

  return {
    fullName:
      localStorage.getItem("resynqUserName") ||
      localStorage.getItem("resynqFullName") ||
      account.full_name ||
      account.fullName ||
      registration.fullName ||
      (email ? email.split("@")[0] : "Student"),
    schoolName:
      localStorage.getItem("resynqSchoolName") ||
      localStorage.getItem("selectedSchoolName") ||
      account.school_name ||
      account.schoolName ||
      schoolObject?.name ||
      registration.schoolName ||
      "PPD Besut",
  };
}

function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : (parts[0] || "R").slice(0, 2).toUpperCase();
}

function normalizedStatus(value) {
  // Fail closed: a new / unknown backend status must never be treated as Draft.
  const status = String(value ?? "").trim().toUpperCase();
  return ["DRAFT", "BACKUP", "RECOVERED", "COMPLETED"].includes(status)
    ? status
    : "UNKNOWN";
}

function isAvailableForRecovery(record) {
  // Completed = already submitted to AINS. Recovered is history only.
  // Never offer either for a new transfer, even if the current filter is "All".
  return ["DRAFT", "BACKUP"].includes(normalizedStatus(record?.status));
}

function getSavedDate(record) {
  return record.updated_at || record.created_at || null;
}

function dateKey(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  // Local date in the student's browser, not a potentially shifted UTC day.
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDateTime(value, isBM) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(isBM ? "ms-MY" : "en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

function statusLabel(status, isBM) {
  if (status === "COMPLETED") return isBM ? "Disahkan AINS" : "AINS Confirmed";
  if (status === "RECOVERED") return isBM ? "Dipulihkan" : "Recovered";
  if (status === "BACKUP") return isBM ? "Sandaran" : "Backup";
  if (status === "DRAFT") return isBM ? "Draf" : "Draft";
  return isBM ? "Status tidak diketahui" : "Unknown status";
}

function Icon({ name, size = 20 }) {
  const common = {
    width: size, height: size, fill: "none", stroke: "currentColor",
    strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round",
    viewBox: "0 0 24 24", "aria-hidden": true,
  };
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    chevron: <path d="m6 9 6 6 6-6" />,
    refresh: <><path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M18.5 9A7 7 0 0 0 6 6.5L4 9"/><path d="M5.5 15A7 7 0 0 0 18 17.5L20 15"/></>,
    history: <><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></>,
    book: <><path d="M12 6c-2-2-5-2-9-1v14c4-1 7-1 9 1 2-2 5-2 9-1V5c-4-1-7-1-9 1Z"/><path d="M12 6v14"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
    school: <><path d="M2 10 12 3l10 7"/><path d="M5 10v11h14V10"/><path d="M9 21v-8h6v8"/></>,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
    copy: <><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    arrow: <><path d="M4 12h16"/><path d="m15 7 5 5-5 5"/></>,
    close: <><path d="M5 5l14 14M19 5 5 19"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></>,
    left: <path d="m15 18-6-6 6-6"/>,
    right: <path d="m9 18 6-6-6-6"/>,
  };
  return <svg {...common}>{paths[name] || paths.info}</svg>;
}

const valueText = (v) => v === null || v === undefined || v === "" ? "—" : String(v);

function makeRecoveryText(record) {
  // This is a user-readable preparation aid only. It does NOT submit to AINS.
  return [
    "RESYNQ READING RECORD — FOR USER REVIEW",
    `Backup ID: ${valueText(record.backup_id)}`,
    `Title: ${valueText(record.title)}`,
    `Author: ${valueText(record.author)}`,
    `Category: ${valueText(record.category)}`,
    `Material Type: ${valueText(record.material_type)}`,
    `Language: ${valueText(record.language)}`,
    `Publication Year: ${valueText(record.publication_year)}`,
    `ISBN: ${valueText(record.isbn)}`,
    `Pages: ${valueText(record.page_count)}`,
    `Publisher: ${valueText(record.publisher)}`,
    `Website: ${valueText(record.website_url)}`,
    `Summary: ${valueText(record.summary)}`,
    `Lesson: ${valueText(record.lesson)}`,
    "\nNOTE: This text is not proof of submission to AINS.",
  ].join("\n");
}

export default function Recovery() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isBM = String(language).toUpperCase() === "BM";
  const [user] = useState(getCurrentUser);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  // No preselected record. The user searches and chooses explicitly.
  const [selectedId, setSelectedId] = useState("");
  const [recordQuery, setRecordQuery] = useState("");
  const [recordMenuOpen, setRecordMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [tableView, setTableView] = useState("AVAILABLE");
  const [page, setPage] = useState(1);
  const [previewOpen, setPreviewOpen] = useState(false);
  // A recovered record can be previewed as history without becoming recoverable.
  const [previewRecord, setPreviewRecord] = useState(null);
  // The second action is a separate, user-initiated preparation workflow.
  // It NEVER marks a record recovered and NEVER submits to AINS.
  const [prepareOpen, setPrepareOpen] = useState(false);
  const [preparedRecord, setPreparedRecord] = useState(null);
  const [companionStatus, setCompanionStatus] = useState("idle");
  const [companionVersion, setCompanionVersion] = useState("");
  const [companionProbe, setCompanionProbe] = useState(0);
  const [copyFeedback, setCopyFeedback] = useState("");
  const [stageBusy, setStageBusy] = useState(false);
  const [stageFeedback, setStageFeedback] = useState("");
  const searchRef = useRef(null);
  const dateInputRef = useRef(null);
  const recordPickerRef = useRef(null);
  const recordInputRef = useRef(null);
  const abortRef = useRef(null);

  const loadRecords = useCallback(async (silent = false) => {
    const token = getAuthToken();
    if (!token) {
      setError(isBM ? "Sesi RESYNQ tidak tersedia. Sila log masuk semula." : "RESYNQ session unavailable. Please sign in again.");
      setRecords([]);
      setLoading(false);
      return;
    }
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      setError("");
      const response = await fetch(`${API_BASE_URL}/api/records`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to load saved records.");
      }
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to load records.");
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [isBM]);

  useEffect(() => {
    loadRecords();
    return () => abortRef.current?.abort();
  }, [loadRecords]);

  useEffect(() => {
    const listener = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setPreviewOpen(false);
        setPrepareOpen(false);
        setRecordMenuOpen(false);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // Shared search/date filters apply to both tabs, but we NEVER include COMPLETED.
  const filtered = useMemo(() => {
    const q = keyword.trim().toLocaleLowerCase();
    return records.filter((record) => {
      const status = normalizedStatus(record.status);
      if (!["DRAFT", "BACKUP", "RECOVERED"].includes(status)) return false;
      const matchesDate = !selectedDate || dateKey(getSavedDate(record)) === selectedDate;
      const matchesType = typeFilter === "ALL" ||
        (typeFilter === "DRAFT" && isAvailableForRecovery(record)) ||
        status === typeFilter;
      const searchable = [record.title, record.author, record.category, record.material_type, record.publisher, record.isbn]
        .map((value) => String(value ?? "")).join(" ").toLocaleLowerCase();
      return matchesDate && matchesType && (!q || searchable.includes(q));
    });
  }, [records, keyword, selectedDate, typeFilter]);

  const available = useMemo(() => filtered.filter(isAvailableForRecovery), [filtered]);
  const recovered = useMemo(() => filtered.filter((r) => normalizedStatus(r.status) === "RECOVERED"), [filtered]);
  const tableRecords = tableView === "RECOVERED" ? recovered : available;
  const maxPage = Math.max(1, Math.ceil(tableRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, maxPage);
  const visible = tableRecords.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [keyword, selectedDate, typeFilter, tableView]);
  useEffect(() => {
    if (selectedId && !available.some((r) => String(r.backup_id) === selectedId)) {
      setSelectedId("");
      setRecordQuery("");
    }
  }, [available, selectedId]);

  const selectedRecord = available.find((r) => String(r.backup_id) === selectedId) || null;

  // Recovery picker offers ONLY eligible Draft/Backup records.
  const recordSuggestions = useMemo(() => {
    const q = recordQuery.trim().toLocaleLowerCase();
    return available.filter((r) => {
      if (!q) return true;
      return [r.title, r.author, r.backup_id].join(" ").toLocaleLowerCase().includes(q);
    }).slice(0, 10);
  }, [available, recordQuery]);

  const chooseRecord = useCallback((record) => {
    if (!isAvailableForRecovery(record)) return;
    setSelectedId(String(record.backup_id));
    setRecordQuery(String(record.title || ""));
    setRecordMenuOpen(false);
    setHighlightedIndex(0);
  }, []);

  const handleRecordTyping = (e) => {
    setRecordQuery(e.target.value);
    setSelectedId("");
    setHighlightedIndex(0);
    setRecordMenuOpen(true);
  };

  const handleRecordKeys = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setRecordMenuOpen(true);
      setHighlightedIndex((n) => Math.min(n + 1, Math.max(0, recordSuggestions.length - 1)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setRecordMenuOpen(true);
      setHighlightedIndex((n) => Math.max(0, n - 1));
    } else if (event.key === "Enter" && recordMenuOpen && recordSuggestions.length) {
      event.preventDefault();
      chooseRecord(recordSuggestions[Math.min(highlightedIndex, recordSuggestions.length - 1)]);
    } else if (event.key === "Escape") {
      setRecordMenuOpen(false);
    }
  };

  useEffect(() => {
    const closeOnOutside = (event) => {
      if (!recordPickerRef.current?.contains(event.target)) setRecordMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, []);

  const openNativeCalendar = () => {
    const input = dateInputRef.current;
    if (!input) return;
    try {
      if (typeof input.showPicker === "function") input.showPicker();
      else input.focus();
    } catch {
      input.focus();
    }
  };

  // Preview ONLY reads what is already stored.
  const openPreview = (record = selectedRecord) => {
    if (!record) return;
    setPreviewRecord({ ...record });
    setPreviewOpen(true);
  };

  // Prepare freezes the selected record so filters cannot silently change what
  // the user is preparing. Do not transfer it to AINS without a verified bridge.
  const openPreparation = () => {
    if (!selectedRecord || !isAvailableForRecovery(selectedRecord)) return;
    setPreparedRecord({ ...selectedRecord });
    setCopyFeedback("");
    setStageFeedback("");
    setCompanionStatus("idle");
    setCompanionVersion("");
    setCompanionProbe((n) => n + 1);
    setPrepareOpen(true);
  };

  // This is the same PING/PONG handshake used by ExtensionSetup.jsx.
  // A response confirms bridge presence only, NOT AINS autofill capability.
  useEffect(() => {
    if (!prepareOpen) return undefined;
    let resolved = false;
    setCompanionStatus("checking");
    setCompanionVersion("");

    const handleMessage = (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;
      if (data.source !== "RESYNQ_COMPANION" || data.type !== "RESYNQ_COMPANION_PONG") return;
      if (resolved) return;
      resolved = true;
      setCompanionStatus("connected");
      setCompanionVersion(String(data.version || ""));
    };

    window.addEventListener("message", handleMessage);
    const timer = window.setTimeout(() => {
      if (!resolved) setCompanionStatus("not-detected");
    }, 2500);

    window.postMessage(
      { source: "RESYNQ_WEB_APP", type: "RESYNQ_COMPANION_PING" },
      window.location.origin
    );

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("message", handleMessage);
    };
  }, [prepareOpen, companionProbe]);

  const closePreparation = () => {
    setPrepareOpen(false);
    setPreparedRecord(null);
    setCopyFeedback("");
  };

  const preparedFields = useMemo(() => {
    if (!preparedRecord) return [];
    return [
      { key: "title", label: isBM ? "Tajuk" : "Title", value: preparedRecord.title },
      { key: "author", label: isBM ? "Pengarang" : "Author", value: preparedRecord.author },
      { key: "category", label: isBM ? "Kategori" : "Category", value: preparedRecord.category },
      { key: "material_type", label: isBM ? "Jenis Bahan" : "Material Type", value: preparedRecord.material_type },
      { key: "language", label: isBM ? "Bahasa" : "Language", value: preparedRecord.language },
      { key: "publication_year", label: isBM ? "Tahun Penerbitan" : "Publication Year", value: preparedRecord.publication_year },
      { key: "page_count", label: isBM ? "Bilangan Halaman" : "Page Count", value: preparedRecord.page_count },
      { key: "publisher", label: isBM ? "Penerbit" : "Publisher", value: preparedRecord.publisher },
      { key: "isbn", label: "ISBN", value: preparedRecord.isbn },
      { key: "website_url", label: isBM ? "Laman Web" : "Website", value: preparedRecord.website_url },
      { key: "summary", label: isBM ? "Rumusan" : "Summary", value: preparedRecord.summary },
      { key: "lesson", label: isBM ? "Pengajaran" : "Lesson", value: preparedRecord.lesson },
    ];
  }, [preparedRecord, isBM]);

  // The generated text can be reviewed or copied manually. The companion's
  // actual restore message and verified form selectors are NOT present yet.
  const copyPreparedText = async (value, label) => {
    if (!preparedRecord) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopyFeedback(isBM
        ? `${label} disalin ke papan klip. Tiada penghantaran ke AINS.`
        : `${label} copied to clipboard. Nothing was submitted to AINS.`);
    } catch {
      setCopyFeedback(isBM
        ? "Salinan gagal. Benarkan akses papan klip atau salin medan secara manual."
        : "Copy failed. Allow clipboard access or copy the field manually.");
    }
  };

  const copyAllPrepared = () => {
    if (!preparedRecord) return;
    copyPreparedText(makeRecoveryText(preparedRecord), isBM ? "Maklumat bacaan" : "Reading details");
  };

  // Stage only records that are STILL eligible on the backend at click time.
  // This second check prevents stale open tabs from restaging an AINS-confirmed book.
  // The Companion performs autofill only after the user reviews AINS and clicks Fill this step.
  const stageRecoveryToAins = async () => {
    if (!preparedRecord || stageBusy) return;
    if (!isAvailableForRecovery(preparedRecord)) {
      setStageFeedback(isBM
        ? "Rekod ini tidak lagi tersedia untuk pemulihan."
        : "This record is no longer available for recovery.");
      return;
    }
    if (companionStatus !== "connected") {
      setStageFeedback(isBM ? "Browser Companion belum disambungkan." : "Browser Companion is not connected.");
      return;
    }

    const stored = parseJSON(localStorage.getItem("resynqUser"));
    const email = String(localStorage.getItem("resynqUserEmail") || stored.email || "").trim().toLowerCase();
    const token = getAuthToken();
    if (!email || !token) {
      setStageFeedback(isBM ? "Sila log masuk semula untuk semakan identiti." : "Please sign in again to verify your identity.");
      return;
    }

    setStageBusy(true);
    setStageFeedback(isBM ? "Menyemak status rekod terkini..." : "Checking the latest record status...");
    let latestRecord;
    try {
      const response = await fetch(`${API_BASE_URL}/api/records`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false || !Array.isArray(data.records)) {
        throw new Error(data.message || "Unable to verify the record with RESYNQ.");
      }
      setRecords(data.records);
      latestRecord = data.records.find((item) => String(item.backup_id) === String(preparedRecord.backup_id));
      if (!latestRecord || !isAvailableForRecovery(latestRecord)) {
        setStageFeedback(isBM
          ? "Rekod sudah dihantar, dipulihkan atau tidak lagi layak. Tiada data dipindahkan."
          : "Record already submitted, recovered or no longer eligible. Nothing was staged.");
        setStageBusy(false);
        return;
      }
      // Do not silently send an edited/replaced record from an old modal snapshot.
      if (String(latestRecord.title || "").trim() !== String(preparedRecord.title || "").trim()) {
        setStageFeedback(isBM
          ? "Tajuk rekod telah berubah. Tutup dialog dan pilih semula rekod."
          : "Record title has changed. Close the dialog and select the record again.");
        setStageBusy(false);
        return;
      }
    } catch (err) {
      setStageFeedback(err.message || (isBM ? "Semakan status gagal." : "Status verification failed."));
      setStageBusy(false);
      return;
    }

    const requestId = `resynq-recovery-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const record = {
      backupId: latestRecord.backup_id,
      status: latestRecord.status,
      title: latestRecord.title,
      author: latestRecord.author,
      category: latestRecord.category,
      materialType: latestRecord.material_type,
      language: latestRecord.language,
      publicationYear: latestRecord.publication_year,
      isbn: latestRecord.isbn,
      pageCount: latestRecord.page_count,
      publisher: latestRecord.publisher,
      websiteUrl: latestRecord.website_url,
      summary: latestRecord.summary,
      lesson: latestRecord.lesson,
    };
    setStageFeedback(isBM ? "Menyediakan rekod pada Browser Companion..." : "Staging the record with Browser Companion...");
    let finished = false;
    let timer;
    const stop = (success, message) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
      setStageBusy(false);
      setStageFeedback(message || (success ? "Ready" : "Failed"));
    };
    const receive = (event) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const msg = event.data;
      if (msg?.source !== "RESYNQ_COMPANION" ||
          msg.type !== "RESYNQ_STAGE_RECOVERY_RESULT_V1" ||
          msg.requestId !== requestId) return;
      stop(Boolean(msg.success), msg.message);
    };
    window.addEventListener("message", receive);
    timer = window.setTimeout(() => stop(false,
      isBM ? "Tiada respons daripada bridge pemulihan. Semak extension RESYNQ." :
      "No response from recovery bridge. Check the RESYNQ extension."), 5000);
    window.postMessage({source: "RESYNQ_WEB_APP", type: "RESYNQ_STAGE_RECOVERY_V1", requestId, email, record}, window.location.origin);
  };


  return (
    <main className="resynq-dashboard records-page recovery-page">
      <AppSidebar activePage="recovery" />
      <section className="dashboard-main records-main recovery-main">
        <header className="dashboard-topbar records-topbar">
          <div className="dashboard-search records-search">
            <img src={searchIcon} className="dashboard-search-icon" alt="" />
            <input
              ref={searchRef} value={keyword} onChange={(e) => setKeyword(e.target.value)}
              type="search" aria-label={isBM ? "Cari rekod sandaran" : "Search backup records"}
              placeholder={isBM ? "Cari tajuk, pengarang atau kata kunci..." : "Search records, titles, or authors..."}
            />
            <kbd>Ctrl K</kbd>
          </div>
          <div className="dashboard-topbar-actions">
            <LanguageSwitcher />
            <span className="dashboard-topbar-divider" />
            <ResynqProfileMenu user={user} />
          </div>
        </header>

        <div className="recovery-content">
          <section className="recovery-hero" aria-labelledby="recovery-title">
            <div className="recovery-hero-copy">
              <div className="recovery-eyebrow">{isBM ? "PEMULIHAN" : "RECOVERY"}<span /></div>
              <h1 id="recovery-title">{isBM ? "Pulihkan" : "Recover Your"}<br />
                <em>{isBM ? "Rekod Bacaan Anda" : "Reading Records"}</em>
              </h1>
              <p>{isBM
                ? "Cari, semak dan sediakan rekod sandaran untuk diteruskan apabila AINS tersedia."
                : "Find, review, and prepare saved reading records when AINS becomes available."}</p>
            </div>
            <span className="recovery-hero-quote">{isBM ? "ILMU TERPELIHARA" : "KNOWLEDGE PRESERVED"}</span>
          </section>

          <div className="recovery-workspace">
            <section className="recovery-card recovery-form-card" aria-labelledby="recovery-form-title">
              <div className="recovery-card-heading">
                <span className="recovery-heading-icon"><img src={recoveryIcon} alt="" /></span>
                <div><h2 id="recovery-form-title">{isBM ? "Pulihkan Rekod" : "Recover Records"}</h2>
                  <p>{isBM ? "Pilih rekod sandaran dan semak butirannya." : "Select a protected backup and review its details."}</p></div>
              </div>

              <div className="recovery-form-grid">
                <label className="recovery-field recovery-full">
                  <span>{isBM ? "Sekolah Dipautkan" : "Linked School"}</span>
                  <div className="recovery-input-shell"><Icon name="school" />
                    <input value={user.schoolName} readOnly title={isBM ? "Mengikut akaun log masuk" : "From your signed-in account"}/>
                  </div>
                </label>
                <div className="recovery-field">
                  <label htmlFor="recovery-backup-date">{isBM ? "Tarikh Sandaran" : "Backup Date"}</label>
                  <div className="recovery-date-area">
                    <div className="recovery-input-shell recovery-date-shell">
                      <button type="button" className="recovery-calendar-trigger"
                        onClick={openNativeCalendar} aria-label={isBM ? "Buka kalendar" : "Open calendar"}>
                        <Icon name="calendar" size={20}/>
                      </button>
                      <input id="recovery-backup-date" ref={dateInputRef} type="date"
                        value={selectedDate} onChange={(event) => {
                          setSelectedDate(event.target.value);
                          setSelectedId("");
                          setRecordQuery("");
                          setRecordMenuOpen(false);
                        }} aria-label={isBM ? "Tapis mengikut tarikh sandaran" : "Filter by backup date"}/>
                    </div>
                    {selectedDate && <button type="button" className="recovery-clear-date" onClick={() => {
                      setSelectedDate(""); setSelectedId(""); setRecordQuery("");
                    }}>{isBM ? "Semua tarikh" : "All dates"} <Icon name="close" size={13}/></button>}
                  </div>
                </div>
                <div className="recovery-field">
                  <label htmlFor="recovery-record-status">{isBM ? "Status Rekod" : "Record Status"}</label>
                  <div className="recovery-input-shell"><Icon name="book" />
                    <select id="recovery-record-status" value={typeFilter} onChange={(e) => {
                      const next = e.target.value;
                      setTypeFilter(next);
                      setTableView(next === "RECOVERED" ? "RECOVERED" : "AVAILABLE");
                      setSelectedId(""); setRecordQuery(""); setRecordMenuOpen(false);
                    }}>
                      <option value="ALL">{isBM ? "Semua status pemulihan" : "Recovery statuses"}</option>
                      <option value="DRAFT">{isBM ? "Draf / sandaran" : "Draft / Backup"}</option>
                      <option value="RECOVERED">{isBM ? "Dipulihkan (sejarah)" : "Recovered (history)"}</option>
                    </select>
                  </div>
                </div>
                <div className="recovery-field recovery-full">
                  <label htmlFor="recovery-record-search">{isBM ? "Cari & Pilih Rekod Bacaan" : "Search & Select Reading Record"}<span className="recovery-required"> *</span></label>
                  <div className="recovery-picker" ref={recordPickerRef}>
                    <div className="recovery-input-shell recovery-record-shell">
                      <Icon name="book" />
                      <input id="recovery-record-search" type="text" ref={recordInputRef}
                        value={recordQuery} autoComplete="off" spellCheck={false}
                        placeholder={isBM ? "Taip tajuk atau nama pengarang..." : "Type a book title or author..."}
                        role="combobox" aria-autocomplete="list" aria-expanded={recordMenuOpen}
                        aria-controls="recovery-record-options"
                        aria-activedescendant={recordMenuOpen && recordSuggestions.length ? `recovery-option-${recordSuggestions[Math.min(highlightedIndex,recordSuggestions.length - 1)].backup_id}` : undefined}
                        onFocus={() => setRecordMenuOpen(true)}
                        onChange={handleRecordTyping} onKeyDown={handleRecordKeys}
                        disabled={loading || !available.length}/>
                      {recordQuery && <button type="button" className="recovery-record-clear" onClick={() => {
                        setRecordQuery(""); setSelectedId(""); setHighlightedIndex(0);
                        setRecordMenuOpen(true); recordInputRef.current?.focus();
                      }} aria-label={isBM ? "Kosongkan tajuk" : "Clear selected title"}><Icon name="close" size={15}/></button>}
                      <button type="button" className="recovery-record-toggle" disabled={loading || !available.length}
                        onClick={() => {setRecordMenuOpen((prev) => !prev); recordInputRef.current?.focus();}}
                        aria-label={isBM ? "Paparkan cadangan rekod" : "Show record suggestions"}><Icon name="chevron" size={17}/></button>
                    </div>
                    {recordMenuOpen && !loading && <div id="recovery-record-options" className="recovery-suggestions" role="listbox"
                      aria-label={isBM ? "Cadangan rekod bacaan" : "Reading record suggestions"}>
                      {recordSuggestions.length ? recordSuggestions.map((record, index) => (
                        <button key={record.backup_id} id={`recovery-option-${record.backup_id}`} type="button"
                          role="option" aria-selected={String(record.backup_id) === selectedId}
                          className={["recovery-suggestion", highlightedIndex === index ? "is-highlighted" : "", String(record.backup_id) === selectedId ? "is-chosen" : ""].join(" ")}
                          onMouseEnter={() => setHighlightedIndex(index)}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => chooseRecord(record)}>
                          <Icon name="book" size={17}/>
                          <span><strong>{record.title || (isBM ? "Tanpa tajuk" : "Untitled")}</strong>
                            <small>{record.author || (isBM ? "Tiada pengarang" : "No author")} · #{record.backup_id}</small></span>
                          {String(record.backup_id) === selectedId && <Icon name="check" size={16}/ >}
                        </button>
                      )) : <div className="recovery-no-suggestions">{isBM ? "Tiada tajuk atau pengarang yang sepadan." : "No matching titles or authors."}</div>}
                    </div>}
                  </div>
                  <small className="recovery-field-hint">{isBM
                    ? "Hanya Draf / Sandaran yang belum disahkan AINS boleh dipilih. Rekod Completed kekal di My Records."
                    : "Only unsubmitted Draft / Backup records are selectable. Completed records remain in My Records."}</small>
                </div>
              </div>

              {error && <div className="recovery-alert is-error" role="alert"><Icon name="info" />{error}</div>}
              {!error && <div className="recovery-alert"><Icon name="info" />
                <div><strong>{isBM ? "Nota Pemulihan" : "Recovery Note"}</strong>
                <p>{isBM
                  ? "Hanya rekod Draf / Sandaran boleh disediakan. Rekod Completed disembunyikan bagi mengelakkan pendua. Sediakan Pemulihan tidak membuat auto-submit."
                  : "Only Draft / Backup records can be prepared. Completed records are hidden to avoid duplicates. Prepare Recovery never auto-submits."}</p></div>
              </div>}

              <div className="recovery-selection-summary" aria-live="polite">
                {selectedRecord ? <><span>{isBM ? "Rekod Dipilih" : "Selected Record"}</span>
                  <strong>{selectedRecord.title || "Untitled"}</strong>
                  <small>#{selectedRecord.backup_id} · {statusLabel(normalizedStatus(selectedRecord.status), isBM)}</small></>
                  : <span>{loading ? (isBM ? "Memuatkan rekod..." : "Loading records...") : (isBM ? "Tiada rekod dipilih." : "No record selected.")}</span>}
              </div>
              <div className="recovery-actions">
                <button className="recovery-btn recovery-outline" type="button" onClick={() => openPreview()} disabled={!selectedRecord}>
                  <Icon name="eye" />{isBM ? "Pratonton Rekod" : "Preview Record"}
                </button>
                <button className="recovery-btn recovery-gold" type="button" onClick={openPreparation} disabled={!selectedRecord || !isAvailableForRecovery(selectedRecord)}>
                  <Icon name="history" />{isBM ? "Sediakan Pemulihan" : "Prepare Recovery"}<Icon name="arrow" />
                </button>
              </div>
            </section>

            <section className="recovery-card recovery-list-card" aria-labelledby="recovery-list-title">
              <div className="recovery-card-heading recovery-list-heading">
                <span className="recovery-heading-icon"><Icon name="book" size={27}/></span>
                <div><h2 id="recovery-list-title">{isBM ? "Rekod Pemulihan" : "Recovery Records"}</h2>
                  <p>{isBM ? "Hanya sandaran belum dihantar; lihat sejarah pemulihan berasingan." : "Only unsubmitted backups; recovery history is kept separately."}</p></div>
                <button className="recovery-refresh" type="button" onClick={() => loadRecords(true)} disabled={loading || refreshing}>
                  <Icon name="refresh" size={17}/>{refreshing ? (isBM ? "Memuat semula..." : "Refreshing...") : (isBM ? "Muat Semula" : "Refresh")}
                </button>
              </div>
              <p className="recovery-eligibility-caption">
                <Icon name="info" size={15}/>
                {isBM
                  ? "Rekod disahkan AINS tidak dipaparkan untuk mengelakkan penghantaran berganda."
                  : "AINS-confirmed records are hidden here to prevent duplicate submissions."}
              </p>
              <div className="recovery-table-tabs" role="group" aria-label={isBM ? "Paparan rekod" : "Record view"}>
                <button type="button" className={tableView === "AVAILABLE" ? "is-active" : ""} onClick={() => {setTableView("AVAILABLE"); setTypeFilter("ALL");}}>{isBM ? "Sandaran Tersedia" : "Available Backups"}<b>{available.length}</b></button>
                <button type="button" className={tableView === "RECOVERED" ? "is-active" : ""} onClick={() => {setTableView("RECOVERED"); setTypeFilter("ALL");}}>{isBM ? "Sejarah Dipulihkan" : "Recovered History"}<b>{recovered.length}</b></button>
              </div>
              <div className="recovery-table-scroll">
                <table className="recovery-table"><thead><tr>
                  <th>{isBM ? "NO." : "NO."}</th>
                  <th>{isBM ? "TAJUK" : "TITLE"}</th>
                  <th>{isBM ? "TARIKH SIMPAN" : "DATE SAVED"}</th>
                  <th>{isBM ? "STATUS" : "STATUS"}</th>
                  <th><span className="sr-only">{isBM ? "Pilih" : "Select"}</span></th>
                </tr></thead><tbody>
                  {visible.map((record, idx) => {
                    const status = normalizedStatus(record.status);
                    return <tr key={record.backup_id} className={selectedId === String(record.backup_id) ? "is-selected" : ""}>
                      <td>{(currentPage - 1) * PAGE_SIZE + idx + 1}</td>
                      <td><button className="recovery-record-link" type="button" onClick={() => {
                        if (isAvailableForRecovery(record)) chooseRecord(record);
                        else openPreview(record);
                      }}>{record.title || "Untitled"}</button><small>{record.author || "—"}</small></td>
                      <td>{formatDateTime(getSavedDate(record), isBM)}</td>
                      <td><span className={`recovery-status status-${status.toLowerCase()}`}><Icon name={status === "DRAFT" ? "info" : "check"} size={14}/>{statusLabel(status, isBM)}</span></td>
                      <td><button className="recovery-row-eye" type="button" onClick={() => {
                        if (isAvailableForRecovery(record)) chooseRecord(record);
                        openPreview(record);
                        setCopyFeedback("");
                      }} title={isBM ? "Lihat rekod" : "View record"}><Icon name="eye" size={17}/></button></td>
                    </tr>;
                  })}
                </tbody></table>
                {!loading && !visible.length && <div className="recovery-empty"><Icon name="book" size={28}/>
                  <strong>{isBM ? "Tiada rekod dijumpai" : "No records found"}</strong>
                  <p>{tableView === "RECOVERED"
                    ? (isBM ? "Tiada rekod berstatus RECOVERED dalam data RESYNQ." : "No record has RECOVERED status in RESYNQ yet.")
                    : (isBM ? "Tiada Draf / Sandaran yang boleh dipulihkan. Ubah tarikh atau carian jika perlu." : "No eligible Draft / Backup records. Try another date or search.")}</p></div>}
                {loading && <div className="recovery-empty">{isBM ? "Memuatkan rekod..." : "Loading your records..."}</div>}
              </div>
              <div className="recovery-table-footer"><span>
                {tableRecords.length ? `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, tableRecords.length)} / ${tableRecords.length}` : "0 / 0"} {isBM ? "rekod" : "records"}
              </span><div className="recovery-pagination">
                <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}><Icon name="left"/></button>
                <strong>{currentPage}</strong>
                <button type="button" onClick={() => setPage((p) => Math.min(maxPage, p + 1))} disabled={currentPage >= maxPage}><Icon name="right"/></button>
              </div></div>
            </section>
          </div>
          <div className="recovery-footer-note"><Icon name="info" size={16}/>{isBM
            ? "Fasa 2 (ujian): Autofill manual melalui Browser Companion, tanpa auto-submit atau perubahan status."
            : "Phase 2 (test): User-initiated Browser Companion autofill, with no auto-submission or status changes."}</div>
        </div>
      </section>

      {previewOpen && previewRecord && <div className="recovery-modal-overlay" role="presentation" onMouseDown={(event) => {if (event.target === event.currentTarget) setPreviewOpen(false);}}>
        <section className="recovery-modal" role="dialog" aria-modal="true" aria-labelledby="recovery-preview-heading">
          <header className="recovery-modal-heading"><div><span>{isBM ? "SEMAKAN REKOD" : "RECORD PREVIEW"}</span>
            <h2 id="recovery-preview-heading">{previewRecord.title || "Untitled"}</h2>
            <p>Backup #{previewRecord.backup_id} · {statusLabel(normalizedStatus(previewRecord.status), isBM)}</p></div>
            <button type="button" aria-label={isBM ? "Tutup" : "Close"} onClick={() => setPreviewOpen(false)}><Icon name="close"/></button>
          </header>
          <div className="recovery-modal-body">
            {[
              [isBM ? "Penulis" : "Author", previewRecord.author],
              [isBM ? "Kategori" : "Category", previewRecord.category],
              [isBM ? "Jenis Bahan" : "Material Type", previewRecord.material_type],
              [isBM ? "Bahasa" : "Language", previewRecord.language],
              [isBM ? "Tahun" : "Year", previewRecord.publication_year],
              ["ISBN", previewRecord.isbn],
              [isBM ? "Halaman" : "Pages", previewRecord.page_count],
              [isBM ? "Penerbit" : "Publisher", previewRecord.publisher],
              [isBM ? "Laman Web" : "Website", previewRecord.website_url],
            ].map(([label, value]) => <div className="recovery-preview-field" key={label}><span>{label}</span><strong>{valueText(value)}</strong></div>)}
            <div className="recovery-preview-long"><strong>{isBM ? "Rumusan" : "Summary"}</strong><p>{valueText(previewRecord.summary)}</p></div>
            <div className="recovery-preview-long"><strong>{isBM ? "Pengajaran" : "Lesson"}</strong><p>{valueText(previewRecord.lesson)}</p></div>
            <div className="recovery-alert"><Icon name="info"/><p>{isBM ? "Ini ialah pratonton rekod yang disimpan dalam RESYNQ. Tiada data dihantar ke AINS." : "This is a read-only view of the record stored in RESYNQ. Nothing has been sent to AINS."}</p></div>
          </div>
          <footer className="recovery-modal-actions">
            <p className="recovery-preview-readonly">
              <Icon name="info" size={16} />
              {isBM ? "Pratonton sahaja. Tiada data dipindahkan atau diubah." : "Read-only preview. No data was transferred or changed."}
            </p>
            <button type="button" className="recovery-btn recovery-outline" onClick={() => setPreviewOpen(false)}>
              {isBM ? "Tutup Pratonton" : "Close Preview"}
            </button>
          </footer>
        </section>
      </div>}

      {prepareOpen && preparedRecord && (
        <div className="recovery-modal-overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closePreparation();
        }}>
          <section className="recovery-modal recovery-prepare-modal" role="dialog" aria-modal="true" aria-labelledby="recovery-prepare-heading">
            <header className="recovery-modal-heading">
              <div>
                <span>{isBM ? "PERSEDIAAN PEMULIHAN" : "RECOVERY PREPARATION"}</span>
                <h2 id="recovery-prepare-heading">{isBM ? "Sediakan Rekod untuk AINS" : "Prepare Record for AINS"}</h2>
                <p>{preparedRecord.title} · #{preparedRecord.backup_id}</p>
              </div>
              <button type="button" aria-label={isBM ? "Tutup" : "Close"} onClick={closePreparation}><Icon name="close" /></button>
            </header>

            <div className="recovery-prepare-body recovery-preparation-content">
              <div className="recovery-prepare-status recovery-prepare-step">
                <div>
                  <span className="recovery-prepare-overline">{isBM ? "LANGKAH 1 · KESEDIAAN" : "STEP 1 · READINESS"}</span>
                  <strong>{isBM ? "Semak Browser Companion" : "Check Browser Companion"}</strong>
                  <p>{isBM
                    ? "Ini menyemak sambungan sahaja, bukan kebolehan autofill AINS."
                    : "This checks the connection only, not AINS autofill support."}</p>
                </div>
                <div className="recovery-prepare-status-right">
                  <span className={`recovery-companion-badge is-${companionStatus}`} aria-live="polite">
                    {companionStatus === "connected"
                      ? (isBM ? "Dikesan" : "Connected")
                      : companionStatus === "checking"
                        ? (isBM ? "Menyemak..." : "Checking...")
                        : (isBM ? "Tidak dikesan" : "Not detected")}
                  </span>
                  <button type="button" className="recovery-mini-button" onClick={() => setCompanionProbe((n) => n + 1)}>
                    <Icon name="refresh" size={15} /> {isBM ? "Semak semula" : "Recheck"}
                  </button>
                </div>
              </div>
              {companionVersion && companionStatus === "connected" && (
                <small className="recovery-companion-version">Browser Companion v{companionVersion}</small>
              )}

              <div className="recovery-prepare-note" role="note">
                <Icon name="info" size={18}/>
                <p>{isBM
                  ? "Mod ujian: Hantar rekod ke Companion, buka AINS dan klik Fill this step untuk isi medan kosong. Semak identiti DELimA, semua butiran dan submit sendiri."
                  : "Test mode: stage your record to Companion, open AINS and click Fill this step to fill empty fields. Verify your DELIMa identity, review every field and submit yourself."}</p>
              </div>

              <div className="recovery-prepare-section-title">
                <span className="recovery-prepare-overline">{isBM ? "LANGKAH 2 · SEDIAKAN DATA" : "STEP 2 · PREPARE DATA"}</span>
                <strong>{isBM ? "Butiran untuk disemak" : "Fields to review"}</strong>
              </div>
              <div className="recovery-prepared-field-list recovery-prepare-grid">
                {preparedFields.map((field) => {
                  const actualValue = field.value === null || field.value === undefined ? "" : String(field.value).trim();
                  return (
                    <div className="recovery-prepared-field" key={field.key}>
                      <div>
                        <span>{field.label}</span>
                        <strong>{actualValue || "—"}</strong>
                      </div>
                      <button type="button" className="recovery-copy-field" disabled={!actualValue}
                        onClick={() => copyPreparedText(actualValue, field.label)}
                        aria-label={`${isBM ? "Salin" : "Copy"} ${field.label}`}>
                        <Icon name="copy" size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="recovery-stage-row">
                <button type="button" className="recovery-btn recovery-gold"
                  onClick={stageRecoveryToAins} disabled={stageBusy || companionStatus !== "connected"}>
                  <Icon name="arrow" size={17}/>
                  {stageBusy ? (isBM ? "Menyediakan..." : "Preparing...") :
                    (isBM ? "Hantar ke AINS (Ujian)" : "Send to AINS (Test)")}
                </button>
                <p className="recovery-stage-feedback" role="status" aria-live="polite">{stageFeedback ||
                  (isBM ? "Memerlukan DELIMa yang sama pada RESYNQ dan AINS. Tiada auto-submit." :
                    "Requires identical DELIMa accounts on RESYNQ and AINS. No auto-submit.")}</p>
              </div>

              <div className="recovery-prepare-note is-next-step">
                <Icon name="check" size={18}/>
                <p>{isBM
                  ? "Semakan AINS: isi hanya medan kosong pada langkah yang sedang dipaparkan. Medan yang tidak sepadan perlu diisi secara manual. Autofill bukan bukti rekod telah dihantar."
                  : "On AINS, only empty fields on the current step are filled. Unmatched fields need manual entry. Autofill does not mean the record was submitted."}</p>
              </div>
            </div>

            <footer className="recovery-modal-actions recovery-prepare-actions">
              <span className="recovery-copy-feedback" role="status" aria-live="polite">{copyFeedback}</span>
              <button type="button" className="recovery-btn recovery-outline" onClick={closePreparation}>
                {isBM ? "Tutup" : "Close"}
              </button>
              <button type="button" className="recovery-btn recovery-gold" onClick={copyAllPrepared}>
                <Icon name="copy" size={17}/>{isBM ? "Salin Maklumat Bacaan" : "Copy Prepared Details"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}
