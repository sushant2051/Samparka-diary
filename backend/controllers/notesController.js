const { pgStore } = require('../config/pgStore');
const { localDB } = require('../config/localStore');
const { db }      = require('../config/firebase');

const USE_PG    = process.env.DB_TYPE === 'postgres';
const USE_LOCAL = process.env.SKIP_AUTH === 'true' && !USE_PG;
const store     = () => USE_PG ? pgStore : localDB;

const addNote = async (req, res) => {
  try {
    const { contactId, noteText } = req.body;
    if (!contactId || !noteText) return res.status(400).json({ message: 'contactId and noteText required' });
    const data = { contactId, userId: req.user.uid, noteText };
    if (USE_PG || USE_LOCAL) return res.status(201).json(await store().addNote(data));
    const ref = await db.collection('notes').add({ ...data, createdAt: new Date().toISOString() });
    await ref.update({ noteId: ref.id });
    res.status(201).json({ ...data, noteId: ref.id });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getNotes = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) return res.json(await store().getNotes(req.user.uid, req.params.contactId));
    const snap = await db.collection('notes').where('userId','==',req.user.uid).where('contactId','==',req.params.contactId).get();
    res.json(snap.docs.map(d => d.data()));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const editNote = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const n = await store().getNote(req.params.id);
      if (!n || n.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      await store().updateNote(req.params.id, { noteText: req.body.noteText });
      return res.json({ message: 'Note updated' });
    }
    const ref = db.collection('notes').doc(req.params.id);
    await ref.update({ noteText: req.body.noteText, updatedAt: new Date().toISOString() });
    res.json({ message: 'Updated' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const deleteNote = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const n = await store().getNote(req.params.id);
      if (!n || n.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      await store().deleteNote(req.params.id);
      return res.json({ message: 'Deleted' });
    }
    await db.collection('notes').doc(req.params.id).delete();
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { addNote, getNotes, editNote, deleteNote };
