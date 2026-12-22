// POST /api/admin/setup -> creates the FIRST admin (stored in Firestore, password hashed). Needs SETUP_KEY; works once.
const crypto = require('crypto'), db = require('../_db'), { same } = require('../_auth');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const { key, email, password } = req.body || {};
  if (!process.env.SETUP_KEY || !same(key || '', process.env.SETUP_KEY)) return res.status(403).json({ message: 'Wrong setup key' });
  if (!(await db.collection('admins').limit(1).get()).empty) return res.status(403).json({ message: 'An admin already exists' });
  const em = String(email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(em) || String(password || '').length < 10) return res.status(400).json({ message: 'Use a valid email and a password of 10+ characters' });
  const salt = crypto.randomBytes(16).toString('hex'), hash = crypto.scryptSync(password, salt, 64).toString('hex');
  await db.collection('admins').doc(em).set({ email: em, salt, hash, created: Date.now() });
  res.json({ ok: 1 });
};
