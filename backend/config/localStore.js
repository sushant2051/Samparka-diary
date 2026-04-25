/**
 * Local JSON file-based store — used when Firebase is not configured.
 * All data is persisted to data/db.json so it survives server restarts.
 */
const fs   = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../data/db.json');

// USE_LOCAL = true only when NOT using postgres and SKIP_AUTH is true
const USE_LOCAL = process.env.SKIP_AUTH === 'true' && process.env.DB_TYPE !== 'postgres';
const USE_PG    = process.env.DB_TYPE === 'postgres';

// Ensure data directory and file exist
if (!fs.existsSync(path.dirname(DB_FILE))) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
}
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ users: {}, contacts: {}, notes: {}, reminders: {}, relationships: {} }, null, 2));
}

function read() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { users: {}, contacts: {}, notes: {}, reminders: {}, relationships: {} }; }
}

function write(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

const localDB = {
  // ── USERS ─────────────────────────────────────────────────
  getUser: (uid) => {
    const db = read();
    return db.users[uid] || null;
  },
  setUser: (uid, data) => {
    const db = read();
    db.users[uid] = { ...data, userId: uid };
    write(db);
    return db.users[uid];
  },
  getAllUsers: () => {
    const db = read();
    return Object.values(db.users);
  },
  deleteUser: (uid) => {
    const db = read();
    delete db.users[uid];
    write(db);
  },

  // ── CONTACTS ───────────────────────────────────────────────
  addContact: (data) => {
    const db = read();
    const id = generateId();
    db.contacts[id] = { ...data, contactId: id };
    write(db);
    return db.contacts[id];
  },
  getContacts: (userId) => {
    const db = read();
    return Object.values(db.contacts).filter(c => c.userId === userId);
  },
  getContact: (id) => {
    const db = read();
    return db.contacts[id] || null;
  },
  updateContact: (id, data) => {
    const db = read();
    if (!db.contacts[id]) return null;
    db.contacts[id] = { ...db.contacts[id], ...data, contactId: id };
    write(db);
    return db.contacts[id];
  },
  deleteContact: (id) => {
    const db = read();
    delete db.contacts[id];
    write(db);
  },

  // ── NOTES ──────────────────────────────────────────────────
  addNote: (data) => {
    const db = read();
    const id = generateId();
    db.notes[id] = { ...data, noteId: id };
    write(db);
    return db.notes[id];
  },
  getNotes: (userId, contactId) => {
    const db = read();
    return Object.values(db.notes).filter(n => n.userId === userId && n.contactId === contactId);
  },
  updateNote: (id, data) => {
    const db = read();
    if (!db.notes[id]) return null;
    db.notes[id] = { ...db.notes[id], ...data };
    write(db);
    return db.notes[id];
  },
  deleteNote: (id) => {
    const db = read();
    delete db.notes[id];
    write(db);
  },
  getNote: (id) => {
    const db = read();
    return db.notes[id] || null;
  },

  // ── REMINDERS ─────────────────────────────────────────────
  addReminder: (data) => {
    const db = read();
    const id = generateId();
    db.reminders[id] = { ...data, reminderId: id };
    write(db);
    return db.reminders[id];
  },
  getReminders: (userId) => {
    const db = read();
    return Object.values(db.reminders).filter(r => r.userId === userId);
  },
  getReminder: (id) => {
    const db = read();
    return db.reminders[id] || null;
  },
  updateReminder: (id, data) => {
    const db = read();
    if (!db.reminders[id]) return null;
    db.reminders[id] = { ...db.reminders[id], ...data };
    write(db);
    return db.reminders[id];
  },
  deleteReminder: (id) => {
    const db = read();
    delete db.reminders[id];
    write(db);
  },

  // ── RELATIONSHIPS ─────────────────────────────────────────
  addRelationship: (data) => {
    const db = read();
    const id = generateId();
    db.relationships[id] = { ...data, id };
    write(db);
    return db.relationships[id];
  },
  getRelationships: (userId) => {
    const db = read();
    return Object.values(db.relationships).filter(r => r.userId === userId);
  },
  deleteRelationship: (id) => {
    const db = read();
    delete db.relationships[id];
    write(db);
  },
  getRelationship: (id) => {
    const db = read();
    return db.relationships[id] || null;
  },
};

module.exports = { localDB, USE_LOCAL, USE_PG };
