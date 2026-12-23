/**
 * RESYNQ: reset an EXISTING administrator's username and password.
 * Run from the project's server/ directory:
 *   node scripts/setAdminCredentials.js 9 resynq_admin
 *
 * Prompts for a password without showing it or putting it in shell history.
 * Does NOT create a new account or modify any student records.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../db.js';

const userId = Number(process.argv[2]);
const username = String(process.argv[3] || '').trim().toLowerCase();

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      reject(new Error('Run this script directly in the VS Code Terminal (not via a redirected command).'));
      return;
    }
    let value = '';
    let finished = false;
    process.stdout.write(prompt);

    const cleanup = () => {
      input.removeListener('data', onData);
      input.setRawMode(false);
      input.pause();
    };
    const finish = (error) => {
      if (finished) return;
      finished = true;
      cleanup();
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk) => {
      for (const ch of String(chunk)) {
        if (ch === '\u0003') { finish(new Error('Cancelled.')); return; }
        if (ch === '\r' || ch === '\n') { finish(); return; }
        if (ch === '\b' || ch === '\x7f') {
          value = value.slice(0, -1);
        } else if (ch >= ' ' && ch !== '\x7f') {
          value += ch;
        }
      }
    };

    input.setEncoding('utf8');
    input.setRawMode(true);
    input.resume();
    input.on('data', onData);
  });
}

try {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error('Provide an existing admin user_id, e.g. 9.');
  }
  if (!/^[a-z0-9_-]{4,40}$/.test(username)) {
    throw new Error('Username must be 4–40 characters: lowercase letters, digits, _ or -.');
  }

  const existing = await pool.query(
    'SELECT user_id, role FROM public.users WHERE user_id = $1 LIMIT 1',
    [userId]
  );
  if (!existing.rows.length || existing.rows[0].role !== 'admin') {
    throw new Error('Admin account not found for that user_id; no changes were made.');
  }

  const password = await readHidden('New admin password (12+ characters, hidden): ');
  if (password.length < 12 || password.length > 128) {
    throw new Error('Password must be between 12 and 128 characters; no changes were made.');
  }
  const confirmation = await readHidden('Confirm password (hidden): ');
  if (password !== confirmation) {
    throw new Error('Passwords did not match; no changes were made.');
  }

  const hashed = await bcrypt.hash(password, 12);
  const updated = await pool.query(
    `UPDATE public.users
        SET username = $1, password_hash = $2, updated_at = NOW()
      WHERE user_id = $3 AND role = 'admin'
      RETURNING user_id, username, role, is_verified`,
    [username, hashed, userId]
  );
  if (updated.rowCount !== 1) {
    throw new Error('Update not applied; no user was changed.');
  }

  console.log('\nRESYNQ admin credentials updated successfully.');
  console.log('Username:', updated.rows[0].username);
  console.log('Verified:', updated.rows[0].is_verified);
  console.log('Sign in through: http://localhost:5173/login → Administrator');
  console.log('Password was NOT displayed or stored in plaintext.');
} catch (error) {
  console.error('\nCould not update admin credentials:',
    error.code === '23505'
      ? 'This username is already in use. Choose another one.'
      : error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
