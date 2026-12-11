const { isDbConfigured, ensureInitialized } = require('../../_lib/db');
const { verifyPassword, hashPassword, signToken } = require('../../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isDbConfigured()) {
    return res.status(503).json({ error: 'TiDB Cloud database is not configured on this server.' });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const identifier = String(body.identifier || '').trim().slice(0, 120);
    const password = String(body.password || '');
    const role = String(body.role || '').trim();

    if (!identifier || !password || !role) {
      return res.status(400).json({ error: 'Please enter your username/email, password, and role.' });
    }

    const db = await ensureInitialized();

    if (role === 'Admin' || role === 'Staff / Manager' || role === 'Manager' || role === 'Staff') {
      const targetRoles = role === 'Admin' ? ['Admin'] : ['Staff', 'Manager'];
      const [rows] = await db.query(
        'SELECT * FROM staff_accounts WHERE (LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)) AND role IN (?) LIMIT 1',
        [identifier, identifier, targetRoles]
      );
      const user = rows[0];
      if (!user || !verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ error: `Invalid ${role} credentials.` });
      }
      if (user.status !== 'Active') {
        return res.status(403).json({ error: 'This account is currently Inactive. Contact an Administrator.' });
      }
      if (user.password_hash.startsWith('seedsha256$')) {
        await db.query('UPDATE staff_accounts SET password_hash = ? WHERE id = ?', [hashPassword(password), user.id]);
      }
      const sessionUser = {
        id: user.id,
        role: user.role,
        fullName: user.full_name,
        email: user.email,
        username: user.username
      };
      await db.query(
        'INSERT INTO login_logs (id, user_id, full_name, email, role, action_type) VALUES (?, ?, ?, ?, ?, ?)',
        [`LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, user.id, user.full_name, user.email, user.role, 'Login']
      );
      const token = signToken(sessionUser);
      res.setHeader('Set-Cookie', `mh_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`);
      return res.status(200).json({ token, user: sessionUser });
    }

    if (role === 'Customer') {
      const [rows] = await db.query(
        'SELECT * FROM customers WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1',
        [identifier, identifier]
      );
      const cust = rows[0];
      if (!cust || !verifyPassword(password, cust.password_hash)) {
        return res.status(401).json({ error: 'Invalid Customer credentials.' });
      }
      if (cust.status !== 'Active') {
        return res.status(403).json({ error: 'This customer account is deactivated.' });
      }
      if (cust.password_hash.startsWith('seedsha256$')) {
        await db.query('UPDATE customers SET password_hash = ? WHERE id = ?', [hashPassword(password), cust.id]);
      }
      const sessionUser = {
        id: cust.id,
        customerId: cust.id,
        role: 'Customer',
        fullName: cust.full_name,
        email: cust.email,
        username: cust.username
      };
      await db.query(
        'INSERT INTO login_logs (id, user_id, full_name, email, role, action_type) VALUES (?, ?, ?, ?, ?, ?)',
        [`LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, cust.id, cust.full_name, cust.email, 'Customer', 'Login']
      );
      const token = signToken(sessionUser);
      res.setHeader('Set-Cookie', `mh_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`);
      return res.status(200).json({ token, user: sessionUser });
    }

    return res.status(400).json({ error: 'Invalid role selected.' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Login failed.' });
  }
};
