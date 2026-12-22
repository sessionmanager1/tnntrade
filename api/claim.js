// POST /api/claim -> saves the player's data and hands over waiting credits (deposits, admin changes, refunds)
const db = require('./_db'), getUser = require('./_user');
const num = x => Number(x) || 0;
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ items: [], usd: 0 });
  const me = await getUser(req);
  if (!me) return res.status(401).json({ items: [], usd: 0 });
  const user = me.uid, { name, bal, demoBal, state, trades, want } = req.body || {};
  const uref = db.collection('users').doc(user);
  const saved = want ? await uref.get() : null;
  const upd = { email: me.email, name: String(name || 'Player').slice(0, 40), bal: num(bal), demoBal: num(demoBal), seen: Date.now() };
  if (state && !want && String(state).length < 400000) { try { upd.state = JSON.parse(state); } catch (e) {} }
  await uref.set(upd, { merge: true });
  if (Array.isArray(trades) && trades.length) {
    const b = db.batch();
    trades.slice(0, 200).forEach(t => b.set(db.collection('trades').doc(`${user}_${num(t.ct)}_${num(t.id)}`), {
      user, type: String(t.type).slice(0, 12), b: num(t.b), stake: num(t.stake), pay: num(t.pay), mk: String(t.mk || '').slice(0, 8),
      d: num(t.d), w: !!t.w, pl: num(t.pl), t: num(t.t), ct: num(t.ct), acct: t.acct === 'real' ? 'real' : 'demo' }));
    await b.commit();
  }
  const items = await db.runTransaction(async tx => {
    const q = await tx.get(db.collection('credits').where('user', '==', user).where('claimed', '==', false).limit(100));
    q.docs.forEach(d => tx.update(d.ref, { claimed: true }));
    return q.docs.map(d => d.data()).sort((a, b) => a.t - b.t).map(x => ({ usd: x.usd, k: x.k }));
  });
  res.json({ items, usd: items.reduce((a, x) => a + num(x.usd), 0), state: want && saved.exists ? saved.data().state || null : null });
};
