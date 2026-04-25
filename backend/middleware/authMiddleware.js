const { auth, db } = require('../config/firebase');

/**
 * Middleware to verify Firebase ID tokens.
 * When SKIP_AUTH=true in .env, bypasses verification for development/demo.
 */
const protect = async (req, res, next) => {
  // ── DEV MODE: skip auth entirely ──────────────────────────
  if (process.env.SKIP_AUTH === 'true') {
    // Try to get userId from custom header set by the frontend in dev mode
    const devUserId = req.headers['x-dev-user-id'] || 'demo-user-001';
    const devName   = req.headers['x-dev-user-name'] || 'Demo User';
    const devEmail  = req.headers['x-dev-user-email'] || 'demo@samparka.com';
    req.user = { uid: devUserId, name: devName, email: devEmail, role: 'User' };
    return next();
  }

  // ── PRODUCTION: verify Firebase ID token ──────────────────
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decodedUser = await auth.verifyIdToken(token);
      req.user = decodedUser;

      const userRef = db.collection('users').doc(decodedUser.uid);
      const userDoc = await userRef.get();
      if (userDoc.exists) {
        req.user = { ...req.user, ...userDoc.data() };
      }
      return next();
    } catch (error) {
      console.error('Auth Middleware Error:', error.message);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  return res.status(401).json({ message: 'Not authorized, no token' });
};

/**
 * Middleware to verify admin role.
 */
const adminOnly = (req, res, next) => {
  if (req.user && (req.user.role === 'Admin' || process.env.SKIP_AUTH === 'true')) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as an admin' });
  }
};

module.exports = { protect, adminOnly };

