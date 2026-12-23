/** RESYNQ Admin Portal | use inside existing <BrowserRouter> and LanguageProvider> */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import AdminIcon from './components/AdminIcons.jsx';
import GoldNavIcon from './components/GoldNavIcon.jsx';
import PremiumMetricIcon from './components/PremiumMetricIcon.jsx';
import { adminApi, buildQuery, downloadRecordsCsv } from './api/adminApi.js';
import studentRecordsBanner from './assets/student-records-banner.png';
import adminCampusBanner from './assets/admin-campus.png';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import './AdminPortal.css';

const NAV = [
  ['/', 'home', 'Dashboard', 'Papan Pemuka'],
  ['/students', 'users', 'Student Records', 'Rekod Pelajar'],
  ['/schools', 'layers', 'School Management', 'Pengurusan Sekolah'],
  ['/records', 'database', 'Backup & Recovery', 'Sandaran & Pemulihan'],
  ['/analytics', 'chart', 'Analytics', 'Analitik'],
  ['/settings', 'settings', 'Settings', 'Tetapan'],
];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const L = (bm, malay, english) => bm ? malay : english;
// Canonical KPI wording. Reuse this across Dashboard, Student Records,
// School Management and Backup & Recovery for consistent labels.
const KPI_COPY = Object.freeze({
  registeredStudents: ['Pelajar Berdaftar', 'Registered Students'],
  verifiedStudents: ['Pelajar Disahkan', 'Verified Students'],
  totalSchools: ['Jumlah Sekolah', 'Total Schools'],
  backupRecords: ['Rekod Sandaran', 'Backup Records'],
  completedRecords: ['Rekod Selesai', 'Completed Records'],
  draftRecords: ['Rekod Draf', 'Draft Records'],
  schoolsWithRecords: ['Sekolah dengan Rekod', 'Schools With Records'],
});
const metricLabel = (bm, key) => {
  const label = KPI_COPY[key];
  return label ? L(bm, label[0], label[1]) : key;
};
const nfmt = (num, bm) => new Intl.NumberFormat(bm ? 'ms-MY' : 'en-MY').format(Number(num) || 0);
const fmtDate = (value, bm) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(bm ? 'ms-MY' : 'en-MY', { dateStyle:'medium' }).format(date);
};
function useAdminData(path, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!enabled) { setLoading(false); return undefined; }
    const ctrl = new AbortController();
    setLoading(true); setError('');
    adminApi(path, { signal: ctrl.signal })
      .then(v => { if (!ctrl.signal.aborted) setData(v); })
      .catch(e => { if (!ctrl.signal.aborted) setError(e.message); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [path, revision, enabled]);
  return { data, loading, error, refresh: () => setRevision(x => x + 1) };
}
// Persistent Admin table page size. Settings saves the value and emits a change event.
function useAdminPageSize(fallback=5) {
  const read = () => {
    try { const n=Number(localStorage.getItem('resynq-admin-page-size')); return [5,10,20].includes(n)?n:fallback; }
    catch { return fallback; }
  };
  const [value,setValue]=useState(read);
  useEffect(()=>{
    const onChanged=e=>{ const n=Number(e.detail?.pageSize);if([5,10,20].includes(n))setValue(n); };
    window.addEventListener('resynq-admin-preferences',onChanged);
    return ()=>window.removeEventListener('resynq-admin-preferences',onChanged);
  },[]);
  return value;
}
function StateView({ loading, error, children, retry }) {
  if (loading && !children) return <div className="ra-state"><span className="ra-spinner"/> Loading RESYNQ data…</div>;
  if (error) return <div className="ra-state ra-state--error" role="alert"><AdminIcon name="warning"/> {error}
    {retry && <button type="button" onClick={retry}>Retry</button>}</div>;
  return children || null;
}
function SectionTitle({ icon, title, right }) {
  return <div className="ra-section-title"><span className="ra-section-title__left"><AdminIcon name={icon} size={24}/><h2>{title}</h2></span>{right}</div>;
}
function StatusPill({ status = '' }) {
  const text = String(status || 'Unknown');
  const code = text.toUpperCase();
  const type = code === 'COMPLETED' ? 'success' : code === 'DRAFT' ? 'warning' : 'neutral';
  return <span className={`ra-pill ra-pill--${type}`}>{text}</span>;
}
function SectionPanel({ children, className = '' }) { return <section className={`ra-card ${className}`}>{children}</section>; }
function NoData({ children }) { return <div className="ra-empty"><AdminIcon name="info" size={22}/><p>{children}</p></div>; }
function LoadingNumber({ value, loading, bm }) { return loading ? '—' : nfmt(value, bm); }
function SelectSchool({ value, onChange, schools, bm }) {
  return <label className="ra-inline-select"><AdminIcon name="school" size={17}/>
    <select aria-label={L(bm,'Tapis mengikut sekolah','Filter by school')} value={value} onChange={e => onChange(e.target.value)}>
      <option value="all">{L(bm,'Semua Sekolah','All Schools')}</option>
      {(schools || []).map(s => <option key={s.school_id} value={String(s.school_id)}>{s.school_name}</option>)}
    </select><AdminIcon name="chevron" size={16}/></label>;
}
function AddSchoolModal({ onClose, onSuccess, bm }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); const f = e => { if (e.key === 'Escape') onClose(); }; document.addEventListener('keydown',f); return () => document.removeEventListener('keydown',f); }, [onClose]);
  async function submit(e) {
    e.preventDefault(); setSaving(true); setError('');
    try { await adminApi('/schools',{ method:'POST',body:{schoolName:name,schoolCode:code} }); onSuccess(); onClose(); }
    catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }
  return <div className="ra-dialog-backdrop" onMouseDown={e => { if(e.target===e.currentTarget) onClose(); }}>
    <div className="ra-dialog" role="dialog" aria-modal="true" aria-labelledby="ra-add-school-title">
      <div className="ra-dialog__head"><h2 id="ra-add-school-title">{L(bm,'Tambah Sekolah','Add School')}</h2>
        <button type="button" className="ra-icon-btn" aria-label="Close" onClick={onClose}><AdminIcon name="close"/></button></div>
      <p className="ra-mutep">{L(bm,'Daftar sekolah yang mengambil bahagian dalam RESYNQ PPD Besut.','Register a participating school within RESYNQ PPD Besut.')}</p>
      <form onSubmit={submit} className="ra-dialog__form">
        <label>{L(bm,'Nama Sekolah','School Name')}<input ref={inputRef} required minLength={4} maxLength={140} value={name} onChange={e=>setName(e.target.value)} placeholder="SMK ..." /></label>
        <label>{L(bm,'Kod Sekolah','School Code')}<input required minLength={3} maxLength={32} value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g,''))} placeholder="TBA1234" /></label>
        {error && <p className="ra-form-error" role="alert">{error}</p>}
        <div className="ra-dialog__actions"><button type="button" className="ra-btn ra-btn--outline" onClick={onClose}>{L(bm,'Batal','Cancel')}</button>
          <button type="submit" className="ra-btn ra-btn--gold" disabled={saving}><AdminIcon name="plus" size={17}/>{saving ? 'Saving…' : L(bm,'Tambah Sekolah','Add School')}</button></div>
      </form>
    </div>
  </div>;
}
function MonthChart({ points, bm }) {
  // The chart uses only the RESYNQ API values. Never use example/demo figures.
  const counts = MONTHS.map((_, index) =>
    Math.max(0, Number(points?.find(p => Number(p.month) === index + 1)?.count) || 0)
  );
  const maxCount = Math.max(0, ...counts);
  const magnitude = maxCount <= 10 ? 1 : 10 ** Math.floor(Math.log10(maxCount / 4));
  const interval = maxCount === 0 ? 1 : Math.max(1, Math.ceil(maxCount / (4 * magnitude)) * magnitude);
  const ceiling = interval * 4;
  const left = 58, right = 18, top = 12, bottom = 34;
  const width = 780, height = 224;
  const innerW = width - left - right;
  const innerH = height - top - bottom;
  const coords = counts.map((count, i) => ({
    x: left + (i * innerW) / (MONTHS.length - 1),
    y: top + innerH - (count / ceiling) * innerH,
    count,
  }));
  const path = coords.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
  const fillPath = `${path} L ${coords[coords.length - 1].x} ${top + innerH} L ${left} ${top + innerH} Z`;
  const formatAxis = number => number >= 1000 ? new Intl.NumberFormat('en-MY', { notation: 'compact', maximumFractionDigits: 1 }).format(number) : nfmt(number, bm);
  const hasRecords = maxCount > 0;
  // Unique SVG IDs prevent gradient collisions between dashboard and analytics routes.
  const gradientId = React.useId().replace(/:/g, '_');

  return <div className="ra-line-chart">
    <svg viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={L(bm, 'Trend rekod yang disimpan setiap bulan dalam RESYNQ', 'Monthly RESYNQ records saved')}
      preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id={`ra-area-${gradientId}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#e4a13a" stopOpacity=".34"/>
          <stop offset="100%" stopColor="#f3dca9" stopOpacity=".045"/>
        </linearGradient>
      </defs>
      {[4, 3, 2, 1, 0].map(step => {
        const y = top + innerH - (step / 4) * innerH;
        return <g key={step}>
          <line x1={left} x2={width - right} y1={y} y2={y} stroke="#e8ddd2" strokeWidth="1"/>
          <text x={left - 12} y={y + 4} textAnchor="end" fill="#65778c" fontSize="13">{formatAxis(interval * step)}</text>
        </g>;
      })}
      {hasRecords && <>
        <path d={fillPath} fill={`url(#ra-area-${gradientId})`}/>
        <path d={path} fill="none" stroke="#c78316" strokeWidth="2.75" strokeLinejoin="round" strokeLinecap="round"/>
        {coords.map((point, i) => <circle key={MONTHS[i]} cx={point.x} cy={point.y} r="4.3"
          fill="#fffcf6" stroke="#c78316" strokeWidth="2.3">
          <title>{`${MONTHS[i]}: ${nfmt(point.count, bm)} ${L(bm, 'rekod', 'records')}`}</title>
        </circle>)}
      </>}
      {MONTHS.map((month, i) => <text key={month} x={coords[i].x} y={height - 9} textAnchor="middle"
        fill="#233750" fontSize="12.5">{month}</text>)}
    </svg>
    {!hasRecords && <div className="ra-line-chart__empty">{L(bm,'Belum ada rekod disimpan untuk tahun ini.','No records saved this year yet.')}</div>}
  </div>;
}

function SmallMeter({ label, value, max, bm }) {
  const percent = max ? Math.max(0,Math.min(100,(value/max)*100)) : 0;
  return <div className="ra-meter"><div className="ra-meter__text"><span>{label}</span><strong>{nfmt(value,bm)}</strong></div>
    <div className="ra-meter__track"><div style={{width:`${percent}%`}}/></div></div>;
}
function Dashboard({ bm, schools, refreshSchools }) {
  const navigate = useNavigate();
  const [schoolId, setSchoolId] = useState('all');
  const [year, setYear] = useState(new Date().getFullYear());
  const [addOpen, setAddOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const { data, loading, error, refresh } = useAdminData(`/overview${buildQuery({ schoolId, year })}`);

  const kpis = [
    { icon: 'users', label: metricLabel(bm, 'registeredStudents'), value: data?.stats?.registeredStudents, to: '/admin/students' },
    { icon: 'school', label: metricLabel(bm, 'totalSchools'), value: data?.stats?.participatingSchools, to: '/admin/schools' },
    { icon: 'database', label: metricLabel(bm, 'backupRecords'), value: data?.stats?.backupRecords, to: '/admin/records' },
    { icon: 'file', label: metricLabel(bm, 'draftRecords'), value: data?.stats?.draftRecords, to: '/admin/records?status=DRAFT' },
  ];
  const completed = Number(data?.stats?.completedRecords) || 0;
  const completionRate = data ? Math.min(100, Math.max(0, Number(data?.stats?.completionRate) || 0)) : 0;
  const healthOk = !loading && !error && Boolean(data);
  const dbConnected = healthOk && data?.health?.database === 'connected';
  const apiReady = healthOk && data?.health?.adminApi === 'ready';

  async function exportCsv() {
    setExportError(''); setExporting(true);
    try { await downloadRecordsCsv({ schoolId }); }
    catch (e) { setExportError(e.message); }
    finally { setExporting(false); }
  }

  return <>
    <section className="ra-hero" aria-labelledby="ra-admin-welcome">
      <div className="ra-hero__copy">
        <p>{L(bm,'SELAMAT DATANG KE PORTAL ADMIN RESYNQ','WELCOME TO RESYNQ ADMIN PORTAL')} <span/></p>
        <h1 id="ra-admin-welcome">{L(bm,'Selamat Datang,','Welcome,')} <em>{L(bm,'Pentadbir','Administrator')}</em></h1>
        <div>{L(bm,'Pantau sekolah dan kesinambungan rekod bacaan di PPD Besut.','Oversee participating schools and reading-record continuity across PPD Besut.')}</div>
      </div>
    </section>

    <div className="ra-dashboard-controls">
      <div className="ra-dashboard-feedback">
        {error ? <div className="ra-dashboard-error" role="alert">
          <AdminIcon name="warning" size={19}/><span>{error}</span>
          <button type="button" onClick={refresh}>{L(bm,'Cuba Lagi','Retry')}</button>
        </div> : <span className="ra-filter-caption"><AdminIcon name="filter" size={16}/>
          {loading ? L(bm,'Sedang mengemas kini data...','Loading dashboard data...') : L(bm,'Data RESYNQ sahaja','RESYNQ data only')}
        </span>}
      </div>
      <div className="ra-dashboard-control-actions">
        <SelectSchool value={schoolId} onChange={setSchoolId} schools={schools} bm={bm}/>
        <button type="button" className="ra-refresh" disabled={loading} onClick={refresh}>
          <AdminIcon name="refresh" size={17}/>{L(bm,'Muat Semula','Refresh')}
        </button>
      </div>
    </div>

    <div className="ra-kpi-grid">
      {kpis.map(item => <button className="ra-kpi" type="button" key={item.to} onClick={() => navigate(item.to)}>
        <span className="ra-kpi__icon"><PremiumMetricIcon name={item.icon} size={43}/></span>
        <span className="ra-kpi__divider" aria-hidden="true"/>
        <span className="ra-kpi__copy"><span>{item.label}</span><strong>{loading ? '…' : data ? nfmt(item.value, bm) : '—'}</strong></span>
        <AdminIcon className="ra-kpi__arrow" name="arrow" size={17}/>
      </button>)}
    </div>

    <div className="ra-main-panels">
      <SectionPanel className="ra-trend-panel">
        <SectionTitle icon="chart" title={L(bm,'Trend Rekod Disimpan','Monthly Saved Records')}
          right={<label className="ra-select-pill"><span>{L(bm,'Tahun','Year')}</span>
            <select aria-label="Year" value={year} onChange={e=>setYear(Number(e.target.value))}>
              {Array.from({length:5},(_,i)=>new Date().getFullYear()-i).map(v=><option key={v} value={v}>{v}</option>)}
            </select><AdminIcon name="chevron" size={16}/>
          </label>}/>
        {loading ? <div className="ra-chart-loading" aria-label="Loading chart"/> :
          error ? <NoData>{L(bm,'Carta tidak tersedia sehingga sambungan data dipulihkan.','Chart unavailable until the data connection is restored.')}</NoData> :
          <MonthChart points={data?.monthly} bm={bm}/>}
        <p className="ra-footnote">{L(bm,'Berdasarkan tarikh rekod disimpan dalam RESYNQ, bukan tarikh bacaan atau data AINS.','Based on RESYNQ record creation dates, not reading dates or AINS data.')}</p>
      </SectionPanel>

      <SectionPanel className="ra-recent-panel">
        <SectionTitle icon="clock" title={L(bm,'Rekod Disimpan Terkini','Recently Saved Records')}
          right={<Link className="ra-textlink" to="/admin/records">{L(bm,'Lihat Semua','View All')} <AdminIcon name="arrow" size={17}/></Link>}/>
        <div className="ra-activity-list">
          {loading ? <div className="ra-state"><span className="ra-spinner"/></div> :
            error ? <NoData>{L(bm,'Tidak dapat memuatkan rekod terkini.','Unable to load recent records.')}</NoData> :
            data?.recent?.length ? data.recent.slice(0,4).map((record,index) => <div className="ra-activity" key={record.backup_id ?? index}>
              <span className="ra-activity__icon"><AdminIcon name="book" size={23}/></span>
              <span className="ra-activity__copy">
                <strong>{record.title || L(bm,'Rekod tanpa tajuk','Untitled reading record')}</strong>
                <small>{record.school_name || L(bm,'Sekolah tidak diketahui','Unknown school')} · {fmtDate(record.saved_at,bm)}</small>
              </span>
              <div className="ra-activity__right"><StatusPill status={record.status}/></div>
            </div>) : <NoData>{L(bm,'Belum ada rekod bacaan.','No reading records yet.')}</NoData>}
        </div>
      </SectionPanel>
    </div>

    <div className="ra-bottom-panels">
      <SectionPanel className="ra-readiness-panel">
        <SectionTitle icon="shield" title={L(bm,'Status Sistem & Rekod','System & Record Readiness')}/>
        <div className="ra-system">
          <div className="ra-ring" style={{'--ra-progress': `${completionRate}%`}} role="img"
            aria-label={data ? `${completionRate}% completed reading records` : 'Record readiness unavailable'}>
            <div><strong>{loading ? '…' : data ? `${completionRate}%` : '—'}</strong>
              <span>{L(bm,'Rekod Selesai','Completed Records')}</span></div>
          </div>
          <div className="ra-system__list">
            <div><AdminIcon name={dbConnected?'check':'info'} size={19}/><span>{L(bm,'Sambungan Pangkalan Data','Database Connection')}</span>
              <b className={dbConnected?'ra-health--success':'ra-health--unknown'}>{dbConnected?L(bm,'Berhubung','Connected'):L(bm,'Tidak Tersedia','Unavailable')}</b></div>
            <div><AdminIcon name={apiReady?'check':'info'} size={19}/><span>{L(bm,'API Pentadbir','Admin API')}</span>
              <b className={apiReady?'ra-health--success':'ra-health--unknown'}>{apiReady?L(bm,'Aktif','Online'):L(bm,'Tidak Tersedia','Unavailable')}</b></div>
            <div><AdminIcon name="database" size={19}/><span>{L(bm,'Rekod Lengkap','Completed Records')}</span>
              <strong>{data ? nfmt(completed,bm) : '—'}</strong></div>
            <div><AdminIcon name="database" size={19}/><span>{L(bm,'Sandaran Server / Storan','Server Backup / Storage')}</span>
              <strong>{L(bm,'Belum Dipantau','Not monitored')}</strong></div>
          </div>
        </div>
      </SectionPanel>

      <SectionPanel className="ra-quick-panel">
        <SectionTitle icon="bolt" title={L(bm,'Tindakan Pantas','Quick Actions')}/>
        <div className="ra-quick-grid">
          <button type="button" className="ra-quick ra-quick--primary" onClick={()=>setAddOpen(true)}>
            <AdminIcon name="plus" size={33}/><span>{L(bm,'Tambah Sekolah','Add School')}</span></button>
          <button type="button" className="ra-quick" disabled={exporting} onClick={exportCsv}>
            <AdminIcon name="download" size={31}/><span>{exporting?'Exporting…':L(bm,'Eksport Laporan','Export Report')}</span></button>
          <button type="button" className="ra-quick" onClick={()=>navigate('/admin/records?status=DRAFT')}>
            <AdminIcon name="file" size={30}/><span>{L(bm,'Semak Rekod Draf','Review Draft Records')}</span></button>
        </div>
        {exportError && <p className="ra-form-error" role="alert">{exportError}</p>}
      </SectionPanel>
    </div>
    {addOpen && <AddSchoolModal bm={bm} onClose={()=>setAddOpen(false)} onSuccess={()=>{refresh();refreshSchools();}}/>}
  </>;
}

function PageHead({ title, subtitle, icon, right }) {return <div className="ra-pagehead"><div><p>RESYNQ · PPD BESUT</p><h1><AdminIcon name={icon} size={27}/> {title}</h1><span>{subtitle}</span></div>{right}</div>;}
function Pager({ page,total,pageSize,onChange,bm }) {
  const pages=Math.max(1,Math.ceil((Number(total)||0)/pageSize));
  return <div className="ra-pager"><span>{L(bm,'Jumlah','Total')}: {total ?? 0}</span><div><button type="button" disabled={page<=1} onClick={()=>onChange(page-1)}>‹</button><b>{page} / {pages}</b><button type="button" disabled={page>=pages} onClick={()=>onChange(page+1)}>›</button></div></div>;
}
function StudentVerification({ verified, bm }) {
  return <span className={`ra-verify ${verified ? 'ra-verify--yes' : 'ra-verify--no'}`}>
    <AdminIcon name={verified ? 'check-circle' : 'clock'} size={14}/>
    {verified ? L(bm,'Disahkan','Verified') : L(bm,'Belum Disahkan','Unverified')}
  </span>;
}
function StudentDetailsModal({ student, onClose, onSchoolFilter, bm }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!student) return null;
  return <div className="ra-dialog-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="ra-dialog ra-student-dialog" role="dialog" aria-modal="true" aria-label={L(bm,'Butiran Pelajar','Student Details')}>
      <div className="ra-dialog__head"><h2>{L(bm,'Butiran Pelajar','Student Details')}</h2>
        <button type="button" className="ra-icon-btn" aria-label="Close" onClick={onClose}><AdminIcon name="close"/></button>
      </div>
      <div className="ra-student-dialog__identity"><span className="ra-student-avatar">{studentInitials(student.name)}</span><div>
        <strong>{student.name}</strong><small>{student.email || '—'}</small></div>
      </div>
      <dl className="ra-student-dialog__details">
        <div><dt>{L(bm,'Sekolah','School')}</dt><dd>{student.school_name || '—'}</dd></div>
        <div><dt>{L(bm,'Kod Sekolah','School Code')}</dt><dd>{student.school_code || '—'}</dd></div>
        <div><dt>{L(bm,'Status','Verification')}</dt><dd><StudentVerification verified={student.is_verified} bm={bm}/></dd></div>
        <div><dt>{L(bm,'Rekod RESYNQ','RESYNQ Records')}</dt><dd>{nfmt(student.record_count,bm)}</dd></div>
        <div><dt>{L(bm,'Rekod Terakhir Disimpan','Last Record Saved')}</dt><dd>{fmtDate(student.last_saved_at,bm)}</dd></div>
        <div><dt>{L(bm,'Tarikh Daftar','Registered')}</dt><dd>{fmtDate(student.created_at,bm)}</dd></div>
      </dl>
      <div className="ra-dialog__actions"><button type="button" className="ra-btn ra-btn--outline" onClick={onClose}>{L(bm,'Tutup','Close')}</button>
        {student.school_id != null && <button type="button" className="ra-btn ra-btn--gold" onClick={() => { onSchoolFilter(String(student.school_id)); onClose(); }}>
          <AdminIcon name="school" size={17}/>{L(bm,'Lihat Pelajar Sekolah','View School Students')}</button>}
      </div>
    </div>
  </div>;
}
function studentInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'ST';
}
function StudentDistribution({ schools, bm, onSchoolSelect, onViewSchools }) {
  const ordered = [...(schools || [])].filter(s => Number(s.student_count) > 0)
    .sort((a, b) => Number(b.student_count) - Number(a.student_count));
  const sum = ordered.reduce((v, s) => v + Number(s.student_count || 0), 0);
  const top = ordered.slice(0, 4).map(s => ({...s, count: Number(s.student_count)}));
  const rest = ordered.slice(4).reduce((v, s) => v + Number(s.student_count || 0), 0);
  const segments = [...top, ...(rest ? [{school_id:null,school_name:L(bm,'Sekolah Lain','Other Schools'), count:rest, other:true}] : [])];
  const palette = ['#a76908', '#dfa037', '#f2bf72', '#f7d9a8', '#f5e7d0'];
  let position = 0;
  const slices = segments.map((part, i) => {
    const start = position;
    position += (part.count / Math.max(sum,1)) * 100;
    return `${palette[i]} ${start.toFixed(3)}% ${position.toFixed(3)}%`;
  });
  const ring = sum ? `conic-gradient(${slices.join(', ')})` : '#f0e6d9';
  return <SectionPanel className="ra-distribution">
    <SectionTitle icon="chart" title={L(bm,'Taburan Mengikut Sekolah','School Distribution')}/>
    <div className="ra-distribution__donut" style={{background:ring}} role="img" aria-label={`${nfmt(sum,bm)} ${L(bm,'pelajar dalam taburan sekolah','students across schools')}`}>
      <div><strong>{nfmt(sum,bm)}</strong><span>{L(bm,'Pelajar','Students')}</span></div>
    </div>
    {sum > 0 ? <div className="ra-distribution__legend">{segments.map((part,i) =>
      <button type="button" key={part.school_id || 'others'} className="ra-distribution__legend-row"
        disabled={part.other} onClick={() => onSchoolSelect(String(part.school_id))}>
        <i style={{backgroundColor:palette[i]}}/>
        <span title={part.school_name}>{part.school_name}</span>
        <strong>{nfmt(part.count,bm)}</strong><small>{(part.count / sum * 100).toFixed(1)}%</small>
      </button>
    )}</div> : <NoData>{L(bm,'Tiada akaun pelajar untuk dipaparkan.','No registered students to distribute yet.')}</NoData>}
    <button className="ra-distribution__button" type="button" onClick={onViewSchools}>
      <AdminIcon name="chart" size={17}/>{L(bm,'Lihat Maklumat Sekolah','View School Breakdown')}<AdminIcon name="arrow" size={17}/>
    </button>
  </SectionPanel>;
}
function StudentsPage({ bm, schools }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialSearch = params.get('q') || '';
  const [query, setQuery] = useState(initialSearch);
  const [searchedQuery, setSearchedQuery] = useState(initialSearch);
  const [schoolId, setSchoolId] = useState(params.get('schoolId') || 'all');
  const [verification, setVerification] = useState('all');
  const [studentSort, setStudentSort] = useState('newest');
  const [schoolSort, setSchoolSort] = useState('students');
  const [schoolCoverage, setSchoolCoverage] = useState('all');
  const [view, setView] = useState(params.get('view') === 'school' ? 'school' : 'all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const pageSize = useAdminPageSize(7);

  useEffect(() => {
    const handle = window.setTimeout(() => setSearchedQuery(query.trim()), 300);
    return () => window.clearTimeout(handle);
  }, [query]);

  const students = useAdminData(
    `/students${buildQuery({ q: searchedQuery, schoolId, verification, sort: studentSort, page, pageSize })}`,
    { enabled: view === 'all' }
  );
  const summary = useAdminData('/students/summary');
  const totals = summary.data?.stats;

  const schoolRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = (schools || []).filter(s => {
      if (schoolId !== 'all' && String(s.school_id) !== String(schoolId)) return false;
      if (schoolCoverage === 'with-students' && Number(s.student_count) === 0) return false;
      if (schoolCoverage === 'empty' && Number(s.student_count) > 0) return false;
      return !needle || `${s.school_name || ''} ${s.school_code || ''}`.toLowerCase().includes(needle);
    });
    return [...filtered].sort((a, b) => {
      if (schoolSort === 'name') return String(a.school_name || '').localeCompare(String(b.school_name || ''));
      if (schoolSort === 'records') return Number(b.record_count || 0) - Number(a.record_count || 0) || String(a.school_name).localeCompare(String(b.school_name));
      return Number(b.student_count || 0) - Number(a.student_count || 0) || String(a.school_name).localeCompare(String(b.school_name));
    });
  }, [schools, schoolId, schoolCoverage, schoolSort, query]);

  const totalItems = view === 'all' ? Number(students.data?.total || 0) : schoolRows.length;
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, pageCount);
  const shownSchoolRows = schoolRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const visiblePages = Array.from({ length: Math.min(5, pageCount) }, (_, i) => {
    const first = Math.max(1, Math.min(currentPage - 2, pageCount - 4));
    return first + i;
  });
  const pageStart = totalItems ? (currentPage - 1) * pageSize + 1 : 0;
  const pageEnd = Math.min(currentPage * pageSize, totalItems);

  function changeView(next) {
    setView(next);
    setQuery('');
    setSearchedQuery('');
    setSchoolId('all');
    setVerification('all');
    setPage(1);
  }
  function filterSchool(id) {
    setSchoolId(id);
    setView('all');
    setQuery('');
    setSearchedQuery('');
    setVerification('all');
    setPage(1);
  }
  function resetFilters() {
    setQuery('');
    setSearchedQuery('');
    setSchoolId('all');
    setVerification('all');
    setStudentSort('newest');
    setSchoolSort('students');
    setSchoolCoverage('all');
    setPage(1);
  }

  const metricCards = [
    { icon: 'users', label: metricLabel(bm, 'registeredStudents'), value: totals?.totalStudents, onClick: () => changeView('all') },
    { icon: 'shield', label: metricLabel(bm, 'verifiedStudents'), value: totals?.verifiedStudents, onClick: () => { changeView('all'); setVerification('verified'); } },
    { icon: 'school', label: metricLabel(bm, 'totalSchools'), value: totals?.participatingSchools, onClick: () => changeView('school') },
    { icon: 'file', label: metricLabel(bm, 'draftRecords'), value: totals?.draftRecords, onClick: () => navigate('/admin/records?status=DRAFT') },
  ];

  const currentFilters = schoolId !== 'all' || Boolean(query) || (view === 'all' ? verification !== 'all' || studentSort !== 'newest' : schoolCoverage !== 'all' || schoolSort !== 'students');

  return <div className="ra-students-page ra-directory-v23">
    <section className="ra-student-hero" aria-labelledby="ra-students-title">
      <img className="ra-student-hero__image" src={studentRecordsBanner} alt="" aria-hidden="true" draggable="false" />
      <div className="ra-student-hero__copy">
        <p>RESYNQ · PPD BESUT</p>
        <h1 id="ra-students-title"><span className="ra-student-hero__mark" aria-hidden="true"><AdminIcon name="users" size={26}/></span>{L(bm, 'Rekod Pelajar', 'Student Records')}</h1>
        <span>{L(bm, 'Urus pelajar berdaftar dan semak rekod mengikut sekolah.', 'A clear overview of registered students and their schools.')}</span>
      </div>
    </section>

    {summary.error && <div className="ra-student-notice" role="alert">
      <AdminIcon name="info" size={18}/>
      {L(bm, 'Statistik pelajar tidak tersedia. Semak API Admin.', 'Student statistics unavailable. Check the Admin API.')}
      <button type="button" onClick={summary.refresh}>{L(bm, 'Cuba Lagi', 'Retry')}</button>
    </div>}

    <div className="ra-student-kpis" aria-label={L(bm,'Ringkasan rekod pelajar','Student records summary')}>
      {metricCards.map(item => <button key={item.label} className="ra-student-kpi" type="button" onClick={item.onClick}>
        <span className="ra-student-kpi__icon"><PremiumMetricIcon name={item.icon} size={40}/></span>
        <span className="ra-student-kpi__content">
          <small>{item.label}</small>
          <strong>{summary.loading ? '…' : totals ? nfmt(item.value, bm) : '—'}</strong>
        </span>
        <AdminIcon name="arrow" size={15} className="ra-student-kpi__arrow"/>
      </button>)}
    </div>

    <div className="ra-students-layout">
      <section className="ra-directory-panel" aria-labelledby="ra-directory-title">
        <div className="ra-directory-panel__header">
          <div>
            <p className="ra-directory-eyebrow">{L(bm, 'DIREKTORI RESYNQ', 'RESYNQ DIRECTORY')}</p>
            <h2 id="ra-directory-title">{L(bm, 'Direktori Pelajar', 'Student Directory')}</h2>
            <span>{L(bm, 'Semua data adalah daripada RESYNQ sahaja.', 'Showing registered RESYNQ data only.')}</span>
          </div>
          <div className="ra-view-switch" role="group" aria-label={L(bm, 'Paparan direktori', 'Directory view')}>
            <button type="button" className={view === 'all' ? 'active' : ''} aria-pressed={view === 'all'} onClick={() => changeView('all')}>
              <AdminIcon name="list" size={17}/>{L(bm, 'Semua Pelajar', 'All Students')}
            </button>
            <button type="button" className={view === 'school' ? 'active' : ''} aria-pressed={view === 'school'} onClick={() => changeView('school')}>
              <AdminIcon name="layers" size={17}/>{L(bm, 'Mengikut Sekolah', 'Grouped by School')}
            </button>
          </div>
        </div>

        <div className="ra-directory-toolbar">
          <label className="ra-search-filter ra-students-search">
            <AdminIcon name="search" size={18}/>
            <input value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}
              placeholder={view === 'all'
                ? L(bm, 'Cari nama, emel atau sekolah...', 'Search student, email or school...')
                : L(bm, 'Cari nama atau kod sekolah...', 'Search school name or code...')}
              aria-label={L(bm, 'Cari direktori', 'Search directory')} />
          </label>
          <SelectSchool value={schoolId} onChange={id => { setSchoolId(id); setPage(1); }} schools={schools} bm={bm}/>
          {view === 'all' ? <>
            <label className="ra-inline-select"><AdminIcon name="shield" size={16}/>
              <select value={verification} onChange={e => { setVerification(e.target.value); setPage(1); }} aria-label="Verification filter">
                <option value="all">{L(bm, 'Semua Status', 'All Verification')}</option>
                <option value="verified">{L(bm, 'Disahkan', 'Verified')}</option>
                <option value="unverified">{L(bm, 'Belum Disahkan', 'Unverified')}</option>
              </select><AdminIcon name="chevron" size={14}/>
            </label>
            <label className="ra-inline-select"><AdminIcon name="sort" size={16}/>
              <select value={studentSort} onChange={e => { setStudentSort(e.target.value); setPage(1); }} aria-label="Sort students">
                <option value="newest">{L(bm, 'Daftar Terkini', 'Newest Registered')}</option>
                <option value="reading">{L(bm, 'Rekod Terkini', 'Recently Saved')}</option>
                <option value="name">{L(bm, 'Nama A–Z', 'Name A–Z')}</option>
                <option value="oldest">{L(bm, 'Daftar Terlama', 'Oldest Registered')}</option>
              </select><AdminIcon name="chevron" size={14}/>
            </label>
          </> : <>
            <label className="ra-inline-select"><AdminIcon name="users" size={16}/>
              <select value={schoolCoverage} onChange={e => { setSchoolCoverage(e.target.value); setPage(1); }} aria-label="School student coverage filter">
                <option value="all">{L(bm, 'Semua Sekolah', 'All Schools')}</option>
                <option value="with-students">{L(bm, 'Ada Pelajar', 'With Students')}</option>
                <option value="empty">{L(bm, 'Tiada Pelajar', 'No Students Yet')}</option>
              </select><AdminIcon name="chevron" size={14}/>
            </label>
            <label className="ra-inline-select"><AdminIcon name="sort" size={16}/>
              <select value={schoolSort} onChange={e => { setSchoolSort(e.target.value); setPage(1); }} aria-label="Sort schools">
                <option value="students">{L(bm, 'Pelajar Terbanyak', 'Most Students')}</option>
                <option value="records">{L(bm, 'Rekod Terbanyak', 'Most Records')}</option>
                <option value="name">{L(bm, 'Nama Sekolah A–Z', 'School Name A–Z')}</option>
              </select><AdminIcon name="chevron" size={14}/>
            </label>
          </>}
        </div>

        <div className="ra-directory-tablemeta">
          <div><strong>{view === 'all' ? L(bm, 'Senarai Pelajar', 'Student List') : L(bm, 'Senarai Sekolah', 'School List')}</strong>
            <span>{view === 'all'
              ? L(bm, 'Pilih tindakan untuk lihat butiran pelajar.', 'Open a student to view their details.')
              : L(bm, 'Pilih sekolah untuk melihat pelajarnya.', 'Select a school to view its students.')}
            </span></div>
          <div className="ra-directory-tablemeta__right">
            <span className="ra-directory-count">{view === 'all' && students.loading ? '…' : nfmt(totalItems,bm)} {view === 'all' ? L(bm, 'pelajar', 'students') : L(bm, 'sekolah', 'schools')}</span>
            {currentFilters && <button type="button" className="ra-directory-reset" onClick={resetFilters}>{L(bm, 'Kosongkan Tapis', 'Clear filters')}</button>}
          </div>
        </div>

        {view === 'all' ? <StateView loading={students.loading} error={students.error} retry={students.refresh}>
          {!students.loading && !students.error && <>
            <div className="ra-table-wrap"><table className="ra-table ra-students-table">
              <caption className="ra-sr-only">{L(bm, 'Rekod pelajar yang sepadan dengan carian', 'Student records matching the current filters')}</caption>
              <thead><tr>
                <th scope="col">{L(bm, 'Pelajar', 'Student')}</th>
                <th scope="col">{L(bm, 'Sekolah', 'School')}</th>
                <th scope="col">{L(bm, 'Rekod', 'Records')}</th>
                <th scope="col">{L(bm, 'Pengesahan', 'Verification')}</th>
                <th scope="col">{L(bm, 'Terakhir Disimpan', 'Last Saved')}</th>
                <th scope="col">{L(bm, 'Daftar', 'Registered')}</th>
                <th scope="col">{L(bm, 'Tindakan', 'Action')}</th>
              </tr></thead>
              <tbody>{(students.data?.students || []).map(student => <tr key={student.id}>
                <td><div className="ra-students-person"><span className="ra-student-avatar">{studentInitials(student.name)}</span><div>
                  <strong>{student.name}</strong><small>{student.email}</small></div></div></td>
                <td>{student.school_name || '—'}</td>
                <td className="ra-directory-metric">{nfmt(student.record_count,bm)}</td>
                <td><StudentVerification verified={student.is_verified} bm={bm}/></td>
                <td className="ra-students-date">{fmtDate(student.last_saved_at,bm)}</td>
                <td className="ra-students-date">{fmtDate(student.created_at,bm)}</td>
                <td><button type="button" className="ra-student-more" title={L(bm, 'Butiran Pelajar', 'Student details')}
                  aria-label={`${L(bm, 'Lihat butiran', 'View details')}: ${student.name}`}
                  onClick={() => setSelected(student)}><AdminIcon name="more" size={18}/></button></td>
              </tr>)}</tbody>
            </table></div>
            {!students.data?.students?.length && <NoData>{L(bm, 'Tiada pelajar sepadan dengan penapis.', 'No students match these filters.')}</NoData>}
          </>}
        </StateView> : <>
          <div className="ra-table-wrap"><table className="ra-table ra-school-directory-table">
            <caption className="ra-sr-only">{L(bm, 'Sekolah yang berdaftar dalam RESYNQ', 'Schools registered in RESYNQ')}</caption>
            <thead><tr>
              <th scope="col">{L(bm,'No.','No.')}</th>
              <th scope="col">{L(bm, 'Nama Sekolah', 'School Name')}</th>
              <th scope="col">{L(bm, 'Kod Sekolah', 'School Code')}</th>
              <th scope="col">{L(bm, 'Pelajar', 'Students')}</th>
              <th scope="col">{L(bm, 'Rekod', 'Records')}</th>
              <th scope="col">{L(bm, 'Pendaftaran Pelajar', 'Student Enrollment')}</th>
              <th scope="col">{L(bm, 'Tindakan', 'Action')}</th>
            </tr></thead><tbody>{shownSchoolRows.map((s, i) => <tr key={s.school_id}>
              <td className="ra-school-row-number">{String((currentPage - 1) * pageSize + i + 1).padStart(2, '0')}</td>
              <td><div className="ra-school-row-name"><span className="ra-school-row-icon"><AdminIcon name="school" size={20}/></span><strong>{s.school_name}</strong></div></td>
              <td><span className="ra-school-code">{s.school_code || '—'}</span></td>
              <td className="ra-directory-metric">{nfmt(s.student_count, bm)}</td>
              <td className="ra-directory-metric">{nfmt(s.record_count, bm)}</td>
              <td><span className={`ra-school-enrollment ${Number(s.student_count) > 0 ? 'has-students' : 'no-students'}`}>
                <span/>{Number(s.student_count) > 0 ? L(bm, 'Ada pelajar', 'Has students') : L(bm, 'Belum ada pelajar', 'No students yet')}
              </span></td>
              <td><button type="button" className="ra-school-open" onClick={() => filterSchool(String(s.school_id))}
                aria-label={`${L(bm,'Lihat pelajar','View students')}: ${s.school_name}`}>
                <AdminIcon name="arrow" size={17}/>
              </button></td>
            </tr>)}</tbody></table></div>
          {!shownSchoolRows.length && <NoData>{L(bm, 'Tiada sekolah sepadan dengan carian.', 'No schools match these filters.')}</NoData>}
        </>}

        {!students.error || view === 'school' ? <div className="ra-directory-footer">
          <span>{totalItems
            ? `${L(bm, 'Memaparkan', 'Showing')} ${pageStart}–${pageEnd} ${L(bm, 'daripada', 'of')} ${nfmt(totalItems,bm)} ${view === 'all' ? L(bm,'pelajar','students') : L(bm,'sekolah','schools')}`
            : L(bm, 'Tiada data dipaparkan', 'No entries to display')}
          </span>
          <div className="ra-students-pagination">
            <button type="button" aria-label="Previous page" disabled={currentPage <= 1} onClick={() => setPage(p => Math.max(1,p-1))}>‹</button>
            {visiblePages.map(p => <button key={p} type="button" className={currentPage===p ? 'active' : ''}
              aria-label={`Page ${p}`} aria-current={currentPage===p ? 'page' : undefined} onClick={() => setPage(p)}>{p}</button>)}
            <button type="button" aria-label="Next page" disabled={currentPage>=pageCount} onClick={() => setPage(p => Math.min(pageCount,p+1))}>›</button>
          </div>
        </div> : null}
      </section>

      <div className="ra-directory-aside">
        <StudentDistribution schools={schools} bm={bm} onSchoolSelect={filterSchool} onViewSchools={() => navigate('/admin/schools')}/>
        <div className="ra-directory-context">
          <AdminIcon name="info" size={18}/>
          <span>{L(bm,
            'Jumlah hanya merangkumi akaun dan rekod dalam RESYNQ, bukan semua murid KPM.',
            'Counts include RESYNQ accounts and records only, not the entire KPM student population.')}</span>
        </div>
      </div>
    </div>

    {selected && <StudentDetailsModal student={selected} bm={bm} onClose={() => setSelected(null)} onSchoolFilter={filterSchool}/>} 
  </div>;
}
function SchoolsPage({ bm, schools, refreshSchools, loading = false, error = '' }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [coverage, setCoverage] = useState('all');
  const [sort, setSort] = useState('name');
  const [descending, setDescending] = useState(false);
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [showAllDistribution, setShowAllDistribution] = useState(false);
  const [statusSavingId, setStatusSavingId] = useState(null);
  const [statusError, setStatusError] = useState('');
  const pageSize = useAdminPageSize(5);
  const allSchools = schools || [];
  const studentSummary = useAdminData('/students/summary');
  const verified = studentSummary.data?.stats?.verifiedStudents;
  const draftRecords = studentSummary.data?.stats?.draftRecords;

  const totals = useMemo(() => ({
    schools: allSchools.length,
    students: allSchools.reduce((total, school) => total + (Number(school.student_count) || 0), 0),
    records: allSchools.reduce((total, school) => total + (Number(school.record_count) || 0), 0),
    withStudents: allSchools.filter(school => Number(school.student_count) > 0).length,
    active: allSchools.filter(school => school.is_active === true).length,
    inactive: allSchools.filter(school => school.is_active === false).length,
  }), [schools]);

  const filtered = useMemo(() => {
    const text = search.trim().toLocaleLowerCase();
    const selected = allSchools.filter(school => {
      if (coverage === 'active' && school.is_active !== true) return false;
      if (coverage === 'inactive' && school.is_active !== false) return false;
      return !text || `${school.school_name || ''} ${school.school_code || ''}`.toLocaleLowerCase().includes(text);
    });
    const sorted = [...selected].sort((a, b) => {
      if (sort === 'students') return (Number(a.student_count) || 0) - (Number(b.student_count) || 0)
        || String(a.school_name).localeCompare(String(b.school_name));
      if (sort === 'records') return (Number(a.record_count) || 0) - (Number(b.record_count) || 0)
        || String(a.school_name).localeCompare(String(b.school_name));
      if (sort === 'code') return String(a.school_code || '').localeCompare(String(b.school_code || ''));
      return String(a.school_name || '').localeCompare(String(b.school_name || ''));
    });
    return descending ? sorted.reverse() : sorted;
  }, [allSchools, search, coverage, sort, descending]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const first = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const last = Math.min(safePage * pageSize, filtered.length);
  const pageList = useMemo(() => {
    if (pageCount <= 5) return Array.from({ length: pageCount }, (_, i) => i + 1);
    let start = Math.max(1, Math.min(safePage - 2, pageCount - 4));
    return Array.from({ length: 5 }, (_, i) => start + i);
  }, [safePage, pageCount]);

  const distribution = useMemo(() => {
    const palette = ['#ac6a09', '#e3a036', '#efbe6b', '#f5d8a6', '#ddc49f'];
    const ordered = allSchools.filter(s => Number(s.student_count) > 0)
      .sort((a, b) => Number(b.student_count) - Number(a.student_count));
    const top = ordered.slice(0, showAllDistribution ? 6 : 4);
    const remaining = ordered.slice(top.length).reduce((sum, s) => sum + (Number(s.student_count) || 0), 0);
    const segments = top.map((s, i) => ({
      id: s.school_id, name: s.school_name, count: Number(s.student_count) || 0,
      color: palette[i % palette.length],
    }));
    if (remaining > 0) segments.push({ id: null, name: L(bm, 'Sekolah lain', 'Other schools'), count: remaining, color: '#f0dfca' });
    let offset = 0;
    const parts = segments.map(segment => {
      const from = offset;
      offset += totals.students > 0 ? segment.count / totals.students * 100 : 0;
      return `${segment.color} ${from}% ${offset}%`;
    });
    return { segments, ring: parts.length ? `conic-gradient(${parts.join(', ')})` : 'conic-gradient(#f0e5d5 0% 100%)' };
  }, [allSchools, totals.students, showAllDistribution, bm]);

  function changeCoverage(next) {
    setCoverage(next); setPage(1); setOpenMenuId(null);
  }
  function changeSort(next) {
    if (next === sort) setDescending(prev => !prev);
    else { setSort(next); setDescending(next === 'students' || next === 'records'); }
    setPage(1); setOpenMenuId(null);
  }
  async function updateSchoolStatus(school) {
    if (statusSavingId !== null || typeof school.is_active !== 'boolean') return;
    const nextStatus = !school.is_active;
    const action = nextStatus ? L(bm, 'aktifkan', 'activate') : L(bm, 'nyahaktifkan', 'deactivate');
    const message = L(bm,
      `Adakah anda pasti mahu ${action} ${school.school_name}? Ini mengubah status dalam direktori RESYNQ sahaja dan tidak memadamkan rekod.`,
      `Are you sure you want to ${action} ${school.school_name}? This changes its RESYNQ directory status only and does not delete records.`
    );
    if (!window.confirm(message)) return;
    setStatusError('');
    setStatusSavingId(school.school_id);
    setOpenMenuId(null);
    try {
      await adminApi(`/schools/${encodeURIComponent(school.school_id)}/status`, {
        method: 'PATCH', body: { isActive: nextStatus }
      });
      refreshSchools();
    } catch (err) {
      setStatusError(err.message || L(bm, 'Gagal mengemas kini status sekolah.', 'Could not update school status.'));
    } finally {
      setStatusSavingId(null);
    }
  }
  function goStudents(school) {
    setOpenMenuId(null);
    navigate(`/admin/students?schoolId=${encodeURIComponent(school.school_id)}`);
  }
  function goRecords(school) {
    setOpenMenuId(null);
    navigate(`/admin/records?schoolId=${encodeURIComponent(school.school_id)}`);
  }
  function exportSchools() {
    // Export the schools actually selected by search and filters. Never export demo values.
    const quote = (value) => {
      let clean = String(value ?? '').replace(/[\r\n]+/g, ' ');
      if (/^\s*[=+\-@]/.test(clean)) clean = `'${clean}`;
      return `"${clean.replace(/"/g, '""')}"`;
    };
    const rows = [
      ['School Name', 'School Code', 'Registered Students', 'Saved Records', 'School Status'],
      ...filtered.map(s => [s.school_name, s.school_code, Number(s.student_count) || 0, Number(s.record_count) || 0, s.is_active === true ? 'Active' : s.is_active === false ? 'Inactive' : 'Not set']),
    ];
    const csv = '\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'RESYNQ-School-Directory.csv';
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const studentCount = studentSummary.data?.stats?.totalStudents ?? totals.students;
  const verifiedRate = studentCount > 0 && verified != null
    ? `${(100 * Number(verified) / studentCount).toFixed(1)}%` : null;
  const hasFilters = Boolean(search.trim()) || coverage !== 'all' || sort !== 'name' || descending;

  return <div className="ra-schools-v25">
    <section className="ra-school25-hero" aria-labelledby="ra-school25-title">
      <img src={adminCampusBanner} className="ra-school25-hero__image" alt="" aria-hidden="true" draggable="false" />
      <div className="ra-school25-hero__copy">
        <p className="ra-school25-eyebrow">RESYNQ · PPD BESUT <span aria-hidden="true" /></p>
        <h1 id="ra-school25-title">{L(bm,'Pengurusan','School')} <em>{L(bm,'Sekolah','Management')}</em></h1>
        <p>{L(bm,
          'Urus sekolah dan pantau pendaftaran pelajar serta rekod RESYNQ.',
          'Manage participating schools and their information in the RESYNQ database.')}</p>
      </div>
    </section>

    <div className="ra-school25-kpis" aria-label={L(bm, 'Statistik RESYNQ', 'RESYNQ overview')}>
      {[
        { icon: 'users', title: metricLabel(bm, 'registeredStudents'), value: studentSummary.loading ? null : studentCount, hint: L(bm, 'Berdaftar di RESYNQ', 'Registered in RESYNQ') },
        { icon: 'shield', title: metricLabel(bm, 'verifiedStudents'), value: studentSummary.loading ? null : verified, hint: verifiedRate || L(bm, 'Akaun yang disahkan', 'Verified accounts') },
        { icon: 'school', title: metricLabel(bm, 'totalSchools'), value: loading ? null : totals.schools, hint: L(bm, 'Dalam pangkalan data', 'In the school directory') },
        { icon: 'file', title: metricLabel(bm, 'draftRecords'), value: studentSummary.loading ? null : draftRecords, hint: L(bm, 'Belum dilengkapkan', 'Not yet completed') },
      ].map(item => <div key={item.title} className="ra-school25-kpi">
        <span className="ra-school25-kpi__icon"><PremiumMetricIcon name={item.icon} size={43}/></span>
        <div className="ra-school25-kpi__text">
          <span>{item.title}</span>
          <strong>{item.value == null || error ? '—' : nfmt(item.value,bm)}</strong>
          <small>{item.hint}</small>
        </div>
      </div>)}
    </div>

    {error && <div className="ra-school25-alert" role="alert">
      <AdminIcon name="warning" size={19}/><span>{error}</span>
      <button type="button" onClick={refreshSchools}>{L(bm,'Cuba Lagi','Retry')}</button>
    </div>}
    {statusError && <div className="ra-school25-alert" role="alert">
      <AdminIcon name="warning" size={19}/><span>{statusError}</span>
      <button type="button" onClick={()=>setStatusError('')}>{L(bm,'Tutup','Dismiss')}</button>
    </div>}
    {studentSummary.error && <div className="ra-school25-alert" role="alert">
      <AdminIcon name="warning" size={19}/><span>{studentSummary.error}</span>
      <button type="button" onClick={studentSummary.refresh}>{L(bm,'Cuba Lagi','Retry')}</button>
    </div>}

    <div className="ra-school25-layout">
      <section className="ra-school25-directory" aria-labelledby="ra-school25-directory-title">
        <div className="ra-school25-toolbar">
          <div className="ra-school25-tabs" role="group" aria-label={L(bm,'Tapis sekolah','School coverage')}>
            {[
              ['all', L(bm,'Semua Sekolah','All Schools'), totals.schools, 'layers'],
              ['active', L(bm,'Aktif','Active'), totals.active, 'check'],
              ['inactive', L(bm,'Tidak Aktif','Inactive'), totals.inactive, 'info'],
            ].map(([key,label,count,icon]) => <button key={key} type="button" className={coverage===key?'active':''}
              onClick={()=>changeCoverage(key)} aria-pressed={coverage===key}>
              <AdminIcon name={icon} size={17}/><span>{label}</span><small>{nfmt(count,bm)}</small>
            </button>)}
          </div>
          <div className="ra-school25-toolbar-actions">
            <button type="button" className="ra-school25-export" onClick={exportSchools} disabled={loading || Boolean(error)}>
              <AdminIcon name="download" size={18}/>{L(bm,'Eksport','Export')}
            </button>
            <button type="button" className="ra-school25-add" onClick={()=>setAddOpen(true)}>
              <AdminIcon name="plus" size={20}/>{L(bm,'Tambah Sekolah','Add School')}
            </button>
          </div>
        </div>

        <div className="ra-school25-filter-row">
          <label className="ra-school25-search"><AdminIcon name="search" size={19}/>
            <input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}
              placeholder={L(bm,'Cari nama atau kod sekolah...','Search school name or school code...')}
              aria-label={L(bm,'Cari sekolah','Search schools')}/>
          </label>
          <label className="ra-school25-coverage-select"><AdminIcon name="school" size={16}/>
            <select value={coverage} onChange={e=>changeCoverage(e.target.value)} aria-label={L(bm,'Status sekolah','School status filter')}>
              <option value="all">{L(bm,'Semua Sekolah','All Schools')}</option>
              <option value="active">{L(bm,'Aktif','Active')}</option>
              <option value="inactive">{L(bm,'Tidak Aktif','Inactive')}</option>
            </select><AdminIcon name="chevron" size={15}/>
          </label>
          <button type="button" className={`ra-school25-filter-toggle ${filterOpen?'active':''}`}
            title={L(bm,'Susun dan tapis','Sort and filter')} aria-expanded={filterOpen}
            onClick={()=>setFilterOpen(value=>!value)}><AdminIcon name="filter" size={19}/></button>
        </div>

        {filterOpen && <div className="ra-school25-extra-filters">
          <label>{L(bm,'Susun Mengikut','Sort By')}
            <select value={sort} onChange={e=>changeSort(e.target.value)}>
              <option value="name">{L(bm,'Nama Sekolah','School Name')}</option>
              <option value="code">{L(bm,'Kod Sekolah','School Code')}</option>
              <option value="students">{L(bm,'Bilangan Pelajar','Student Count')}</option>
              <option value="records">{L(bm,'Bilangan Rekod','Record Count')}</option>
            </select>
          </label>
          <button type="button" onClick={()=>{setDescending(v=>!v);setPage(1);}}>
            <AdminIcon name="sort" size={16}/>{descending ? L(bm,'Menurun','Descending') : L(bm,'Menaik','Ascending')}
          </button>
          {hasFilters && <button type="button" onClick={()=>{setSearch('');setCoverage('all');setSort('name');setDescending(false);setPage(1);}}>
            <AdminIcon name="close" size={15}/>{L(bm,'Reset Filter','Reset Filters')}
          </button>}
        </div>}

        <div className="ra-school25-table-scroller">
          <table className="ra-school25-table">
            <thead><tr>
              <th scope="col">{L(bm,'Bil.','No.')}</th>
              <th scope="col"><button type="button" onClick={()=>changeSort('name')}>{L(bm,'Nama Sekolah','School Name')}<AdminIcon name="sort" size={13}/></button></th>
              <th scope="col"><button type="button" onClick={()=>changeSort('code')}>{L(bm,'Kod Sekolah','School Code')}<AdminIcon name="sort" size={13}/></button></th>
              <th scope="col"><button type="button" onClick={()=>changeSort('students')}>{L(bm,'Pelajar','Students')}<AdminIcon name="sort" size={13}/></button></th>
              <th scope="col"><button type="button" onClick={()=>changeSort('records')}>{L(bm,'Rekod','Records')}<AdminIcon name="sort" size={13}/></button></th>
              <th scope="col">{L(bm,'Status','Status')}</th>
              <th scope="col">{L(bm,'Tindakan','Actions')}</th>
            </tr></thead>
            <tbody>{pageRows.map((s,i) => {
              const isActive = s.is_active === true;
              const isInactive = s.is_active === false;
              const statusKnown = isActive || isInactive;
              const isOpen = openMenuId === s.school_id;
              return <tr key={s.school_id}>
                <td className="ra-school25-index">{String((safePage-1)*pageSize+i+1).padStart(2,'0')}</td>
                <td><button type="button" className="ra-school25-name" onClick={()=>goStudents(s)} title={L(bm,'Lihat pelajar','View school students')}>
                  <span><AdminIcon name="school" size={18}/></span><strong>{s.school_name}</strong>
                </button></td>
                <td><span className="ra-school25-code">{s.school_code || '—'}</span></td>
                <td><span className="ra-school25-count"><AdminIcon name="users" size={16}/>{nfmt(s.student_count,bm)}</span></td>
                <td><span className="ra-school25-count"><AdminIcon name="database" size={16}/>{nfmt(s.record_count,bm)}</span></td>
                <td><span className={`ra-school25-status ${isActive?'is-active':isInactive?'is-inactive':'is-unknown'}`}><i/>
                  {statusKnown ? isActive ? L(bm,'Aktif','Active') : L(bm,'Tidak Aktif','Inactive') : L(bm,'Belum Ditetapkan','Not Set')}
                </span></td>
                <td className="ra-school25-action-cell"><div className="ra-school25-menu">
                  <button type="button" aria-label={`${L(bm,'Tindakan sekolah','School actions')}: ${s.school_name}`}
                    aria-expanded={isOpen} className="ra-school25-more"
                    onClick={()=>setOpenMenuId(id=>id===s.school_id?null:s.school_id)}><AdminIcon name="more" size={18}/></button>
                  {isOpen && <div className="ra-school25-menu-items">
                    <button type="button" onClick={()=>goStudents(s)}><AdminIcon name="users" size={15}/>{L(bm,'Lihat Pelajar','View Students')}</button>
                    <button type="button" onClick={()=>goRecords(s)}><AdminIcon name="database" size={15}/>{L(bm,'Lihat Rekod','View Records')}</button>
                    <button type="button" disabled={!statusKnown || statusSavingId !== null}
                      onClick={()=>updateSchoolStatus(s)}><AdminIcon name={isActive?'close':'check'} size={15}/>
                      {isActive ? L(bm,'Tandakan Tidak Aktif','Mark Inactive') : L(bm,'Tandakan Aktif','Mark Active')}
                    </button>
                  </div>}
                </div></td>
              </tr>;
            })}</tbody>
          </table>
          {!pageRows.length && <div className="ra-school25-empty"><AdminIcon name="info" size={24}/>
            {loading ? L(bm,'Memuatkan senarai sekolah...','Loading schools...') :
              L(bm,'Tiada sekolah ditemui untuk penapis ini.','No schools match these filters.')}
          </div>}
        </div>

        <footer className="ra-school25-footer">
          <span><AdminIcon name="info" size={17}/>
            {L(bm,'Memaparkan','Showing')} {first}–{last} {L(bm,'daripada','of')} {nfmt(filtered.length,bm)} {L(bm,'sekolah','schools')}
          </span>
          <nav className="ra-school25-pager" aria-label={L(bm,'Halaman senarai sekolah','School list pages')}>
            <button type="button" disabled={safePage===1} aria-label="First page" onClick={()=>setPage(1)}><AdminIcon name="chevron" size={18}/><AdminIcon name="chevron" size={18}/></button>
            <button type="button" disabled={safePage===1} aria-label="Previous page" onClick={()=>setPage(p=>Math.max(1,p-1))}><AdminIcon name="chevron" size={18}/></button>
            {pageList.map(index=><button key={index} type="button" aria-current={safePage===index?'page':undefined}
              className={safePage===index?'active':''} onClick={()=>setPage(index)}>{index}</button>)}
            {pageList[pageList.length-1] < pageCount && <span aria-hidden="true">…</span>}
            <button type="button" disabled={safePage===pageCount} aria-label="Next page" onClick={()=>setPage(p=>Math.min(pageCount,p+1))}><AdminIcon name="chevron" size={18}/></button>
          </nav>
        </footer>
      </section>

      <aside className="ra-school25-aside" aria-label={L(bm,'Taburan sekolah dan tindakan pantas','School distribution and quick actions')}>
        <section className="ra-school25-distribution" aria-labelledby="ra-school25-distribution-title">
          <h2 id="ra-school25-distribution-title"><AdminIcon name="chart" size={24}/>{L(bm,'Taburan Sekolah','School Distribution')}</h2>
          <div className="ra-school25-distribution__layout">
            <div className="ra-school25-donut" role="img" aria-label={`${nfmt(totals.students,bm)} ${L(bm,'pelajar mengikut sekolah','students distributed across schools')}`}
              style={{ background:distribution.ring }}>
              <div><strong>{nfmt(totals.students,bm)}</strong><span>{L(bm,'Pelajar','Students')}</span></div>
            </div>
            <div className="ra-school25-legend">
              {distribution.segments.length ? distribution.segments.map(s=><button type="button" key={s.id ?? 'other'}
                disabled={s.id == null} onClick={()=>goStudents({school_id:s.id})}>
                <i style={{background:s.color}}/>
                <span title={s.name}>{s.name}</span>
                <strong>{nfmt(s.count,bm)}</strong>
                <small>{totals.students ? (s.count / totals.students * 100).toFixed(1) : '0'}%</small>
              </button>) : <p className="ra-school25-no-distribution">{L(bm,'Belum ada pelajar berdaftar.','No registered students yet.')}</p>}
            </div>
          </div>
          <button type="button" className="ra-school25-breakdown" onClick={()=>navigate('/admin/students?view=school')}>
            <AdminIcon name="chart" size={17}/>{L(bm,'Lihat Pecahan Sekolah','View School Breakdown')}<AdminIcon name="arrow" size={16}/>
          </button>
          {totals.withStudents > 4 && <button type="button" className="ra-school25-legend-expand" onClick={()=>setShowAllDistribution(v=>!v)}>
            {showAllDistribution?L(bm,'Paparkan kurang','Show less'):L(bm,'Paparkan lebih','Show more')}
          </button>}
        </section>
        <section className="ra-school25-quick" aria-labelledby="ra-school25-quick-title">
          <h2 id="ra-school25-quick-title"><AdminIcon name="bolt" size={24}/>{L(bm,'Tindakan Pantas','Quick Actions')}</h2>
          <div className="ra-school25-quick-grid">
            <button type="button" onClick={exportSchools} disabled={loading || Boolean(error)}>
              <AdminIcon name="download" size={30}/><span>{L(bm,'Eksport Senarai','Export School List')}</span>
            </button>
            <button type="button" onClick={()=>navigate('/admin/analytics')}>
              <AdminIcon name="chart" size={30}/><span>{L(bm,'Analitik Sekolah','School Analytics')}</span>
            </button>
          </div>
        </section>
      </aside>
    </div>
    <p className="ra-school25-note"><AdminIcon name="info" size={15}/>{L(bm,
      'Status Aktif/Tidak Aktif diurus oleh pentadbir RESYNQ, bukan status rasmi KPM. Menukar status tidak memadamkan rekod atau menyekat akses pelajar secara automatik.',
      'Active/Inactive is a RESYNQ-admin-managed directory status, not an official KPM designation. Changing it does not delete records or automatically block student access.')}</p>
    {addOpen && <AddSchoolModal bm={bm} onClose={()=>setAddOpen(false)} onSuccess={refreshSchools}/>} 
  </div>;
}

/** Backup & Recovery: RESYNQ records, not a direct integration with AINS. */
function RecordDetailsModal({ record, bm, onClose }) {
  useEffect(() => {
    if (!record) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [record, onClose]);
  if (!record) return null;
  const details = [
    [L(bm,'Pelajar','Student'), record.student_name],
    [L(bm,'Sekolah','School'), record.school_name],
    [L(bm,'Kod Sekolah','School Code'), record.school_code],
    [L(bm,'Pengarang','Author'), record.author],
    [L(bm,'Kategori','Category'), record.category],
    [L(bm,'Jenis Bahan','Material Type'), record.material_type],
    [L(bm,'Bahasa','Language'), record.language],
    [L(bm,'Tahun Terbit','Publication Year'), record.publication_year],
    [L(bm,'Bilangan Halaman','Page Count'), record.page_count],
    [L(bm,'Tarikh Disimpan','Date Saved'), fmtDate(record.saved_at,bm)],
  ];
  return <div className="ra-dialog-backdrop" onMouseDown={e => { if(e.target===e.currentTarget) onClose(); }}>
    <section className="ra-dialog ra-br27-modal" role="dialog" aria-modal="true" aria-labelledby="ra-br27-detail-title">
      <div className="ra-dialog__head"><h2 id="ra-br27-detail-title">{L(bm,'Maklumat Rekod','Record Details')}</h2>
        <button type="button" className="ra-icon-btn" onClick={onClose} aria-label={L(bm,'Tutup','Close')}><AdminIcon name="close"/></button></div>
      <div className="ra-br27-modal__lead"><span><AdminIcon name="book" size={25}/></span><div>
        <strong>{record.title || L(bm,'Tiada tajuk','Untitled')}</strong><small>{record.author || '—'}</small></div></div>
      <StatusPill status={record.status}/>
      <dl className="ra-br27-modal__details">{details.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
      <p className="ra-br27-modal__note">{L(bm,
        'Status ini merujuk kepada rekod dalam RESYNQ. Ia bukan pengesahan bahawa rekod telah disegerakkan ke AINS.',
        'This status describes the RESYNQ record. It does not confirm synchronization to AINS.')}</p>
      <div className="ra-dialog__actions"><button type="button" className="ra-btn ra-btn--gold" onClick={onClose}>{L(bm,'Tutup','Close')}</button></div>
    </section>
  </div>;
}

function RecordsPage({ bm, schools }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [searchedQuery, setSearchedQuery] = useState(params.get('q') || '');
  const [schoolId, setSchoolId] = useState(params.get('schoolId') || 'all');
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [dateRange, setDateRange] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const pageSize = useAdminPageSize(5);
  useEffect(() => {
    const timer = window.setTimeout(() => setSearchedQuery(query.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [query]);

  const records = useAdminData(`/records${buildQuery({q:searchedQuery,schoolId,status,dateRange,page,pageSize})}`);
  // KPIs are all-time totals in the selected school, not figures copied from the concept image.
  const summary = useAdminData(`/records/summary${buildQuery({schoolId})}`);
  const totals = summary.data?.stats;
  const total = Number(totals?.totalBackupRecords || 0);
  const completed = Number(totals?.completedRecords || 0);
  const drafts = Number(totals?.draftRecords || 0);
  const unknown = Math.max(0,total-completed-drafts);
  const rate = total ? completed / total * 100 : 0;
  const draftRate = total ? drafts / total * 100 : 0;
  const ring = !total ? '#eee4d7' : `conic-gradient(#b4780a 0% ${rate}%, #f1cf97 ${rate}% ${rate+draftRate}%, #d9d7ce ${rate+draftRate}% 100%)`;
  const allPages = Math.max(1, Math.ceil((Number(records.data?.total)||0) / pageSize));
  const currentPage = Math.min(page, allPages);
  const count = Number(records.data?.total) || 0;
  const first = count ? ((currentPage-1)*pageSize+1) : 0;
  const last = Math.min(currentPage*pageSize,count);

  const chooseStatus = (next) => {
    setStatus(next); setPage(1);
    setParams(previous => {
      const update = new URLSearchParams(previous);
      if(next==='all')update.delete('status');else update.set('status',next);
      return update;
    }, {replace:true});
  };
  const selectSchool = value => {setSchoolId(value);setPage(1);};
  const selectDate = value => {setDateRange(value);setPage(1);};
  const exportNow = async () => {
    setExportError('');setExporting(true);
    try { await downloadRecordsCsv({q:searchedQuery,schoolId,status,dateRange}); }
    catch(error) {setExportError(error.message);}
    finally {setExporting(false);}
  };
  const resetAll = () => {
    setQuery('');setSearchedQuery('');selectSchool('all');selectDate('all');chooseStatus('all');setPage(1);
  };
  const tiles = [
    {key:'all',icon:'database',label:metricLabel(bm,'backupRecords'),value:totals?.totalBackupRecords,onClick:()=>chooseStatus('all')},
    {key:'completed',icon:'check-circle',label:metricLabel(bm,'completedRecords'),value:totals?.completedRecords,onClick:()=>chooseStatus('COMPLETED')},
    {key:'draft',icon:'file',label:metricLabel(bm,'draftRecords'),value:totals?.draftRecords,onClick:()=>chooseStatus('DRAFT')},
    {key:'schools',icon:'school',label:metricLabel(bm,'schoolsWithRecords'),value:totals?.participatingSchools,onClick:()=>navigate('/admin/schools')},
  ];

  return <div className="ra-br27-page">
    <section className="ra-br27-hero" aria-label={L(bm,'Sandaran dan Pemulihan','Backup and Recovery')}>
      <img src={adminCampusBanner} alt="" className="ra-br27-hero__image" aria-hidden="true"/>
      <div className="ra-br27-hero__content">
        <p className="ra-br27-eyebrow">RESYNQ · PPD BESUT</p>
        <div className="ra-br27-hero__title"><span className="ra-br27-hero__icon"><AdminIcon name="database" size={34}/></span>
          <div><h1>{L(bm,'Sandaran & Pemulihan','Backup & Recovery')}</h1>
            <p>{L(bm,'Semak rekod RESYNQ dan status simpanan mengikut sekolah.','Review RESYNQ records and saved-record status across participating schools.')}</p></div>
        </div>
      </div>
    </section>

    <div className="ra-br27-kpis">{tiles.map(tile=><button type="button" key={tile.key}
      className={`ra-br27-kpi ra-br27-kpi--${tile.key}`} onClick={tile.onClick}>
      <span className="ra-br27-kpi__icon"><PremiumMetricIcon name={tile.icon} size={44}/></span>
      <span className="ra-br27-kpi__divider" aria-hidden="true"/>
      <span className="ra-br27-kpi__content"><span>{tile.label}</span>
        <strong>{summary.loading?'—':summary.error?'—':nfmt(tile.value,bm)}</strong></span>
    </button>)}</div>
    {summary.error && <div className="ra-br27-error" role="alert"><AdminIcon name="warning" size={17}/>
      <span>{summary.error}</span><button type="button" onClick={summary.refresh}>{L(bm,'Cuba lagi','Retry')}</button></div>}

    <div className="ra-br27-layout">
      <section className="ra-br27-directory" aria-label={L(bm,'Senarai rekod','Records directory')}>
        <div className="ra-br27-toolbar">
          <label className="ra-br27-search"><AdminIcon name="search" size={21}/>
            <input value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}
              placeholder={L(bm,'Cari tajuk, pengarang atau pelajar...','Search title, author, or student...')}/></label>
          <SelectSchool bm={bm} schools={schools} value={schoolId} onChange={selectSchool}/>
          <label className="ra-br27-select"><AdminIcon name="filter" size={18}/>
            <select value={status} onChange={e=>chooseStatus(e.target.value)} aria-label={L(bm,'Tapis status rekod','Filter record status')}>
              <option value="all">{L(bm,'Semua Status','All Statuses')}</option>
              <option value="COMPLETED">{L(bm,'Selesai','Completed')}</option>
              <option value="DRAFT">{L(bm,'Draf','Draft')}</option>
            </select><AdminIcon name="chevron" size={15}/></label>
          <label className="ra-br27-select ra-br27-date"><AdminIcon name="calendar" size={18}/>
            <select value={dateRange} onChange={e=>selectDate(e.target.value)} aria-label={L(bm,'Tapis tarikh disimpan','Filter saved date')}>
              <option value="all">{L(bm,'Tarikh Disimpan','Date Saved')}</option>
              <option value="today">{L(bm,'Hari Ini','Today')}</option>
              <option value="7days">{L(bm,'7 Hari Lepas','Last 7 Days')}</option>
              <option value="30days">{L(bm,'30 Hari Lepas','Last 30 Days')}</option>
              <option value="thisMonth">{L(bm,'Bulan Ini','This Month')}</option>
            </select><AdminIcon name="chevron" size={15}/></label>
          <button className="ra-br27-export" type="button" onClick={exportNow} disabled={exporting || records.loading || Boolean(records.error)}>
            <AdminIcon name="download" size={19}/>{exporting?L(bm,'Mengeksport...','Exporting...'):L(bm,'Eksport CSV','Export CSV')}
          </button>
        </div>
        {exportError && <p role="alert" className="ra-br27-error"><AdminIcon name="warning" size={17}/>{exportError}</p>}
        {records.error && <div className="ra-br27-error" role="alert"><AdminIcon name="warning" size={18}/>
          <span>{records.error}</span><button type="button" onClick={records.refresh}>{L(bm,'Cuba lagi','Retry')}</button></div>}
        <div className="ra-br27-table-scroll"><table className="ra-br27-table"><thead><tr>
          <th>{L(bm,'Buku','Book')}</th><th>{L(bm,'Pelajar','Student')}</th><th>{L(bm,'Sekolah','School')}</th>
          <th>{L(bm,'Status','Status')}</th><th>{L(bm,'Tarikh Disimpan','Date Saved')}</th><th>{L(bm,'Tindakan','Actions')}</th>
        </tr></thead><tbody>
          {records.loading ? <tr><td colSpan={6} className="ra-br27-table__placeholder">{L(bm,'Sedang memuatkan rekod...','Loading records...')}</td></tr>
          : records.error ? <tr><td colSpan={6} className="ra-br27-table__placeholder">{L(bm,'Rekod tidak dapat dimuatkan.','Records could not be loaded.')}</td></tr>
          : records.data?.records?.length ? records.data.records.map(r=><tr key={r.backup_id}>
            <td><div className="ra-br27-book"><span className="ra-br27-book__icon"><AdminIcon name="book" size={22}/></span>
              <span><strong title={r.title}>{r.title || L(bm,'Tanpa tajuk','Untitled')}</strong><small>{r.author || '—'}</small></span></div></td>
            <td><span className="ra-br27-cell-title">{r.student_name || '—'}</span></td>
            <td><span className="ra-br27-cell-title">{r.school_name || '—'}</span></td>
            <td><span className={`ra-br27-status ${String(r.status).toUpperCase()==='COMPLETED'?'is-completed':String(r.status).toUpperCase()==='DRAFT'?'is-draft':'is-other'}`}>
              <AdminIcon name={String(r.status).toUpperCase()==='COMPLETED'?'check':'clock'} size={14}/>
              {String(r.status || 'UNKNOWN').toUpperCase()}</span></td>
            <td className="ra-br27-date-cell">{fmtDate(r.saved_at,bm)}</td>
            <td><button type="button" className="ra-br27-row-action" aria-label={`${L(bm,'Lihat butiran','View details')}: ${r.title || 'record'}`}
              title={L(bm,'Lihat butiran rekod','View record details')} onClick={()=>setSelectedRecord(r)}><AdminIcon name="more" size={20}/></button></td>
          </tr>) : <tr><td colSpan={6}><div className="ra-br27-no-records"><AdminIcon name="info" size={23}/>
            <span>{L(bm,'Tiada rekod yang sepadan dengan penapis.','No records match these filters.')}</span>
            <button type="button" onClick={resetAll}>{L(bm,'Kosongkan Penapis','Clear filters')}</button></div></td></tr>}
        </tbody></table></div>
        <footer className="ra-br27-footer"><span>{L(bm,'Memaparkan','Showing')} {first}–{last} {L(bm,'daripada','of')} {nfmt(count,bm)} {L(bm,'rekod','records')}</span>
          <div className="ra-br27-pager"><button type="button" onClick={()=>setPage(p=>Math.max(1,p-1))}
            disabled={page<=1 || records.loading} aria-label="Previous page"><AdminIcon name="chevron" size={17}/></button>
            <strong>{currentPage} / {allPages}</strong>
            <button type="button" onClick={()=>setPage(p=>Math.min(allPages,p+1))}
              disabled={currentPage>=allPages || records.loading} aria-label="Next page"><AdminIcon name="chevron" size={17}/></button></div>
        </footer>
      </section>

      <aside className="ra-br27-aside">
        <section className="ra-br27-overview">
          <h2><AdminIcon name="layers" size={23}/>{L(bm,'Ringkasan Pemulihan','Recovery Overview')}</h2>
          <div className="ra-br27-overview__body"><div className="ra-br27-ring" style={{background:ring}} role="img"
            aria-label={`${nfmt(total,bm)} ${L(bm,'rekod RESYNQ','RESYNQ records')}`}><div><strong>{summary.loading||summary.error?'—':nfmt(total,bm)}</strong>
              <span>{L(bm,'Rekod','Records')}</span></div></div>
            <div className="ra-br27-legend"><div><i className="ra-br27-dot--completed"/><span>{L(bm,'Selesai','Completed')}</span><strong>{summary.loading?'—':nfmt(completed,bm)}</strong></div>
              <div><i className="ra-br27-dot--draft"/><span>{L(bm,'Draf','Draft')}</span><strong>{summary.loading?'—':nfmt(drafts,bm)}</strong></div>
              {unknown>0&&<div><i className="ra-br27-dot--other"/><span>{L(bm,'Lain-lain','Other')}</span><strong>{nfmt(unknown,bm)}</strong></div>}</div>
          </div>
          <p className="ra-br27-overview__note">{L(bm,'Status rekod RESYNQ, bukan status penyegerakan AINS.','RESYNQ record status, not AINS sync confirmation.')}</p>
        </section>
        <section className="ra-br27-quick"><h2><AdminIcon name="bolt" size={23}/>{L(bm,'Tindakan Pantas','Quick Actions')}</h2>
          <button type="button" onClick={exportNow} disabled={exporting || Boolean(records.error)}><AdminIcon name="download" size={22}/>
            <span>{L(bm,'Eksport Rekod','Export Records')}</span><AdminIcon name="arrow" size={18}/></button>
          <button type="button" onClick={()=>navigate('/admin/students?view=school')}><AdminIcon name="school" size={22}/>
            <span>{L(bm,'Pecahan Mengikut Sekolah','View School Breakdown')}</span><AdminIcon name="arrow" size={18}/></button>
        </section>
      </aside>
    </div>
    {selectedRecord && <RecordDetailsModal record={selectedRecord} bm={bm} onClose={()=>setSelectedRecord(null)}/>}
  </div>;
}

function SearchPage({bm}) {
  const [params]=useSearchParams();const q=params.get('q')||'';
  const {data,loading,error,refresh}=useAdminData(`/search${buildQuery({q})}`);
  return <><PageHead title={L(bm,'Hasil Carian','Search Results')} icon="search" subtitle={`${L(bm,'Hasil bagi','Results for')} “${q}”`}/>
    <SectionPanel><StateView loading={loading} error={error} retry={refresh}>{data&&<>
      <div className="ra-results"><h3>{L(bm,'Pelajar','Students')} ({data.students.length})</h3>{data.students.map(u=><Link to={`/admin/students?q=${encodeURIComponent(q)}`} key={u.id}><strong>{u.name}</strong><span>{u.school_name}</span><AdminIcon name="arrow" size={16}/></Link>)}
        <h3>{L(bm,'Sekolah','Schools')} ({data.schools.length})</h3>{data.schools.map(s=><Link to="/admin/schools" key={s.school_id}><strong>{s.school_name}</strong><span>{s.school_code}</span><AdminIcon name="arrow" size={16}/></Link>)}
        <h3>{L(bm,'Rekod','Records')} ({data.records.length})</h3>{data.records.map(r=><Link to={`/admin/records?q=${encodeURIComponent(q)}`} key={r.backup_id}><strong>{r.title}</strong><span>{r.author}</span><AdminIcon name="arrow" size={16}/></Link>)}
      </div>{!data.students.length&&!data.schools.length&&!data.records.length&&<NoData>{L(bm,'Tiada hasil carian.','Nothing matched your search.')}</NoData>}</>}</StateView></SectionPanel>
  </>;
}
function AdminShell({ user,bm,children,schools,refreshSchools }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen,setMobileOpen] = useState(false);
  const [autoHide,setAutoHide] = useState(false);
  const [layoutPrefs,setLayoutPrefs] = useState({density:'comfortable',reducedMotion:false});
  const [search,setSearch] = useState('');
  const [profileOpen,setProfileOpen] = useState(false);
  const searchRef = useRef(null);
  const workspaceRef = useRef(null);
  useEffect(() => {
    let active=true;
    adminApi('/settings').then(result=>{
      if(!active)return;
      const prefs=result.preferences||{};
      setLayoutPrefs({density:prefs.density||'comfortable',reducedMotion:Boolean(prefs.reducedMotion)});
      try{if([5,10,20].includes(Number(prefs.pageSize)))localStorage.setItem('resynq-admin-page-size',String(prefs.pageSize));}catch{}
      window.dispatchEvent(new CustomEvent('resynq-admin-preferences',{detail:prefs}));
    }).catch(()=>{});
    const onPrefs=e=>setLayoutPrefs({density:e.detail?.density||'comfortable',reducedMotion:Boolean(e.detail?.reducedMotion)});
    window.addEventListener('resynq-admin-preferences',onPrefs);
    return ()=>{active=false;window.removeEventListener('resynq-admin-preferences',onPrefs);};
  },[]);
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault();searchRef.current?.focus(); }
      if (e.key === 'Escape') {setMobileOpen(false);setProfileOpen(false);}
    }
    document.addEventListener('keydown',onKey);
    return () => document.removeEventListener('keydown',onKey);
  }, []);
  useEffect(() => {
    setMobileOpen(false);
    if (workspaceRef.current) workspaceRef.current.scrollTop = 0;
  }, [location.pathname]);
  function signOut() {
    ['resynqToken','token'].forEach(k=>{ sessionStorage.removeItem(k);localStorage.removeItem(k); });
    navigate('/login',{replace:true});
  }
  const initials = String(user?.name || 'AD').split(/\s+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('').toUpperCase() || 'AD';
  return <div className={`resynq-admin ${autoHide?'ra-auto-hide':''} ${layoutPrefs.density==='compact'?'ra-density-compact':''} ${layoutPrefs.reducedMotion?'ra-reduced-motion':''}`}>
    <aside className={`ra-sidebar ${mobileOpen?'is-open':''}`} aria-label="Admin navigation">
      <div className="ra-brand"><span className="ra-brand__r">R</span><span className="ra-brand__title">RESYNQ</span><span className="ra-brand__sub">ADMIN PORTAL</span><span className="ra-brand__office">PPD BESUT</span></div>
      <nav className="ra-navigation">{NAV.map(([path,icon,en,ms]) => {
        const href = path==='/' ? '/admin' : `/admin${path}`;
        const active = path==='/' ? location.pathname==='/admin'||location.pathname==='/admin/' : location.pathname.startsWith(href);
        return <Link key={path} to={href} className={`ra-nav-link ${active?'active':''}`} aria-current={active?'page':undefined}>
          <GoldNavIcon name={icon}/><span>{L(bm,ms,en)}</span>
        </Link>;
      })}</nav>
      <div className="ra-sidebar__ornament" aria-hidden="true"/>
      <div className="ra-sidebar__bottom"><AdminIcon name="shield" size={17}/>{L(bm,'PORTAL TERHAD','SECURE PORTAL')}</div>
      <span className="ra-sidebar-hover-tab" aria-hidden="true">❯</span>
    </aside>
    {mobileOpen&&<button type="button" className="ra-sidebar-scrim" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>}
    <div className="ra-workspace" ref={workspaceRef}><header className="ra-topbar">
      <button type="button" className="ra-mobile-menu ra-icon-btn" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}><AdminIcon name="menu"/></button>
      <button type="button" className={`ra-sidebar-toggle ${autoHide?'is-enabled':''}`} aria-pressed={autoHide}
        aria-label={autoHide ? L(bm,'Pin bar sisi sentiasa terbuka','Pin sidebar open') : L(bm,'Sembunyi bar sisi secara automatik','Auto-hide sidebar for full-width view')}
        title={autoHide ? L(bm,'Pin bar sisi','Pin sidebar') : L(bm,'Paparan penuh · hover kiri untuk menu','Full-width view · hover left edge for menu')}
        onClick={()=>setAutoHide(v=>!v)}><AdminIcon name={autoHide?'panel-open':'panel-close'} size={20}/></button>
      <form className="ra-topbar-search" onSubmit={e=>{e.preventDefault();if(search.trim().length>=2)navigate(`/admin/search?q=${encodeURIComponent(search.trim())}`);}}>
        <AdminIcon name="search" size={23}/><input ref={searchRef} value={search} onChange={e=>setSearch(e.target.value)}
          placeholder={L(bm,'Cari pelajar, sekolah atau rekod...','Search students, schools, or records...')} aria-label="Search"/><kbd>Ctrl K</kbd>
      </form>
      <div className="ra-topbar-actions"><LanguageSwitcher/>
        <button type="button" className="ra-bell" aria-label="View recent records" title={L(bm,'Lihat rekod terkini','View recent records')}
          onClick={()=>navigate('/admin/records')}><AdminIcon name="bell" size={23}/></button>
        <span className="ra-topbar-divider"/>
        <div className="ra-profile-menu"><button type="button" className="ra-top-profile" aria-expanded={profileOpen} onClick={()=>setProfileOpen(v=>!v)}>
          <span className="ra-avatar">{initials}</span><span><strong>{user?.name || 'Administrator'}</strong><small>PPD Besut</small></span><AdminIcon name="chevron" size={18}/>
        </button>
          {profileOpen && <div className="ra-profile-popup"><Link to="/admin/settings" onClick={()=>setProfileOpen(false)}><AdminIcon name="settings" size={17}/>{L(bm,'Tetapan Akaun','Account Settings')}</Link>
            <button type="button" onClick={signOut}><AdminIcon name="logout" size={17}/>{L(bm,'Log Keluar','Sign Out')}</button></div>}
        </div>
      </div>
    </header>
    <main className="ra-main" id="admin-main">{children}</main>
    </div>
  </div>;
}
export default function AdminPortal() {
  const {language}=useLanguage();const bm=String(language).toUpperCase()==='BM';
  const [auth,setAuth]=useState({loading:true,user:null,error:'',status:0});
  const schoolData=useAdminData('/schools',{ enabled:Boolean(auth.user) });
  useEffect(()=>{
    const controller=new AbortController();
    adminApi('/me',{signal:controller.signal}).then(d=>setAuth({loading:false,user:d.user,error:'',status:200}))
      .catch(e=>{if(!controller.signal.aborted)setAuth({loading:false,user:null,error:e.message,status:e.status||0});});
    return()=>controller.abort();
  },[]);
  if(auth.loading)return <div className="ra-gate"><span className="ra-spinner"/> {L(bm,'Mengesahkan pentadbir...','Verifying administrator…')}</div>;
  if(!auth.user)return <div className="ra-gate"><AdminIcon name="lock" size={40}/><h1>{L(bm,'Akses Pentadbir Diperlukan','Administrator Access Required')}</h1>
    <p>{auth.error}</p><Link className="ra-btn ra-btn--gold" to="/login">{L(bm,'Pergi ke Log Masuk','Go to Sign In')}</Link>
    <small>{L(bm,'Hanya akaun dengan role admin yang disahkan boleh melihat portal ini.','Only verified admin accounts may use this portal.')}</small></div>;
  return <AdminShell user={auth.user} bm={bm} schools={schoolData.data?.schools||[]} refreshSchools={schoolData.refresh}>
    <Routes>
      <Route index element={<Dashboard bm={bm} schools={schoolData.data?.schools||[]} refreshSchools={schoolData.refresh}/>}/>
      <Route path="students" element={<StudentsPage bm={bm} schools={schoolData.data?.schools||[]}/>}/>
      <Route path="schools" element={<SchoolsPage bm={bm} schools={schoolData.data?.schools||[]} refreshSchools={schoolData.refresh} loading={schoolData.loading} error={schoolData.error}/>}/>
      <Route path="records" element={<RecordsPage bm={bm} schools={schoolData.data?.schools||[]}/>}/>
      <Route path="analytics" element={<AnalyticsPage bm={bm} schools={schoolData.data?.schools||[]}/>}/>
      <Route path="settings" element={<SettingsPage bm={bm} user={auth.user} onProfileUpdated={nextUser=>setAuth(v=>({...v,user:{...v.user,...nextUser}}))}/>}/>
      <Route path="search" element={<SearchPage bm={bm}/>}/>
      <Route path="*" element={<Navigate to="/admin" replace/>}/>
    </Routes>
  </AdminShell>;
}
