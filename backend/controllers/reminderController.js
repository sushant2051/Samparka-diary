const { pgStore } = require('../config/pgStore');
const { localDB } = require('../config/localStore');
const { db }      = require('../config/firebase');

const USE_PG    = process.env.DB_TYPE === 'postgres';
const USE_LOCAL = process.env.SKIP_AUTH === 'true' && !USE_PG;
const store     = () => USE_PG ? pgStore : localDB;

const addReminder = async (req, res) => {
  try {
    const { contactId, title, description, reminderDate, type, status } = req.body;
    if (!title || !reminderDate) return res.status(400).json({ message: 'Title and reminderDate are required' });
    const data = { userId: req.user.uid, contactId: contactId || null, title, description, reminderDate, type: type||'Followup', status: status||'Pending' };
    if (USE_PG || USE_LOCAL) return res.status(201).json(await store().addReminder(data));
    const ref = await db.collection('reminders').add({ ...data, createdAt: new Date().toISOString() });
    await ref.update({ reminderId: ref.id });
    res.status(201).json({ ...data, reminderId: ref.id });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getReminders = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) return res.json(await store().getReminders(req.user.uid));
    const snap = await db.collection('reminders').where('userId','==',req.user.uid).get();
    res.json(snap.docs.map(d => d.data()));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const editReminder = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const r = await store().getReminder(req.params.id);
      if (!r || r.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      const updated = await store().updateReminder(req.params.id, req.body);
      return res.json(updated);
    }
    await db.collection('reminders').doc(req.params.id).update(req.body);
    res.json({ message: 'Updated' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const deleteReminder = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const r = await store().getReminder(req.params.id);
      if (!r || r.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      await store().deleteReminder(req.params.id);
      return res.json({ message: 'Deleted' });
    }
    await db.collection('reminders').doc(req.params.id).delete();
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { addReminder, getReminders, editReminder, deleteReminder };
