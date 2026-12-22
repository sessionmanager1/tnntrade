// POST /api/withdraw -> queues a withdrawal request for admin approval
const redis = require('./_redis');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const { user, phone, usd } = req.body || {};
  const m = String(phone).replace(/[\s+-]/g, '').match(/^(?:254|0)?([17]\d{8})$/), v = Number(usd);
  if (!user || !m || !(v >= 1 && v <= 10000)) return res.status(400).json({ message: 'Check your phone and amount' });
  const id = 'w' + Date.now() + Math.random().toString(36).slice(2, 5);
  await redis.hset('wd:' + id, { user, phone: '+254' + m[1], usd: v, status: 'pending', t: Date.now() });
  await redis.lpush('wds', id); await redis.ltrim('wds', 0, 499);
  res.json({ ok: 1, id });
};
