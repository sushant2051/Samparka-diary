/**
 * pgStore.js — PostgreSQL data layer using Aiven Cloud
 * Tables are auto-created on first run.
 */

const { Pool } = require('pg');
require('dotenv').config();

let pool = null;

// Only connect to PostgreSQL when explicitly configured
if (process.env.DB_TYPE === 'postgres' && process.env.DATABASE_URL) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  pool.on('error', (err) => console.error('❌  PostgreSQL pool error:', err.message));
}

// ── Create tables if they don't exist ─────────────────────────────────────────
async function initDB() {
  if (!pool) return; // not in postgres mode
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id    TEXT PRIMARY KEY,
        name       TEXT NOT NULL,
        email      TEXT UNIQUE NOT NULL,
        role       TEXT DEFAULT 'User',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS contacts (
        contact_id        TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
        user_id           TEXT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        name              TEXT NOT NULL,
        phone_number      TEXT,
        email             TEXT,
        address           TEXT,
        relationship_tag  TEXT,
        birthday          DATE,
        anniversary       DATE,
        notes             TEXT,
        emergency_contact BOOLEAN DEFAULT FALSE,
        photo_url         TEXT,
        created_at        TIMESTAMPTZ DEFAULT NOW(),
        updated_at        TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS notes (
        note_id    TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
        contact_id TEXT NOT NULL,
        user_id    TEXT NOT NULL,
        note_text  TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS reminders (
        reminder_id   TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
        user_id       TEXT NOT NULL,
        contact_id    TEXT,
        title         TEXT NOT NULL,
        description   TEXT,
        reminder_date TIMESTAMPTZ,
        type          TEXT DEFAULT 'Followup',
        status        TEXT DEFAULT 'Pending',
        created_at    TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS relationships (
        id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
        user_id           TEXT NOT NULL,
        relationship_name TEXT NOT NULL,
        created_at        TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    console.log('✅  PostgreSQL tables ready.');
  } catch (err) {
    console.error('❌  DB init error:', err.message);
  } finally {
    client.release();
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function toSnake(obj) {
  const map = {
    userId: 'user_id', contactId: 'contact_id', phoneNumber: 'phone_number',
    relationshipTag: 'relationship_tag', emergencyContact: 'emergency_contact',
    photoURL: 'photo_url', createdAt: 'created_at', updatedAt: 'updated_at',
    noteText: 'note_text', reminderDate: 'reminder_date', reminderId: 'reminder_id',
    noteId: 'note_id', relationshipName: 'relationship_name',
  };
  const result = {};
  for (const [k, v] of Object.entries(obj)) {
    result[map[k] || k] = v;
  }
  return result;
}

function toCamel(row) {
  if (!row) return null;
  const map = {
    user_id: 'userId', contact_id: 'contactId', phone_number: 'phoneNumber',
    relationship_tag: 'relationshipTag', emergency_contact: 'emergencyContact',
    photo_url: 'photoURL', created_at: 'createdAt', updated_at: 'updatedAt',
    note_text: 'noteText', reminder_date: 'reminderDate', reminder_id: 'reminderId',
    note_id: 'noteId', relationship_name: 'relationshipName',
  };
  const result = {};
  for (const [k, v] of Object.entries(row)) {
    result[map[k] || k] = v;
  }
  return result;
}

// ── USERS ─────────────────────────────────────────────────────────────────────
async function getUser(uid) {
  const r = await pool.query('SELECT * FROM users WHERE user_id = $1', [uid]);
  return toCamel(r.rows[0]) || null;
}

async function setUser(uid, data) {
  await pool.query(`
    INSERT INTO users (user_id, name, email, role)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id) DO UPDATE SET name=$2, email=$3, updated_at=NOW()
  `, [uid, data.name, data.email, data.role || 'User']);
  return getUser(uid);
}

async function getAllUsers() {
  const r = await pool.query('SELECT * FROM users ORDER BY created_at DESC');
  return r.rows.map(toCamel);
}

async function deleteUser(uid) {
  await pool.query('DELETE FROM users WHERE user_id = $1', [uid]);
}

// ── CONTACTS ──────────────────────────────────────────────────────────────────
async function ensureUserExists(uid, email, name) {
  await pool.query(`
    INSERT INTO users (user_id, name, email) VALUES ($1, $2, $3)
    ON CONFLICT (user_id) DO NOTHING
  `, [uid, name || email, email]);
}

async function addContact(data) {
  // Ensure user row exists first (foreign key)
  await ensureUserExists(data.userId, data.email || data.userId + '@local.com', data.userName || 'User');

  const r = await pool.query(`
    INSERT INTO contacts
      (user_id, name, phone_number, email, address, relationship_tag, birthday, anniversary, notes, emergency_contact, photo_url)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING *
  `, [
    data.userId, data.name, data.phoneNumber||null, data.email||null,
    data.address||null, data.relationshipTag||null,
    data.birthday||null, data.anniversary||null,
    data.notes||null, data.emergencyContact||false, data.photoURL||null
  ]);
  return toCamel(r.rows[0]);
}

async function getContacts(userId) {
  const r = await pool.query('SELECT * FROM contacts WHERE user_id=$1 ORDER BY name ASC', [userId]);
  return r.rows.map(toCamel);
}

async function getContact(id) {
  const r = await pool.query('SELECT * FROM contacts WHERE contact_id=$1', [id]);
  return toCamel(r.rows[0]) || null;
}

async function updateContact(id, data) {
  // Build dynamic SET clause
  const fields = [];
  const vals   = [];
  let i = 1;
  const colMap = {
    name:'name', phoneNumber:'phone_number', email:'email', address:'address',
    relationshipTag:'relationship_tag', birthday:'birthday', anniversary:'anniversary',
    notes:'notes', emergencyContact:'emergency_contact', photoURL:'photo_url'
  };
  for (const [k, col] of Object.entries(colMap)) {
    if (data[k] !== undefined) { fields.push(`${col}=$${i++}`); vals.push(data[k]); }
  }
  if (!fields.length) return getContact(id);
  fields.push(`updated_at=NOW()`);
  vals.push(id);
  const r = await pool.query(
    `UPDATE contacts SET ${fields.join(',')} WHERE contact_id=$${i} RETURNING *`,
    vals
  );
  return toCamel(r.rows[0]);
}

async function deleteContact(id) {
  await pool.query('DELETE FROM contacts WHERE contact_id=$1', [id]);
}

async function getEmergencyContacts(userId) {
  const r = await pool.query('SELECT * FROM contacts WHERE user_id=$1 AND emergency_contact=true', [userId]);
  return r.rows.map(toCamel);
}

async function searchContacts(userId, q, relationship, emergency) {
  let sql  = 'SELECT * FROM contacts WHERE user_id=$1';
  const vals = [userId];
  let i = 2;
  if (q) {
    sql += ` AND (LOWER(name) LIKE $${i} OR phone_number LIKE $${i} OR LOWER(relationship_tag) LIKE $${i})`;
    vals.push(`%${q.toLowerCase()}%`); i++;
  }
  if (relationship) { sql += ` AND relationship_tag=$${i++}`; vals.push(relationship); }
  if (emergency === 'true') { sql += ` AND emergency_contact=true`; }
  sql += ' ORDER BY name ASC';
  const r = await pool.query(sql, vals);
  return r.rows.map(toCamel);
}

// ── NOTES ─────────────────────────────────────────────────────────────────────
async function addNote(data) {
  const r = await pool.query(`
    INSERT INTO notes (contact_id, user_id, note_text)
    VALUES ($1, $2, $3) RETURNING *
  `, [data.contactId, data.userId, data.noteText]);
  return toCamel(r.rows[0]);
}

async function getNotes(userId, contactId) {
  const r = await pool.query(
    'SELECT * FROM notes WHERE user_id=$1 AND contact_id=$2 ORDER BY created_at DESC',
    [userId, contactId]
  );
  return r.rows.map(toCamel);
}

async function getNote(id) {
  const r = await pool.query('SELECT * FROM notes WHERE note_id=$1', [id]);
  return toCamel(r.rows[0]) || null;
}

async function updateNote(id, data) {
  const r = await pool.query(
    'UPDATE notes SET note_text=$1, updated_at=NOW() WHERE note_id=$2 RETURNING *',
    [data.noteText, id]
  );
  return toCamel(r.rows[0]);
}

async function deleteNote(id) {
  await pool.query('DELETE FROM notes WHERE note_id=$1', [id]);
}

// ── REMINDERS ─────────────────────────────────────────────────────────────────
async function addReminder(data) {
  const r = await pool.query(`
    INSERT INTO reminders (user_id, contact_id, title, description, reminder_date, type, status)
    VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *
  `, [
    data.userId, data.contactId||null, data.title,
    data.description||null, data.reminderDate||null,
    data.type||'Followup', data.status||'Pending'
  ]);
  return toCamel(r.rows[0]);
}

async function getReminders(userId) {
  const r = await pool.query(
    'SELECT * FROM reminders WHERE user_id=$1 ORDER BY reminder_date ASC NULLS LAST',
    [userId]
  );
  return r.rows.map(toCamel);
}

async function getReminder(id) {
  const r = await pool.query('SELECT * FROM reminders WHERE reminder_id=$1', [id]);
  return toCamel(r.rows[0]) || null;
}

async function updateReminder(id, data) {
  const fields = [], vals = [];
  let i = 1;
  if (data.title)        { fields.push(`title=$${i++}`);         vals.push(data.title); }
  if (data.description)  { fields.push(`description=$${i++}`);   vals.push(data.description); }
  if (data.reminderDate) { fields.push(`reminder_date=$${i++}`); vals.push(data.reminderDate); }
  if (data.type)         { fields.push(`type=$${i++}`);          vals.push(data.type); }
  if (data.status)       { fields.push(`status=$${i++}`);        vals.push(data.status); }
  if (!fields.length)    return getReminder(id);
  vals.push(id);
  const r = await pool.query(
    `UPDATE reminders SET ${fields.join(',')} WHERE reminder_id=$${i} RETURNING *`, vals
  );
  return toCamel(r.rows[0]);
}

async function deleteReminder(id) {
  await pool.query('DELETE FROM reminders WHERE reminder_id=$1', [id]);
}

// ── RELATIONSHIPS ─────────────────────────────────────────────────────────────
async function addRelationship(data) {
  const r = await pool.query(
    'INSERT INTO relationships (user_id, relationship_name) VALUES ($1,$2) RETURNING *',
    [data.userId, data.relationshipName]
  );
  return toCamel(r.rows[0]);
}

async function getRelationships(userId) {
  const r = await pool.query('SELECT * FROM relationships WHERE user_id=$1', [userId]);
  return r.rows.map(toCamel);
}

async function deleteRelationship(id) {
  await pool.query('DELETE FROM relationships WHERE id=$1', [id]);
}

async function getRelationship(id) {
  const r = await pool.query('SELECT * FROM relationships WHERE id=$1', [id]);
  return toCamel(r.rows[0]) || null;
}

const pgStore = {
  // users
  getUser, setUser, getAllUsers, deleteUser, ensureUserExists,
  // contacts
  addContact, getContacts, getContact, updateContact, deleteContact,
  getEmergencyContacts, searchContacts,
  // notes
  addNote, getNotes, getNote, updateNote, deleteNote,
  // reminders
  addReminder, getReminders, getReminder, updateReminder, deleteReminder,
  // relationships
  addRelationship, getRelationships, deleteRelationship, getRelationship,
};

module.exports = { pgStore, initDB, pool };
