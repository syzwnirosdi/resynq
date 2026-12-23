/**
 * RESYNQ PPD Besut Admin API. ESM / Express 5 / pg / jsonwebtoken.
 * Register AFTER your existing Express JSON/CORS setup:
 *   import createAdminRouter from './routes/adminRoutes.js';
 *   app.use('/api/admin', createAdminRouter({ pool }));
 *
 * Uses ONLY existing tables: users, schools, backup_records.
 * The database has backup_records.created_at but NO reading-date column.
 * Monthly trends show records SAVED in RESYNQ (created_at), never AINS statistics.
 */
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import createAdminSettingsRouter from './adminSettingsRoutes.js';

const toInt = (value, fallback, min, max) => {
  const x = Number(value);
  return Number.isInteger(x) && x >= min && x <= max ? x : fallback;
};
const cleanText = (value, max = 100) => String(value ?? '').trim().slice(0, max);
const currentMYYear = () => Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' }).format(new Date()));
const asyncRoute = (fn) => (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
const N = (x) => Number(x || 0);
const like = (v) => `%${String(v).replace(/[\\%_]/g, '\\$&')}%`;
const canSearch = (q) => q.length >= 2 && q.length <= 100;

function buildRecordFilter(req, { searchStudent = false } = {}) {
  const parts = [];
  const args = [];
  const school = cleanText(req.query.schoolId, 80);
  const status = cleanText(req.query.status, 40);
  const q = cleanText(req.query.q, 100);
  if (school && school !== 'all') { args.push(school); parts.push(`b.school_id::text = $${args.length}`); }
  if (status && status !== 'all') { args.push(status); parts.push(`UPPER(COALESCE(b.status,'')) = UPPER($${args.length})`); }
  if (q) {
    args.push(like(q));
    const placeholder = `$${args.length}`;
    const textFields = [
      `COALESCE(b.title,'') ILIKE ${placeholder} ESCAPE '\\'`,
      `COALESCE(b.author,'') ILIKE ${placeholder} ESCAPE '\\'`,
    ];
    if (searchStudent) textFields.push(`COALESCE(u.full_name,'') ILIKE ${placeholder} ESCAPE '\\'`);
    parts.push(`(${textFields.join(' OR ')})`);
  }
  // Dates are when records were SAVED to RESYNQ, not when a book was read.
  const dateRange = cleanText(req.query.dateRange, 24);
  if (dateRange === 'today') {
    parts.push(`(b.created_at AT TIME ZONE 'Asia/Kuala_Lumpur')::date = (NOW() AT TIME ZONE 'Asia/Kuala_Lumpur')::date`);
  } else if (dateRange === '7days') {
    parts.push(`b.created_at >= NOW() - INTERVAL '7 days'`);
  } else if (dateRange === '30days') {
    parts.push(`b.created_at >= NOW() - INTERVAL '30 days'`);
  } else if (dateRange === 'thisMonth') {
    parts.push(`date_trunc('month', b.created_at AT TIME ZONE 'Asia/Kuala_Lumpur') = date_trunc('month', NOW() AT TIME ZONE 'Asia/Kuala_Lumpur')`);
  }
  return { where: parts.length ? `WHERE ${parts.join(' AND ')}` : '', args };
}
function csvCell(value) {
  let text = String(value ?? '').replace(/\r\n/g, ' ').replace(/[\r\n]/g, ' ');
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`; // spreadsheet formula injection guard
  return `"${text.replace(/"/g, '""')}"`;
}

export default function createAdminRouter({ pool, jwtSecret = process.env.JWT_SECRET } = {}) {
  if (!pool?.query) throw new Error('createAdminRouter requires the existing pg Pool instance.');
  const router = Router();

  router.use(asyncRoute(async (req, res, next) => {
    const header = String(req.headers.authorization || '');
    const match = header.match(/^Bearer\s+(\S+)$/i);
    if (!match) return res.status(401).json({ success: false, message: 'Sign in is required.' });
    if (!jwtSecret) return res.status(503).json({ success: false, message: 'Server JWT_SECRET is not configured.' });
    let claims;
    try { claims = jwt.verify(match[1], jwtSecret); }
    catch { return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' }); }
    // Match this with the existing sign-in payload if it uses a different claim.
    const id = claims?.id ?? claims?.userId ?? claims?.user?.id ?? claims?.sub;
    if (id == null || String(id).length > 100) return res.status(401).json({ success: false, message: 'Unsupported sign-in token.' });
    const { rows } = await pool.query(
      `SELECT user_id AS id, full_name AS name, email, username, role, school_id, is_verified FROM users WHERE user_id = $1 LIMIT 1`, [id]
    );
    const user = rows[0];
    // Role must be verified from DATABASE; never trust a role submitted by browser or token alone.
    if (!user || String(user.role).toLowerCase() !== 'admin' || user.is_verified !== true)
      return res.status(403).json({ success: false, message: 'Verified administrator access required.' });
    req.admin = user;
    return next();
  }));

  // Self-service admin settings. This router inherits the verified-admin auth guard above.
  router.use('/settings', createAdminSettingsRouter({ pool }));

  router.get('/me', (req, res) => res.json({ success: true, user: {
    id: req.admin.id, name: req.admin.name, email: null, username: req.admin.username, role: 'admin', office: 'PPD Besut',
  } }));

  router.get('/overview', asyncRoute(async (req, res) => {
    const year = toInt(req.query.year, currentMYYear(), 2000, 2100);
    const schoolId = cleanText(req.query.schoolId, 80);
    const schoolFilter = schoolId && schoolId !== 'all';
    const sArgs = schoolFilter ? [schoolId] : [];
    const userWhere = schoolFilter ? `AND u.school_id::text = $1` : '';
    const recordWhere = schoolFilter ? `WHERE b.school_id::text = $1` : '';
    const monthArgs = schoolFilter ? [year, schoolId] : [year];
    const monthFilter = schoolFilter ? 'AND b.school_id::text = $2' : '';
    const [students, schools, records, monthly, recent] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM users u WHERE LOWER(COALESCE(u.role,'')) = 'student' ${userWhere}`, sArgs),
      pool.query(schoolFilter ? `SELECT COUNT(*)::int AS count FROM schools WHERE school_id::text = $1` : `SELECT COUNT(*)::int AS count FROM schools`, sArgs),
      pool.query(`SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE UPPER(COALESCE(b.status,''))='DRAFT')::int AS drafts,
        COUNT(*) FILTER (WHERE UPPER(COALESCE(b.status,''))='COMPLETED')::int AS completed
        FROM backup_records b ${recordWhere}`, sArgs),
      pool.query(`WITH months AS (SELECT generate_series(1,12) AS month),
        grouped AS (SELECT EXTRACT(MONTH FROM b.created_at::date)::int AS month, COUNT(*)::int AS count
          FROM backup_records b
          WHERE b.created_at IS NOT NULL AND EXTRACT(YEAR FROM b.created_at::date)::int = $1 ${monthFilter}
          GROUP BY 1)
        SELECT m.month, COALESCE(g.count,0)::int AS count FROM months m
        LEFT JOIN grouped g ON m.month=g.month ORDER BY m.month`, monthArgs),
      pool.query(`SELECT b.backup_id, b.title, b.status, b.created_at AS saved_at,
          COALESCE(u.full_name,'Student') AS student_name, COALESCE(s.school_name,'Unknown school') AS school_name
          FROM backup_records b
          LEFT JOIN users u ON u.user_id=b.user_id
          LEFT JOIN schools s ON s.school_id=b.school_id
          ${recordWhere}
          ORDER BY b.created_at DESC NULLS LAST, b.backup_id DESC LIMIT 6`, sArgs),
    ]);
    const all = records.rows[0];
    const completeRate = all.total ? Math.round(N(all.completed) / N(all.total) * 100) : 0;
    res.json({ success: true, year, scope: schoolFilter ? schoolId : 'all',
      stats: { registeredStudents: N(students.rows[0]?.count), participatingSchools: N(schools.rows[0]?.count),
        backupRecords: N(all.total), draftRecords: N(all.drafts), completedRecords: N(all.completed), completionRate: completeRate },
      monthly: monthly.rows.map(r => ({ month: N(r.month), count: N(r.count) })),
      recent: recent.rows,
      health: { database: 'connected', adminApi: 'ready', storageUsage: null, lastAutomatedBackup: null },
      note: 'Monthly values count RESYNQ records by backup_records.created_at (date saved), not actual reading dates or AINS data.',
    });
  }));

  router.get('/schools', asyncRoute(async (req, res) => {
    const q = cleanText(req.query.q, 100);
    const args = q ? [like(q)] : [];
    const where = q ? `WHERE (s.school_name ILIKE $1 ESCAPE '\\' OR s.school_code ILIKE $1 ESCAPE '\\')` : '';
    const { rows } = await pool.query(`SELECT s.school_id, s.school_name, s.school_code, s.is_active,
      COUNT(DISTINCT u.user_id) FILTER (WHERE LOWER(COALESCE(u.role,''))='student')::int AS student_count,
      COUNT(DISTINCT b.backup_id)::int AS record_count
      FROM schools s LEFT JOIN users u ON u.school_id=s.school_id
      LEFT JOIN backup_records b ON b.school_id=s.school_id
      ${where} GROUP BY s.school_id, s.school_name, s.school_code, s.is_active ORDER BY s.school_name LIMIT 500`, args);
    res.json({ success: true, schools: rows });
  }));
  router.post('/schools', asyncRoute(async (req, res) => {
    const name = cleanText(req.body?.schoolName, 140);
    const code = cleanText(req.body?.schoolCode, 32).toUpperCase();
    if (name.length < 4 || !/^[A-Z0-9-]{3,32}$/.test(code))
      return res.status(400).json({ success: false, message: 'School name (4+ characters) and valid school code (3–32 letters/numbers/hyphens) are required.' });
    const existing = await pool.query('SELECT 1 FROM schools WHERE UPPER(school_code)=$1 LIMIT 1', [code]);
    if (existing.rowCount) return res.status(409).json({ success: false, message: 'School code already exists.' });
    const { rows } = await pool.query(`INSERT INTO schools (school_name, school_code) VALUES ($1,$2)
      RETURNING school_id, school_name, school_code, is_active`, [name, code]);
    res.status(201).json({ success: true, school: rows[0] });
  }));

  // RESYNQ directory status is explicitly assigned by verified administrators.
  // It is independent from student enrolment and does not delete or block records.
  router.patch('/schools/:id/status', asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1)
      return res.status(400).json({ success: false, message: 'Invalid school ID.' });
    if (typeof req.body?.isActive !== 'boolean')
      return res.status(400).json({ success: false, message: 'isActive must be true or false.' });
    const result = await pool.query(
      `UPDATE schools SET is_active = $1 WHERE school_id = $2
       RETURNING school_id, school_name, school_code, is_active`,
      [req.body.isActive, id]
    );
    if (!result.rowCount)
      return res.status(404).json({ success: false, message: 'School not found.' });
    res.json({ success: true, school: result.rows[0] });
  }));

  // Overview for the Student Records screen: real database totals only.
  router.get('/students/summary', asyncRoute(async (req, res) => {
    const [usersResult, schoolsResult, draftResult] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE is_verified = TRUE)::int AS verified
        FROM users WHERE LOWER(COALESCE(role,'')) = 'student'`),
      pool.query(`SELECT COUNT(*)::int AS total FROM schools`),
      pool.query(`SELECT COUNT(*)::int AS drafts FROM backup_records
        WHERE UPPER(COALESCE(status,'')) = 'DRAFT'`),
    ]);
    return res.json({ success: true, stats: {
      totalStudents: N(usersResult.rows[0]?.total),
      verifiedStudents: N(usersResult.rows[0]?.verified),
      participatingSchools: N(schoolsResult.rows[0]?.total),
      draftRecords: N(draftResult.rows[0]?.drafts),
    } });
  }));

  router.get('/students', asyncRoute(async (req, res) => {
    const q = cleanText(req.query.q, 100);
    const schoolId = cleanText(req.query.schoolId, 80);
    const verification = cleanText(req.query.verification, 20).toLowerCase();
    const sort = cleanText(req.query.sort, 30).toLowerCase();
    const page = toInt(req.query.page, 1, 1, 100000);
    const pageSize = toInt(req.query.pageSize, 15, 1, 100);
    const args = [];
    const extra = [];
    if (schoolId && schoolId !== 'all') {
      args.push(schoolId);
      extra.push(`u.school_id::text = $${args.length}`);
    }
    if (q) {
      args.push(like(q));
      extra.push(`(u.full_name ILIKE $${args.length} ESCAPE '\' OR u.email ILIKE $${args.length} ESCAPE '\'
        OR COALESCE(s.school_name,'') ILIKE $${args.length} ESCAPE '\'
        OR COALESCE(s.school_code,'') ILIKE $${args.length} ESCAPE '\')`);
    }
    if (verification === 'verified') extra.push('u.is_verified = TRUE');
    if (verification === 'unverified') extra.push('u.is_verified IS DISTINCT FROM TRUE');
    const where = `WHERE LOWER(COALESCE(u.role,''))='student' ${extra.length ? `AND ${extra.join(' AND ')}` : ''}`;
    const from = `FROM users u LEFT JOIN schools s ON s.school_id=u.school_id`;
    const orders = {
      newest: 'u.created_at DESC NULLS LAST, u.user_id DESC',
      oldest: 'u.created_at ASC NULLS LAST, u.user_id ASC',
      name: 'u.full_name ASC NULLS LAST, u.user_id DESC',
      reading: 'MAX(b.created_at) DESC NULLS LAST, u.created_at DESC NULLS LAST, u.user_id DESC',
    };
    const order = orders[sort] || orders.newest;
    const total = await pool.query(`SELECT COUNT(*)::int AS total ${from} ${where}`, args);
    const list = await pool.query(`SELECT u.user_id AS id,u.full_name AS name,u.email,u.school_id,u.is_verified,u.created_at,
      COALESCE(s.school_name,'Unassigned') AS school_name,s.school_code,
      COUNT(b.backup_id)::int AS record_count, MAX(b.created_at) AS last_saved_at
      ${from} LEFT JOIN backup_records b ON b.user_id=u.user_id ${where}
      GROUP BY u.user_id,u.full_name,u.email,u.school_id,u.is_verified,u.created_at,s.school_name,s.school_code
      ORDER BY ${order}
      LIMIT $${args.length+1} OFFSET $${args.length+2}`, [...args,pageSize,(page-1)*pageSize]);
    return res.json({ success: true, students: list.rows, total: N(total.rows[0]?.total), page, pageSize });
  }));

  // Live counters for the Backup & Recovery page, independent of pagination.
  // "Participating schools" here means schools with at least one RESYNQ record.
  router.get('/records/summary', asyncRoute(async (req, res) => {
    const schoolId = cleanText(req.query.schoolId, 80);
    const filtered = schoolId && schoolId !== 'all';
    const { rows } = await pool.query(`SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE UPPER(COALESCE(b.status,''))='COMPLETED')::int AS completed,
      COUNT(*) FILTER (WHERE UPPER(COALESCE(b.status,''))='DRAFT')::int AS drafts,
      COUNT(DISTINCT b.school_id)::int AS schools
      FROM backup_records b ${filtered ? 'WHERE b.school_id::text = $1' : ''}`,
      filtered ? [schoolId] : []);
    const item = rows[0] || {};
    return res.json({ success:true, stats:{
      totalBackupRecords:N(item.total), completedRecords:N(item.completed),
      draftRecords:N(item.drafts), participatingSchools:N(item.schools)
    }});
  }));

  router.get('/records', asyncRoute(async (req, res) => {
    const page = toInt(req.query.page, 1, 1, 100000);
    const pageSize = toInt(req.query.pageSize, 15, 1, 100);
    const { where, args } = buildRecordFilter(req, { searchStudent: true });
    const total = await pool.query(`SELECT COUNT(*)::int AS total FROM backup_records b LEFT JOIN users u ON u.user_id=b.user_id ${where}`, args);
    const result = await pool.query(`SELECT b.backup_id,b.title,b.author,b.category,b.material_type,b.language,
      b.publication_year,b.page_count,b.status,b.created_at AS saved_at,
      COALESCE(u.full_name,'Student') AS student_name,
      COALESCE(s.school_name,'Unknown school') AS school_name,s.school_code
      FROM backup_records b LEFT JOIN users u ON u.user_id=b.user_id
      LEFT JOIN schools s ON s.school_id=b.school_id ${where}
      ORDER BY b.created_at DESC NULLS LAST,b.backup_id DESC
      LIMIT $${args.length+1} OFFSET $${args.length+2}`, [...args,pageSize,(page-1)*pageSize]);
    res.json({ success: true, records: result.rows, total: N(total.rows[0]?.total), page, pageSize });
  }));

  // Analytics: optional year and school filters. Filters apply to both status
  // breakdown and school rankings. No year param retains all-time behavior.
  router.get('/analytics', asyncRoute(async (req, res) => {
    const { where, args } = buildRecordFilter({ query: { schoolId: req.query.schoolId } });
    const suppliedYear = cleanText(req.query.year, 6);
    const hasYear = /^\d{4}$/.test(suppliedYear) && Number(suppliedYear) >= 2000 && Number(suppliedYear) <= 2100;
    const params = [...args];
    if (hasYear) params.push(Number(suppliedYear));
    const yearExpr = hasYear
      ? `EXTRACT(YEAR FROM b.created_at::date)::int = $${params.length}`
      : '';
    const whereFiltered = yearExpr
      ? (where ? `${where} AND ${yearExpr}` : `WHERE ${yearExpr}`)
      : where;
    const [statuses, bySchool] = await Promise.all([
      pool.query(`SELECT COALESCE(NULLIF(UPPER(b.status),''),'UNKNOWN') AS status, COUNT(*)::int AS count
        FROM backup_records b ${whereFiltered} GROUP BY 1 ORDER BY 2 DESC`, params),
      pool.query(`SELECT COALESCE(s.school_name,'Unknown school') AS school_name,COUNT(*)::int AS count
        FROM backup_records b LEFT JOIN schools s ON s.school_id=b.school_id
        ${whereFiltered} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`, params),
    ]);
    res.json({ success: true, year: hasYear ? Number(suppliedYear) : null,
      statuses: statuses.rows, schools: bySchool.rows });
  }));

  router.get('/search', asyncRoute(async (req, res) => {
    const q = cleanText(req.query.q, 100);
    if (!canSearch(q)) return res.json({ success: true, students: [], schools: [], records: [] });
    const pattern = like(q);
    const [students, schools, records] = await Promise.all([
      pool.query(`SELECT u.user_id AS id, u.full_name AS name,u.email, s.school_name FROM users u LEFT JOIN schools s ON u.school_id=s.school_id
        WHERE LOWER(COALESCE(u.role,''))='student' AND (u.full_name ILIKE $1 ESCAPE '\\' OR u.email ILIKE $1 ESCAPE '\\') LIMIT 8`, [pattern]),
      pool.query(`SELECT school_id,school_name,school_code FROM schools WHERE school_name ILIKE $1 ESCAPE '\\' OR school_code ILIKE $1 ESCAPE '\\' LIMIT 8`, [pattern]),
      pool.query(`SELECT backup_id,title,author,status FROM backup_records WHERE title ILIKE $1 ESCAPE '\\' OR author ILIKE $1 ESCAPE '\\' LIMIT 8`, [pattern]),
    ]);
    res.json({ success:true, students:students.rows, schools:schools.rows, records:records.rows });
  }));

  router.get('/export/records.csv', asyncRoute(async (req, res) => {
    const { where, args } = buildRecordFilter(req, { searchStudent: true });
    const { rows } = await pool.query(`SELECT b.backup_id,b.title,b.author,b.category,b.material_type,b.language,
      b.publication_year,b.page_count,b.status,b.created_at AS saved_at,
      COALESCE(s.school_name,'') AS school_name, COALESCE(u.full_name,'') AS student_name
      FROM backup_records b LEFT JOIN schools s ON b.school_id=s.school_id LEFT JOIN users u ON b.user_id=u.user_id
      ${where} ORDER BY b.created_at DESC NULLS LAST LIMIT 10000`, args);
    const cols = ['backup_id','title','author','category','material_type','language','publication_year','page_count','status','saved_at','school_name','student_name'];
    const csv = '\uFEFF' + cols.join(',') + '\r\n' + rows.map(row => cols.map(c => csvCell(row[c] instanceof Date ? row[c].toISOString().slice(0,10) : row[c])).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="resynq-admin-records.csv"');
    res.send(csv);
  }));

  router.use((error, req, res, next) => {
    console.error('[RESYNQ ADMIN]', error);
    if (res.headersSent) return next(error);
    if (error?.code === '23505') return res.status(409).json({success:false,message:'Duplicate school code.'});
    res.status(500).json({ success: false, message: 'Admin request failed. Check server logs and database schema.' });
  });
  return router;
}
