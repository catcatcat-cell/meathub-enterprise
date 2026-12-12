const { isDbConfigured, ensureInitialized } = require('../../_lib/db');
const { hashPassword, signToken } = require('../../_lib/auth');
const { validateStructuredAddress } = require('../../_lib/psgc');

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

    const missingFields = [];
    const fieldErrors = {};
    if (!fullName) { missingFields.push('fullName'); fieldErrors.fullName = 'Full Name is required.'; }
    if (!username) { missingFields.push('username'); fieldErrors.username = 'Username is required.'; }
    if (!contact) { missingFields.push('contact'); fieldErrors.contact = 'Contact Number is required.'; }
    if (!email) { missingFields.push('email'); fieldErrors.email = 'Email Address is required.'; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      missingFields.push('email');
      fieldErrors.email = 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      missingFields.push('password');
      fieldErrors.password = 'Password must be at least 6 characters.';
    }

    const addrCheck = await validateStructuredAddress(body);
    if (!addrCheck.valid) {
      Object.assign(fieldErrors, addrCheck.fieldErrors);
      missingFields.push(...addrCheck.missingFields);
    }

    if (missingFields.length > 0) {
      const firstErr = fieldErrors[missingFields[0]] || 'Please complete all required fields including your full Philippine delivery address.';
      return res.status(400).json({ error: firstErr, missingFields, fieldErrors });
    }

    const normAddr = addrCheck.normalizedAddress;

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
      `INSERT INTO customers (
         id, full_name, username, email, password_hash, contact, address,
         region_code, region_name, province_code, province_name,
         city_code, city_name, barangay_code, barangay_name, street_address, status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')`,
      [
        id,
        fullName,
        username,
        email,
        hashPassword(password),
        contact,
        normAddr.fullAddress,
        normAddr.regionCode,
        normAddr.regionName,
        normAddr.provinceCode,
        normAddr.provinceName,
        normAddr.cityCode,
        normAddr.cityName,
        normAddr.barangayCode,
        normAddr.barangayName,
        normAddr.streetAddress
      ]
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
      username,
      address: normAddr.fullAddress,
      regionCode: normAddr.regionCode,
      regionName: normAddr.regionName,
      provinceCode: normAddr.provinceCode,
      provinceName: normAddr.provinceName,
      cityCode: normAddr.cityCode,
      cityName: normAddr.cityName,
      barangayCode: normAddr.barangayCode,
      barangayName: normAddr.barangayName,
      streetAddress: normAddr.streetAddress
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
