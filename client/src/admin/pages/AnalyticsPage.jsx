import React, { useEffect, useId, useMemo, useState } from 'react';
import AdminIcon from '../components/AdminIcons.jsx';
import { adminApi, buildQuery } from '../api/adminApi.js';
import analyticsHeroImage from '../assets/analytics-header-seamless.png';
import booksDetail from '../assets/analytics-books.png';
import analyticsIcon from '../assets/analytics-icons/05_Analytics.png';
import trendIcon from '../assets/analytics-icons/07_Saved_Records_Trend.png';
import statusIcon from '../assets/analytics-icons/08_Record_Status_Breakdown.png';
import schoolIcon from '../assets/analytics-icons/09_Schools_by_Record_Count.png';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const t = (bm, ms, en) => (bm ? ms : en);
const fmt = (value, bm) => new Intl.NumberFormat(bm ? 'ms-MY' : 'en-MY').format(Number(value) || 0);
const safeNumber = value => Math.max(0, Number(value) || 0);

// Uses the existing authenticated RESYNQ Admin API. No dummy/example records.
function useAnalyticsRequest(path) {
  const [payload, setPayload] = useState(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setPending(true);
    setError('');
    setPayload(null);
    adminApi(path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setPayload(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message || 'Unable to load analytics.'); })
      .finally(() => { if (!controller.signal.aborted) setPending(false); });
    return () => controller.abort();
  }, [path, revision]);
  return { payload, pending, error, retry: () => setRevision(x => x + 1) };
}

function PanelState({ state, children, bm }) {
  if (state.pending) return <div className="ra-an31-state" role="status"><span className="ra-an31-loader" />{t(bm, 'Memuatkan analitik…', 'Loading analytics…')}</div>;
  if (state.error) return <div className="ra-an31-state ra-an31-state--error" role="alert">
    <span>{state.error}</span><button type="button" onClick={state.retry}>{t(bm, 'Cuba lagi', 'Retry')}</button>
  </div>;
  return children;
}

function AnalyticsHeading({ icon, title, subtitle }) {
  return <header className="ra-an31-panelhead">
    <span className="ra-an31-panelhead__icon"><img src={icon} alt="" aria-hidden="true" /></span>
    <span className="ra-an31-panelhead__text"><h2>{title}</h2><p>{subtitle}</p></span>
  </header>;
}

function SavedRecordsChart({ points, year, bm }) {
  const chartId = useId().replace(/:/g, '');
  const counts = useMemo(() => MONTHS.map((_, i) => safeNumber((points || []).find(r => Number(r.month) === i + 1)?.count)), [points]);
  const max = Math.max(0, ...counts);
  const tickStep = Math.max(1, Math.ceil(max / 4));
  const ceiling = tickStep * 4;
  const maxIndex = max ? counts.indexOf(max) : null;
  const [hovered, setHovered] = useState(null);
  useEffect(() => setHovered(null), [year, points]);
  const active = hovered ?? maxIndex;
  const W = 760, H = 244, left = 48, top = 25, bottom = 40, right = 16;
  const chartW = W - left - right, chartH = H - top - bottom;
  const xy = counts.map((value, i) => ({ x: left + i * chartW / 11, y: top + chartH * (1 - value / ceiling), value, month: MONTHS[i] }));
  const path = xy.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  const area = `${path} L${xy[11].x},${top + chartH} L${left},${top + chartH} Z`;
  return <div className="ra-an31-chart" onMouseLeave={() => setHovered(null)}>
    <svg className="ra-an31-chart__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(bm, `Trend rekod disimpan tahun ${year}`, `Monthly saved records for ${year}`)}>
      <defs>
        <linearGradient id={`${chartId}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e1a33b" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f5e9d8" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0,1,2,3,4].map(i => {
        const y = top + (4-i)*chartH/4;
        return <g key={i}><line x1={left} x2={W-right} y1={y} y2={y} stroke="#e9dfd2" strokeWidth="1" />
          <text x={left-16} y={y+4} textAnchor="end" className="ra-an31-chart__tick">{fmt(i*tickStep, bm)}</text></g>;
      })}
      <path d={area} fill={`url(#${chartId}-fill)`} />
      <path d={path} stroke="#bd801e" strokeWidth="2.8" fill="none" strokeLinejoin="round" />
      {xy.map((p, i) => <g key={i}>
        <circle cx={p.x} cy={p.y} r={active === i ? 7 : 4.5} fill="#fffaf5" stroke="#c9851c" strokeWidth="2.5"
          tabIndex={0} role="graphics-symbol" aria-label={`${p.month} ${year}: ${fmt(p.value,bm)} ${t(bm,'rekod','records')}`}
          onMouseEnter={() => setHovered(i)} onFocus={() => setHovered(i)} onBlur={() => setHovered(null)} />
        <text x={p.x} y={H-12} textAnchor="middle" className={`ra-an31-chart__month ${active === i ? 'is-selected' : ''}`}>{p.month}</text>
      </g>)}
    </svg>
    {active !== null && <div className="ra-an31-chart__tooltip" style={{ left: `${xy[active].x/W*100}%`, top: `${(xy[active].y/H)*100}%` }}>
      <span>{MONTHS[active]} {year}</span><strong>{fmt(counts[active], bm)} {t(bm,'rekod','records')}</strong>
    </div>}
    <p className="ra-an31-chart__note"><AdminIcon name="info" size={17} />
      {t(bm, 'Berdasarkan tarikh rekod diwujudkan dalam RESYNQ, bukan tarikh bacaan.',
        'Based on RESYNQ record creation timestamps, not reading dates.')}</p>
  </div>;
}

function StatusBreakdown({ statuses, bm }) {
  const sumByStatus = name => (statuses || []).filter(s => String(s.status || '').toUpperCase() === name)
    .reduce((sum, row) => sum + safeNumber(row.count), 0);
  const total = (statuses || []).reduce((sum, row) => sum + safeNumber(row.count), 0);
  const completed = sumByStatus('COMPLETED');
  const draft = sumByStatus('DRAFT');
  const other = Math.max(0, total - completed - draft);
  const segments = [
    { label: t(bm,'Selesai','Completed'), count: completed, color:'#c8851d' },
    { label: t(bm,'Draf','Draft'), count: draft, color:'#d5d7de' },
    ...(other ? [{label:t(bm,'Lain-lain','Other'),count:other,color:'#344b63'}] : []),
  ];
  let cursor = 0;
  const parts = segments.map(s => {
    const start = cursor;
    cursor += total ? s.count/total*100 : 0;
    return `${s.color} ${start}% ${cursor}%`;
  });
  const ring = total ? `conic-gradient(from -90deg, ${parts.join(', ')})` : 'conic-gradient(#eee8df 0 100%)';
  return <div className="ra-an31-breakdown">
    <div className="ra-an31-donut" style={{ background: ring }} role="img"
      aria-label={`${fmt(total,bm)} ${t(bm,'jumlah rekod','total records')}`}>
      <span className="ra-an31-donut__center"><strong>{fmt(total,bm)}</strong><small>{t(bm,'Jumlah Rekod','Total Records')}</small></span>
    </div>
    <div className="ra-an31-breakdown__metrics">
      {segments.map(s => <div className="ra-an31-status" key={s.label}>
        <div className="ra-an31-status__row"><span className="ra-an31-status__name"><i style={{background:s.color}} />{s.label}</span>
          <strong>{fmt(s.count,bm)}</strong><span className="ra-an31-status__pct">{total ? (s.count/total*100).toFixed(1) : '0.0'}%</span></div>
        <div className="ra-an31-status__track"><span style={{ width: `${total ? s.count/total*100 : 0}%`, background: s.color }} /></div>
      </div>)}
      {!other && !total && <div className="ra-an31-empty">{t(bm,'Tiada rekod bagi pilihan ini.','No records for these filters.')}</div>}
    </div>
  </div>;
}

function SchoolRanking({ schools, bm }) {
  const highest = Math.max(1, ...(schools || []).map(s => safeNumber(s.count)));
  if (!schools?.length) return <div className="ra-an31-empty ra-an31-empty--ranking">{t(bm,'Tiada sekolah yang mempunyai rekod untuk pilihan ini.','No schools have saved records for these filters.')}</div>;
  return <div className="ra-an31-ranking-list">
    {schools.slice(0, 10).map((s, index) => <div className="ra-an31-ranking" key={`${s.school_name}-${index}`}>
      <div className="ra-an31-ranking__label"><span title={s.school_name}>{s.school_name}</span><strong>{fmt(s.count,bm)}</strong></div>
      <div className="ra-an31-ranking__bar" role="meter" aria-label={s.school_name} aria-valuemin={0} aria-valuemax={highest} aria-valuenow={safeNumber(s.count)}>
        <span style={{ width:`${safeNumber(s.count)/highest*100}%` }} />
      </div>
    </div>)}
  </div>;
}

export default function AnalyticsPage({ bm, schools = [] }) {
  const nowYear = new Date().getFullYear();
  const [schoolId, setSchoolId] = useState('all');
  const [year, setYear] = useState(nowYear);
  const years = Array.from({length: 6}, (_, i) => nowYear - i);
  // Year and school scopes are sent to BOTH endpoints. The updated backend
  // /analytics route (included in this package) filters status + ranking too.
  const params = useMemo(() => buildQuery({schoolId, year}), [schoolId,year]);
  const overview = useAnalyticsRequest(`/overview${params}`);
  const analysis = useAnalyticsRequest(`/analytics${params}`);
  return <div className="ra-an31-page">
    <header className="ra-an31-hero">
      <img className="ra-an31-hero__campus" src={analyticsHeroImage} alt="" aria-hidden="true" />
      <div className="ra-an31-hero__content"><p className="ra-an31-eyebrow">RESYNQ · PPD BESUT <span /></p>
        <div className="ra-an31-hero__line"><span className="ra-an31-hero__icon"><img src={analyticsIcon} alt="" /></span>
          <div><h1>{bm ? <>Analitik <em>RESYNQ</em></> : <>RESYNQ <em>Analytics</em></>}</h1>
            <p>{t(bm,'Analitik daripada rekod RESYNQ sahaja, bukan data KPM/AINS.', 'Analytics from RESYNQ records only, not KPM/AINS.')}</p></div>
        </div>
      </div>
    </header>
    <div className="ra-an31-filters">
      <label className="ra-an31-filter"><AdminIcon name="school" size={21}/>
        <select value={schoolId} onChange={e => setSchoolId(e.target.value)} aria-label={t(bm,'Tapis sekolah','Filter school')}>
          <option value="all">{t(bm,'Semua Sekolah','All Schools')}</option>
          {schools.map(s => <option key={s.school_id} value={String(s.school_id)}>{s.school_name}</option>)}
        </select><AdminIcon name="chevron" size={18}/>
      </label>
      <label className="ra-an31-filter ra-an31-filter--year"><AdminIcon name="calendar" size={19}/>
        <select value={year} onChange={e => setYear(Number(e.target.value))} aria-label={t(bm,'Tahun analitik','Analytics year')}>
          {years.map(y => <option key={y} value={y}>{t(bm,'Tahun','Year')} {y}</option>)}
        </select><AdminIcon name="chevron" size={18}/>
      </label>
    </div>
    <div className="ra-an31-main-grid">
      <section className="ra-an31-panel ra-an31-trend">
        <AnalyticsHeading icon={trendIcon} title={t(bm,'Trend Rekod Disimpan','Saved Records Trend')}
          subtitle={t(bm,'Trend bulanan rekod yang disimpan dalam RESYNQ.', 'Monthly trend of records saved in RESYNQ.')} />
        <PanelState state={overview} bm={bm}><SavedRecordsChart points={overview.payload?.monthly || []} year={year} bm={bm}/></PanelState>
      </section>
      <section className="ra-an31-panel ra-an31-status-panel">
        <AnalyticsHeading icon={statusIcon} title={t(bm,'Pecahan Status Rekod','Record Status Breakdown')}
          subtitle={t(bm,'Agihan rekod mengikut status.', 'Distribution of records by status.')} />
        <PanelState state={analysis} bm={bm}><StatusBreakdown statuses={analysis.payload?.statuses || []} bm={bm}/></PanelState>
      </section>
    </div>
    <section className="ra-an31-panel ra-an31-schools-panel">
      <AnalyticsHeading icon={schoolIcon} title={t(bm,'Sekolah Mengikut Bilangan Rekod','Schools by Record Count')}
        subtitle={t(bm,'Bilangan rekod RESYNQ yang disimpan mengikut sekolah.', 'Number of RESYNQ records saved by school.')} />
      <PanelState state={analysis} bm={bm}><SchoolRanking schools={analysis.payload?.schools || []} bm={bm}/></PanelState>
      <img className="ra-an31-books" src={booksDetail} alt="" aria-hidden="true" />
    </section>
  </div>;
}
