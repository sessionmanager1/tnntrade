// GET /api/admin/data  -> everything the admin page shows
const redis = require('../_redis'), { check } = require('../_auth');
module.exports = async (req, res) => {
  if (!check(req)) return res.status(401).json({});
  const ids = (await redis.smembers('users')).slice(0, 300);
  const users = (await Promise.all(ids.map(async id => ({ id, ...((await redis.hgetall('u:' + id)) || {}) })))).sort((a, b) => (b.seen || 0) - (a.seen || 0));
  const wids = await redis.lrange('wds', 0, 59);
  const wds = await Promise.all(wids.map(async id => ({ id, ...((await redis.hgetall('wd:' + id)) || {}) })));
  res.json({ users, wds, deps: await redis.lrange('deps', 0, 29), audit: await redis.lrange('audit', 0, 29) });
};
