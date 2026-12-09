import sqlite3 from 'sqlite3';
import pg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { FACULTIES, DEFAULT_DEAN_PASSWORD } from '../faculties.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbType = process.env.DB_TYPE || (process.env.POSTGRES_DB ? 'postgres' : 'sqlite');
const isPostgres = dbType === 'postgres';

let sqliteDb = null;
let pgPool = null;

if (isPostgres) {
  const { Pool } = pg;
  pgPool = new Pool({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
    user: process.env.POSTGRES_USER || 'dean_appeal_user',
    password: process.env.POSTGRES_PASSWORD || 'dean_appeal_pass_2026',
    database: process.env.POSTGRES_DB || 'dean_appeal_db',
  });
  console.log(`🔌 Database driver set to PostgreSQL (${process.env.POSTGRES_HOST}:${process.env.POSTGRES_PORT}/${process.env.POSTGRES_DB})`);
} else {
  const dbDir = path.join(__dirname, '../../data');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const dbPath = path.join(dbDir, 'dean_appeal.db');
  sqliteDb = new sqlite3.Database(dbPath);
  console.log(`🔌 Database driver set to SQLite (${dbPath})`);
}

// Convert SQLite '?' placeholders to PostgreSQL '$1', '$2', ...
const formatSqlForPg = (sql) => {
  let index = 1;
  return sql.replace(/\?/g, () => `$${index++}`);
};

export const query = async (sql, params = []) => {
  if (isPostgres) {
    const pgSql = formatSqlForPg(sql);
    const res = await pgPool.query(pgSql, params);
    return res.rows;
  }
  return new Promise((resolve, reject) => {
    sqliteDb.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

export const getOne = async (sql, params = []) => {
  if (isPostgres) {
    const pgSql = formatSqlForPg(sql);
    const res = await pgPool.query(pgSql, params);
    return res.rows[0] || null;
  }
  return new Promise((resolve, reject) => {
    sqliteDb.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

export const run = async (sql, params = []) => {
  if (isPostgres) {
    let pgSql = formatSqlForPg(sql);
    if (/^\s*INSERT\s+INTO/i.test(sql) && !/RETURNING/i.test(sql)) {
      pgSql += ' RETURNING id';
    }
    const res = await pgPool.query(pgSql, params);
    return {
      lastID: res.rows?.[0]?.id || null,
      changes: res.rowCount
    };
  }
  return new Promise((resolve, reject) => {
    sqliteDb.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

export const initDb = async () => {
  console.log(`Initializing database schema (${dbType})...`);

  if (isPostgres) {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name VARCHAR(255),
        role VARCHAR(50) DEFAULT 'superadmin',
        faculty_key VARCHAR(100),
        faculty_name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS activity_logs (
        id SERIAL PRIMARY KEY,
        admin_username VARCHAR(255) NOT NULL,
        admin_name VARCHAR(255),
        role VARCHAR(50),
        faculty_key VARCHAR(100),
        faculty_name VARCHAR(255),
        action VARCHAR(100) NOT NULL,
        details TEXT,
        target_tracking_id VARCHAR(100),
        ip_address VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS appeals (
        id SERIAL PRIMARY KEY,
        tracking_id VARCHAR(255) UNIQUE NOT NULL,
        telegram_id VARCHAR(255) NOT NULL,
        username VARCHAR(255),
        first_name VARCHAR(255),
        full_name VARCHAR(255),
        phone_number VARCHAR(255),
        is_anonymous INTEGER DEFAULT 0,
        language VARCHAR(50) DEFAULT 'uz',
        category TEXT NOT NULL,
        category_key VARCHAR(255) NOT NULL,
        faculty VARCHAR(255),
        dean VARCHAR(255),
        group_name VARCHAR(255),
        text TEXT NOT NULL,
        photo_path TEXT,
        telegram_photo_id TEXT,
        status VARCHAR(50) DEFAULT 'Yangi',
        admin_notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS replies (
        id SERIAL PRIMARY KEY,
        appeal_id INTEGER NOT NULL REFERENCES appeals(id) ON DELETE CASCADE,
        admin_username VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS bot_users (
        id SERIAL PRIMARY KEY,
        telegram_id VARCHAR(255) UNIQUE NOT NULL,
        username VARCHAR(255),
        first_name VARCHAR(255),
        last_name VARCHAR(255),
        full_name VARCHAR(255),
        group_name VARCHAR(255),
        phone_number VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } else {
    await run(`
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT,
        role TEXT DEFAULT 'superadmin',
        faculty_key TEXT,
        faculty_name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        admin_username TEXT NOT NULL,
        admin_name TEXT,
        role TEXT,
        faculty_key TEXT,
        faculty_name TEXT,
        action TEXT NOT NULL,
        details TEXT,
        target_tracking_id TEXT,
        ip_address TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS appeals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tracking_id TEXT UNIQUE NOT NULL,
        telegram_id TEXT NOT NULL,
        username TEXT,
        first_name TEXT,
        full_name TEXT,
        phone_number TEXT,
        is_anonymous INTEGER DEFAULT 0,
        language TEXT DEFAULT 'uz',
        category TEXT NOT NULL,
        category_key TEXT NOT NULL,
        faculty TEXT,
        dean TEXT,
        group_name TEXT,
        text TEXT NOT NULL,
        photo_path TEXT,
        telegram_photo_id TEXT,
        status TEXT DEFAULT 'Yangi',
        admin_notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS replies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        appeal_id INTEGER NOT NULL,
        admin_username TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (appeal_id) REFERENCES appeals(id) ON DELETE CASCADE
      )
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS bot_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        telegram_id TEXT UNIQUE NOT NULL,
        username TEXT,
        first_name TEXT,
        last_name TEXT,
        full_name TEXT,
        group_name TEXT,
        phone_number TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  // Ensure extra columns exist for existing databases
  const extraColumns = isPostgres
    ? [
        'ALTER TABLE appeals ADD COLUMN IF NOT EXISTS full_name VARCHAR(255);',
        'ALTER TABLE appeals ADD COLUMN IF NOT EXISTS faculty VARCHAR(255);',
        'ALTER TABLE appeals ADD COLUMN IF NOT EXISTS dean VARCHAR(255);',
        'ALTER TABLE appeals ADD COLUMN IF NOT EXISTS group_name VARCHAR(255);',
        "ALTER TABLE admins ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'superadmin';",
        'ALTER TABLE admins ADD COLUMN IF NOT EXISTS faculty_key VARCHAR(100);',
        'ALTER TABLE admins ADD COLUMN IF NOT EXISTS faculty_name VARCHAR(255);'
      ]
    : [
        'ALTER TABLE appeals ADD COLUMN full_name TEXT;',
        'ALTER TABLE appeals ADD COLUMN faculty TEXT;',
        'ALTER TABLE appeals ADD COLUMN dean TEXT;',
        'ALTER TABLE appeals ADD COLUMN group_name TEXT;',
        "ALTER TABLE admins ADD COLUMN role TEXT DEFAULT 'superadmin';",
        'ALTER TABLE admins ADD COLUMN faculty_key TEXT;',
        'ALTER TABLE admins ADD COLUMN faculty_name TEXT;'
      ];

  for (const alterSql of extraColumns) {
    try {
      if (isPostgres) {
        await pgPool.query(alterSql);
      } else {
        await run(alterSql);
      }
    } catch (err) {
      // Column may already exist, ignore error
    }
  }

  // Sync admin credentials from .env
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'urspi2026!';
  const hash = await bcrypt.hash(adminPass, 10);

  const existingAdmin = await getOne('SELECT * FROM admins WHERE username = ?', [adminUser]);
  if (!existingAdmin) {
    await run(
      "INSERT INTO admins (username, password_hash, name, role, faculty_key, faculty_name) VALUES (?, ?, ?, 'superadmin', NULL, NULL)",
      [adminUser, hash, 'Super Administrator']
    );
    console.log(`Default admin created: username='${adminUser}'`);
  } else {
    await run(
      "UPDATE admins SET password_hash = ?, role = 'superadmin', faculty_key = NULL, faculty_name = NULL WHERE username = ?",
      [hash, adminUser]
    );
    console.log(`Admin password synced from .env for user '${adminUser}'`);
  }

  // Seed default dean accounts (only if not yet created for that faculty)
  const deanDefaultHash = await bcrypt.hash(DEFAULT_DEAN_PASSWORD, 10);
  for (const faculty of FACULTIES) {
    const existingDean = await getOne('SELECT * FROM admins WHERE faculty_key = ?', [faculty.key]);
    if (!existingDean) {
      await run(
        "INSERT INTO admins (username, password_hash, name, role, faculty_key, faculty_name) VALUES (?, ?, ?, 'dean', ?, ?)",
        [faculty.defaultUsername, deanDefaultHash, faculty.dean, faculty.key, faculty.name]
      );
      console.log(`Default dean created: username='${faculty.defaultUsername}' (${faculty.name})`);
    }
  }

  console.log('Database initialization completed successfully.');
};

export const logActivity = async ({ admin, action, details = '', targetTrackingId = null, req = null }) => {
  try {
    const ip = req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req?.ip || null;
    await run(
      `INSERT INTO activity_logs (admin_username, admin_name, role, faculty_key, faculty_name, action, details, target_tracking_id, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        admin?.username || 'system',
        admin?.name || admin?.username || 'System',
        admin?.role || 'superadmin',
        admin?.faculty_key || null,
        admin?.faculty_name || null,
        action,
        details,
        targetTrackingId,
        ip
      ]
    );
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
};

export default isPostgres ? pgPool : sqliteDb;
