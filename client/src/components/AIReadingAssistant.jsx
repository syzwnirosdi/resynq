import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/aiReadingAssistant.css";

const METADATA = [
  ["publicationYear", "Tahun terbitan", "Publication Year"],
  ["publisher", "Penerbit", "Publisher"],
  ["pageCount", "Bilangan halaman", "Page Count"],
  ["isbn", "ISBN", "ISBN"],
];
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

function getToken() {
  return sessionStorage.getItem("resynqToken") || localStorage.getItem("resynqToken") ||
    localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}
function langCode(value) {
  const v = String(value ?? "").trim().toLowerCase();
  if (["bahasa melayu", "malay", "melayu", "ms", "bm", "msa"].includes(v)) return "ms";
  if (["english", "en", "inggeris", "eng"].includes(v)) return "en";
  return "";
}
function readableError(error, bm) {
  if (error?.name === "AbortError") return bm ? "Permintaan mengambil masa terlalu lama. Cuba sekali lagi." : "The request timed out. Please retry.";
  return error?.message || (bm ? "AI tidak dapat dihubungi." : "The AI service is unavailable.");
}
export default function AIReadingAssistant({
  title = "", author = "", bookLanguage = "", materialType = "", interfaceLanguage = "EN",
  currentSummary = "", currentLesson = "", currentFields = {}, onApply,
}) {
  const bm = String(interfaceLanguage).toUpperCase() === "BM";
  const lang = langCode(bookLanguage);
  const [method, setMethod] = useState("research");
  const [notes, setNotes] = useState("");
  const [summary, setSummary] = useState("");
  const [lesson, setLesson] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [sources, setSources] = useState([]);
  const [evidence, setEvidence] = useState("");
  const [metadata, setMetadata] = useState({});
  const [selectedMetadata, setSelectedMetadata] = useState([]);
  const [editionOptions, setEditionOptions] = useState([]);
  const [selectedEdition, setSelectedEdition] = useState("");
  const [researchReason, setResearchReason] = useState("");
  const controller = useRef(null);
  const identity = `${String(title).trim()}\u0000${String(author).trim()}\u0000${lang}\u0000${String(materialType).trim()}`;

  function clearTemporary({ keepSources = false } = {}) {
    setSummary(""); setLesson(""); setStatus("idle"); setMessage(""); setEvidence("");
    setMetadata({}); setSelectedMetadata([]);
    setEditionOptions([]); setSelectedEdition(""); setResearchReason("");
    if (!keepSources) setSources([]);
  }
  useEffect(() => {
    controller.current?.abort();
    clearTemporary();
    // Notes can remain while editing a book, but suggestions are book-specific.
  }, [identity]);
  useEffect(() => () => controller.current?.abort(), []);

  function switchMethod(next) {
    if (next === method) return;
    controller.current?.abort();
    setMethod(next);
    clearTemporary();
  }
  const hasBook = String(title).trim().length >= 2 && String(author).trim().length >= 2 && Boolean(lang);
  const hasNotes = notes.trim().length >= 40 && notes.trim().split(/\s+/).length >= 7;
  const canGenerate = hasBook && (method === "research" || hasNotes);
  const addSummary = Boolean(summary.trim()) && !String(currentSummary ?? "").trim();
  const addLesson = Boolean(lesson.trim()) && !String(currentLesson ?? "").trim();
  const fillableMetadata = METADATA.filter(([key]) =>
    Boolean(metadata[key]?.value) && !String(currentFields?.[key] ?? "").trim());
  const canApply = status === "ready" && (addSummary || addLesson ||
    fillableMetadata.some(([key]) => selectedMetadata.includes(key)));
  function chooseEdition(editionId) {
    setSelectedEdition(editionId);
    const option = editionOptions.find((entry) => entry.id === editionId);
    const fields = option?.fields && typeof option.fields === "object" ? option.fields : {};
    const valid = Object.fromEntries(METADATA.filter(([key]) =>
      typeof fields[key]?.value === "string" && /^https:\/\//.test(fields[key]?.sourceUrl || "")
    ).map(([key]) => [key, fields[key]]));
    setMetadata(valid);
    setSelectedMetadata(METADATA.filter(([key]) => valid[key]?.value && !String(currentFields?.[key] ?? "").trim()).map(([key]) => key));
  }
  const sourceCount = useMemo(() => sources.filter((x) => /^https:\/\//.test(x.url)).length, [sources]);

  async function generate() {
    if (!canGenerate || status === "loading") return;
    const token = getToken();
    if (!token) {
      setMessage(bm ? "Sila log masuk semula ke RESYNQ." : "Please sign in to RESYNQ again.");
      return;
    }
    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    setSummary(""); setLesson(""); setSources([]); setEvidence("");
    setMetadata({}); setSelectedMetadata([]);
    setEditionOptions([]); setSelectedEdition(""); setResearchReason("");
    setMessage(""); setStatus("loading");
    const timer = setTimeout(() => active.abort(), method === "research" ? 100_000 : 35_000);
    try {
      const path = method === "research" ? "/api/ai/book-research" : "/api/ai/reading-assist";
      const body = { title: String(title).trim(), author: String(author).trim(), language: lang,
        materialType: String(materialType || "").trim() };
      if (method === "notes") body.notes = notes.trim();
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST", signal: active.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (active.signal.aborted) return;
      if (!response.ok) {
        if (response.status === 401) throw new Error(bm ? "Sesi tamat. Sila log masuk semula." : "Session expired. Sign in again.");
        throw new Error(payload.message || (bm ? "Permintaan AI gagal." : "AI request failed."));
      }
      if (method === "research") {
        const research = payload.research || {};
        setSources(Array.isArray(research.sources) ? research.sources.filter((x) => x?.url && x?.title).slice(0, 4) : []);
        setResearchReason(String(research.reason || "").slice(0, 320));
        const options = Array.isArray(research.editionOptions) ?
          research.editionOptions.filter((entry) => entry?.id && entry?.sourceUrl && entry?.fields).slice(0, 6) : [];
        setEditionOptions(options);
        const choice = options.length === 1 && options[0].formatMatch === true ? options[0] : null;
        setSelectedEdition(choice?.id || "");
        const suggested = choice?.fields || (options.length === 0 ? research.metadata : {});
        const valid = Object.fromEntries(METADATA.filter(([key]) =>
          typeof suggested?.[key]?.value === "string" && /^https:\/\//.test(suggested[key]?.sourceUrl || "")
        ).map(([key]) => [key, suggested[key]]));
        setMetadata(valid);
        setSelectedMetadata(METADATA.filter(([key]) => valid[key]?.value && !String(currentFields?.[key] ?? "").trim()).map(([key]) => key));
        const contentReady = Boolean(research.found && research.summary?.trim() && research.lesson?.trim());
        const metadataReady = Object.keys(valid).length > 0 || options.length > 0;
        if (!contentReady && !metadataReady) {
          setStatus("not_found");
          setMessage(bm
            ? "Maklumat buku yang boleh disahkan belum mencukupi untuk rumusan. Pilih ‘Guna Nota Saya’ jika mahu jana daripada nota bacaan."
            : "Not enough reliable book content was found. Choose ‘Use My Notes’ if you want suggestions based on your reading notes.");
          return;
        }
        setSummary(contentReady ? String(research.summary).slice(0, 1000) : "");
        setLesson(contentReady ? String(research.lesson).slice(0, 1000) : "");
        setEvidence(research.evidenceLevel || "synopsis_only");
        setStatus("ready");
        setMessage(contentReady
          ? (bm ? "Cadangan berdasarkan sumber ditemui. Semak butiran dan klik Guna Cadangan." :
            "Source-linked suggestions are ready. Review the details, then click Apply Suggestions.")
          : (bm ? "Metadata buku ditemui, tetapi maklumat cerita tidak mencukupi. Boleh guna butiran buku dan pilih Nota Saya untuk rumusan." :
            "Book details found, but not enough content for a summary. You may apply metadata and use My Notes for the summary."));
      } else {
        const suggestion = payload.suggestions || {};
        if (suggestion.needsMoreNotes || (!suggestion.summary && !suggestion.lesson)) {
          setStatus("not_found");
          setMessage(bm ? "Nota belum cukup jelas. Tambah maklumat tentang apa yang dibaca." :
            "Please add more details from your reading before generating suggestions.");
          return;
        }
        setSummary(String(suggestion.summary || "").slice(0, 1000));
        setLesson(String(suggestion.lesson || "").slice(0, 1000));
        setEvidence("notes");
        setStatus("ready");
        setMessage(bm ? "Cadangan berdasarkan nota anda sedia untuk disemak." : "Suggestions based on your notes are ready for review.");
      }
    } catch (error) {
      if (active.signal.aborted) {
        // Explicitly show a timeout message for the current request.
        if (controller.current === active) {
          setStatus("idle");
          setMessage(bm ? "Carian mengambil masa terlalu lama. Sila cuba lagi." : "The search took too long. Please retry.");
        }
        return;
      }
      setStatus("idle"); setMessage(readableError(error, bm));
    } finally {
      clearTimeout(timer);
      if (controller.current === active) controller.current = null;
    }
  }

  function apply() {
    if (!canApply || typeof onApply !== "function") {
      setMessage(bm ? "Tiada medan kosong dengan cadangan dipilih. Maklumat sedia ada kekal." :
        "No selected suggestions for empty fields. Existing writing was kept.");
      return;
    }
    const fields = {};
    if (addSummary) fields.summary = summary.trim();
    if (addLesson) fields.lesson = lesson.trim();
    if (method === "research") {
      for (const [key] of fillableMetadata) {
        if (selectedMetadata.includes(key)) fields[key] = metadata[key].value;
      }
    }
    try {
      onApply(fields);
      // Clear suggestions after successful Apply; leave research citations visible.
      const appliedCount = Object.keys(fields).length;
      setSummary(""); setLesson(""); setMetadata({}); setSelectedMetadata([]);
      setEditionOptions([]); setSelectedEdition(""); setStatus("applied");
      setMessage(bm ? `✓ ${appliedCount} medan diisi. Cadangan AI dikosongkan; rekod belum disimpan.` :
        `✓ ${appliedCount} field(s) filled. Temporary suggestions cleared; record not yet saved.`);
    } catch (error) {
      console.error("RESYNQ AI Apply failed:", error);
      setMessage(bm ? "Tidak dapat memindahkan cadangan." : "Could not apply suggestions.");
    }
  }

  return (
    <section className="resynq-ai-reading" aria-label={bm ? "Pembantu AI Bacaan" : "AI Reading Assistant"}>
      <div className="resynq-ai-reading-head">
        <span className="resynq-ai-reading-emblem" aria-hidden="true">✦</span>
        <div className="resynq-ai-reading-heading">
          <h3>{bm ? "Pembantu AI Rumusan & Pengajaran" : "AI Summary & Lesson Assistant"}</h3>
          <p>{bm ? "Cari maklumat buku secara online atau gunakan nota sendiri. Semua cadangan boleh disemak dan diedit." :
            "Research your book online or use your own notes. Review and edit every suggestion."}</p>
        </div>
      </div>

      <div className="resynq-ai-mode-switch" role="group" aria-label={bm ? "Kaedah AI" : "AI method"}>
        <button type="button" className={method === "research" ? "active" : ""}
          aria-pressed={method === "research"} onClick={() => switchMethod("research")}>{bm ? "⌕ Cari Buku" : "⌕ Research Book"}</button>
        <button type="button" className={method === "notes" ? "active" : ""}
          aria-pressed={method === "notes"} onClick={() => switchMethod("notes")}>{bm ? "✎ Guna Nota Saya" : "✎ Use My Notes"}</button>
      </div>

      {method === "research" ? (
        <div className="resynq-ai-research-info">
          <strong>{bm ? "Tiada nota tambahan diperlukan" : "No extra notes required"}</strong>
          <p>{bm ? "AI akan cari kandungan buku berdasarkan Tajuk, Pengarang dan Bahasa yang anda isi di atas. Sumber ditemui akan dipaparkan." :
            "AI searches public descriptions using the Title, Author and Language entered above. Matching sources are displayed below."}</p>
          <p className="resynq-ai-reading-smallprint">{bm ? "Rumusan ini berasaskan maklumat awam yang tersedia, bukan jaminan ringkasan buku penuh." :
            "Research suggestions use publicly available descriptions, not necessarily the full book."}</p>
        </div>
      ) : (
        <>
          <label className="resynq-ai-reading-label" htmlFor="resynq-ai-student-notes">
            {bm ? "Nota bacaan anda" : "Your Reading Notes"} <span>*</span>
          </label>
          <textarea id="resynq-ai-student-notes" className="resynq-ai-reading-notes"
            rows={4} maxLength={3000} value={notes}
            onChange={(event) => { controller.current?.abort(); setNotes(event.target.value); clearTemporary(); }}
            placeholder={bm ? "Contoh: Buku ini mengisahkan... Saya belajar..." : "Example: This book describes... I learned..."} />
          <small className="resynq-ai-reading-note-count">{notes.length}/3000 · {bm ? "Minima 40 aksara dan 7 perkataan" : "At least 40 characters and 7 words"}</small>
        </>
      )}

      {!hasBook && <p className="resynq-ai-reading-message" role="status">{bm ?
        "Isi Tajuk, Pengarang dan Bahasa buku dahulu di borang Backup." : "Enter the book Title, Author and Language in the Backup form first."}</p>}
      <div className="resynq-ai-reading-toolbar">
        <small>{method === "research" ? (bm ? "Carian internet mungkin menggunakan API credits" : "Web research uses API credits") :
          (bm ? "Gunakan nota anda sendiri" : "Based on your own notes")}</small>
        <button type="button" className="resynq-ai-reading-generate" disabled={!canGenerate || status === "loading"} onClick={generate}>
          {status === "loading" ? (bm ? "Sedang memproses…" : "Working…") :
            method === "research" ? (bm ? "✦ Cari & Jana Cadangan" : "✦ Research & Generate") :
              (bm ? "✦ Jana daripada Nota" : "✦ Generate from Notes")}
        </button>
      </div>
      <p className="resynq-ai-reading-smallprint">{bm ?
        "Permintaan berlaku apabila anda klik butang. Carian buku menghantar tajuk, penulis dan bahasa kepada perkhidmatan AI; nota hanya dihantar dalam mod Nota Saya." :
        "Requests are made only after you click. Research sends title, author and language to the AI service; notes are sent only in My Notes mode."}</p>
      {message && <p className="resynq-ai-reading-message" role="status">{message}</p>}
      {status === "not_found" && method === "research" && (
        <button type="button" className="resynq-ai-reading-fallback" onClick={() => switchMethod("notes")}>
          {bm ? "Guna Nota Saya sebagai alternatif" : "Use My Notes instead"}
        </button>
      )}
      {status === "ready" && (
        <div className="resynq-ai-reading-suggestions">
          {method === "research" && (
            <p className="resynq-ai-reading-evidence">{evidence === "synopsis_only"
              ? (bm ? "Berdasarkan sinopsis atau penerangan awam, bukan keseluruhan buku." : "Based on public synopsis/descriptions, not the entire book.")
              : (bm ? "Berdasarkan sumber awam yang dikutip." : "Grounded in the cited public sources.")}</p>
          )}
          {method === "research" && editionOptions.length > 0 && (
            <div className="resynq-ai-edition-choice">
              <label htmlFor="resynq-ai-edition-choice">
                {bm ? "Pilih edisi / sumber buku" : "Choose book edition / source"}
              </label>
              <select id="resynq-ai-edition-choice" value={selectedEdition}
                onChange={(event) => chooseEdition(event.target.value)}>
                <option value="">{bm ? "Pilih edisi yang sepadan dengan buku anda" :
                  "Select the edition matching your actual book"}</option>
                {editionOptions.map((edition) => (
                  <option value={edition.id} key={edition.id}>
                    {edition.label} · {edition.format} · {edition.sourceTitle}
                    {edition.formatMatch === false ? " (format may differ)" : ""}
                  </option>
                ))}
              </select>
              {selectedEdition && editionOptions.find((opt) => opt.id === selectedEdition)?.formatMatch === false && (
                <p className="resynq-ai-edition-alert">{bm
                  ? "Format sumber berbeza daripada jenis bahan yang dipilih. Semak naskhah sebenar sebelum Apply."
                  : "Source format differs from your selected material type. Check your actual edition before applying."}</p>
              )}
              <small>{bm ? "Maklumat daripada sumber berbeza tidak akan digabungkan. Nombor halaman mungkin tidak sama antara cetakan."
                : "Different catalogue sources are never merged. Page counts may differ between editions or listings."}</small>
            </div>
          )}
          {method === "research" && editionOptions.length === 0 && Object.keys(metadata).length === 0 && researchReason && (
            <p className="resynq-ai-reading-evidence">{bm ? "Nota metadata: " : "Metadata note: "}{researchReason}</p>
          )}
          {method === "research" && Object.keys(metadata).length > 0 && (
            <div className="resynq-ai-book-details">
              <strong>{bm ? "Butiran buku dicadangkan" : "Suggested Book Details"}</strong>
              <p className="resynq-ai-reading-smallprint">{bm
                ? "Hanya maklumat yang mempunyai rujukan dipaparkan. Semak edisi buku sebenar, terutama halaman dan ISBN. Nyahpilih mana-mana medan yang tidak sesuai."
                : "Only source-linked values are shown. Check your actual edition, especially pages and ISBN. Uncheck any field you do not want to apply."}</p>
              <div className="resynq-ai-book-details-grid">
                {METADATA.filter(([key]) => metadata[key]?.value).map(([key, labelBM, labelEN]) => {
                  const occupied = Boolean(String(currentFields?.[key] ?? "").trim());
                  return (
                    <label className="resynq-ai-book-detail" key={key}>
                      <input type="checkbox" disabled={occupied}
                        checked={!occupied && selectedMetadata.includes(key)}
                        onChange={(e) => setSelectedMetadata((previous) => e.target.checked
                          ? [...previous, key] : previous.filter((item) => item !== key))} />
                      <span>
                        <strong>{bm ? labelBM : labelEN}</strong>
                        <span className="resynq-ai-detail-value">{metadata[key].value}</span>
                        <small>{occupied
                          ? (bm ? "Sudah diisi dalam borang; tidak akan ditimpa." : "Already filled in the form; will not overwrite.")
                          : (bm ? "Cadangan berdasarkan rujukan; semak sebelum guna." : "Source-linked suggestion; verify before applying.")}</small>
                        <a href={metadata[key].sourceUrl} rel="noopener noreferrer" target="_blank">{bm ? "Lihat sumber" : "View source"}</a>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          {(summary || lesson) && <div className="resynq-ai-reading-grid">
            <label>
              <span>{bm ? "Cadangan Rumusan" : "Suggested Summary"}</span>
              <textarea rows={5} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} />
              <small>{summary.length}/1000</small>
            </label>
            <label>
              <span>{bm ? "Cadangan Pengajaran" : "Suggested Lesson"}</span>
              <textarea rows={5} maxLength={1000} value={lesson} onChange={(e) => setLesson(e.target.value)} />
              <small>{lesson.length}/1000</small>
            </label>
          </div>}
          <div className="resynq-ai-reading-actions">
            <p>{bm ? "Hanya ruangan kosong diisi. Semak kesesuaian dengan buku yang dibaca." :
              "Only empty form fields will be filled. Check all suggested details against your own edition."}</p>
            <button type="button" className="resynq-ai-reading-apply" onClick={apply} disabled={!canApply}>
              {bm ? "Guna Cadangan" : "Apply Suggestions"}
            </button>
          </div>
        </div>
      )}
      {method === "research" && sourceCount > 0 && (
        <div className="resynq-ai-reading-sources">
          <strong>{bm ? "Sumber carian" : "Research Sources"}</strong>
          <ul>
            {sources.filter((source) => /^https:\/\//.test(source.url)).map((source, i) => (
              <li key={`${source.url}-${i}`}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title || source.url}</a>
              </li>
            ))}
          </ul>
          <small>{bm ? "Semak pautan ini sebelum menggunakan rumusan. Sumber boleh kekal kelihatan selepas Apply." :
            "Check these sources before applying. Sources remain visible after Apply."}</small>
        </div>
      )}
    </section>
  );
}
