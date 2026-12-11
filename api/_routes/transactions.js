const { requireRole } = require('../_lib/auth');
const { ensureInitialized } = require('../_lib/db');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
    if (!user) return;
    const [rows] = await db.query('SELECT * FROM transactions ORDER BY tx_date DESC, id DESC');
    return res.status(200).json({
      transactions: rows.map((t) => ({
        id: t.id,
        orderId: t.order_id,
        customerName: t.customer_name,
        date: t.tx_date,
        paymentMethod: t.payment_method,
        transactionReference: t.transaction_reference || '',
        subtotal: Number(t.subtotal),
        totalAmount: Number(t.total_amount),
        paymentStatus: t.payment_status
      }))
    });
  }

  if (req.method === 'POST') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
    if (!user) return;
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const orderId = String(body.orderId || 'WALK-IN').trim().slice(0, 40);
    const customerName = String(body.customerName || 'Walk-In Customer').trim().slice(0, 120);
    const paymentMethod = String(body.paymentMethod || 'Cash').trim().slice(0, 48);
    const transactionReference = String(body.transactionReference || '').trim().slice(0, 120);
    const subtotal = Number(body.subtotal || 0);
    const totalAmount = Number(body.totalAmount || subtotal);
    const paymentStatus = String(body.paymentStatus || 'Paid').trim().slice(0, 32);
    const date = String(body.date || new Date().toISOString().slice(0, 10));
    const id = `TXN-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

    await db.query(
      `INSERT INTO transactions (id, order_id, customer_name, tx_date, payment_method, transaction_reference, subtotal, total_amount, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, orderId, customerName, date, paymentMethod, transactionReference, subtotal, totalAmount, paymentStatus]
    );
    return res.status(201).json({
      transaction: { id, orderId, customerName, date, paymentMethod, transactionReference, subtotal, totalAmount, paymentStatus }
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
