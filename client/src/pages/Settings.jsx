/**
 * RESYNQ Settings | Student portal
 * Additive new page: does not modify your existing records, Recovery, or Companion.
 * Profile fields come from authenticated GET /api/settings/profile when available.
 * Name/phone edits require optional authenticated backend route (see README).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppSidebar from "../components/AppSidebar.jsx";
import LanguageSwitcher from "../components/LanguageSwitcher.jsx";
import ResynqProfileMenu from "../components/ResynqProfileMenu.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import searchIcon from "../assets/dashboard-icons/dashboard-search.png";
import "../styles/dashboard.css";
import "../styles/myRecords.css";
import "../styles/settings.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const PREFS_KEY = "resynqSettingsPrefsV1";

function safeParse(text) { try { return text ? JSON.parse(text) : {}; } catch { return {}; } }
function storedValue(...keys) { for (const key of keys) { const v = localStorage.getItem(key); if (v?.trim()) return v.trim(); } return ""; }
function authToken() { return sessionStorage.getItem("resynqToken") || localStorage.getItem("resynqToken") || localStorage.getItem("token") || sessionStorage.getItem("token") || ""; }
function sessionIdentity() {
  const account = safeParse(localStorage.getItem("resynqUser"));
  const registration = safeParse(localStorage.getItem("resynqRegistration"));
  const school = typeof account.school === "object" && account.school ? account.school : {};
  const email = storedValue("resynqUserEmail", "email") || account.email || registration.email || "";
  return {
    fullName: storedValue("resynqUserName", "resynqFullName", "fullName") || account.full_name || account.fullName || registration.fullName || (email ? email.split("@")[0] : "Student"),
    email,
    schoolName: storedValue("resynqSchoolName", "selectedSchoolName", "schoolName") || account.school_name || account.schoolName || school.name || school.school_name || registration.schoolName || "",
    schoolCode: account.school_code || account.schoolCode || school.code || school.school_code || registration.schoolCode || "",
    phoneNumber: "",
  };
}
const DEFAULT_PREFS = { appearance: "ivory", density: "comfortable", backupTips: true, companionTips: true };
function initialPrefs() { return { ...DEFAULT_PREFS, ...safeParse(localStorage.getItem(PREFS_KEY)) }; }
function initials(value) {
  const parts = String(value || "").trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] || "R").slice(0, 2)).toUpperCase();
}
function SIcon({ name, size = 21 }) {
  const paths = {
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
    monitor: <><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 22h8M12 18v4"/></>,
    language: <><path d="m5 8 6 6M4 14l6-6M2 6h12M9 3v3M14 21l5-12 5 12M16 17h6"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    down: <path d="m6 9 6 6 6-6"/>,
    school: <><path d="M2 10 12 3l10 7M4 10h16M5 20h14M7 10v9M12 10v9M17 10v9"/></>,
    code: <><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/></>,
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.4 19.4 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.7L7 10.4a16 16 0 0 0 6.6 6.6l2.1-2.1a2 2 0 0 1 1.7-.6l3 .5A2 2 0 0 1 22 16.9Z"/>,
    camera: <><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/></>,
    refresh: <><path d="M20 6v5h-5M4 18v-5h5"/><path d="M18.5 9A7 7 0 0 0 6 6.5L4 9M5.5 15A7 7 0 0 0 18 17.5L20 15"/></>,
    save: <><path d="M4 3h14l3 3v15H3V3zM7 3v7h10V3M7 21v-8h10v8"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    lock: <><rect x="4" y="11" width="16" height="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></>,
    external: <><path d="M13 5h6v6M19 5l-9 9"/><path d="M19 14v5H5V5h5"/></>,
    alert: <><path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 17h.01"/></>,
    book: <><path d="M12 6C10 4 6 4 3 5v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1Z"/><path d="M12 6v14"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.info}</svg>;
}

const MENU = [
  { id: "account", icon: "user", en: "Account Settings", bm: "Tetapan Akaun", enDesc: "Update your personal information", bmDesc: "Semak maklumat peribadi anda" },
  { id: "appearance", icon: "monitor", en: "Appearance", bm: "Penampilan", enDesc: "Customize the system look", bmDesc: "Sesuaikan rupa paparan" },
  { id: "language", icon: "language", en: "Language", bm: "Bahasa", enDesc: "Choose your preferred language", bmDesc: "Pilih bahasa pilihan anda" },
  { id: "notifications", icon: "bell", en: "Notifications", bm: "Pemberitahuan", enDesc: "Manage notice preferences", bmDesc: "Urus pilihan pemberitahuan" },
  { id: "security", icon: "shield", en: "Security", bm: "Keselamatan", enDesc: "Protect your RESYNQ account", bmDesc: "Lindungi akaun RESYNQ anda" },
  { id: "about", icon: "info", en: "About RESYNQ", bm: "Mengenai RESYNQ", enDesc: "System information and version", bmDesc: "Maklumat sistem dan versi" },
];

function FormField({ icon, label, value, onChange, placeholder = "", readOnly = false, wide = false, hint, type = "text", maxLength }) {
  return <label className={`rs-field ${wide ? "rs-wide" : ""}`}>
    <span>{label}</span>
    <div className={`rs-field-shell ${readOnly ? "is-readonly" : ""}`}>
      <span className="rs-field-icon"><SIcon name={icon} size={20}/></span>
      <input type={type} value={value || ""} onChange={onChange} readOnly={readOnly} placeholder={placeholder} maxLength={maxLength} autoComplete="off"/>
    </div>
    {hint && <small>{hint}</small>}
  </label>;
}

export default function Settings() {
  const navigate = useNavigate();
  const { language, setLanguage } = useLanguage();
  const isBM = String(language).toUpperCase() === "BM";
  const T = (en, bm) => isBM ? bm : en;
  const [identity, setIdentity] = useState(sessionIdentity);
  const [draft, setDraft] = useState(sessionIdentity);
  const [profileConnected, setProfileConnected] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [active, setActive] = useState("account");
  const [query, setQuery] = useState("");
  const [prefs, setPrefs] = useState(initialPrefs);
  const [notice, setNotice] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const photoInputRef = useRef(null);
  const searchRef = useRef(null);
  const profileAbort = useRef(null);

  // GET is read-only. If the optional endpoint has not been installed,
  // use the existing session fields and disable profile editing.
  useEffect(() => {
    const token = authToken();
    if (!token) return;
    const controller = new AbortController();
    profileAbort.current = controller;
    (async () => {
      try {
        const response = await fetch(`${API_BASE}/api/settings/profile`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal });
        if (!response.ok) return;
        const result = await response.json();
        if (!result.success || !result.user) return;
        const u = result.user;
        const synced = {
          fullName: u.fullName || "", email: u.email || "",
          schoolName: u.school?.name || "", schoolCode: u.school?.code || "",
          phoneNumber: u.phoneNumber || "",
        };
        setIdentity(synced); setDraft(synced); setProfileConnected(true);
      } catch (e) { if (e.name !== "AbortError") console.warn("Settings profile endpoint not available yet."); }
    })();
    return () => controller.abort();
  }, []);

  useEffect(() => { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); }, [prefs]);
  useEffect(() => {
    const onKey = (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchRef.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  const matches = useMemo(() => MENU.filter(item => `${item.en} ${item.bm} ${item.enDesc} ${item.bmDesc}`.toLowerCase().includes(query.toLowerCase().trim())), [query]);
  const selected = MENU.find(item => item.id === active) || MENU[0];
  const isDirty = draft.fullName.trim() !== identity.fullName.trim() || draft.phoneNumber.trim() !== identity.phoneNumber.trim();
  const heading = selected ? (isBM ? selected.bm : selected.en) : "Settings";
  const setPreference = (key, value) => { setPrefs(p => ({ ...p, [key]: value })); setNotice(T("Settings preferences saved on this browser.", "Pilihan tetapan disimpan dalam pelayar ini.")); };
  const resetAccount = () => { setDraft(identity); setNotice(""); if (photoPreview) { URL.revokeObjectURL(photoPreview); setPhotoPreview(""); } };

  async function saveAccount(event) {
    event.preventDefault(); setNotice("");
    if (!profileConnected) { setNotice(T("Profile editing needs the optional authenticated Settings API. No database changes were made.", "Pengeditan profil memerlukan API Settings. Tiada perubahan dibuat dalam database.")); return; }
    const fullName = draft.fullName.trim();
    if (fullName.length < 2 || fullName.length > 120) { setNotice(T("Please enter a valid full name (2-120 characters).", "Masukkan nama penuh yang sah (2-120 aksara).")); return; }
    if (draft.phoneNumber && !/^\+?[0-9\s()-]{7,20}$/.test(draft.phoneNumber.trim())) { setNotice(T("Please check your phone number.", "Sila semak nombor telefon anda.")); return; }
    setProfileBusy(true);
    try {
      const response = await fetch(`${API_BASE}/api/settings/profile`, {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken()}` },
        body: JSON.stringify({ fullName, phoneNumber: draft.phoneNumber.trim() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success || !result.user) throw new Error(result.message || "Unable to save changes.");
      const updated = {
        fullName: result.user.fullName, email: result.user.email,
        schoolName: result.user.school?.name || identity.schoolName,
        schoolCode: result.user.school?.code || identity.schoolCode,
        phoneNumber: result.user.phoneNumber || "",
      };
      setIdentity(updated); setDraft(updated);
      // Update only the shared display-name cache AFTER the server confirms.
      localStorage.setItem("resynqUserName", updated.fullName);
      localStorage.setItem("resynqFullName", updated.fullName);
      const current = safeParse(localStorage.getItem("resynqUser"));
      localStorage.setItem("resynqUser", JSON.stringify({ ...current, full_name: updated.fullName, fullName: updated.fullName }));
      window.dispatchEvent(new Event("resynq:profile-updated"));
      setNotice(T("Profile changes saved to PostgreSQL successfully.", "Perubahan profil berjaya disimpan ke PostgreSQL."));
    } catch (err) { setNotice(err.message || T("Unable to update profile.", "Profil gagal dikemas kini.")); }
    finally { setProfileBusy(false); }
  }

  const pickPhoto = (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setNotice(T("Please choose a JPG/PNG image smaller than 2 MB.", "Pilih gambar JPG/PNG tidak melebihi 2 MB.")); event.target.value = ""; return;
    }
    setPhotoPreview(URL.createObjectURL(file));
    setNotice(T("Photo preview only. Uploading a profile photo requires a separate secure storage endpoint.", "Pratonton gambar sahaja. Muat naik foto memerlukan endpoint storan yang selamat."));
    event.target.value = "";
  };

  return <main className={`resynq-dashboard records-page settings-page rs-theme-${prefs.appearance} rs-density-${prefs.density}`}>
    <AppSidebar activePage="settings"/>
    <section className="dashboard-main records-main rs-main">
      <header className="dashboard-topbar records-topbar rs-topbar">
        <div className="dashboard-search records-search rs-search">
          <img src={searchIcon} className="dashboard-search-icon" alt=""/>
          <input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} type="search" placeholder={T("Search settings, language, privacy...", "Cari tetapan, bahasa, privasi...")} aria-label={T("Search settings", "Cari tetapan")}/>
          <kbd>Ctrl K</kbd>
        </div>
        <div className="dashboard-topbar-actions"><LanguageSwitcher/><span className="dashboard-topbar-divider"/><ResynqProfileMenu user={identity}/></div>
      </header>

      <div className="rs-content">
        <section className="rs-hero" aria-labelledby="rs-title">
          <div className="rs-hero-copy">
            <p className="rs-eyebrow">{T("SETTINGS", "TETAPAN")} <span/></p>
            <h1 id="rs-title">{T("System", "Tetapan")} <em>{T("Settings", "Sistem")}</em></h1>
            <p>{T("Manage your account, appearance, language, and system preferences in RESYNQ.", "Urus akaun, paparan, bahasa dan pilihan sistem anda dalam RESYNQ.")}</p>
          </div>
        </section>

        <div className="rs-workspace">
          <nav className="rs-menu" aria-label={T("Settings categories", "Kategori tetapan")}>
            {matches.length ? matches.map(item => <button key={item.id} type="button" className={`rs-menu-item ${active === item.id ? "is-active" : ""}`} onClick={() => { setActive(item.id); setNotice(""); }} aria-current={active === item.id ? "true" : undefined}>
              <span className="rs-menu-icon"><SIcon name={item.icon} size={25}/></span>
              <span className="rs-menu-copy"><strong>{isBM ? item.bm : item.en}</strong><small>{isBM ? item.bmDesc : item.enDesc}</small></span>
              <SIcon name="chevron" size={19}/>
            </button>) : <p className="rs-no-menu">{T("No matching settings.", "Tiada tetapan sepadan.")}</p>}
          </nav>

          <section className="rs-panel" aria-labelledby="rs-panel-heading">
            <header className="rs-panel-heading">
              <div className="rs-panel-head-icon"><SIcon name={selected.icon} size={29}/></div>
              <div><h2 id="rs-panel-heading">{heading}</h2><p>{isBM ? selected.bmDesc : selected.enDesc}</p></div>
            </header>

            {active === "account" && <form onSubmit={saveAccount} className="rs-account">
              <div className="rs-avatar-column">
                <div className="rs-avatar-large">{photoPreview ? <img src={photoPreview} alt={T("New photo preview", "Pratonton foto baharu")}/> : initials(identity.fullName)}</div>
                <input ref={photoInputRef} type="file" accept="image/png,image/jpeg" className="rs-photo-hidden" onChange={pickPhoto}/>
                <button type="button" className="rs-change-photo" onClick={() => photoInputRef.current?.click()}><SIcon name="camera" size={18}/>{T("Change Photo", "Tukar Foto")}</button>
                <small>{T("JPG / PNG, maximum 2 MB", "JPG / PNG, maksimum 2 MB")}</small>
                <small className="rs-photo-disclaimer">{T("Preview only, not yet uploaded", "Pratonton sahaja, belum dimuat naik")}</small>
              </div>
              <div className="rs-account-fields">
                <div className="rs-fields-grid">
                  <FormField icon="user" wide label={T("Full Name *", "Nama Penuh *")} value={draft.fullName} readOnly={!profileConnected} maxLength={120} onChange={e => setDraft(d => ({ ...d, fullName: e.target.value }))}/>
                  <FormField icon="school" label={T("Linked School", "Sekolah Dipautkan")} value={identity.schoolName} readOnly hint={T("Verified at registration", "Disahkan semasa pendaftaran")}/>
                  <FormField icon="code" label={T("School Code", "Kod Sekolah")} value={identity.schoolCode} readOnly/>
                  <FormField icon="mail" label={T("DELIMa Email", "E-mel DELIMa")} value={identity.email} readOnly/>
                  <FormField icon="phone" label={T("Phone Number", "Nombor Telefon")} value={draft.phoneNumber} readOnly={!profileConnected} onChange={e => setDraft(d => ({ ...d, phoneNumber: e.target.value }))} placeholder={T("Optional", "Pilihan")}/>
                </div>
                <div className="rs-profile-clarification"><SIcon name="shield" size={17}/><span>{profileConnected ? T("Only name and phone can be edited. School and email remain protected.", "Hanya nama dan telefon boleh diubah. Sekolah serta e-mel kekal dilindungi.") : T("Read-only account view. Install the optional secure Settings API to enable profile editing.", "Paparan akaun baca sahaja. Pasang Settings API yang selamat untuk membolehkan edit profil.")}</span></div>
                <div className="rs-form-actions"><button type="button" className="rs-btn rs-btn-outline" onClick={resetAccount}><SIcon name="refresh" size={18}/>{T("Cancel", "Batal")}</button><button type="submit" className="rs-btn rs-btn-gold" disabled={!profileConnected || !isDirty || profileBusy}><SIcon name="save" size={18}/>{profileBusy ? T("Saving...", "Menyimpan...") : T("Save Changes", "Simpan Perubahan")}</button></div>
              </div>
            </form>}

            {active === "appearance" && <div className="rs-section-body">
              <h3>{T("Settings page appearance", "Penampilan halaman tetapan")}</h3>
              <p className="rs-explainer">{T("Choose a comfortable look for this Settings page. Global theming can be introduced after we standardize every RESYNQ page.", "Pilih paparan untuk halaman Settings ini. Tema global boleh ditambah selepas setiap halaman RESYNQ diselaraskan.")}</p>
              <div className="rs-choice-grid">{[{id:"ivory", name:T("Warm Ivory", "Krim Hangat"),desc:T("Cream and gold, matching RESYNQ", "Krim dan emas, tema RESYNQ")},{id:"white",name:T("Clean White", "Putih Minimal"),desc:T("Neutral white paper appearance", "Paparan putih minimal")}].map(item => <button type="button" key={item.id} className={`rs-choice ${prefs.appearance===item.id?"is-selected":""}`} onClick={() => setPreference("appearance",item.id)}><span className={`rs-swatch rs-swatch-${item.id}`}/><strong>{item.name}</strong><small>{item.desc}</small>{prefs.appearance===item.id && <SIcon name="check" size={19}/>}</button>)}</div>
              <h3>{T("Text spacing", "Jarak teks")}</h3>
              <div className="rs-pill-set">{[{id:"comfortable",name:T("Comfortable", "Selesa")},{id:"spacious",name:T("Spacious", "Luas")}].map(item=><button key={item.id} type="button" className={prefs.density===item.id?"is-active":""} onClick={()=>setPreference("density",item.id)}>{item.name}</button>)}</div>
            </div>}

            {active === "language" && <div className="rs-section-body">
              <h3>{T("Preferred interface language", "Bahasa antaramuka pilihan")}</h3>
              <p className="rs-explainer">{T("Language updates immediately across RESYNQ components that support translation.", "Bahasa berubah serta-merta pada komponen RESYNQ yang menyokong terjemahan.")}</p>
              <div className="rs-choice-grid">{[{id:"EN",title:"English",caption:"English interface"},{id:"BM",title:"Bahasa Melayu",caption:"Antaramuka Bahasa Melayu"}].map(item=><button key={item.id} className={`rs-choice ${language===item.id?"is-selected":""}`} type="button" onClick={()=>{setLanguage(item.id);setNotice(item.id==="BM"?"Bahasa Melayu dipilih.":"English selected.");}}><span className="rs-language-mark">{item.id}</span><strong>{item.title}</strong><small>{item.caption}</small>{language===item.id && <SIcon name="check" size={19}/>}</button>)}</div>
            </div>}

            {active === "notifications" && <div className="rs-section-body">
              <h3>{T("Notification preferences", "Pilihan pemberitahuan")}</h3>
              <p className="rs-explainer">{T("These preferences are saved on this browser. Actual automatic reminders and alerts are not implemented yet.", "Pilihan ini disimpan pada pelayar ini. Peringatan automatik belum dilaksanakan.")}</p>
              {[{key:"backupTips",title:T("Backup guidance", "Panduan sandaran"),desc:T("Preference for future backup notices", "Pilihan bagi notis sandaran akan datang")},{key:"companionTips",title:T("Browser Companion guidance", "Panduan Browser Companion"),desc:T("Preference for future connection notices", "Pilihan bagi notis sambungan akan datang")}].map(item=><label className="rs-toggle-row" key={item.key}><span><strong>{item.title}</strong><small>{item.desc}</small></span><input type="checkbox" checked={!!prefs[item.key]} onChange={e=>setPreference(item.key,e.target.checked)} /><span className="rs-switch" aria-hidden="true"/></label>)}
              <div className="rs-help-note"><SIcon name="info" size={18}/>{T("No browser push permission is requested, and no notifications are sent by these switches yet.", "Tiada kebenaran push diminta dan suis ini belum menghantar sebarang notifikasi.")}</div>
            </div>}

            {active === "security" && <div className="rs-section-body">
              <div className="rs-feature-row"><span className="rs-feature-icon"><SIcon name="lock" size={23}/></span><div><h3>{T("Account password", "Kata laluan akaun")}</h3><p>{T("Password changes require a dedicated authenticated endpoint and current-password verification. Not enabled in this prototype.", "Pertukaran kata laluan memerlukan API selamat serta pengesahan kata laluan semasa. Belum diaktifkan untuk prototaip ini.")}</p></div></div>
              <div className="rs-feature-row"><span className="rs-feature-icon"><SIcon name="shield" size={23}/></span><div><h3>{T("Signed-in session", "Sesi log masuk")}</h3><p>{authToken() ? T("A RESYNQ session token exists in this browser. Use the top-right profile menu to sign out securely.", "Token sesi RESYNQ wujud pada pelayar ini. Gunakan menu profil kanan atas untuk log keluar.") : T("No active RESYNQ session detected.", "Tiada sesi aktif RESYNQ dikesan.")}</p></div></div>
              <button type="button" className="rs-btn rs-btn-outline" onClick={()=>document.querySelector(".rs-topbar .resynq-profile-trigger")?.click()}><SIcon name="user" size={18}/>{T("Open Account Menu", "Buka Menu Akaun")}</button>
            </div>}

            {active === "about" && <div className="rs-section-body">
              <div className="rs-about-brand"><span>R</span><div><h3>RESYNQ</h3><p>BACKUP • RECOVER • CONTINUE</p></div></div>
              <p className="rs-explainer">{T("RESYNQ is a local student reading-record backup and recovery prototype supporting user-reviewed transfer to AINS through a browser companion.", "RESYNQ ialah prototaip sandaran dan pemulihan rekod bacaan pelajar yang menyokong pemindahan ke AINS melalui Browser Companion dengan semakan pengguna.")}</p>
              <div className="rs-about-grid"><span>{T("Build", "Binaan")}</span><strong>Student Prototype</strong><span>{T("Platform", "Platform")}</span><strong>React · Express · PostgreSQL</strong><span>{T("Integration", "Integrasi")}</span><strong>RESYNQ Browser Companion</strong><span>{T("AINS status", "Status AINS")}</span><strong>{T("Submission confirmed ≠ teacher approved", "Penghantaran disahkan ≠ diluluskan guru")}</strong></div>
              <div className="rs-help-note"><SIcon name="info" size={18}/>{T("RESYNQ is not an official KPM or AINS product. Access to student data must be authorized.", "RESYNQ bukan produk rasmi KPM atau AINS. Akses kepada data pelajar memerlukan kebenaran.")}</div>
              <button className="rs-btn rs-btn-outline" type="button" onClick={()=>navigate("/extension-setup")}><SIcon name="external" size={18}/>{T("Companion Setup", "Persediaan Companion")}</button>
            </div>}
            {notice && <p className="rs-message" role="status" aria-live="polite"><SIcon name="info" size={17}/>{notice}</p>}
          </section>
        </div>
        <div className="rs-bottom-line">RESYNQ <span>•</span> {T("Your records. Your control.", "Rekod anda. Kawalan anda.")}</div>
      </div>
    </section>
  </main>;
}
