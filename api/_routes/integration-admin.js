const crypto = require('crypto');
const { requireRole } = require('../_lib/auth');
const { isDbConfigured, ensureInitialized } = require('../_lib/db');

const VALID_SCOPES = ['products', 'categories', 'inventory', 'customers', 'staff', 'orders', 'transactions', 'payments'];

function generateApiToken() {
  return `mhint_live_${crypto.randomBytes(24).toString('hex')}`;
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function mapClient(row) {
  return {
    id: row.id,
    clientName: row.client_name,
    contactEmail: row.contact_email,
    tokenPrefix: row.token_prefix,
    allowedScopes: JSON.parse(row.allowed_scopes_json || '[]'),
    status: row.status,
    notes: row.notes || '',
    approvedBy: row.approved_by || '',
    approvedAt: row.approved_at || '',
    lastUsedAt: row.last_used_at || '',
    createdAt: row.created_at
  };
}

module.exports = async function handler(req, res) {
  if (!isDbConfigured()) {
    return res.status(503).json({ error: 'TiDB Cloud database is not configured on this server.' });
  }
  const user = requireRole(req, res, ['Admin']);
  if (!user) return;

  const db = await ensureInitialized();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  try {
    if (req.method === 'GET') {
      const [rows] = await db.query('SELECT * FROM integration_clients ORDER BY created_at DESC');
      return res.status(200).json({ clients: rows.map(mapClient), availableScopes: VALID_SCOPES });
    }

    if (req.method === 'POST') {
      const clientName = String(body.clientName || '').trim().slice(0, 120);
      const contactEmail = String(body.contactEmail || '').trim().slice(0, 120);
      const notes = String(body.notes || '').trim().slice(0, 255);
      const scopes = Array.isArray(body.allowedScopes)
        ? body.allowedScopes.filter((s) => VALID_SCOPES.includes(s))
        : VALID_SCOPES;
      const approveNow = body.approveNow !== false;

      if (!clientName) {
        return res.status(400).json({ error: 'Integration client name is required.' });
      }

      const rawToken = generateApiToken();
      const id = `INT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
      const status = approveNow ? 'Approved' : 'Pending Approval';
      const nowIso = new Date().toISOString();

      await db.query(
        `INSERT INTO integration_clients
         (id, client_name, contact_email, token_prefix, token_hash, allowed_scopes_json, status, notes, approved_by, approved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          clientName,
          contactEmail,
          rawToken.slice(0, 16),
          hashToken(rawToken),
          JSON.stringify(scopes),
          status,
          notes,
          approveNow ? user.email : '',
          approveNow ? nowIso : ''
        ]
      );

      const [rows] = await db.query('SELECT * FROM integration_clients WHERE id = ?', [id]);
      return res.status(201).json({
        client: mapClient(rows[0]),
        rawApiToken: rawToken
      });
    }

    if (req.method === 'PATCH') {
      const id = String(body.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Client ID is required.' });
      const [existing] = await db.query('SELECT * FROM integration_clients WHERE id = ?', [id]);
      if (!existing.length) return res.status(404).json({ error: 'Integration client not found.' });

      const current = existing[0];
      const nextStatus = ['Pending Approval', 'Approved', 'Revoked'].includes(body.status) ? body.status : current.status;
      const nextScopes = Array.isArray(body.allowedScopes)
        ? body.allowedScopes.filter((s) => VALID_SCOPES.includes(s))
        : JSON.parse(current.allowed_scopes_json || '[]');
      const nowIso = new Date().toISOString();

      let rawToken = null;
      let tokenPrefix = current.token_prefix;
      let tokenHash = current.token_hash;
      if (body.rotateToken) {
        rawToken = generateApiToken();
        tokenPrefix = rawToken.slice(0, 16);
        tokenHash = hashToken(rawToken);
      }

      const approvedBy = nextStatus === 'Approved' ? (current.approved_by || user.email) : current.approved_by;
      const approvedAt = nextStatus === 'Approved' ? (current.approved_at || nowIso) : current.approved_at;

      await db.query(
        `UPDATE integration_clients
         SET status = ?, allowed_scopes_json = ?, token_prefix = ?, token_hash = ?, approved_by = ?, approved_at = ?
         WHERE id = ?`,
        [nextStatus, JSON.stringify(nextScopes), tokenPrefix, tokenHash, approvedBy, approvedAt, id]
      );

      const [rows] = await db.query('SELECT * FROM integration_clients WHERE id = ?', [id]);
      return res.status(200).json({
        client: mapClient(rows[0]),
        ...(rawToken ? { rawApiToken: rawToken } : {})
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
