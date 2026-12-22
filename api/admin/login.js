// POST /api/admin/login -> checks email + password against the admins collection
const crypto = require('crypto'), db = require('../_db'), { sign } = require('../_auth');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim().replace(/[^\w.:-]/g, '_').slice(0, 80);
  const rl = db.collection('ratelimits').doc(ip), s = await rl.get();
  const n = s.exists && s.data().exp > Date.now() ? s.data().n : 0;
  if (n >= 8) return res.status(429).json({ message: 'Too many attempts. Try again in 15 minutes.' });
  const { email, password } = req.body || {};
  const em = String(email || '').trim().toLowerCase();
  const a = em ? await db.collection('admins').doc(em).get() : { exists: false };
  const d = a.exists ? a.data() : { salt: 'x', hash: '0'.repeat(128) };
  const got = crypto.scryptSync(String(password || ''), d.salt, 64), want = Buffer.from(d.hash, 'hex');
  if (!(a.exists && want.length === got.length && crypto.timingSafeEqual(got, want) && process.env.ADMIN_SECRET)) {
    await rl.set({ n: n + 1, exp: Date.now() + 900000 });
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  await rl.delete(); res.json({ token: sign(em) });
};
