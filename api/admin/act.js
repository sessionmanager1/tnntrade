// POST /api/admin/act  -> adjust a balance, approve or reject a withdrawal
const redis = require('../_redis'), { check } = require('../_auth');
const push = (u, usd, k) => redis.rpush('credits:' + u, { usd, k });
module.exports = async (req, res) => {
  if (req.method !== 'POST' || !check(req)) return res.status(401).json({ message: 'Unauthorized' });
  const { action, user, usd, id, reason } = req.body || {};
  const log = async m => { await redis.lpush('audit', { t: Date.now(), m }); await redis.ltrim('audit', 0, 199); };
  if (action === 'adjust') {
    const v = Number(usd);
    if (!user || !isFinite(v) || v === 0 || Math.abs(v) > 100000) return res.status(400).json({ message: 'Bad amount' });
    await push(user, v, 'Balance adjustment' + (reason ? ': ' + String(reason).slice(0, 60) : ''));
    await log(`Adjusted ${String(user).slice(0, 8)} by ${v}`); return res.json({ ok: 1 });
  }
  if (action === 'approve' || action === 'reject') {
    const w = await redis.hgetall('wd:' + id);
    if (!w || w.status !== 'pending') return res.status(400).json({ message: 'Not pending' });
    await redis.hset('wd:' + id, { status: action === 'approve' ? 'approved' : 'rejected', done: Date.now() });
    if (action === 'reject') await push(w.user, Number(w.usd), 'Withdrawal rejected, refunded');
    else await push(w.user, 0, 'Withdrawal approved');
    await log(`${action} withdrawal ${id} (${w.usd})`); return res.json({ ok: 1 });
  }
  res.status(400).json({ message: 'Unknown action' });
};

