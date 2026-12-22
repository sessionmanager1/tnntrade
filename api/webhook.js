// POST /api/webhook <- Paystack calls this when a payment succeeds
const crypto = require('crypto'), db = require('./_db');
const RATE = 129;
const raw = async req => { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c); };
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const body = await raw(req);
  const sig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET || '').update(body).digest('hex');
  if (sig !== req.headers['x-paystack-signature']) return res.status(401).end();
  const e = JSON.parse(body.toString());
  if (e.event === 'charge.success') {
    const ref = String(e.data.reference).replace(/\//g, '_'), user = e.data.metadata && e.data.metadata.user;
    if (user) {
      const usd = e.data.amount / 100 / RATE, t = Date.now(), b = db.batch();
      b.create(db.collection('deposits').doc(ref), { user, usd, kes: e.data.amount / 100, ref, t });   // create() fails on a repeat delivery
      b.set(db.collection('credits').doc(), { user, usd, k: 'Deposit · M-Pesa', t, claimed: false });
      try { await b.commit(); } catch (err) { if (err.code !== 6) return res.status(500).end(); }     // 6 = already processed
    }
  }
  res.status(200).end();
};
module.exports.config = { api: { bodyParser: false } };  // raw body is needed to check the signature
