/**
 * RESYNQ Admin Settings v3.6
 * Eight working settings panels. Requires /api/admin/settings backend + migration.
 * No fabricated email, role editing, 2FA, background backup or KPM integration.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AdminIcon from '../components/AdminIcons.jsx';
import { adminApi } from '../api/adminApi.js';
import headerCampus from '../assets/admin-campus.png';
import './SettingsPage.css';

const txt = (bm, ms, en) => (bm ? ms : en);
const fmt = n => new Intl.NumberFormat('en-MY').format(Number(n) || 0);
const NAV = [
  { key: 'profile', icon:'users', en:'Account & Profile', ms:'Akaun & Profil', descEn:'Your profile and organization', descMs:'Profil dan organisasi anda' },
  { key: 'access', icon:'shield', en:'Access & Permissions', ms:'Akses & Kebenaran', descEn:'Administrators and access control', descMs:'Pentadbir dan kawalan akses' },
  { key: 'preferences', icon:'settings', en:'Portal Preferences', ms:'Keutamaan Portal', descEn:'Layout, language and display', descMs:'Susun atur, bahasa dan paparan' },
  { key: 'data', icon:'file', en:'Data & Records', ms:'Data & Rekod', descEn:'Statistics and secure exports', descMs:'Statistik dan eksport selamat' },
  { key: 'backup', icon:'database', en:'Backup & Recovery', ms:'Sandaran & Pemulihan', descEn:'Download a data snapshot', descMs:'Muat turun salinan data' },
  { key: 'notifications', icon:'bell', en:'Notifications', ms:'Pemberitahuan', descEn:'Alert preferences and activity', descMs:'Keutamaan amaran dan aktiviti' },
  { key: 'integration', icon:'refresh', en:'System & Integration', ms:'Sistem & Integrasi', descEn:'API, database and connections', descMs:'API, pangkalan data dan sambungan' },
  { key: 'about', icon:'info', en:'About RESYNQ', ms:'Mengenai RESYNQ', descEn:'Project details and scope', descMs:'Maklumat dan skop projek' },
];
const LANGS = ['EN','BM'];

function localSessionToken() {
  return sessionStorage.getItem('resynqToken') || localStorage.getItem('resynqToken') ||
    localStorage.getItem('token') || sessionStorage.getItem('token') || '';
}
async function downloadAdminFile(path, filename) {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
  const res = await fetch(`${base}/api/admin/settings/export/${path}`, {
    headers: { Authorization: `Bearer ${localSessionToken()}` }, cache: 'no-store',
  });
  if (!res.ok) {
    const message = await res.json().catch(() => ({}));
    throw new Error(message.message || `Export failed (${res.status})`);
  }
  const objectUrl = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = objectUrl; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
}
function SettingsCard({ title, description, icon, children, className='' }) {
  return <section className={`ra-set-card ${className}`}>
    <div className="ra-set-card-title"><span className="ra-set-icon"><AdminIcon name={icon} size={22}/></span>
      <div><h2>{title}</h2>{description&&<p>{description}</p>}</div></div>
    {children}
  </section>;
}
function Field({ label, children, hint }) {
  return <label className="ra-set-field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;
}
function InfoRow({ label, children }) {
  return <div className="ra-set-info-row"><span>{label}</span><strong>{children ?? '—'}</strong></div>;
}
function Note({ children, warning=false }) {
  return <div className={`ra-set-note ${warning?'is-warning':''}`}><AdminIcon name={warning?'warning':'info'} size={18}/><span>{children}</span></div>;
}
function Btn({ children, onClick, loading=false, kind='outline', disabled=false, icon }) {
  return <button type="button" className={`ra-set-btn ra-set-btn--${kind}`} onClick={onClick} disabled={disabled||loading}>
    {icon&&<AdminIcon name={icon} size={18}/>}<span>{loading?'Working…':children}</span>
  </button>;
}
const emptyPrefs = { density: 'comfortable', defaultLanguage:'EN', reducedMotion:false, pageSize:10 };
const emptyNotifs = { recordActivity:true, draftActivity:true, adminAlerts:true };

export default function SettingsPage({ bm=false, user, onProfileUpdated }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selected = NAV.some(item=>item.key===searchParams.get('tab')) ? searchParams.get('tab') : 'profile';
  const [account, setAccount] = useState(null);
  const [preferences,setPreferences] = useState(emptyPrefs);
  const [notifications,setNotifications] = useState(emptyNotifs);
  const [profileForm,setProfileForm] = useState({fullName:'',email:''});
  const [editProfile,setEditProfile] = useState(false);
  const [passwordOpen,setPasswordOpen] = useState(false);
  const [password,setPassword] = useState({currentPassword:'',newPassword:'',confirmPassword:''});
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState('');
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  const [extra,setExtra] = useState({});
  const [extraBusy,setExtraBusy] = useState(false);
  const [exporting,setExporting] = useState('');

  const loadMain = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const result = await adminApi('/settings');
      setAccount(result.user);
      setProfileForm({fullName:result.user?.name || '',email:result.user?.email || ''});
      setPreferences({...emptyPrefs,...result.preferences});
      setNotifications({...emptyNotifs,...result.notifications});
    } catch(err) {setError(err.message||'Settings could not load.');}
    finally {setLoading(false);}
  }, []);
  useEffect(()=>{loadMain();},[loadMain]);

  const loadExtra = useCallback(async (key) => {
    const routes = { access:'access', data:'data', backup:'data', notifications:'activity', integration:'system' };
    if (!routes[key]) return;
    setExtraBusy(true);
    try {const result=await adminApi(`/settings/${routes[key]}`);setExtra(prev=>({...prev,[key]:result}));}
    catch(e){setExtra(prev=>({...prev,[key]:{error:e.message}}));}
    finally{setExtraBusy(false);}
  },[]);
  useEffect(()=>{loadExtra(selected);},[selected,loadExtra]);

  const goTab = (key) => { setMessage('');setError('');setSearchParams(key==='profile'?{}:{tab:key}); };
  const notify = (text) => {setError('');setMessage(text);};
  const fail = e => {setMessage('');setError(e.message||String(e));};
  async function submitProfile(e) {
    e.preventDefault();setSaving('profile');setError('');setMessage('');
    try {
      const response = await adminApi('/settings/profile',{method:'PUT',body:profileForm});
      setAccount(response.user);onProfileUpdated?.({...user,name:response.user.name,username:response.user.username});
      setEditProfile(false);notify(txt(bm,'Profil telah dikemas kini.','Profile updated successfully.'));
    }catch(e){fail(e);}finally{setSaving('');}
  }
  async function submitPassword(e) {
    e.preventDefault();
    if (password.newPassword!==password.confirmPassword){setError(txt(bm,'Kata laluan tidak sepadan.','Passwords do not match.'));return;}
    setSaving('password');setError('');
    try {
      await adminApi('/settings/password',{method:'POST',body:{currentPassword:password.currentPassword,newPassword:password.newPassword}});
      ['resynqToken','token'].forEach(k=>{sessionStorage.removeItem(k);localStorage.removeItem(k);});
      navigate('/login',{replace:true});
    }catch(e){fail(e);}finally{setSaving('');setPassword({currentPassword:'',newPassword:'',confirmPassword:''});}
  }
  async function savePreferences() {
    setSaving('preferences');setError('');setMessage('');
    try {
      const result=await adminApi('/settings/preferences',{method:'PUT',body:preferences});
      setPreferences(result.preferences);
      try {localStorage.setItem('resynq-admin-page-size',String(result.preferences.pageSize));}catch{}
      window.dispatchEvent(new CustomEvent('resynq-admin-preferences',{detail:result.preferences}));
      notify(txt(bm,'Keutamaan telah disimpan.','Preferences saved.'));
    }catch(e){fail(e);}finally{setSaving('');}
  }
  async function saveNotifications() {
    setSaving('notifications');setError('');setMessage('');
    try {const result=await adminApi('/settings/notifications',{method:'PUT',body:notifications});setNotifications(result.notifications);
      notify(txt(bm,'Keutamaan pemberitahuan disimpan.','Notification preferences saved.'));}
    catch(e){fail(e);}finally{setSaving('');}
  }
  async function doExport(key,name) {
    setExporting(key);setError('');setMessage('');
    try{await downloadAdminFile(key,name);notify(txt(bm,'Fail eksport telah dimuat turun.','Export downloaded.'));}
    catch(e){fail(e);}finally{setExporting('');}
  }
  const initials = (account?.name||user?.name||'RA').split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0]).join('').toUpperCase();
  const activeNav = NAV.find(n=>n.key===selected);
  const details = extra[selected];

  return <div className="ra-set-page">
    <header className="ra-set-hero">
      <img src={headerCampus} alt="" aria-hidden="true"/>
      <div className="ra-set-hero-text"><span className="ra-set-eyebrow">RESYNQ · PPD BESUT</span>
        <h1><AdminIcon name="settings" size={34}/>{txt(bm,'Tetapan','System')} <em>{txt(bm,'Sistem','Settings')}</em></h1>
        <p>{txt(bm,'Urus akaun, keutamaan portal, akses dan konfigurasi sistem.','Manage your account, portal preferences, access, and system configuration.')}</p>
      </div>
    </header>
    <div className="ra-set-layout">
      <nav className="ra-set-nav" aria-label="Settings sections">
        {NAV.map(item=><button key={item.key} className={`ra-set-nav-item ${selected===item.key?'is-active':''}`}
          onClick={()=>goTab(item.key)} aria-current={selected===item.key?'page':undefined}>
          <span className="ra-set-nav-icon"><AdminIcon name={item.icon} size={22}/></span>
          <span className="ra-set-nav-copy"><strong>{txt(bm,item.ms,item.en)}</strong><small>{txt(bm,item.descMs,item.descEn)}</small></span>
          <AdminIcon name="arrow" size={18}/>
        </button>)}
      </nav>
      <div className="ra-set-content">
        {loading ? <div className="ra-set-state">{txt(bm,'Sedang memuatkan tetapan…','Loading settings…')}</div> :
          error && !account ? <div className="ra-set-state ra-set-state-error" role="alert">{error}<Btn onClick={loadMain}>{txt(bm,'Cuba Lagi','Retry')}</Btn></div> : <>
          {message&&<div className="ra-set-notice" role="status"><AdminIcon name="check-circle" size={18}/>{message}</div>}
          {error&&<div className="ra-set-notice is-error" role="alert"><AdminIcon name="warning" size={18}/>{error}</div>}

          {selected==='profile'&&<>
            <SettingsCard title={txt(bm,'Akaun & Profil','Account & Profile')} icon="users" description={txt(bm,'Semak dan kemas kini identiti pentadbir RESYNQ.','View and manage your account details and organization information.')}>
              <div className="ra-set-profile-banner"><div className="ra-set-avatar">{initials}</div>
                <div><h3>{account?.name||'RESYNQ Administrator'}</h3><p>{account?.email||account?.username||'—'}</p>
                  <div className="ra-set-chips"><span><AdminIcon name="shield" size={14}/>Administrator</span><span><AdminIcon name="school" size={14}/>PPD Besut</span></div>
                </div><Btn icon="file" kind="dark" onClick={()=>setEditProfile(s=>!s)}>{editProfile?txt(bm,'Tutup','Cancel'):txt(bm,'Edit Profil','Edit Profile')}</Btn>
              </div>
              {editProfile ? <form className="ra-set-form" onSubmit={submitProfile}>
                <div className="ra-set-fields">
                  <Field label={txt(bm,'Nama Penuh','Full Name')}><input value={profileForm.fullName} required minLength={2} maxLength={150} onChange={e=>setProfileForm(v=>({...v,fullName:e.target.value}))}/></Field>
                  <Field label={txt(bm,'Email Hubungan','Contact Email')} hint={txt(bm,'Email ini bukan untuk login; pentadbir menggunakan username.','This is for contact only; admins sign in with a username.')}>
                    <input type="email" value={profileForm.email} placeholder="admin@example.com" onChange={e=>setProfileForm(v=>({...v,email:e.target.value}))}/></Field>
                </div><div className="ra-set-actions"><button className="ra-set-btn ra-set-btn--gold" disabled={saving==='profile'} type="submit">{txt(bm,'Simpan Profil','Save Profile')}</button></div>
              </form> : <div className="ra-set-fields ra-set-fields-readonly">
                <InfoRow label={txt(bm,'Nama Penuh','Full Name')}>{account?.name}</InfoRow><InfoRow label="Username">{account?.username}</InfoRow>
                <InfoRow label={txt(bm,'Email','Contact Email')}>{account?.email||txt(bm,'Belum ditetapkan','Not set')}</InfoRow>
                <InfoRow label={txt(bm,'Organisasi','Organization')}>PPD Besut</InfoRow>
                <InfoRow label={txt(bm,'Peranan','Role')}>Administrator</InfoRow><InfoRow label={txt(bm,'Pengesahan','Verification')}>{account?.verified?'Verified':'Not verified'}</InfoRow>
              </div>}
            </SettingsCard>
            <SettingsCard title={txt(bm,'Keselamatan Akaun','Account Security')} description={txt(bm,'Lindungi akaun RESYNQ anda.','Keep your account secure.')} icon="shield">
              <div className="ra-set-security-row">
                <div><AdminIcon name="lock" size={24}/><span><strong>{txt(bm,'Tukar Kata Laluan','Change Password')}</strong><small>{txt(bm,'Sahkan kata laluan semasa untuk menukar.','Confirm your current password to update it.')}</small></span></div>
                <Btn onClick={()=>setPasswordOpen(v=>!v)}>{passwordOpen?txt(bm,'Tutup','Close'):txt(bm,'Tukar','Change')}</Btn>
              </div>
              {passwordOpen&&<form onSubmit={submitPassword} className="ra-set-form">
                <div className="ra-set-fields">
                  <Field label={txt(bm,'Kata Laluan Semasa','Current Password')}><input type="password" autoComplete="current-password" required value={password.currentPassword} onChange={e=>setPassword(v=>({...v,currentPassword:e.target.value}))}/></Field>
                  <Field label={txt(bm,'Kata Laluan Baharu','New Password')}><input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password.newPassword} onChange={e=>setPassword(v=>({...v,newPassword:e.target.value}))}/></Field>
                  <Field label={txt(bm,'Sahkan Kata Laluan','Confirm Password')}><input type="password" autoComplete="new-password" minLength={12} required value={password.confirmPassword} onChange={e=>setPassword(v=>({...v,confirmPassword:e.target.value}))}/></Field>
                </div>
                <Note>{txt(bm,'Selepas ditukar, peranti ini akan log keluar. Sesi lama di peranti lain tidak dibatalkan oleh sistem JWT sekarang.','After a password change, this device signs out. Existing JWT sessions on other devices are not automatically revoked by the current system.')}</Note>
                <div className="ra-set-actions"><button type="submit" className="ra-set-btn ra-set-btn--gold" disabled={saving==='password'}>{txt(bm,'Kemas Kini Kata Laluan','Update Password')}</button></div>
              </form>}
              <div className="ra-set-security-row"><div><AdminIcon name="shield" size={24}/><span><strong>Two-Factor Authentication (2FA)</strong>
                <small>{txt(bm,'Belum tersedia dalam aliran login RESYNQ semasa.','Not yet supported by the current RESYNQ sign-in flow.')}</small></span></div><span className="ra-set-tag">Not configured</span></div>
              <div className="ra-set-security-row"><div><AdminIcon name="clock" size={24}/><span><strong>{txt(bm,'Sesi Semasa','Current Session')}</strong>
                <small>{txt(bm,'Log keluar daripada peranti ini.','Sign out from this device.')}</small></span></div>
                <Btn onClick={()=>{['resynqToken','token'].forEach(k=>{sessionStorage.removeItem(k);localStorage.removeItem(k);});navigate('/login',{replace:true});}}>{txt(bm,'Log Keluar','Sign Out')}</Btn></div>
            </SettingsCard>
          </>}

          {selected==='access'&&<>
            <SettingsCard title={txt(bm,'Akses & Kebenaran','Access & Permissions')} icon="shield" description={txt(bm,'Akses ditentukan oleh role dan status verified dalam PostgreSQL.','Access is checked against administrator role and verified status in PostgreSQL.')}>
              <div className="ra-set-feature-grid"><div className="ra-set-feature"><AdminIcon name="shield"/><strong>{txt(bm,'Pentadbir Disahkan','Verified Administrator')}</strong><p>{txt(bm,'Akses ke portal ini dipastikan oleh backend.','Admin API requests verify your role against the database.')}</p></div>
                <div className="ra-set-feature"><AdminIcon name="lock"/><strong>{txt(bm,'Kawalan Akses','Restricted Access')}</strong><p>{txt(bm,'Akaun pelajar tidak boleh menggunakan endpoint pentadbir.','Student accounts cannot access administrator endpoints.')}</p></div></div>
              <h3 className="ra-set-mini-title">{txt(bm,'Hak Akses','Available Permissions')}</h3>
              {(details?.permissions||[]).map(p=><div className="ra-set-listrow" key={p}><AdminIcon name="check-circle" size={17}/><span>{p}</span></div>)}
              <Note>{txt(bm,'Peranan, pengesahan dan hak admin tidak boleh diubah daripada halaman ini.','Administrator roles and verification cannot be changed on this page.')}</Note>
            </SettingsCard>
            <SettingsCard title={txt(bm,'Akaun Pentadbir','Administrator Accounts')} icon="users" description={txt(bm,'Senarai baca sahaja daripada database RESYNQ.','Read-only list from the RESYNQ database.')}>
              {extraBusy? <p>Loading…</p> : details?.error?<Note warning>{details.error}</Note>:
                (details?.administrators||[]).map(admin=><div className="ra-set-admin-row" key={admin.id}><span className="ra-set-small-avatar">{String(admin.name||'AD').slice(0,2).toUpperCase()}</span>
                  <div><strong>{admin.name}</strong><small>@{admin.username}</small></div><span className={`ra-set-tag ${admin.verified?'is-success':''}`}>{admin.verified?'Verified':'Unverified'}</span></div>)}
              <h3 className="ra-set-mini-title">{txt(bm,'Sesi Log Masuk Semasa','Current Login Session')}</h3>
              <InfoRow label={txt(bm,'Dikeluarkan Pada','Issued At')}>{details?.currentSession?.issuedAt?new Date(details.currentSession.issuedAt).toLocaleString():'—'}</InfoRow>
              <InfoRow label={txt(bm,'Luput Pada','Expires At')}>{details?.currentSession?.expiresAt?new Date(details.currentSession.expiresAt).toLocaleString():'—'}</InfoRow>
              <Note>{txt(bm,'Sesi peranti lain tidak disenaraikan kerana sistem semasa menggunakan JWT tanpa daftar sesi berpusat.','Other-device sessions cannot be listed because this system uses JWT without a central session registry.')}</Note>
              <div className="ra-set-actions"><Btn icon="refresh" onClick={()=>loadExtra('access')}>{txt(bm,'Muat Semula','Refresh')}</Btn></div>
            </SettingsCard>
          </>}

          {selected==='preferences'&&<SettingsCard title={txt(bm,'Keutamaan Portal','Portal Preferences')} icon="settings" description={txt(bm,'Keutamaan disimpan pada akaun pentadbir dalam PostgreSQL.','Preferences are saved to your administrator account in PostgreSQL.')}>
            <div className="ra-set-fields">
              <Field label={txt(bm,'Kepadatan Paparan','Display Density')} hint={txt(bm,'Compact mengurangkan jarak pada komponen Admin.','Compact reduces spacing across Admin components.')}>
                <select value={preferences.density} onChange={e=>setPreferences(v=>({...v,density:e.target.value}))}>
                  <option value="comfortable">Comfortable</option><option value="compact">Compact</option>
                </select></Field>
              <Field label={txt(bm,'Bahasa Lalai','Preferred Language')} hint={txt(bm,'Disimpan dalam akaun. Gunakan toggle BM/EN di header untuk menukar bahasa semasa.','Saved in your account. Use the BM/EN header toggle to change the current display language.')}>
                <select value={preferences.defaultLanguage} onChange={e=>setPreferences(v=>({...v,defaultLanguage:e.target.value}))}>{LANGS.map(x=><option key={x} value={x}>{x==='EN'?'English':'Bahasa Melayu'}</option>)}</select></Field>
              <Field label={txt(bm,'Baris Jadual Pilihan','Preferred Table Page Size')} hint={txt(bm,'Keutamaan ini digunakan pada jadual Pelajar, Sekolah dan Rekod.','Saved preference; applies to Students, Schools and Backup & Recovery tables.')}>
                <select value={preferences.pageSize} onChange={e=>setPreferences(v=>({...v,pageSize:Number(e.target.value)}))}>
                  {[5,10,20].map(n=><option value={n} key={n}>{n} rows</option>)}</select></Field>
            </div>
            <label className="ra-set-switch-row"><span><strong>{txt(bm,'Kurangkan Animasi','Reduce Motion')}</strong><small>{txt(bm,'Kurangkan transisi dan animasi dalam portal.','Reduce transitions and animations in the Admin Portal.')}</small></span>
              <input type="checkbox" checked={preferences.reducedMotion} onChange={e=>setPreferences(v=>({...v,reducedMotion:e.target.checked}))}/></label>
            <div className="ra-set-actions"><Btn icon="check" kind="gold" loading={saving==='preferences'} onClick={savePreferences}>{txt(bm,'Simpan Keutamaan','Save Preferences')}</Btn></div>
          </SettingsCard>}

          {selected==='data'&&<>
            <SettingsCard title={txt(bm,'Data & Rekod','Data & Records')} icon="database" description={txt(bm,'Jumlah sebenar daripada database RESYNQ.','Live statistics from the RESYNQ database.')}>
              {details?.error?<Note warning>{details.error}</Note>:<div className="ra-set-stats">
                {[['Students',details?.stats?.students],['Schools',details?.stats?.schools],['Saved Records',details?.stats?.records],['Completed',details?.stats?.completed]].map(([label,v])=><div key={label}><strong>{details?fmt(v):'—'}</strong><span>{label}</span></div>)}
              </div>}
              <div className="ra-set-actions"><Btn icon="refresh" onClick={()=>loadExtra('data')}>{txt(bm,'Muat Semula','Refresh Statistics')}</Btn></div>
            </SettingsCard>
            <SettingsCard title={txt(bm,'Eksport Data','Export Data')} icon="download" description={txt(bm,'Fail CSV menggunakan data sebenar, akses admin sahaja.','CSV files contain real records and require administrator authentication.')}>
              <div className="ra-set-download-grid">
                <Btn icon="users" loading={exporting==='students.csv'} onClick={()=>doExport('students.csv','resynq-students.csv')}>Students CSV</Btn>
                <Btn icon="school" loading={exporting==='schools.csv'} onClick={()=>doExport('schools.csv','resynq-schools.csv')}>Schools CSV</Btn>
                <Btn icon="database" loading={exporting==='records.csv'} onClick={()=>doExport('records.csv','resynq-records.csv')}>Records CSV</Btn>
                <Btn icon="download" kind="gold" loading={exporting==='snapshot.json'} onClick={()=>doExport('snapshot.json','resynq-data-snapshot.json')}>Snapshot JSON</Btn>
              </div>
              <Note>{txt(bm,'Fail yang dieksport boleh mengandungi maklumat pelajar. Snapshot JSON bukan dump PostgreSQL yang lengkap.','Exports may contain student information. The JSON snapshot is not a complete PostgreSQL database dump.')}</Note>
            </SettingsCard>
          </>}

          {selected==='backup'&&<>
            <SettingsCard title={txt(bm,'Sandaran & Pemulihan','Backup & Recovery')} icon="database" description={txt(bm,'Muat turun salinan rekod RESYNQ untuk simpanan manual.','Download a data-only copy of RESYNQ records for manual safekeeping.')}>
              <div className="ra-set-backup-hero"><AdminIcon name="database" size={40}/><div><strong>{txt(bm,'Eksport Snapshot RESYNQ','RESYNQ Data Snapshot')}</strong><p>{txt(bm,'Termasuk sekolah, pelajar dan rekod tanpa kata laluan atau API key.','Includes schools, students and records without passwords or API keys.')}</p></div>
                <Btn kind="gold" icon="download" loading={exporting==='snapshot.json'} onClick={()=>doExport('snapshot.json','resynq-data-snapshot.json')}>{txt(bm,'Muat Turun','Download')}</Btn>
              </div>
              <div className="ra-set-info-stack"><InfoRow label={txt(bm,'Rekod RESYNQ','RESYNQ Records')}>{details?.stats?.records == null?'—':fmt(details.stats.records)}</InfoRow>
                <InfoRow label={txt(bm,'Backup Automatik','Automated Backup')}>{txt(bm,'Belum disediakan','Not configured')}</InfoRow>
                <InfoRow label={txt(bm,'Pemulihan Automatik','Automatic Restore')}>{txt(bm,'Tidak tersedia','Not available')}</InfoRow></div>
              <Note warning>{txt(bm,'Snapshot ini untuk eksport sahaja. Ia tidak mengandungi struktur penuh PostgreSQL, dan tidak boleh dipulihkan terus dengan satu klik.','This snapshot is an export, not a complete PostgreSQL backup. One-click database restore is not available.')}</Note>
              <div className="ra-set-actions"><Link to="/admin/records" className="ra-set-btn ra-set-btn--outline"><AdminIcon name="arrow" size={18}/>{txt(bm,'Lihat Rekod Sandaran','View Saved Records')}</Link></div>
            </SettingsCard>
          </>}

          {selected==='notifications'&&<>
            <SettingsCard title={txt(bm,'Keutamaan Pemberitahuan','Notification Preferences')} icon="bell" description={txt(bm,'Simpan pilihan jenis makluman pada akaun Admin.','Save which notification categories you want to monitor.')}>
              {[{key:'recordActivity',en:'New / Updated Records',ms:'Rekod Baharu / Dikemas Kini',detail:'Saved record activity'},
                {key:'draftActivity',en:'Draft Record Activity',ms:'Aktiviti Rekod Draf',detail:'Draft activity monitoring'},
                {key:'adminAlerts',en:'Administrator Alerts',ms:'Makluman Pentadbir',detail:'Administrative events'}].map(item=><label key={item.key} className="ra-set-switch-row">
                <span><strong>{txt(bm,item.ms,item.en)}</strong><small>{item.detail}</small></span>
                <input type="checkbox" checked={Boolean(notifications[item.key])} onChange={e=>setNotifications(v=>({...v,[item.key]:e.target.checked}))}/></label>)}
              <Note>{txt(bm,'Pilihan disimpan dalam database. Push/email delivery belum dipasang; aktiviti terkini boleh dilihat di bawah.','Preferences are saved in PostgreSQL. Push/email delivery is not implemented; recent activity is shown below.')}</Note>
              <div className="ra-set-actions"><Btn kind="gold" icon="check" loading={saving==='notifications'} onClick={saveNotifications}>{txt(bm,'Simpan Pilihan','Save Notification Settings')}</Btn></div>
            </SettingsCard>
            <SettingsCard title={txt(bm,'Aktiviti Rekod Terkini','Recent Record Activity')} icon="clock" description={txt(bm,'Rekod terkini daripada RESYNQ.','Latest records saved in RESYNQ.')}>
              {details?.error?<Note warning>{details.error}</Note>:!details?.records?.length?<p className="ra-set-muted">{txt(bm,'Tiada aktiviti lagi.','No recent activity.')}</p>:
                details.records.filter(r=>notifications.draftActivity || String(r.status).toUpperCase()!=='DRAFT').map(r=><div className="ra-set-activity" key={r.backup_id}>
                  <AdminIcon name="book" size={19}/><div><strong>{r.title || 'Untitled'}</strong><small>{r.school_name} · {r.created_at?new Date(r.created_at).toLocaleDateString():'—'}</small></div>
                  <span className="ra-set-tag">{r.status}</span></div>)}
              <div className="ra-set-actions"><Btn icon="refresh" onClick={()=>loadExtra('notifications')}>{txt(bm,'Refresh Aktiviti','Refresh Activity')}</Btn><Link to="/admin/records" className="ra-set-btn ra-set-btn--outline">{txt(bm,'Semua Rekod','All Records')}</Link></div>
            </SettingsCard>
          </>}

          {selected==='integration'&&<>
            <SettingsCard title={txt(bm,'Sistem & Integrasi','System & Integration')} icon="refresh" description={txt(bm,'Status disemak melalui backend RESYNQ.','Live checks performed through the RESYNQ backend.')}>
              {details?.error?<Note warning>{details.error}</Note>:<>
                <div className="ra-set-system-grid"><div><AdminIcon name="check-circle" size={23}/><span>Admin API</span><strong>{details?.api||'—'}</strong></div>
                  <div><AdminIcon name="check-circle" size={23}/><span>PostgreSQL</span><strong>{details?.postgres||'—'}</strong></div></div>
                <div className="ra-set-info-stack"><InfoRow label="Database">{details?.database}</InfoRow>
                  <InfoRow label="Server Time">{details?.serverTime?new Date(details.serverTime).toLocaleString():'—'}</InfoRow>
                  <InfoRow label="OpenAI API Key">{details?.integrations?.openAiApiKeyConfigured?'Configured':'Not configured'}</InfoRow>
                  <InfoRow label="KPM API">{details?.integrations?.kpmApi}</InfoRow>
                  <InfoRow label="AINS Database">{details?.integrations?.ainsDatabase}</InfoRow>
                  <InfoRow label="Browser Companion">{details?.integrations?.browserExtension}</InfoRow>
                  <InfoRow label="Automated Backups">{details?.automatedBackups}</InfoRow></div>
              </>}
              <div className="ra-set-actions"><Btn icon="refresh" onClick={()=>loadExtra('integration')}>{txt(bm,'Semak Sambungan Semula','Run Connection Check')}</Btn></div>
              <Note>{txt(bm,'RESYNQ ialah sistem sandaran berasingan dan tidak membaca pangkalan data KPM secara terus.','RESYNQ operates independently and does not directly read the KPM/AINS database.')}</Note>
            </SettingsCard>
          </>}

          {selected==='about'&&<>
            <SettingsCard title={txt(bm,'Mengenai RESYNQ','About RESYNQ')} icon="info" description={txt(bm,'Sistem kesinambungan rekod bacaan untuk PPD Besut.','Reading-record continuity and backup for PPD Besut.')}>
              <div className="ra-set-about-brand"><strong>R</strong><span>RESYNQ</span><small>BACKUP · RECOVER · CONTINUE</small></div>
              <div className="ra-set-info-stack"><InfoRow label="Project">RESYNQ</InfoRow><InfoRow label="Organization">PPD Besut</InfoRow>
                <InfoRow label="Admin Settings UI">v3.6</InfoRow><InfoRow label="Data Source">RESYNQ PostgreSQL</InfoRow>
                <InfoRow label="Platform">React · Express · PostgreSQL</InfoRow></div>
              <Note>{txt(bm,'RESYNQ menyimpan rekod yang disediakan pengguna dan tidak mewakili rekod rasmi AINS/KPM.','RESYNQ stores user-provided records. Its stored data is not the official AINS/KPM record of submission.')}</Note>
              <div className="ra-set-actions"><Link className="ra-set-btn ra-set-btn--gold" to="/admin">{txt(bm,'Kembali ke Dashboard','Back to Dashboard')}</Link></div>
            </SettingsCard>
          </>}
          </>}
      </div>
    </div>
  </div>;
}
