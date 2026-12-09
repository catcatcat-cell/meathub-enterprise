const { requireRole, hashPassword, verifyPassword } = require('../_lib/auth');
const { ensureInitialized, mapSettingsRow } = require('../_lib/db');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff', 'Customer']);
    if (!user) return;
    const [rows] = await db.query('SELECT * FROM settings WHERE id = 1');
    return res.status(200).json({ settings: mapSettingsRow(rows[0]) });
  }

  if (req.method === 'PUT') {
    const user = requireRole(req, res, ['Admin']);
    if (!user) return;
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    if (body.passwordChange) {
      const { currentPassword, newPassword } = body.passwordChange;
      const [rows] = await db.query('SELECT * FROM staff_accounts WHERE id = ?', [user.id]);
      if (!rows.length || !verifyPassword(String(currentPassword || ''), rows[0].password_hash)) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      if (!newPassword || String(newPassword).length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters.' });
      }
      await db.query('UPDATE staff_accounts SET password_hash = ? WHERE id = ?', [hashPassword(newPassword), user.id]);
      return res.status(200).json({ ok: true, passwordUpdated: true });
    }

    await db.query(
      `UPDATE settings
       SET business_name = ?, description = ?, contact_number = ?, email = ?, address = ?, admin_name = ?, admin_email = ?,
           default_reorder_level = ?, low_stock_notifications = ?, expiration_alerts = ?, delivery_fee = ?, deduct_stock_on = ?,
           payment_methods_json = ?, delivery_options_json = ?, order_statuses_json = ?
       WHERE id = 1`,
      [
        String(body.businessName || 'MeatHub Enterprise').trim(),
        String(body.description || '').trim(),
        String(body.contactNumber || '').trim(),
        String(body.email || '').trim(),
        String(body.address || '').trim(),
        String(body.adminName || '').trim(),
        String(body.adminEmail || '').trim(),
        Number(body.defaultReorderLevel ?? 5),
        body.lowStockNotifications ? 1 : 0,
        body.expirationAlerts ? 1 : 0,
        Number(body.deliveryFee ?? 50),
        String(body.deductStockOn || 'Confirmed'),
        JSON.stringify(Array.isArray(body.paymentMethods) ? body.paymentMethods : ['Cash', 'GCash', 'Maya', 'Bank Transfer']),
        JSON.stringify(Array.isArray(body.deliveryOptions) ? body.deliveryOptions : ['Delivery', 'Store Pickup']),
        JSON.stringify(Array.isArray(body.orderStatuses) ? body.orderStatuses : ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled'])
      ]
    );
    const [rows] = await db.query('SELECT * FROM settings WHERE id = 1');
    return res.status(200).json({ settings: mapSettingsRow(rows[0]) });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
