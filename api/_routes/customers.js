const { requireRole, hashPassword } = require('../_lib/auth');
const { ensureInitialized, mapCustomerRow } = require('../_lib/db');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
    if (!user) return;
    const [rows] = await db.query('SELECT id, full_name, username, email, contact, address, status FROM customers ORDER BY id');
    return res.status(200).json({ customers: rows.map(mapCustomerRow) });
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff', 'Customer']);
    if (!user) return;
    const targetId = String(body.id || '').trim();
    if (!targetId) return res.status(400).json({ error: 'Customer ID is required.' });
    if (user.role === 'Customer' && user.id !== targetId) {
      return res.status(403).json({ error: 'Customers can only update their own account.' });
    }

    if (req.method === 'PATCH') {
      if (user.role === 'Customer') return res.status(403).json({ error: 'Forbidden.' });
      const status = String(body.status || '').trim();
      if (!['Active', 'Inactive'].includes(status)) return res.status(400).json({ error: 'Invalid status.' });
      await db.query('UPDATE customers SET status = ? WHERE id = ?', [status, targetId]);
      const [rows] = await db.query('SELECT id, full_name, username, email, contact, address, status FROM customers WHERE id = ?', [targetId]);
      return res.status(200).json({ customer: mapCustomerRow(rows[0]) });
    }

    await db.query(
      'UPDATE customers SET full_name = ?, contact = ?, address = ?, email = ? WHERE id = ?',
      [String(body.fullName || '').trim(), String(body.contact || '').trim(), String(body.address || '').trim(), String(body.email || '').trim(), targetId]
    );
    if (body.newPassword) {
      await db.query('UPDATE customers SET password_hash = ? WHERE id = ?', [hashPassword(body.newPassword), targetId]);
    }
    const [rows] = await db.query('SELECT id, full_name, username, email, contact, address, status FROM customers WHERE id = ?', [targetId]);
    return res.status(200).json({ customer: mapCustomerRow(rows[0]) });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
