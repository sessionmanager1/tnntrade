// POST /api/withdraw -> saves a withdrawal request for admin approval
const db = require('./_db'), getUser = require('./_user');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const me = await getUser(req);
  if (!me) return res.status(401).json({ message: 'Please sign in again' });
  const user = me.uid, { phone, usd } = req.body || {};
  const m = String(phone).replace(/[\s+-]/g, '').match(/^(?:254|0)?([17]\d{8})$/), v = Number(usd);
  if (!user || !m || !(v >= 1 && v <= 10000)) return res.status(400).json({ message: 'Check your phone and amount' });
  const r = await db.collection('withdrawals').add({ user: String(user).slice(0, 64), phone: '+254' + m[1], usd: v, status: 'pending', t: Date.now() });
  res.json({ ok: 1, id: r.id });
};
