// GET /api/admin/data -> everything the admin page shows
const db = require('../_db'), { check } = require('../_auth');
const list = async (c, f, n, sel) => { let q = db.collection(c).orderBy(f, 'desc').limit(n); if (sel) q = q.select(...sel); return (await q.get()).docs.map(d => ({ id: d.id, ...d.data() })); };
module.exports = async (req, res) => {
  if (!check(req)) return res.status(401).json({});
  const [users, wds, deps, audit, trades] = await Promise.all([
    list('users', 'seen', 300, ['name', 'email', 'bal', 'demoBal', 'seen']), list('withdrawals', 't', 60),
    list('deposits', 't', 30), list('audit', 't', 30), list('trades', 'ct', 30)]);
  res.json({ users, wds, deps, audit, trades });
};
