/**
 * RESYNQ access selection screen.
 * Used INSIDE your existing /login route before the old Login form.
 * Choice is navigation preference only, not account privileges.
 */
import LanguageToggle from "../components/LanguageToggle.jsx";
import resynqMark from "../assets/resynq-mark.png";
import background from "../assets/access-selection/access-background.webp";
import studentBooks from "../assets/access-selection/student-books.webp";
import adminLaptop from "../assets/access-selection/admin-laptop.webp";
import "../styles/access-selection.css";

const COPY = {
  EN: {
    subtitle: "Data Continuity for AINS NILAM",
    headingLead: "Choose Your",
    headingGold: "Access",
    description: "Select your account type to continue to RESYNQ.",
    student: "Student",
    studentDesc: "Record, backup and recover your AINS NILAM reading entries.",
    studentAction: "Continue as Student",
    admin: "Administrator",
    adminDesc: "Manage students, monitor records and oversee system operations.",
    adminAction: "Continue as Administrator",
    bottom: "BACKUP · RECOVER · CONTINUE",
  },
  BM: {
    subtitle: "Kesinambungan Data untuk AINS NILAM",
    headingLead: "Pilih Akses",
    headingGold: "Anda",
    description: "Pilih jenis akaun untuk meneruskan ke RESYNQ.",
    student: "Pelajar",
    studentDesc: "Rekod, sandar dan pulihkan catatan bacaan AINS NILAM anda.",
    studentAction: "Teruskan sebagai Pelajar",
    admin: "Pentadbir",
    adminDesc: "Urus pelajar, pantau rekod dan operasi sistem.",
    adminAction: "Teruskan sebagai Pentadbir",
    bottom: "SANDAR · PULIH · SAMBUNG",
  },
};

function Arrow() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16M13 5l7 7-7 7" /></svg>;
}
function Cap() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 12v5c3.8 3.3 8.2 3.3 12 0v-5M22 9v7"/></svg>;
}
function People() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.1"/><path d="M2.3 19.5c0-4 2.4-6.3 6.7-6.3s6.7 2.3 6.7 6.3v.6H2.3v-.6ZM17 5.4c2.3 0 3.8 1.4 3.8 3.6s-1.5 3.6-3.8 3.6M17.5 14.3c3 .4 4.4 2.1 4.4 5.5"/></svg>;
}

export default function AccessSelection({ language = "EN", onSelect }) {
  const bm = String(language).toUpperCase() === "BM";
  const t = COPY[bm ? "BM" : "EN"];
  return (
    <main className="ra-access" style={{ "--ra-access-scene": `url("${background}")` }}>
      <div className="ra-access__veil" aria-hidden="true" />
      <div className="ra-access__language"><LanguageToggle /></div>
      <div className="ra-access__wrap">
        <header className="ra-access__header">
          <img src={resynqMark} alt="" className="ra-access__mark" />
          <span className="ra-access__brand">RESYNQ</span>
          <p className="ra-access__subtitle"><span />{t.subtitle}<span /></p>
          <h1>{t.headingLead} <em>{t.headingGold}</em></h1>
          <p className="ra-access__description">{t.description}</p>
        </header>

        <div className="ra-access__cards" aria-label={bm ? "Pilih jenis akaun" : "Choose account type"}>
          <article className="ra-access-card">
            <div className="ra-access-card__art"><img src={studentBooks} alt="" draggable="false" /></div>
            <div className="ra-access-card__title"><Cap /><h2>{t.student}</h2></div>
            <p>{t.studentDesc}</p>
            <button type="button" className="ra-access-card__button" onClick={() => onSelect?.("student")}>{t.studentAction}<Arrow /></button>
          </article>
          <article className="ra-access-card">
            <div className="ra-access-card__art"><img src={adminLaptop} alt="" draggable="false" /></div>
            <div className="ra-access-card__title"><People /><h2>{t.admin}</h2></div>
            <p>{t.adminDesc}</p>
            <button type="button" className="ra-access-card__button" onClick={() => onSelect?.("admin")}>{t.adminAction}<Arrow /></button>
          </article>
        </div>
      </div>
      <span className="ra-access__footer">{t.bottom}</span>
    </main>
  );
}
