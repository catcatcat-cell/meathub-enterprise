const { isDbConfigured, ensureInitialized } = require('../../_lib/db');
const { hashPassword, signToken } = require('../../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isDbConfigured()) {
    return res.status(503).json({ error: 'TiDB Cloud database is not configured on this server.' });
  }
  let conn = null;
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 120);
    const username = String(body.username || email).trim().slice(0, 80);
    const password = String(body.password || '');
    const contact = String(body.contact || '').trim().slice(0, 50);
    const address = String(body.address || '').trim().slice(0, 255);

    if (!fullName || !email || !password || !contact || !address) {
      return res.status(400).json({ error: 'All fields are required to create a customer account.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const db = await ensureInitialized();
    conn = await db.getConnection();
    await conn.beginTransaction();

    const [existing] = await conn.query(
      'SELECT id FROM customers WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1',
      [email, username]
    );
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({ error: 'An account with this email or username already exists.' });
    }

    const id = `CUS-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const logId = `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await conn.query(
      `INSERT INTO customers (id, full_name, username, email, password_hash, contact, address, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')`,
      [id, fullName, username, email, hashPassword(password), contact, address]
    );
    await conn.query(
      'INSERT INTO login_logs (id, user_id, full_name, email, role, action_type) VALUES (?, ?, ?, ?, ?, ?)',
      [logId, id, fullName, email, 'Customer', 'Register']
    );
    await conn.commit();

    const sessionUser = {
      id,
      customerId: id,
      role: 'Customer',
      fullName,
      email,
      username
    };
    const token = signToken(sessionUser);
    const isHttps = req.headers?.['x-forwarded-proto'] === 'https' || req.secure;
    res.setHeader(
      'Set-Cookie',
      `mh_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800${isHttps ? '; Secure' : ''}`
    );
    return res.status(201).json({ token, user: sessionUser });
  } catch (err) {
    if (conn) {
      try { await conn.rollback(); } catch { /* ignore */ }
    }
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An account with this email or username already exists.' });
    }
    return res.status(500).json({ error: err.message || 'Registration failed.' });
  } finally {
    if (conn) conn.release();
  }
};
