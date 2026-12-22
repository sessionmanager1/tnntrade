// POST /api/admin/act -> adjust a balance, approve or reject a withdrawal
const db = require('../_db'), { check } = require('../_auth');
module.exports = async (req, res) => {
  const adm = check(req);
  if (req.method !== 'POST' || !adm) return res.status(401).json({ message: 'Unauthorized' });
  const { action, user, usd, id, reason } = req.body || {};
  const log = m => db.collection('audit').add({ t: Date.now(), m, admin: adm });
  const credit = (tx, u, v, k) => tx.set(db.collection('credits').doc(), { user: u, usd: v, k, t: Date.now(), claimed: false });
  if (action === 'adjust') {
    const v = Number(usd);
    if (!user || !isFinite(v) || v === 0 || Math.abs(v) > 100000) return res.status(400).json({ message: 'Bad amount' });
    await db.runTransaction(async tx => credit(tx, user, v, 'Balance adjustment' + (reason ? ': ' + String(reason).slice(0, 60) : '')));
    await log(`Adjusted ${String(user).slice(0, 8)} by ${v}`); return res.json({ ok: 1 });
  }
  if (action === 'approve' || action === 'reject') {
    const ref = db.collection('withdrawals').doc(String(id));
    const w = await db.runTransaction(async tx => {
      const s = await tx.get(ref); if (!s.exists || s.data().status !== 'pending') return null;
      const w = s.data();
      tx.update(ref, { status: action === 'approve' ? 'approved' : 'rejected', done: Date.now(), by: adm });
      if (action === 'reject') credit(tx, w.user, Number(w.usd), 'Withdrawal rejected, refunded');
      else credit(tx, w.user, 0, 'Withdrawal approved');
      return w;
    });
    if (!w) return res.status(400).json({ message: 'Not pending' });
    await log(`${action} withdrawal ${id} (${w.usd})`); return res.json({ ok: 1 });
  }
  res.status(400).json({ message: 'Unknown action' });
};
