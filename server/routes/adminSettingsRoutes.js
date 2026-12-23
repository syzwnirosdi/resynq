/**
 * RESYNQ Admin Settings, backed by the existing admin authentication guard.
 * Mounted under /api/admin/settings AFTER the verified-admin middleware.
 * Requires migration: server/migrations/2026_12_resynq_admin_preferences.sql
 * Never returns passwords, API keys, password hashes or other user secrets.
 */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(next);
const jsonError = (res, status, message) => res.status(status).json({ success: false, message });
const safeText = (value, max = 160) => String(value ?? '').trim().slice(0, max);
const DEFAULT_PREFS = { density: 'comfortable', defaultLanguage: 'EN', reducedMotion: false, pageSize: 10 };
const DEFAULT_NOTIFICATIONS = { recordActivity: true, draftActivity: true, adminAlerts: true };
function isVisibleEmail(email) {
  const value = safeText(email, 180);
  return value && !value.endsWith('.invalid') ? value : '';
}
function cleanUser(row) {
  return { id: row.user_id ?? row.id, name: row.full_name ?? row.name, username: row.username,
    email: isVisibleEmail(row.email), role: row.role, verified: row.is_verified === true, office: 'PPD Besut' };
}
async function ensurePrefs(pool, userId) {
  await pool.query(`INSERT INTO resynq_admin_preferences (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`, [userId]);
  const { rows } = await pool.query(`SELECT preferences, notifications, updated_at FROM resynq_admin_preferences WHERE user_id=$1`, [userId]);
  return rows[0] || { preferences: DEFAULT_PREFS, notifications: DEFAULT_NOTIFICATIONS };
}
function csvCell(x) {
  let value = String(x ?? '').replace(/[\r\n]+/g, ' ');
  if (/^\s*[=+@-]/.test(value)) value = `'${value}`;
  return `"${value.replace(/"/g, '""')}"`;
}
function sendCsv(res, filename, columns, rows) {
  const result = '\uFEFF' + columns.join(',') + '\r\n' + rows.map(row => columns.map(col => csvCell(row[col] instanceof Date ? row[col].toISOString() : row[col])).join(',')).join('\r\n');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(result);
}
export default function createAdminSettingsRouter({ pool } = {}) {
  if (!pool?.query) throw new Error('Admin Settings requires the RESYNQ PostgreSQL pool.');
  const router = Router();

  router.get('/', wrap(async (req, res) => {
    const item = await ensurePrefs(pool, req.admin.id);
    const { rows } = await pool.query(`SELECT user_id, full_name, username, email, role, is_verified FROM users WHERE user_id=$1`, [req.admin.id]);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, user: cleanUser(rows[0]),
      preferences: { ...DEFAULT_PREFS, ...(item.preferences || {}) },
      notifications: { ...DEFAULT_NOTIFICATIONS, ...(item.notifications || {}) },
      savedAt: item.updated_at });
  }));

  router.put('/profile', wrap(async (req, res) => {
    const fullName = safeText(req.body?.fullName, 150);
    const rawEmail = safeText(req.body?.email, 180).toLowerCase();
    if (fullName.length < 2) return jsonError(res, 400, 'Full name must contain at least 2 characters.');
    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) return jsonError(res, 400, 'Enter a valid contact email.');
    // Empty email leaves the internal placeholder unchanged. This does not change the username used at sign-in.
    const result = await pool.query(`UPDATE users SET full_name=$1, email=CASE WHEN $2::text='' THEN email ELSE $2 END
      WHERE user_id=$3 AND LOWER(role)='admin' RETURNING user_id, full_name, username, email, role, is_verified`,
      [fullName, rawEmail, req.admin.id]);
    if (!result.rowCount) return jsonError(res, 404, 'Administrator account not found.');
    res.json({ success: true, user: cleanUser(result.rows[0]), message: 'Profile saved successfully.' });
  }));

  router.post('/password', wrap(async (req, res) => {
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    if (!currentPassword || newPassword.length < 12 || newPassword.length > 128)
      return jsonError(res, 400, 'Current password and a new password of 12–128 characters are required.');
    if (currentPassword === newPassword) return jsonError(res, 400, 'Choose a different password.');
    const { rows } = await pool.query(`SELECT password_hash FROM users WHERE user_id=$1 AND LOWER(role)='admin'`, [req.admin.id]);
    if (!rows[0]?.password_hash || !(await bcrypt.compare(currentPassword, rows[0].password_hash)))
      return jsonError(res, 403, 'Current password is incorrect.');
    const newHash = await bcrypt.hash(newPassword, 12);
    await pool.query(`UPDATE users SET password_hash=$1 WHERE user_id=$2`, [newHash, req.admin.id]);
    // The frontend signs out this device immediately after password change.
    // Legacy JWT sessions on other devices are NOT revoked by this endpoint.
    res.json({ success: true, message: 'Password updated. Please sign in again.' });
  }));

  router.get('/access', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT user_id, full_name, username, is_verified, created_at
      FROM users WHERE LOWER(role)='admin' ORDER BY created_at DESC NULLS LAST LIMIT 50`);
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const claims = jwt.decode(token) || {};
    res.json({ success: true, administrators: rows.map(r => ({ id:r.user_id, name:r.full_name, username:r.username,
        verified:r.is_verified === true, createdAt:r.created_at })),
      currentSession: { issuedAt: typeof claims.iat === 'number' ? new Date(claims.iat * 1000).toISOString() : null,
        expiresAt: typeof claims.exp === 'number' ? new Date(claims.exp * 1000).toISOString() : null },
      permissions: ['View RESYNQ records', 'Manage school directory', 'Export RESYNQ reports', 'Manage own settings'],
      twoFactorSupported: false, crossDeviceSessionManagement: false });
  }));

  router.put('/preferences', wrap(async (req, res) => {
    const density = safeText(req.body?.density, 30);
    const defaultLanguage = safeText(req.body?.defaultLanguage, 10);
    const reducedMotion = req.body?.reducedMotion;
    const pageSize = Number(req.body?.pageSize);
    if (!['comfortable', 'compact'].includes(density) || !['BM', 'EN'].includes(defaultLanguage) ||
        typeof reducedMotion !== 'boolean' || ![5,10,20].includes(pageSize))
      return jsonError(res, 400, 'Invalid portal preferences.');
    await ensurePrefs(pool, req.admin.id);
    const prefs = { density, defaultLanguage, reducedMotion, pageSize };
    await pool.query(`UPDATE resynq_admin_preferences SET preferences=$1::jsonb,updated_at=NOW() WHERE user_id=$2`,
      [JSON.stringify(prefs), req.admin.id]);
    res.json({ success: true, preferences: prefs });
  }));

  router.put('/notifications', wrap(async (req, res) => {
    const values = { recordActivity: req.body?.recordActivity, draftActivity: req.body?.draftActivity,
      adminAlerts: req.body?.adminAlerts };
    if (Object.values(values).some(v => typeof v !== 'boolean')) return jsonError(res, 400, 'Invalid notification preferences.');
    await ensurePrefs(pool, req.admin.id);
    await pool.query(`UPDATE resynq_admin_preferences SET notifications=$1::jsonb, updated_at=NOW() WHERE user_id=$2`,
      [JSON.stringify(values), req.admin.id]);
    res.json({ success: true, notifications: values });
  }));

  router.get('/data', wrap(async (req, res) => {
    const [users, schools, records] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS n FROM users WHERE LOWER(COALESCE(role,''))='student'`),
      pool.query(`SELECT COUNT(*)::int AS n FROM schools`),
      pool.query(`SELECT COUNT(*)::int AS n, COUNT(*) FILTER (WHERE UPPER(COALESCE(status,''))='COMPLETED')::int AS completed,
        COUNT(*) FILTER (WHERE UPPER(COALESCE(status,''))='DRAFT')::int AS drafts FROM backup_records`),
    ]);
    res.json({ success: true, stats: { students:users.rows[0].n, schools:schools.rows[0].n,
      records:records.rows[0].n, completed:records.rows[0].completed, drafts:records.rows[0].drafts },
      dataSource:'RESYNQ PostgreSQL', automaticBackupConfigured:false });
  }));

  router.get('/activity', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT b.backup_id, b.title, b.status, b.created_at,
      COALESCE(s.school_name,'Unassigned school') AS school_name
      FROM backup_records b LEFT JOIN schools s ON s.school_id=b.school_id
      ORDER BY b.created_at DESC NULLS LAST, b.backup_id DESC LIMIT 8`);
    res.json({ success:true, records:rows });
  }));

  router.get('/system', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT current_database() AS database_name, now() AS server_time`);
    res.json({ success:true, api:'online', postgres:'connected', database: rows[0].database_name,
      serverTime:rows[0].server_time, integrations: {
        ainsDatabase: 'not connected', kpmApi: 'not connected',
        browserExtension: 'connection cannot be checked from this server',
        openAiApiKeyConfigured: Boolean(process.env.OPENAI_API_KEY),
      }, automatedBackups: 'not configured in RESYNQ' });
  }));

  router.get('/export/students.csv', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT u.user_id,u.full_name,u.email,s.school_name,u.is_verified,u.created_at
      FROM users u LEFT JOIN schools s ON s.school_id=u.school_id
      WHERE LOWER(COALESCE(u.role,''))='student' ORDER BY u.user_id LIMIT 10000`);
    sendCsv(res, 'resynq-students.csv', ['user_id','full_name','email','school_name','is_verified','created_at'], rows);
  }));
  router.get('/export/schools.csv', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT school_id,school_code,school_name,is_active FROM schools ORDER BY school_name LIMIT 10000`);
    sendCsv(res, 'resynq-schools.csv', ['school_id','school_code','school_name','is_active'], rows);
  }));
  router.get('/export/records.csv', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT b.backup_id,b.title,b.author,b.status,b.created_at,
      u.full_name AS student_name,s.school_name
      FROM backup_records b LEFT JOIN users u ON u.user_id=b.user_id
      LEFT JOIN schools s ON s.school_id=b.school_id
      ORDER BY b.created_at DESC NULLS LAST LIMIT 10000`);
    sendCsv(res, 'resynq-records.csv', ['backup_id','title','author','status','created_at','student_name','school_name'], rows);
  }));

  router.get('/export/snapshot.json', wrap(async (req, res) => {
    // Portable data-only export: not a PostgreSQL backup and not an automated restore.
    const [schools, students, records, counts] = await Promise.all([
      pool.query(`SELECT school_id,school_code,school_name,is_active FROM schools ORDER BY school_id LIMIT 10000`),
      pool.query(`SELECT user_id,full_name,email,school_id,is_verified,created_at FROM users
        WHERE LOWER(COALESCE(role,''))='student' ORDER BY user_id LIMIT 10000`),
      pool.query(`SELECT backup_id,user_id,school_id,category,material_type,language,title,publication_year,
        author,isbn,page_count,publisher,rating,summary,lesson,status,created_at,updated_at
        FROM backup_records ORDER BY backup_id LIMIT 10000`),
      pool.query(`SELECT (SELECT count(*)::int FROM schools) AS schools,
        (SELECT count(*)::int FROM users WHERE LOWER(COALESCE(role,''))='student') AS students,
        (SELECT count(*)::int FROM backup_records) AS records`),
    ]);
    const count = counts.rows[0];
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Disposition', 'attachment; filename="resynq-data-snapshot.json"');
    res.json({ format:'resynq-admin-data-export-v1', generatedAt:new Date().toISOString(),
      limitations:'Data-only export (max 10000 rows per table); excludes passwords, credentials and database schema. Not a restorable PostgreSQL dump.',
      truncated: schools.rowCount < count.schools || students.rowCount < count.students || records.rowCount < count.records,
      totalCounts:count, schools:schools.rows, students:students.rows, records:records.rows });
  }));

  // Explicit errors make migrations and validation problems easier to diagnose.
  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('[RESYNQ ADMIN SETTINGS]', error);
    if (error?.code === '23505') return jsonError(res, 409, 'Email address already belongs to another account.');
    if (error?.code === '42P01') return jsonError(res, 503, 'Admin settings table is missing. Run the included SQL migration in pgAdmin.');
    return jsonError(res, 500, 'Settings request failed. Check the backend terminal.');
  });
  return router;
}
