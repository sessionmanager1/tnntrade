// Admin session tokens: signed with ADMIN_SECRET, expire after 12 hours
const crypto = require('crypto');
const mac = d => crypto.createHmac('sha256', process.env.ADMIN_SECRET || '').update(d).digest('base64url');
exports.sign = () => { const p = Buffer.from(JSON.stringify({ exp: Date.now() + 12 * 3600e3 })).toString('base64url'); return p + '.' + mac(p); };
exports.check = req => {
  if (!process.env.ADMIN_SECRET) return false;
  const [p, m] = (req.headers.authorization || '').replace('Bearer ', '').split('.');
  if (!p || !m) return false;
  const a = Buffer.from(mac(p)), b = Buffer.from(m);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(p, 'base64url')).exp > Date.now(); } catch (e) { return false; }
};
exports.same = (x, y) => { const h = v => crypto.createHash('sha256').update(String(v)).digest(); return crypto.timingSafeEqual(h(x), h(y)); };
