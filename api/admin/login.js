// POST /api/admin/login. Credentials live in Vercel env vars, never in code.
const redis = require('../_redis'), { sign, same } = require('../_auth');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim(), k = 'rl:' + ip;
  const n = await redis.incr(k); if (n === 1) await redis.expire(k, 900);
  if (n > 8) return res.status(429).json({ message: 'Too many attempts. Try again in 15 minutes.' });
  const { email, password } = req.body || {};
  const E = process.env.ADMIN_EMAIL, P = process.env.ADMIN_PASSWORD;
  const a = E ? same(String(email || '').trim().toLowerCase(), E.trim().toLowerCase()) : false;
  const b = P ? same(password || '', P) : false;
  if (!(a && b && process.env.ADMIN_SECRET)) return res.status(401).json({ message: 'Wrong email or password' });
  await redis.del(k); res.json({ token: sign() });
};
