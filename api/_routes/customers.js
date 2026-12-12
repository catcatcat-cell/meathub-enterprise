const { requireRole, hashPassword } = require('../_lib/auth');
const { ensureInitialized, mapCustomerRow } = require('../_lib/db');
const { validateStructuredAddress } = require('../_lib/psgc');

const CUST_COLS = `id, full_name, username, email, contact, address, region_code, region_name, province_code, province_name,
  city_code, city_name, barangay_code, barangay_name, street_address, status`;

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
    if (!user) return;
    const [rows] = await db.query(`SELECT ${CUST_COLS} FROM customers ORDER BY id`);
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
      const [rows] = await db.query(`SELECT ${CUST_COLS} FROM customers WHERE id = ?`, [targetId]);
      return res.status(200).json({ customer: mapCustomerRow(rows[0]) });
    }

    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const contact = String(body.contact || '').trim().slice(0, 50);
    const email = String(body.email || '').trim().slice(0, 120);
    if (!fullName || !contact || !email) {
      return res.status(400).json({ error: 'Full name, contact number, and email are required.' });
    }

    const hasStructured = Boolean(body.regionCode || body.provinceCode || body.cityCode || body.barangayCode || body.streetAddress);
    if (hasStructured) {
      const addrCheck = await validateStructuredAddress(body);
      if (!addrCheck.valid) {
        return res.status(400).json({ error: addrCheck.error, missingFields: addrCheck.missingFields, fieldErrors: addrCheck.fieldErrors });
      }
      const a = addrCheck.normalizedAddress;
      await db.query(
        `UPDATE customers
         SET full_name = ?, contact = ?, email = ?, address = ?,
             region_code = ?, region_name = ?, province_code = ?, province_name = ?,
             city_code = ?, city_name = ?, barangay_code = ?, barangay_name = ?, street_address = ?
         WHERE id = ?`,
        [
          fullName, contact, email, a.fullAddress,
          a.regionCode, a.regionName, a.provinceCode, a.provinceName,
          a.cityCode, a.cityName, a.barangayCode, a.barangayName, a.streetAddress,
          targetId
        ]
      );
    } else {
      const fallbackAddress = String(body.address || '').trim().slice(0, 500);
      if (!fallbackAddress) {
        return res.status(400).json({ error: 'Please complete all delivery address fields.' });
      }
      await db.query(
        'UPDATE customers SET full_name = ?, contact = ?, address = ?, email = ? WHERE id = ?',
        [fullName, contact, fallbackAddress, email, targetId]
      );
    }

    if (body.newPassword) {
      await db.query('UPDATE customers SET password_hash = ? WHERE id = ?', [hashPassword(body.newPassword), targetId]);
    }
    const [rows] = await db.query(`SELECT ${CUST_COLS} FROM customers WHERE id = ?`, [targetId]);
    return res.status(200).json({ customer: mapCustomerRow(rows[0]) });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
