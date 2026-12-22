// POST /api/claim -> registers the player and hands over any waiting credits
const redis = require('./_redis');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ items: [], usd: 0 });
  const { user, name, bal } = req.body || {};
  if (!user) return res.status(400).json({ items: [], usd: 0 });
  await redis.sadd('users', user);
  await redis.hset('u:' + user, { name: String(name || 'Player').slice(0, 40), bal: Number(bal) || 0, seen: Date.now() });
  const items = (await redis.lpop('credits:' + user, 100)) || [];
  const old = Number(await redis.getdel('credit:' + user)) || 0;   // credits saved by the older version
  if (old) items.push({ usd: old, k: 'Deposit · M-Pesa' });
  res.json({ items, usd: items.reduce((a, x) => a + (Number(x.usd) || 0), 0) });
};
