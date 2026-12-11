const { requireRole } = require('../_lib/auth');
const { ensureInitialized, recordDeletion } = require('../_lib/db');

module.exports = async function handler(req, res) {
  const db = await ensureInitialized();

  if (req.method === 'GET') {
    const user = requireRole(req, res, ['Admin', 'Manager', 'Staff', 'Customer']);
    if (!user) return;
    const [rows] = await db.query('SELECT id, name, description, status FROM categories ORDER BY id');
    return res.status(200).json({ categories: rows });
  }

  const user = requireRole(req, res, ['Admin', 'Manager', 'Staff']);
  if (!user) return;

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  try {
    if (req.method === 'POST') {
      const name = String(body.name || '').trim();
      const description = String(body.description || '').trim();
      const status = String(body.status || 'Active').trim();
      if (!name) return res.status(400).json({ error: 'Category name is required.' });
      const id = String(body.id || `CAT-${Date.now().toString().slice(-4)}`);
      await db.query('INSERT INTO categories (id, name, description, status) VALUES (?, ?, ?, ?)', [id, name, description, status]);
      return res.status(201).json({ category: { id, name, description, status } });
    }

    if (req.method === 'PUT') {
      const id = String(body.id || '').trim();
      const name = String(body.name || '').trim();
      const description = String(body.description || '').trim();
      const status = String(body.status || 'Active').trim();
      if (!id || !name) return res.status(400).json({ error: 'Category ID and name are required.' });
      const [prevRows] = await db.query('SELECT name FROM categories WHERE id = ?', [id]);
      if (!prevRows.length) return res.status(404).json({ error: 'Category not found.' });
      const oldName = prevRows[0].name;
      await db.query('UPDATE categories SET name = ?, description = ?, status = ? WHERE id = ?', [name, description, status, id]);
      if (oldName !== name) {
        await db.query('UPDATE products SET category = ? WHERE category = ?', [name, oldName]);
      }
      return res.status(200).json({ category: { id, name, description, status } });
    }

    if (req.method === 'DELETE') {
      const id = String(req.query?.id || body.id || '').trim();
      const [rows] = await db.query('SELECT name FROM categories WHERE id = ?', [id]);
      if (!rows.length) return res.status(404).json({ error: 'Category not found.' });
      const [prodRows] = await db.query('SELECT COUNT(*) AS cnt FROM products WHERE category = ?', [rows[0].name]);
      if (prodRows[0].cnt > 0) {
        return res.status(409).json({
          error: `Cannot delete "${rows[0].name}" while ${prodRows[0].cnt} product(s) remain assigned to it.`
        });
      }
      await db.query('DELETE FROM categories WHERE id = ?', [id]);
      await recordDeletion(db, 'categories', id, user.email);
      return res.status(200).json({ ok: true, id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
