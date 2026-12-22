// POST /api/webhook  <- Paystack calls this when a payment succeeds
const crypto = require('crypto');
const redis = require('./_redis');
const RATE = 129;
const raw = async req => { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c); };
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const body = await raw(req);
  const sig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET || '').update(body).digest('hex');
  if (sig !== req.headers['x-paystack-signature']) return res.status(401).end();
  const e = JSON.parse(body.toString());
  if (e.event === 'charge.success') {
    const ref = e.data.reference, user = e.data.metadata && e.data.metadata.user;
    // nx: only the first delivery of this reference gets credited
    const first = await redis.set('ref:' + ref, 1, { nx: true, ex: 60 * 60 * 24 * 30 });
    if (first && user) {
      const usd = e.data.amount / 100 / RATE;
      await redis.rpush('credits:' + user, { usd, k: 'Deposit · M-Pesa' });
      await redis.lpush('deps', { ref, user, usd, kes: e.data.amount / 100, t: Date.now() }); await redis.ltrim('deps', 0, 199);
    }
  }
  res.status(200).end();
};
module.exports.config = { api: { bodyParser: false } };  // we need the raw body to check the signature
