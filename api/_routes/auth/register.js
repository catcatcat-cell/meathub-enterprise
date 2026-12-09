const { ensureInitialized } = require('../../_lib/db');
const { hashPassword, signToken } = require('../../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim();
    const username = String(body.username || email).trim();
    const password = String(body.password || '');
    const contact = String(body.contact || '').trim();
    const address = String(body.address || '').trim();

    if (!fullName || !email || !password || !contact || !address) {
      return res.status(400).json({ error: 'All fields are required to create a customer account.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const db = await ensureInitialized();
    const [existing] = await db.query(
      'SELECT id FROM customers WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1',
      [email, username]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email or username already exists.' });
    }

    const id = `CUS-${Date.now().toString().slice(-6)}`;
    await db.query(
      `INSERT INTO customers (id, full_name, username, email, password_hash, contact, address, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')`,
      [id, fullName, username, email, hashPassword(password), contact, address]
    );
    await db.query(
      'INSERT INTO login_logs (id, user_id, full_name, email, role, action_type) VALUES (?, ?, ?, ?, ?, ?)',
      [`LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, id, fullName, email, 'Customer', 'Register']
    );

    const sessionUser = {
      id,
      customerId: id,
      role: 'Customer',
      fullName,
      email,
      username
    };
    const token = signToken(sessionUser);
    res.setHeader('Set-Cookie', `mh_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`);
    return res.status(201).json({ token, user: sessionUser });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Registration failed.' });
  }
};
