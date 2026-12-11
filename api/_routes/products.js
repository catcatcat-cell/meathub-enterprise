const { requireRole } = require('../_lib/auth');
const { ensureInitialized, mapProductRow, recordDeletion } = require('../_lib/db');
const { computeStockStatus } = require('../_lib/catalog');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff', 'Customer']);
    if (!user) return;
    const [rows] = await db.query('SELECT * FROM products ORDER BY id');
    return res.status(200).json({ products: rows.map(mapProductRow) });
  }

  const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
  if (!user) return;

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const nowDate = new Date().toISOString().slice(0, 10);

  try {
    if (req.method === 'POST') {
      const id = String(body.id || '').trim();
      const name = String(body.name || '').trim();
      const category = String(body.category || '').trim();
      const unit = String(body.unit || 'kg').trim();
      const price = Number(body.price || 0);
      const stock = Number(body.stock || 0);
      const reorderLevel = Number(body.reorderLevel ?? 5);
      const image = String(body.image || 'images/products/pork-belly.jpg').trim();
      const description = String(body.description || '').trim();
      const batchNumber = String(body.batchNumber || '').trim();
      const expirationDate = String(body.expirationDate || '').trim();

      if (!id || !name || !category || price <= 0) {
        return res.status(400).json({ error: 'Product ID, Name, Category, and valid Price are required.' });
      }
      const [exists] = await db.query('SELECT id FROM products WHERE id = ?', [id]);
      if (exists.length > 0) {
        return res.status(409).json({ error: `Product ID ${id} already exists.` });
      }
      const status = computeStockStatus(stock, reorderLevel);
      await db.query(
        `INSERT INTO products (id, name, category, unit, price, stock, reorder_level, image, description, batch_number, expiration_date, status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, name, category, unit, price, stock, reorderLevel, image, description, batchNumber, expirationDate, status, nowDate]
      );
      const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
      return res.status(201).json({ product: mapProductRow(rows[0]) });
    }

    if (req.method === 'PUT') {
      const id = String(body.id || req.query?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Product ID is required.' });
      const stock = Number(body.stock || 0);
      const reorderLevel = Number(body.reorderLevel ?? 5);
      const status = computeStockStatus(stock, reorderLevel);

      await db.query(
        `UPDATE products
         SET name = ?, category = ?, unit = ?, price = ?, stock = ?, reorder_level = ?, image = ?, description = ?, batch_number = ?, expiration_date = ?, status = ?, updated_at = ?
         WHERE id = ?`,
        [
          String(body.name || '').trim(),
          String(body.category || '').trim(),
          String(body.unit || 'kg').trim(),
          Number(body.price || 0),
          stock,
          reorderLevel,
          String(body.image || 'images/products/pork-belly.jpg').trim(),
          String(body.description || '').trim(),
          String(body.batchNumber || '').trim(),
          String(body.expirationDate || '').trim(),
          status,
          nowDate,
          id
        ]
      );
      const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
      if (!rows.length) return res.status(404).json({ error: 'Product not found.' });
      return res.status(200).json({ product: mapProductRow(rows[0]) });
    }

    if (req.method === 'DELETE') {
      const id = String(req.query?.id || body.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Product ID is required.' });
      const [delRes] = await db.query('DELETE FROM products WHERE id = ?', [id]);
      if (delRes.affectedRows > 0) {
        await recordDeletion(db, 'products', id, user.email);
      }
      return res.status(200).json({ ok: true, id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
