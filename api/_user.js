// Checks the Firebase login token sent by the page. Returns { uid, email } for a signed-in, verified player, else null.
const admin = require('firebase-admin'); require('./_db');   // _db.js starts the Firebase app
module.exports = async req => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!t) return null;
  try { const d = await admin.auth().verifyIdToken(t); return d.email_verified ? { uid: d.uid, email: d.email || '' } : null; }
  catch (e) { return null; }
};
