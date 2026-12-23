import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/smartBookAssistant.css";

// Dynamic Book Search v2: Uses RESYNQ Express /api/books/search; never calls third-party APIs
// from the browser. Keeps existing Backup.jsx props, classes and Apply behavior.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const FIELDS = [
  ["publicationYear", "Tahun", "Year"],
  ["publisher", "Penerbit", "Publisher"],
  ["pageCount", "Halaman", "Pages"],
  ["isbn", "ISBN", "ISBN"],
];
const clean = (value) => String(value ?? "").trim();
const present = (value) => clean(value) !== "";
const normalize = (value) => clean(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
function bookLanguageCode(value) {
  const lang = normalize(value);
  if (["ms", "may", "msa", "bm", "melayu", "malay", "bahasa melayu"].includes(lang)) return "ms";
  if (["en", "eng", "english", "inggeris"].includes(lang)) return "en";
  return "";
}
function languageNeedsVerification(item, lang) {
  return Boolean(item?.lang && lang && item.lang !== lang);
}
function getAuthToken() {
  return sessionStorage.getItem("resynqToken") || localStorage.getItem("resynqToken") ||
    localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}
export default function SmartBookAssistant({
  title = "", author = "", bookLanguage = "", currentFields = {}, onApply, language = "EN",
}) {
  const bm = clean(language).toUpperCase() === "BM";
  const lang = bookLanguageCode(bookLanguage);
  const [status, setStatus] = useState("idle");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [alternativesVisible, setAlternativesVisible] = useState(false);
  const [message, setMessage] = useState("");
  const controller = useRef(null);
  const previousQuery = useRef("");
  const query = `${normalize(title)}\u0000${normalize(author)}\u0000${lang}`;
  useEffect(() => {
    if (previousQuery.current === query) return;
    previousQuery.current = query;
    controller.current?.abort();
    setResults([]); setSelected(null); setStatus("idle"); setMessage("");
    setAlternativesVisible(false);
  }, [query]);
  useEffect(() => () => controller.current?.abort(), []);
  const busy = status === "searching";
  const canSearch = clean(title).length >= 3 && clean(author).length >= 2 && Boolean(lang);
  const fillable = useMemo(() => {
    if (!selected) return {};
    const fields = {};
    for (const [key] of FIELDS) {
      if (present(selected.fields?.[key]) && !present(currentFields?.[key])) fields[key] = selected.fields[key];
    }
    return fields;
  }, [selected, currentFields]);

  async function search() {
    if (!canSearch) return;
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 22_000);
    setStatus("searching"); setMessage(""); setResults([]); setSelected(null);
    setAlternativesVisible(false);
    try {
      const token = getAuthToken();
      if (!token) throw new Error("AUTH_REQUIRED");
      const params = new URLSearchParams({ title: clean(title), author: clean(author), language: lang });
      if (present(currentFields?.isbn)) params.set("isbn", clean(currentFields.isbn));
      const response = await fetch(`${API_BASE_URL}/api/books/search?${params}`, {
        signal: ctrl.signal, headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      if (response.status === 401) throw new Error("AUTH_REQUIRED");
      if (!response.ok) throw new Error(`HTTP_${response.status}`);
      const payload = await response.json();
      if (ctrl.signal.aborted) return;
      const items = (Array.isArray(payload.matches) ? payload.matches : []).map((item) => ({
        id: item.id, title: item.title, author: item.author, source: item.source,
        lang: item.language, editionWarning: "", verified: item.verified,
        fields: { publicationYear: item.publicationYear || "", publisher: item.publisher || "",
          pageCount: item.pageCount || "", isbn: item.isbn || "" },
      }));
      setResults(items); setSelected(items[0] || null);
      setStatus(items.length ? "matched" : "empty");
      if (items.length) {
        setMessage(bm ? "Padanan buku dijumpai. Semak edisi sebelum gunakan maklumat." :
          "Matching book found. Review your edition before applying details.");
      } else {
        const busySources = Object.values(payload.sourceStatus || {}).includes("rate_limited");
        setMessage(bm ? (busySources ?
          "Belum jumpa padanan. Sebuah katalog sedang menghadkan carian; cuba lagi kemudian atau isi manual." :
          "Tiada padanan yang boleh dipercayai. Semak tajuk penuh atau isi manual.") :
          (busySources ? "No verified match. A catalogue is rate-limited; retry later or enter details manually." :
            "No reliable match found. Check the full title or enter details manually."));
      }
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setStatus("error");
      setMessage(err?.message === "AUTH_REQUIRED" ?
        (bm ? "Sesi tamat. Sila log masuk semula." : "Session unavailable. Please sign in again.") :
        (bm ? "Carian backend tidak tersedia. Isi manual masih boleh digunakan." :
          "Book search service unavailable. Manual entry still works."));
    } finally { clearTimeout(timer); }
  }
  function apply() {
    const total = Object.keys(fillable).length;
    if (!total) {
      setMessage(bm ? "Tiada medan kosong yang boleh diisi. Maklumat asal dikekalkan." :
        "No empty fields to fill. Your existing details remain unchanged.");
      return;
    }
    onApply?.(fillable);
    setStatus("applied");
    setMessage(bm ? `${total} medan diisi. Semak dahulu sebelum simpan.` :
      `${total} field(s) filled. Please check before saving.`);
  }
  return (
    <section className="resynq-smart-book" aria-label={bm ? "Auto-isi maklumat buku" : "Smart book lookup"}>
      <div className="smart-book-top">
        <span className="smart-book-symbol" aria-hidden="true">✦</span>
        <div className="smart-book-copy">
          <strong>{bm ? "Auto-Isi Maklumat Buku" : "Smart Book Auto-Fill"}</strong>
          <p>{bm ? "Masukkan tajuk penuh dan penulis. RESYNQ bantu cari butiran buku." :
            "Enter the full book title and author. RESYNQ helps find the details."}</p>
        </div>
        <button type="button" className="smart-book-search-button" onClick={search} disabled={!canSearch || busy}>
          {busy ? (bm ? "Mencari…" : "Searching…") : (bm ? "✦ Auto-Isi" : "✦ Auto-Fill")}
        </button>
      </div>
      <p className="smart-book-hint">{bm ?
        `RESYNQ mencari melalui backend dan katalog verified. Hanya tajuk buku dihantar kepada penyedia carian luar.` :
        `RESYNQ searches its backend and verified catalogue first. External providers receive the book title only, not your account details.`}</p>
      {!lang && <p className="smart-book-message">{bm ? "Pilih bahasa buku dalam borang terlebih dahulu." : "Select the book's language first."}</p>}
      {status === "searching" && <p className="smart-book-message" role="status">{bm ? "Sedang mencari tajuk yang tepat…" : "Finding an exact title match…"}</p>}
      {!!message && <p className="smart-book-message" role="status">{message}</p>}
      {!!selected && (status === "matched" || status === "applied") && (
        <div className="smart-book-match">
          <div className="smart-book-match-heading">
            <span className="smart-book-match-mark" aria-hidden="true">✓</span>
            <div>
              <strong>{bm ? "Cadangan maklumat buku" : "Suggested book details"}</strong>
              <small>{bm ? "Semak dengan naskhah sebenar sebelum guna" : "Verify against your own edition before applying"}</small>
            </div>
          </div>
          <div className="smart-book-match-title"><strong>{selected.title}</strong><span>{selected.author}</span></div>
          {languageNeedsVerification(selected, lang) && <p className="smart-book-message" role="status">
            {bm ? "Nota: Katalog menandakan bahasa buku ini secara berbeza. Tajuk dan penulis sepadan, tetapi sila semak bahasa serta edisi pada buku sebenar sebelum guna." :
              "Note: This catalogue lists a different language. The title and author match, but verify the actual book language and edition before using its details."}
          </p>}
          {selected.editionWarning && <p className="smart-book-message" role="note">{
            bm ? "Bilangan halaman tidak konsisten antara katalog. Sila semak bilangan halaman pada naskhah sebenar sebelum isi." :
              "Page counts conflict across catalogues. Please check the page count in your own copy; RESYNQ intentionally leaves this field blank."
          }</p>}
          <dl className="smart-book-facts">
            {FIELDS.map(([key, bmLabel, enLabel]) => (
              <div key={key}>
                <dt>{bm ? bmLabel : enLabel}</dt>
                <dd>{selected.fields?.[key] || (bm ? "Tiada data" : "Not available")}</dd>
                {present(currentFields?.[key]) && <small>{bm ? "Nilai asal dikekalkan" : "Your existing value is kept"}</small>}
              </div>
            ))}
          </dl>
          <div className="smart-book-bottom">
            <button type="button" className="smart-book-apply-button" onClick={apply} disabled={!Object.keys(fillable).length}>
              {bm ? "Gunakan Maklumat Ini" : "Use These Details"}
            </button>
            {results.length > 1 && <button type="button" className="smart-book-alternative-button"
              onClick={() => setAlternativesVisible((v) => !v)} aria-expanded={alternativesVisible}>
              {bm ? "Bukan edisi saya?" : "Not your edition?"}
            </button>}
          </div>
          {alternativesVisible && results.length > 1 && <div className="smart-book-alternatives">
            <p>{bm ? "Padanan lain yang berkaitan" : "Other relevant matches"}</p>
            {results.filter((x) => x.id !== selected.id).map((x) => (
              <button type="button" key={x.id} onClick={() => {
                setSelected(x); setStatus("matched"); setMessage(""); setAlternativesVisible(false);
              }}><strong>{x.title}</strong><span>{x.fields.publicationYear || ""}{x.fields.publisher ? ` · ${x.fields.publisher}` : ""}</span></button>
            ))}
          </div>}
          <p className="smart-book-disclosure">{bm ?
            `Sumber: ${selected.source}${selected.verified ? " (disahkan dalam katalog RESYNQ)" : " (cadangan katalog luar)"}. Semak edisi. Maklumat asal tidak ditimpa.` :
            `Source: ${selected.source}${selected.verified ? " (RESYNQ verified catalogue)" : " (external catalogue suggestion)"}. Review your edition. Existing values are never overwritten.`}</p>
        </div>
      )}
      {(status === "empty" || status === "error") && (
        <div className="smart-book-empty">
          <span aria-hidden="true">📖</span><div>
            <strong>{bm ? "Tak jumpa? Tak mengapa." : "Not found? No problem."}</strong>
            <p>{bm ? "Sila isi manual seperti biasa. Jangan pilih buku yang tidak sepadan." :
              "Continue manually as usual. Do not use details from a different book."}</p>
          </div>
        </div>
      )}
    </section>
  );
}
