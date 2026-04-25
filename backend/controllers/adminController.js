const { db, auth } = require('../config/firebase');
const { localDB, USE_LOCAL } = require('../config/localStore');

const getAllUsers = async (req, res) => {
  try {
    if (USE_LOCAL) return res.json(localDB.getAllUsers());
    const snap = await db.collection('users').get();
    const users = [];
    snap.forEach(d => users.push(d.data()));
    res.json(users);
  } catch (error) { res.status(500).json({ message: error.message }); }
};

const deleteUser = async (req, res) => {
  try {
    if (USE_LOCAL) {
      localDB.deleteUser(req.params.id);
      return res.json({ message: 'User deleted' });
    }
    await auth.deleteUser(req.params.id);
    await db.collection('users').doc(req.params.id).delete();
    res.json({ message: 'User deleted' });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

const getDashboardStats = async (req, res) => {
  try {
    if (USE_LOCAL) {
      const users    = localDB.getAllUsers().length;
      const contacts = localDB.getContacts('all_count');
      return res.json({ totalUsers: users, totalContacts: Object.values(require('../config/localStore').localDB).length });
    }
    const usersCount    = (await db.collection('users').get()).size;
    const contactsCount = (await db.collection('contacts').get()).size;
    res.json({ totalUsers: usersCount, totalContacts: contactsCount });
  } catch (error) { res.status(500).json({ message: error.message }); }
};

module.exports = { getAllUsers, deleteUser, getDashboardStats };
