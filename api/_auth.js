// Admin session tokens: signed with ADMIN_SECRET, expire after 12 hours. Returns the admin's email when valid.
const crypto = require('crypto');
const mac = d => crypto.createHmac('sha256', process.env.ADMIN_SECRET || '').update(d).digest('base64url');
exports.sign = email => { const p = Buffer.from(JSON.stringify({ exp: Date.now() + 12 * 3600e3, email })).toString('base64url'); return p + '.' + mac(p); };
exports.check = req => {
  if (!process.env.ADMIN_SECRET) return null;
  const [p, m] = (req.headers.authorization || '').replace('Bearer ', '').split('.');
  if (!p || !m) return null;
  const a = Buffer.from(mac(p)), b = Buffer.from(m);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const j = JSON.parse(Buffer.from(p, 'base64url')); return j.exp > Date.now() ? j.email : null; } catch (e) { return null; }
};
exports.same = (x, y) => { const h = v => crypto.createHash('sha256').update(String(v)).digest(); return crypto.timingSafeEqual(h(x), h(y)); };
