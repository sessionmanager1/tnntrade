// Firestore connection. FIREBASE_SERVICE_ACCOUNT = the whole service-account JSON, pasted as one env var.
const admin = require('firebase-admin');
if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  admin.firestore().settings({ ignoreUndefinedProperties: true });
}
module.exports = admin.firestore();
