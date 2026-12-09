const { requireRole, hashPassword } = require('../_lib/auth');
const { ensureInitialized, mapStaffRow } = require('../_lib/db');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
    if (!user) return;
    const [rows] = await db.query('SELECT id, full_name, username, email, contact, role, status, is_protected FROM staff_accounts ORDER BY id');
    return res.status(200).json({ staff: rows.map(mapStaffRow) });
  }

  const user = requireRole(req, res, ['Admin']);
  if (!user) return;

  try {
    if (req.method === 'POST') {
      const fullName = String(body.fullName || '').trim();
      const username = String(body.username || '').trim();
      const email = String(body.email || '').trim();
      const password = String(body.password || 'staff123');
      const contact = String(body.contact || '').trim();
      const role = ['Admin', 'Manager', 'Staff'].includes(body.role) ? body.role : 'Staff';
      const status = ['Active', 'Inactive'].includes(body.status) ? body.status : 'Active';

      if (!fullName || !username || !email) {
        return res.status(400).json({ error: 'Full Name, Username, and Email are required.' });
      }
      const id = `STF-${Date.now().toString().slice(-5)}`;
      await db.query(
        `INSERT INTO staff_accounts (id, full_name, username, email, password_hash, contact, role, status, is_protected)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [id, fullName, username, email, hashPassword(password), contact, role, status]
      );
      const [rows] = await db.query('SELECT id, full_name, username, email, contact, role, status, is_protected FROM staff_accounts WHERE id = ?', [id]);
      return res.status(201).json({ staffMember: mapStaffRow(rows[0]) });
    }

    if (req.method === 'PUT') {
      const id = String(body.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Staff ID is required.' });
      const role = ['Admin', 'Manager', 'Staff'].includes(body.role) ? body.role : 'Staff';
      await db.query(
        'UPDATE staff_accounts SET full_name = ?, username = ?, email = ?, contact = ?, role = ? WHERE id = ?',
        [String(body.fullName || '').trim(), String(body.username || '').trim(), String(body.email || '').trim(), String(body.contact || '').trim(), role, id]
      );
      if (body.password) {
        await db.query('UPDATE staff_accounts SET password_hash = ? WHERE id = ?', [hashPassword(body.password), id]);
      }
      const [rows] = await db.query('SELECT id, full_name, username, email, contact, role, status, is_protected FROM staff_accounts WHERE id = ?', [id]);
      return res.status(200).json({ staffMember: mapStaffRow(rows[0]) });
    }

    if (req.method === 'PATCH') {
      const id = String(body.id || '').trim();
      const status = String(body.status || '').trim();
      if (!id || !['Active', 'Inactive'].includes(status)) {
        return res.status(400).json({ error: 'Valid Staff ID and Status are required.' });
      }
      const [target] = await db.query('SELECT id, is_protected FROM staff_accounts WHERE id = ?', [id]);
      if (!target.length) return res.status(404).json({ error: 'Account not found.' });
      if (target[0].is_protected && status === 'Inactive') {
        return res.status(403).json({ error: 'Protected primary system accounts (Admin, Manager, Staff) cannot be deactivated.' });
      }
      await db.query('UPDATE staff_accounts SET status = ? WHERE id = ?', [status, id]);
      const [rows] = await db.query('SELECT id, full_name, username, email, contact, role, status, is_protected FROM staff_accounts WHERE id = ?', [id]);
      return res.status(200).json({ staffMember: mapStaffRow(rows[0]) });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
