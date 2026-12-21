// POST /api/claim  -> returns and clears the credit waiting for this player
const redis = require('./_redis');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ usd: 0 });
  const { user } = req.body || {};
  if (!user) return res.status(400).json({ usd: 0 });
  const v = await redis.getdel('credit:' + user);   // atomic: read and delete in one step
  res.json({ usd: Number(v) || 0 });
};
