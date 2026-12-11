const { requireRole } = require('../_lib/auth');
const { ensureInitialized, attachOrderItems, mapSettingsRow } = require('../_lib/db');
const { computeStockStatus } = require('../_lib/catalog');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff', 'Customer']);
    if (!user) return;
    const [ordRows] =
      user.role === 'Customer'
        ? await db.query('SELECT * FROM orders WHERE customer_id = ? ORDER BY order_date DESC, id DESC', [user.id])
        : await db.query('SELECT * FROM orders ORDER BY order_date DESC, id DESC');
    return res.status(200).json({ orders: await attachOrderItems(db, ordRows) });
  }

  if (req.method === 'POST') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff', 'Customer']);
    if (!user) return;

    const clientRequestId = String(body.clientRequestId || '').trim() || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const items = Array.isArray(body.items) ? body.items : [];
    const fulfillment = ['Delivery', 'Store Pickup'].includes(body.fulfillment) ? body.fulfillment : 'Delivery';
    const paymentMethod = String(body.paymentMethod || 'Cash').trim().slice(0, 48);
    const transactionReference = String(body.transactionReference || '').trim().slice(0, 120);
    const address = String(body.address || '').trim().slice(0, 255);
    const customerName = String(body.customerName || user.fullName).trim().slice(0, 120);
    const customerId = user.role === 'Customer' ? user.id : String(body.customerId || user.id).trim();

    if (!items.length || !address) {
      return res.status(400).json({ error: 'Order items and delivery/pickup address are required.' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      if (user.role === 'Customer') {
        const [custRows] = await conn.query('SELECT id, status FROM customers WHERE id = ? LIMIT 1', [customerId]);
        if (!custRows.length || custRows[0].status !== 'Active') {
          throw new Error('Customer account is not active or not found in TiDB Cloud.');
        }
      }

      // Prevent duplicate submissions
      const [dup] = await conn.query('SELECT * FROM orders WHERE client_request_id = ? LIMIT 1', [clientRequestId]);
      if (dup.length > 0) {
        await conn.rollback();
        const existing = await attachOrderItems(db, dup);
        return res.status(200).json({ order: existing[0], duplicatePrevented: true });
      }

      const [settingsRows] = await conn.query('SELECT * FROM settings WHERE id = 1');
      const settings = mapSettingsRow(settingsRows[0]);
      const deliveryFee = fulfillment === 'Delivery' ? Number(settings.deliveryFee || 0) : 0;

      const resolvedItems = [];
      let subtotal = 0;
      for (const reqItem of items) {
        const qty = Number(reqItem.qty);
        if (!reqItem.productId || qty <= 0) {
          throw new Error('Invalid product quantity in order.');
        }
        const [prodRows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [reqItem.productId]);
        if (!prodRows.length) {
          throw new Error(`Product ${reqItem.productId} no longer exists.`);
        }
        const p = prodRows[0];
        if (Number(p.stock) < qty) {
          throw new Error(`Insufficient stock for ${p.name}. Available: ${p.stock} ${p.unit}.`);
        }
        const unitPrice = Number(p.price);
        const lineTotal = Number((unitPrice * qty).toFixed(2));
        subtotal += lineTotal;
        resolvedItems.push({
          productId: p.id,
          name: p.name,
          qty,
          unit: p.unit,
          unitPrice,
          lineTotal,
          currentStock: Number(p.stock),
          reorderLevel: Number(p.reorder_level)
        });
      }

      subtotal = Number(subtotal.toFixed(2));
      const totalAmount = Number((subtotal + deliveryFee).toFixed(2));
      const now = new Date();
      const year = now.getFullYear();
      const orderDate = now.toISOString().slice(0, 10);
      const stamp = now.toISOString().slice(0, 16).replace('T', ' ');
      const randSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
      const orderId = `ORD-${year}-${Date.now().toString(36).toUpperCase().slice(-5)}${randSuffix}`;
      const paymentStatus = ['GCash', 'Maya', 'Bank Transfer'].includes(paymentMethod) ? 'Paid' : 'Unpaid';
      const orderStatus = 'Pending';
      const deductImmediately = settings.deductStockOn === 'Pending';
      const timeline = [{ status: 'Pending', at: stamp }];

      await conn.query(
        `INSERT INTO orders (id, client_request_id, customer_id, customer_name, order_date, fulfillment, address, payment_method, payment_status, order_status, delivery_fee, subtotal, total_amount, stock_deducted, timeline_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, clientRequestId, customerId, customerName, orderDate, fulfillment, address, paymentMethod, paymentStatus, orderStatus, deliveryFee, subtotal, totalAmount, deductImmediately ? 1 : 0, JSON.stringify(timeline)]
      );

      for (const it of resolvedItems) {
        await conn.query(
          `INSERT INTO order_items (order_id, product_id, product_name, qty, unit, unit_price, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, it.productId, it.name, it.qty, it.unit, it.unitPrice, it.lineTotal]
        );
        if (deductImmediately) {
          const nextStock = Number(Math.max(0, it.currentStock - it.qty).toFixed(2));
          const nextStatus = computeStockStatus(nextStock, it.reorderLevel);
          await conn.query('UPDATE products SET stock = ?, status = ?, updated_at = ? WHERE id = ?', [nextStock, nextStatus, orderDate, it.productId]);
          await conn.query(
            `INSERT INTO stock_movements (id, product_id, product_name, movement_type, qty, previous_stock, new_stock, note, actor_name, created_at)
             VALUES (?, ?, ?, 'Stock Out', ?, ?, ?, ?, ?, ?)`,
            [`MOV-${Date.now()}-${it.productId}`, it.productId, it.name, it.qty, it.currentStock, nextStock, `Order ${orderId}`, customerName, stamp]
          );
        }
      }

      const txId = `TXN-${year}-${Date.now().toString(36).toUpperCase().slice(-5)}${randSuffix}`;
      await conn.query(
        `INSERT INTO transactions (id, order_id, customer_name, tx_date, payment_method, transaction_reference, subtotal, total_amount, payment_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [txId, orderId, customerName, orderDate, paymentMethod, transactionReference, subtotal, totalAmount, paymentStatus]
      );

      await conn.commit();
      const [created] = await db.query('SELECT * FROM orders WHERE id = ?', [orderId]);
      const mapped = await attachOrderItems(db, created);
      return res.status(201).json({ order: mapped[0] });
    } catch (err) {
      await conn.rollback();
      return res.status(400).json({ error: err.message || 'Could not place order.' });
    } finally {
      conn.release();
    }
  }

  if (req.method === 'PATCH') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
    if (!user) return;
    const orderId = String(body.id || '').trim();
    const nextStatus = body.orderStatus ? String(body.orderStatus).trim() : null;
    const nextPayStatus = body.paymentStatus ? String(body.paymentStatus).trim() : null;
    if (!orderId) return res.status(400).json({ error: 'Order ID is required.' });

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [ordRows] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
      if (!ordRows.length) {
        await conn.rollback();
        return res.status(404).json({ error: 'Order not found.' });
      }
      const order = ordRows[0];
      const [settingsRows] = await conn.query('SELECT * FROM settings WHERE id = 1');
      const settings = mapSettingsRow(settingsRows[0]);
      const [itemRows] = await conn.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);

      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const stamp = now.toISOString().slice(0, 16).replace('T', ' ');
      let timeline = JSON.parse(order.timeline_json || '[]');
      let stockDeducted = Boolean(order.stock_deducted);
      const updatedOrderStatus = nextStatus || order.order_status;
      let updatedPayStatus = nextPayStatus || order.payment_status;

      if (nextStatus && nextStatus !== order.order_status) {
        timeline.push({ status: nextStatus, at: stamp });
      }

      const deductTriggers = settings.deductStockOn === 'Completed'
        ? ['Completed']
        : ['Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed'];

      // Deduct stock once when order reaches configured workflow stage
      if (!stockDeducted && deductTriggers.includes(updatedOrderStatus)) {
        for (const it of itemRows) {
          const [pRows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [it.product_id]);
          if (pRows.length) {
            const p = pRows[0];
            const nextStock = Number(Math.max(0, Number(p.stock) - Number(it.qty)).toFixed(2));
            const st = computeStockStatus(nextStock, p.reorder_level);
            await conn.query('UPDATE products SET stock = ?, status = ?, updated_at = ? WHERE id = ?', [nextStock, st, today, p.id]);
            await conn.query(
              `INSERT INTO stock_movements (id, product_id, product_name, movement_type, qty, previous_stock, new_stock, note, actor_name, created_at)
               VALUES (?, ?, ?, 'Stock Out', ?, ?, ?, ?, ?, ?)`,
              [`MOV-${Date.now()}-${p.id}`, p.id, p.name, it.qty, p.stock, nextStock, `Order ${orderId} (${updatedOrderStatus})`, user.fullName, stamp]
            );
          }
        }
        stockDeducted = true;
      }

      // Restore stock if cancelled after deduction
      if (updatedOrderStatus === 'Cancelled' && stockDeducted) {
        for (const it of itemRows) {
          const [pRows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [it.product_id]);
          if (pRows.length) {
            const p = pRows[0];
            const nextStock = Number((Number(p.stock) + Number(it.qty)).toFixed(2));
            const st = computeStockStatus(nextStock, p.reorder_level);
            await conn.query('UPDATE products SET stock = ?, status = ?, updated_at = ? WHERE id = ?', [nextStock, st, today, p.id]);
            await conn.query(
              `INSERT INTO stock_movements (id, product_id, product_name, movement_type, qty, previous_stock, new_stock, note, actor_name, created_at)
               VALUES (?, ?, ?, 'Stock In', ?, ?, ?, ?, ?, ?)`,
              [`MOV-${Date.now()}-${p.id}`, p.id, p.name, it.qty, p.stock, nextStock, `Cancelled Order ${orderId}`, user.fullName, stamp]
            );
          }
        }
        stockDeducted = false;
        if (updatedPayStatus === 'Paid') updatedPayStatus = 'Refunded';
      }

      await conn.query(
        'UPDATE orders SET order_status = ?, payment_status = ?, stock_deducted = ?, timeline_json = ? WHERE id = ?',
        [updatedOrderStatus, updatedPayStatus, stockDeducted ? 1 : 0, JSON.stringify(timeline), orderId]
      );
      await conn.query('UPDATE transactions SET payment_status = ? WHERE order_id = ?', [updatedPayStatus, orderId]);

      await conn.commit();
      const [updated] = await db.query('SELECT * FROM orders WHERE id = ?', [orderId]);
      const mapped = await attachOrderItems(db, updated);
      return res.status(200).json({ order: mapped[0] });
    } catch (err) {
      await conn.rollback();
      return res.status(500).json({ error: err.message });
    } finally {
      conn.release();
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
