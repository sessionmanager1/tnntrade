// POST /api/admin/setup -> creates an admin, or resets that admin's password (stored in Firestore, hashed). Needs SETUP_KEY.
const cfg = require('../_cfg');
const crypto = require('crypto'), db = require('../_db'), { same } = require('../_auth');
let fileKey = ''; try { fileKey = require('../_setup-key'); } catch (e) {}   // temporary key file; delete it after setup
const SK = () => cfg('SETUP_KEY') || fileKey;
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const { key, email, password } = req.body || {};
  if (!SK() || !same(key || '', SK())) return res.status(403).json({ message: 'Wrong setup key' });
  const em = String(email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(em) || String(password || '').length < 10) return res.status(400).json({ message: 'Use a valid email and a password of 10+ characters' });
  const salt = crypto.randomBytes(16).toString('hex'), hash = crypto.scryptSync(password, salt, 64).toString('hex');
  await db.collection('admins').doc(em).set({ email: em, salt, hash, created: Date.now() });
  res.json({ ok: 1 });
};
