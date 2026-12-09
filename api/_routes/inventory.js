const { requireRole } = require('../_lib/auth');
const { ensureInitialized, mapProductRow } = require('../_lib/db');
const { computeStockStatus } = require('../_lib/catalog');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();
  const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
  if (!user) return;

  if (req.method === 'GET') {
    const [prodRows] = await db.query('SELECT * FROM products ORDER BY id');
    const [movRows] = await db.query('SELECT * FROM stock_movements ORDER BY created_at DESC, id DESC LIMIT 200');
    return res.status(200).json({
      products: prodRows.map(mapProductRow),
      stockMovements: movRows.map((m) => ({
        id: m.id,
        productId: m.product_id,
        productName: m.product_name,
        type: m.movement_type,
        qty: Number(m.qty),
        previousStock: Number(m.previous_stock),
        newStock: Number(m.new_stock),
        note: m.note,
        actorName: m.actor_name,
        createdAt: m.created_at
      }))
    });
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const productId = String(body.productId || '').trim();
    const action = String(body.action || 'adjust').trim(); // 'in', 'out', 'set'
    const qty = Number(body.qty || 0);
    const note = String(body.note || '').trim();
    const batchNumber = body.batchNumber !== undefined ? String(body.batchNumber).trim() : undefined;
    const expirationDate = body.expirationDate !== undefined ? String(body.expirationDate).trim() : undefined;

    if (!productId || Number.isNaN(qty) || qty < 0) {
      return res.status(400).json({ error: 'Valid productId and quantity are required.' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [productId]);
      if (!rows.length) {
        await conn.rollback();
        return res.status(404).json({ error: 'Product not found.' });
      }
      const p = rows[0];
      const prevStock = Number(p.stock);
      let nextStock = prevStock;
      let movementType = 'Adjustment';

      if (action === 'in') {
        nextStock = Number((prevStock + qty).toFixed(2));
        movementType = 'Stock In';
      } else if (action === 'out') {
        if (qty > prevStock) {
          throw new Error(`Cannot deduct ${qty} ${p.unit}. Available stock is ${prevStock} ${p.unit}.`);
        }
        nextStock = Number((prevStock - qty).toFixed(2));
        movementType = 'Stock Out';
      } else {
        nextStock = Number(qty.toFixed(2));
        movementType = 'Set Stock';
      }

      const reorderLevel = body.reorderLevel !== undefined ? Number(body.reorderLevel) : Number(p.reorder_level);
      const nextStatus = computeStockStatus(nextStock, reorderLevel);
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const stamp = now.toISOString().slice(0, 16).replace('T', ' ');

      await conn.query(
        'UPDATE products SET stock = ?, reorder_level = ?, batch_number = ?, expiration_date = ?, status = ?, updated_at = ? WHERE id = ?',
        [
          nextStock,
          reorderLevel,
          batchNumber !== undefined ? batchNumber : p.batch_number,
          expirationDate !== undefined ? expirationDate : p.expiration_date,
          nextStatus,
          today,
          productId
        ]
      );

      const movId = `MOV-${Date.now().toString().slice(-6)}`;
      await conn.query(
        `INSERT INTO stock_movements (id, product_id, product_name, movement_type, qty, previous_stock, new_stock, note, actor_name, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [movId, productId, p.name, movementType, qty, prevStock, nextStock, note || movementType, user.fullName, stamp]
      );

      await conn.commit();
      const [updated] = await db.query('SELECT * FROM products WHERE id = ?', [productId]);
      return res.status(200).json({
        product: mapProductRow(updated[0]),
        movement: {
          id: movId,
          productId,
          productName: p.name,
          type: movementType,
          qty,
          previousStock: prevStock,
          newStock: nextStock,
          note: note || movementType,
          actorName: user.fullName,
          createdAt: stamp
        }
      });
    } catch (err) {
      await conn.rollback();
      return res.status(400).json({ error: err.message });
    } finally {
      conn.release();
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
