const { isDbConfigured, ensureInitialized } = require('../_lib/db');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!isDbConfigured()) {
    return res.status(200).json({ ok: true, mode: 'demo-unconfigured', db: false });
  }
  try {
    const db = await ensureInitialized();
    await db.query('SELECT 1');
    return res.status(200).json({ ok: true, mode: 'tidb-cloud', db: true });
  } catch (err) {
    return res.status(500).json({ ok: false, mode: 'error', db: false, error: err.message });
  }
};
