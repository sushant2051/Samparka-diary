const admin = require('firebase-admin');
const dotenv = require('dotenv');

dotenv.config();

console.log('Initializing Firebase Admin...');

let db, auth, storage;

try {
  const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH;

  if (keyPath) {
    let serviceAccount;
    try {
      serviceAccount = require(require('path').resolve(keyPath));
    } catch (e) {
      throw new Error(
        `\n❌  Could not load serviceAccountKey.json from: ${keyPath}\n` +
        `   Please download it from Firebase Console → Project Settings → Service Accounts\n` +
        `   and place it inside the backend/ folder as "serviceAccountKey.json"\n`
      );
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || ''
    });

    console.log('✅  Firebase Admin initialized successfully.');
    db      = admin.firestore();
    auth    = admin.auth();
    storage = admin.storage();

  } else {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_KEY_PATH is not set in your .env file.');
  }

} catch (error) {
  console.error('\n🔥  Firebase Init Warning:', error.message);
  console.warn('⚠️   Server will start, but all Firebase-dependent routes will return 503.\n');

  // Provide safe mock objects so the app doesn't crash on import
  const notReady = (name) => () => {
    throw Object.assign(new Error(`Firebase not initialized. Add serviceAccountKey.json to backend/ folder.`), { statusCode: 503 });
  };

  db = {
    collection: notReady('db.collection'),
  };
  auth = {
    verifyIdToken: notReady('auth.verifyIdToken'),
    createUser: notReady('auth.createUser'),
    deleteUser: notReady('auth.deleteUser'),
    revokeRefreshTokens: notReady('auth.revokeRefreshTokens'),
  };
  storage = {
    bucket: notReady('storage.bucket'),
  };
}

module.exports = { admin, db, auth, storage };

