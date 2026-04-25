const { pgStore, initDB } = require('../config/pgStore');
const { localDB } = require('../config/localStore');
const { db, auth }  = require('../config/firebase');

const USE_PG    = process.env.DB_TYPE === 'postgres';
const USE_LOCAL = process.env.SKIP_AUTH === 'true' && !USE_PG;

// Auto-init DB tables on first load
if (USE_PG) initDB().catch(console.error);

// ── REGISTER ──────────────────────────────────────────────────────────────────
const registerUser = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !name) return res.status(400).json({ message: 'Name and email are required' });
    const uid = req.user?.uid || ('local_' + Buffer.from(email).toString('base64').slice(0,8));
    const profile = { userId: uid, name, email, role: 'User' };

    if (USE_PG)    { await pgStore.setUser(uid, profile); }
    else if (USE_LOCAL) { localDB.setUser(uid, profile); }
    else {
      const rec = await auth.createUser({ email, password, displayName: name });
      await db.collection('users').doc(rec.uid).set({ ...profile, userId: rec.uid });
    }
    return res.status(201).json({ message: 'Registered successfully', user: profile });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const loginUser = async (req, res) => res.json({ message: 'Login handled on client side.' });

// ── PROFILE ───────────────────────────────────────────────────────────────────
const getUserProfile = async (req, res) => {
  try {
    let user;
    if (USE_PG) {
      user = await pgStore.getUser(req.user.uid);
      if (!user) {
        // Auto-create profile row
        await pgStore.setUser(req.user.uid, { name: req.user.name, email: req.user.email, role: 'User' });
        user = await pgStore.getUser(req.user.uid);
      }
    } else if (USE_LOCAL) {
      user = localDB.getUser(req.user.uid);
      if (!user) {
        user = localDB.setUser(req.user.uid, { name: req.user.name, email: req.user.email, role: 'User' });
      }
    } else {
      const doc = await db.collection('users').doc(req.user.uid).get();
      user = doc.exists ? doc.data() : null;
    }
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const logoutUser = async (req, res) => {
  try {
    if (!USE_PG && !USE_LOCAL) await auth.revokeRefreshTokens(req.user.uid);
    res.json({ message: 'Logged out successfully' });
  } catch { res.json({ message: 'Logged out' }); }
};

module.exports = { registerUser, loginUser, getUserProfile, logoutUser };
