const { isDbConfigured, ensureInitialized } = require('../_lib/db');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!isDbConfigured()) {
    return res.status(200).json({
      ok: true,
      mode: 'demo-unconfigured',
      db: false,
      error: 'TiDB Cloud environment variables (TIDB_HOST, TIDB_USER, TIDB_PASSWORD) are not set on the server.'
    });
  }
  try {
    const db = await ensureInitialized();
    await db.query('SELECT 1');
    return res.status(200).json({ ok: true, mode: 'tidb-cloud', db: true });
  } catch (err) {
    return res.status(503).json({ ok: false, mode: 'error', db: false, error: err.message });
  }
};
