import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import './RoleSelection.css';

function RoleIcon({ admin }) {
  return admin ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 2 8 4v5c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V6l8-4Z" />
      <path d="M9 12.4 11 14l4.3-4.5" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m2 9 10-5 10 5-10 5-10-5Z"/><path d="M6 11v5c3.8 3.1 8.2 3.1 12 0v-5M22 9v7"/>
    </svg>
  );
}

export default function RoleSelection() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const bm = String(language).toUpperCase() === 'BM';
  const choose = role => navigate(`/sign-in?role=${role}`, { replace: false });
  return (
    <main className="rs-role-page">
      <div className="rs-role-backdrop" />
      <section className="rs-role-card" aria-labelledby="rs-role-title">
        <div className="rs-role-mark" aria-hidden="true">R</div>
        <div className="rs-role-brand">RESYNQ</div>
        <div className="rs-role-caption">BACKUP · RECOVER · CONTINUE</div>
        <span className="rs-role-eyebrow">PPD BESUT · RESYNQ ACCESS</span>
        <h1 id="rs-role-title">{bm ? 'Selamat Datang ke RESYNQ' : 'Welcome to RESYNQ'}</h1>
        <p className="rs-role-intro">{bm ? 'Pilih jenis akaun untuk meneruskan log masuk.' : 'Choose your account type to continue signing in.'}</p>
        <div className="rs-role-options">
          <button type="button" className="rs-role-option" onClick={() => choose('student')}>
            <span className="rs-role-option__icon"><RoleIcon admin={false}/></span>
            <strong>{bm ? 'Pelajar' : 'Student'}</strong>
            <small>{bm ? 'Rekod bacaan, sandaran dan pemulihan' : 'Reading records, backups and recovery'}</small>
            <span className="rs-role-option__action">{bm ? 'Teruskan sebagai Pelajar' : 'Continue as Student'} <b>→</b></span>
          </button>
          <button type="button" className="rs-role-option" onClick={() => choose('admin')}>
            <span className="rs-role-option__icon"><RoleIcon admin={true}/></span>
            <strong>{bm ? 'Pentadbir' : 'Administrator'}</strong>
            <small>{bm ? 'Pemantauan sekolah dan rekod RESYNQ' : 'School oversight and RESYNQ analytics'}</small>
            <span className="rs-role-option__action">{bm ? 'Teruskan sebagai Admin' : 'Continue as Administrator'} <b>→</b></span>
          </button>
        </div>
        <p className="rs-role-footnote">{bm ? 'Akses pentadbir memerlukan akaun yang telah disahkan.' : 'Administrator access requires a verified account.'}</p>
      </section>
    </main>
  );
}
