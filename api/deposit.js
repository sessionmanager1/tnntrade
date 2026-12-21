// POST /api/deposit  -> starts the M-Pesa STK push through Paystack
const RATE = 129; // KES per USD, same as the page
const msisdn = p => {
  const m = String(p).replace(/[\s+-]/g, '').match(/^(?:254|0)?([17]\d{8})$/);
  return m ? '+254' + m[1] : null;
};
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ message: 'POST only' });
  const KEY = process.env.PAYSTACK_SECRET || 'sk_live_8ce74b23032cbd51b0ab0696b458c0752ab9d263';
  if (!KEY) return res.status(500).json({ message: 'Server is missing PAYSTACK_SECRET' });
  const { phone, usd, email, user } = req.body || {};
  const to = msisdn(phone), kes = Math.round(Number(usd) * RATE);
  if (!to || !(usd >= 1 && usd <= 1000) || !/^\S+@\S+\.\S+$/.test(email || '') || !user)
    return res.status(400).json({ message: 'Check your phone, amount and email' });
  try {
    const r = await fetch('https://api.paystack.co/charge', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email, amount: kes * 100, currency: 'KES',      // smallest unit
        mobile_money: { phone: to, provider: 'mpesa' },
        metadata: { user }, reference: 'dep_' + Date.now() + Math.random().toString(36).slice(2, 6)
      })
    });
    const j = await r.json();
    res.status(r.ok && j.status ? 200 : 400).json({ status: j.data?.status, message: j.data?.display_text || j.message });
  } catch (e) { res.status(502).json({ message: 'Could not reach Paystack' }); }
};
