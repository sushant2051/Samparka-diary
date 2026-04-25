const { pgStore } = require('../config/pgStore');
const { localDB } = require('../config/localStore');
const { db }      = require('../config/firebase');
const multer      = require('multer');

const USE_PG    = process.env.DB_TYPE === 'postgres';
const USE_LOCAL = process.env.SKIP_AUTH === 'true' && !USE_PG;

function store() { return USE_PG ? pgStore : localDB; }

// ── ADD ───────────────────────────────────────────────────────────────────────
const addContact = async (req, res) => {
  try {
    const { name, phoneNumber, email, address, relationshipTag, birthday, anniversary, notes, emergencyContact, photoURL } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });

    const data = {
      userId: req.user.uid, userName: req.user.name,
      name, phoneNumber, email, address, relationshipTag,
      birthday: birthday || null, anniversary: anniversary || null,
      notes, emergencyContact: emergencyContact === true || emergencyContact === 'true',
      photoURL: photoURL || '',
    };

    if (USE_PG || USE_LOCAL) {
      const saved = await store().addContact(data);
      return res.status(201).json(saved);
    }
    const ref = await db.collection('contacts').add({ ...data, createdAt: new Date().toISOString() });
    await ref.update({ contactId: ref.id });
    return res.status(201).json({ ...data, contactId: ref.id });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── GET ALL ───────────────────────────────────────────────────────────────────
const getContacts = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) return res.json(await store().getContacts(req.user.uid));
    const snap = await db.collection('contacts').where('userId','==',req.user.uid).get();
    res.json(snap.docs.map(d => d.data()));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── GET ONE ───────────────────────────────────────────────────────────────────
const getContactById = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const c = await store().getContact(req.params.id);
      if (!c || c.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      return res.json(c);
    }
    const doc = await db.collection('contacts').doc(req.params.id).get();
    if (!doc.exists || doc.data().userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
    res.json(doc.data());
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── UPDATE ────────────────────────────────────────────────────────────────────
const updateContact = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const existing = await store().getContact(req.params.id);
      if (!existing || existing.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      const updated = await store().updateContact(req.params.id, req.body);
      return res.json(updated);
    }
    const ref = db.collection('contacts').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
    await ref.update({ ...req.body, updatedAt: new Date().toISOString() });
    res.json({ message: 'Updated' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── DELETE ────────────────────────────────────────────────────────────────────
const deleteContact = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const c = await store().getContact(req.params.id);
      if (!c || c.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      await store().deleteContact(req.params.id);
      return res.json({ message: 'Contact deleted' });
    }
    const ref = db.collection('contacts').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
    await ref.delete();
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── EMERGENCY ─────────────────────────────────────────────────────────────────
const getEmergencyContacts = async (req, res) => {
  try {
    if (USE_PG) return res.json(await pgStore.getEmergencyContacts(req.user.uid));
    if (USE_LOCAL) return res.json(localDB.getContacts(req.user.uid).filter(c => c.emergencyContact));
    const snap = await db.collection('contacts').where('userId','==',req.user.uid).where('emergencyContact','==',true).get();
    res.json(snap.docs.map(d => d.data()));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const toggleEmergencyContact = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const c = await store().getContact(req.params.id);
      if (!c || c.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      await store().updateContact(req.params.id, { emergencyContact: !c.emergencyContact });
      return res.json({ message: `Emergency toggled to ${!c.emergencyContact}` });
    }
    const ref = db.collection('contacts').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ message: 'Not found' });
    await ref.update({ emergencyContact: !doc.data().emergencyContact });
    res.json({ message: 'Toggled' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── SEARCH ────────────────────────────────────────────────────────────────────
const searchContacts = async (req, res) => {
  try {
    const { q, relationship, emergency } = req.query;
    if (USE_PG) return res.json(await pgStore.searchContacts(req.user.uid, q, relationship, emergency));
    let contacts = USE_LOCAL
      ? localDB.getContacts(req.user.uid)
      : (await db.collection('contacts').where('userId','==',req.user.uid).get()).docs.map(d => d.data());
    if (q) contacts = contacts.filter(c =>
      c.name?.toLowerCase().includes(q.toLowerCase()) ||
      c.phoneNumber?.includes(q)
    );
    if (relationship) contacts = contacts.filter(c => c.relationshipTag === relationship);
    if (emergency === 'true') contacts = contacts.filter(c => c.emergencyContact);
    res.json(contacts);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ── UPLOAD PHOTO ──────────────────────────────────────────────────────────────
const upload = multer({ storage: multer.memoryStorage() }).single('photo');
const uploadPhoto = (req, res) => {
  upload(req, res, (err) => {
    if (err || !req.file) return res.status(400).json({ message: 'Upload error' });
    const fakeUrl = `http://localhost:5000/photos/${req.user.uid}_${Date.now()}`;
    res.json({ message: 'Uploaded (local mode)', photoURL: fakeUrl });
  });
};

module.exports = {
  addContact, getContacts, getContactById, updateContact, deleteContact,
  getEmergencyContacts, toggleEmergencyContact, searchContacts, uploadPhoto
};
