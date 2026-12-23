/**
 * One-time local admin creation. Run from server directory:
 *   node scripts/createAdmin.js
 * Prints generated password ONCE to the local terminal. Save securely.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import pool from '../db.js';

const username = `resynq_admin_${randomBytes(3).toString('hex')}`;
const password = randomBytes(24).toString('base64url');
const fullName = 'RESYNQ Administrator';
// Internal unique DB identifier. Admin signs in by username, not this address.
const internalEmail = `${username}@admin.resynq.invalid`;

try {
  const hashed = await bcrypt.hash(password, 12);
  const {rows} = await pool.query(`
    INSERT INTO public.users
      (full_name, email, username, password_hash, role, is_verified,
       school_id, preferred_language, onboarding_completed, created_at, updated_at)
    VALUES ($1,$2,$3,$4,'admin',TRUE,NULL,'EN',TRUE,NOW(),NOW())
    RETURNING user_id,username,role,is_verified
  `,[fullName,internalEmail,username,hashed]);
  console.log('\nRESYNQ Administrator created successfully.');
  console.log('Username:',rows[0].username);
  console.log('Password:',password);
  console.log('Store the password securely. It cannot be read from PostgreSQL later.');
  console.log('Admin login: http://localhost:5173/login  -> Administrator');
} catch(e) {
  console.error('Could not create admin:', e.message);
  process.exitCode=1;
} finally {
  await pool.end();
}
