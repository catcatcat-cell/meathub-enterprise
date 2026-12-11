const crypto = require('crypto');
const express = require('express');
const { isDbConfigured, ensureInitialized, attachOrderItems } = require('../_lib/db');
const { computeStockStatus } = require('../_lib/catalog');

const ALL_SCOPES = ['products', 'categories', 'inventory', 'customers', 'staff', 'orders', 'transactions', 'payments'];

const router = express.Router();

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(query.limit, 10) || 50));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function parseIsoSince(val) {
  if (!val) return null;
  const d = new Date(String(val));
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function toIso(val) {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toISOString();
}

async function getDeletionsIfRequested(db, entityType, query) {
  if (String(query.includeDeleted || '').toLowerCase() !== 'true') return undefined;
  const sinceSql = parseIsoSince(query.updatedSince || query.since);
  const params = [entityType];
  let sql = 'SELECT id, entity_type, record_id, deleted_by, deleted_at FROM sync_deletions WHERE entity_type = ?';
  if (sinceSql) {
    sql += ' AND deleted_at >= ?';
    params.push(sinceSql);
  }
  sql += ' ORDER BY deleted_at DESC LIMIT 200';
  const [rows] = await db.query(sql, params);
  return rows.map((r) => ({
    deletionId: r.id,
    entityType: r.entity_type,
    recordId: r.record_id,
    deletedAt: toIso(r.deleted_at)
  }));
}

function buildDocsPayload() {
  return {
    apiName: 'MeatHub Enterprise Read-Only Integration API',
    version: 'v1',
    accessMode: 'read-only (GET only)',
    authentication: {
      headers: ['Authorization: Bearer <api_token>', 'X-API-Key: <api_token>'],
      approvalProcess:
        'External systems register an integration client via MeatHub System Admin, who selects permitted data scopes and approves access before the token becomes active.'
    },
    scopes: ALL_SCOPES,
    paginationParams: {
      page: '1-based page index (default: 1)',
      limit: 'Records per page (default: 50, max: 200)'
    },
    syncParams: {
      updatedSince: 'ISO-8601 timestamp (e.g., 2026-12-09T00:00:00Z) to retrieve created/updated records',
      includeDeleted: 'Set true to include deleted record IDs from sync_deletions',
      search: 'Case-insensitive text search across primary name/ID fields'
    },
    endpoints: [
      { method: 'GET', path: '/api/integration/v1/docs', scope: 'public', description: 'API documentation and schemas' },
      { method: 'GET', path: '/api/integration/v1/health', scope: 'any approved token', description: 'Token, scope, and TiDB Cloud connection verification' },
      {
        method: 'GET',
        path: '/api/integration/v1/products',
        scope: 'products',
        filters: ['category', 'status', 'search', 'updatedSince', 'includeDeleted', 'page', 'limit'],
        fields: ['id', 'name', 'category', 'unit', 'price', 'stock', 'reorderLevel', 'status', 'batchNumber', 'expirationDate', 'image', 'description', 'createdAt', 'updatedAt'],
        sampleResponse: {
          data: [{ id: 'FM-001', name: 'Fresh Pork Belly', category: 'Fresh Meat', unit: 'kg', price: 320, stock: 35, reorderLevel: 8, status: 'In Stock', createdAt: '2026-12-09T03:00:00.000Z', updatedAt: '2026-12-09T03:00:00.000Z' }],
          pagination: { page: 1, limit: 50, total: 50, totalPages: 1, hasMore: false }
        }
      },
      {
        method: 'GET',
        path: '/api/integration/v1/categories',
        scope: 'categories',
        filters: ['status', 'search', 'updatedSince', 'includeDeleted', 'page', 'limit'],
        fields: ['id', 'name', 'description', 'status', 'productCount', 'createdAt', 'updatedAt']
      },
      {
        method: 'GET',
        path: '/api/integration/v1/inventory',
        scope: 'inventory',
        filters: ['category', 'status', 'search', 'updatedSince', 'includeDeleted', 'page', 'limit'],
        fields: ['id', 'productName', 'category', 'quantityOnHand', 'unit', 'reorderLevel', 'stockStatus', 'batchNumber', 'expirationDate', 'createdAt', 'updatedAt'],
        note: 'Also returns recentStockMovements matching the same page window.'
      },
      {
        method: 'GET',
        path: '/api/integration/v1/customers',
        scope: 'customers',
        filters: ['status', 'search', 'updatedSince', 'page', 'limit'],
        fields: ['id', 'fullName', 'username', 'email', 'contact', 'address', 'status', 'createdAt', 'updatedAt'],
        note: 'Password hashes and secrets are strictly excluded.'
      },
      {
        method: 'GET',
        path: '/api/integration/v1/staff',
        scope: 'staff',
        filters: ['role', 'status', 'search', 'page', 'limit'],
        fields: ['id', 'fullName', 'username', 'email', 'contact', 'role', 'status', 'createdAt'],
        note: 'Password hashes are strictly excluded.'
      },
      {
        method: 'GET',
        path: '/api/integration/v1/orders',
        scope: 'orders',
        filters: ['orderStatus', 'paymentStatus', 'customerId', 'dateFrom', 'dateTo', 'search', 'updatedSince', 'page', 'limit'],
        fields: ['id', 'customerId', 'customerName', 'orderDate', 'fulfillment', 'address', 'paymentMethod', 'paymentStatus', 'orderStatus', 'deliveryFee', 'subtotal', 'totalAmount', 'items', 'timeline', 'createdAt', 'updatedAt']
      },
      {
        method: 'GET',
        path: '/api/integration/v1/transactions',
        scope: 'transactions',
        filters: ['paymentMethod', 'paymentStatus', 'dateFrom', 'dateTo', 'search', 'updatedSince', 'page', 'limit'],
        fields: ['id', 'orderId', 'customerName', 'txDate', 'paymentMethod', 'transactionReference', 'subtotal', 'totalAmount', 'paymentStatus', 'createdAt', 'updatedAt']
      },
      {
        method: 'GET',
        path: '/api/integration/v1/payments',
        scope: 'payments',
        filters: ['paymentMethod', 'paymentStatus', 'dateFrom', 'dateTo', 'search', 'updatedSince', 'page', 'limit'],
        fields: ['paymentRecordId', 'orderId', 'customerName', 'paymentDate', 'paymentMethod', 'transactionReference', 'amount', 'paymentStatus', 'createdAt', 'updatedAt'],
        note: 'Sensitive card numbers, CVVs, and payment passwords are never stored or exposed.'
      },
      {
        method: 'GET',
        path: '/api/integration/v1/deletions',
        scope: 'any approved token',
        filters: ['entityType', 'since', 'updatedSince', 'page', 'limit'],
        fields: ['deletionId', 'entityType', 'recordId', 'deletedAt']
      }
    ]
  };
}

// Enforce strictly read-only HTTP methods on /api/integration/v1/*
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    return res.status(405).json({
      error: 'Integration API v1 is strictly read-only. Only GET requests are permitted.'
    });
  }
  next();
});

router.get('/docs', (req, res) => {
  return res.status(200).json(buildDocsPayload());
});

async function authenticateIntegration(req, res, requiredScope) {
  if (!isDbConfigured()) {
    res.status(503).json({ error: 'TiDB Cloud database is not configured on this server.' });
    return null;
  }

  const authHeader = req.headers?.authorization || '';
  const apiKeyHeader = req.headers?.['x-api-key'] || '';
  const rawToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : String(apiKeyHeader || '').trim();

  if (!rawToken) {
    res.status(401).json({
      error: 'Integration API token required. Provide Authorization: Bearer <token> or X-API-Key header.'
    });
    return null;
  }

  const db = await ensureInitialized();

  // Optional environment-configured token
  const envToken = process.env.INTEGRATION_API_TOKEN || '';
  if (envToken) {
    const a = Buffer.from(rawToken);
    const b = Buffer.from(envToken);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      const envScopes = (process.env.INTEGRATION_API_SCOPES || ALL_SCOPES.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
      if (requiredScope && !envScopes.includes(requiredScope)) {
        res.status(403).json({ error: `Integration token does not have permitted scope: ${requiredScope}` });
        return null;
      }
      return { db, client: { id: 'ENV-CLIENT', clientName: 'Authorized Environment Integration', scopes: envScopes } };
    }
  }

  const tokenHash = hashToken(rawToken);
  const [rows] = await db.query('SELECT * FROM integration_clients WHERE token_hash = ? LIMIT 1', [tokenHash]);
  if (!rows.length) {
    res.status(401).json({ error: 'Invalid integration API token.' });
    return null;
  }
  const clientRow = rows[0];
  if (clientRow.status !== 'Approved') {
    res.status(403).json({
      error: `Integration access is currently "${clientRow.status}". Contact the MeatHub System Administrator for approval.`
    });
    return null;
  }

  const scopes = JSON.parse(clientRow.allowed_scopes_json || '[]');
  if (requiredScope && !scopes.includes(requiredScope)) {
    res.status(403).json({
      error: `Permitted data access check failed: scope "${requiredScope}" is not approved for "${clientRow.client_name}".`
    });
    return null;
  }

  const nowIso = new Date().toISOString();
  await db.query('UPDATE integration_clients SET last_used_at = ? WHERE id = ?', [nowIso, clientRow.id]);

  return {
    db,
    client: {
      id: clientRow.id,
      clientName: clientRow.client_name,
      scopes,
      approvedBy: clientRow.approved_by,
      approvedAt: clientRow.approved_at
    }
  };
}

router.get('/health', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, null);
  if (!ctx) return;
  await ctx.db.query('SELECT 1');
  return res.status(200).json({
    ok: true,
    readOnly: true,
    dbConnected: true,
    client: ctx.client,
    serverTime: new Date().toISOString()
  });
});

router.get('/products', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, 'products');
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const sinceSql = parseIsoSince(req.query.updatedSince || req.query.since);
  const where = [];
  const params = [];

  if (req.query.category) { where.push('category = ?'); params.push(String(req.query.category)); }
  if (req.query.status) { where.push('status = ?'); params.push(String(req.query.status)); }
  if (req.query.search) {
    where.push('(LOWER(name) LIKE ? OR LOWER(id) LIKE ?)');
    const q = `%${String(req.query.search).toLowerCase()}%`;
    params.push(q, q);
  }
  if (sinceSql) { where.push('synced_updated_at >= ?'); params.push(sinceSql); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM products ${whereSql}`, params);
  const [rows] = await db.query(
    `SELECT * FROM products ${whereSql} ORDER BY synced_updated_at DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const deletions = await getDeletionsIfRequested(db, 'products', req.query);

  return res.status(200).json({
    data: rows.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      unit: p.unit,
      price: Number(p.price),
      stock: Number(p.stock),
      reorderLevel: Number(p.reorder_level),
      status: computeStockStatus(p.stock, p.reorder_level),
      batchNumber: p.batch_number || '',
      expirationDate: p.expiration_date || '',
      image: p.image,
      description: p.description,
      createdAt: toIso(p.created_at),
      updatedAt: toIso(p.synced_updated_at) || p.updated_at
    })),
    ...(deletions !== undefined ? { deletions } : {}),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + rows.length < total },
    sync: { serverTime: new Date().toISOString(), updatedSince: req.query.updatedSince || req.query.since || null }
  });
});

router.get('/categories', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, 'categories');
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const sinceSql = parseIsoSince(req.query.updatedSince || req.query.since);
  const where = [];
  const params = [];

  if (req.query.status) { where.push('c.status = ?'); params.push(String(req.query.status)); }
  if (req.query.search) {
    where.push('(LOWER(c.name) LIKE ? OR LOWER(c.id) LIKE ?)');
    const q = `%${String(req.query.search).toLowerCase()}%`;
    params.push(q, q);
  }
  if (sinceSql) { where.push('c.updated_at >= ?'); params.push(sinceSql); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM categories c ${whereSql}`, params);
  const [rows] = await db.query(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category = c.name) AS product_count
     FROM categories c ${whereSql} ORDER BY c.id ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const deletions = await getDeletionsIfRequested(db, 'categories', req.query);

  return res.status(200).json({
    data: rows.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      status: c.status,
      productCount: Number(c.product_count || 0),
      createdAt: toIso(c.created_at),
      updatedAt: toIso(c.updated_at)
    })),
    ...(deletions !== undefined ? { deletions } : {}),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + rows.length < total },
    sync: { serverTime: new Date().toISOString(), updatedSince: req.query.updatedSince || req.query.since || null }
  });
});

router.get('/inventory', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, 'inventory');
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const sinceSql = parseIsoSince(req.query.updatedSince || req.query.since);
  const where = [];
  const params = [];

  if (req.query.category) { where.push('category = ?'); params.push(String(req.query.category)); }
  if (req.query.status) { where.push('status = ?'); params.push(String(req.query.status)); }
  if (req.query.search) {
    where.push('(LOWER(name) LIKE ? OR LOWER(id) LIKE ? OR LOWER(batch_number) LIKE ?)');
    const q = `%${String(req.query.search).toLowerCase()}%`;
    params.push(q, q, q);
  }
  if (sinceSql) { where.push('synced_updated_at >= ?'); params.push(sinceSql); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM products ${whereSql}`, params);
  const [rows] = await db.query(
    `SELECT * FROM products ${whereSql} ORDER BY synced_updated_at DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [movements] = await db.query('SELECT * FROM stock_movements ORDER BY created_at DESC, id DESC LIMIT 50');
  const deletions = await getDeletionsIfRequested(db, 'products', req.query);

  return res.status(200).json({
    data: rows.map((p) => ({
      id: p.id,
      productName: p.name,
      category: p.category,
      quantityOnHand: Number(p.stock),
      unit: p.unit,
      reorderLevel: Number(p.reorder_level),
      stockStatus: computeStockStatus(p.stock, p.reorder_level),
      batchNumber: p.batch_number || '',
      expirationDate: p.expiration_date || '',
      createdAt: toIso(p.created_at),
      updatedAt: toIso(p.synced_updated_at) || p.updated_at
    })),
    recentStockMovements: movements.map((m) => ({
      id: m.id,
      productId: m.product_id,
      productName: m.product_name,
      movementType: m.movement_type,
      qty: Number(m.qty),
      previousStock: Number(m.previous_stock),
      newStock: Number(m.new_stock),
      note: m.note,
      actorName: m.actor_name,
      createdAt: m.created_at
    })),
    ...(deletions !== undefined ? { deletions } : {}),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + rows.length < total },
    sync: { serverTime: new Date().toISOString(), updatedSince: req.query.updatedSince || req.query.since || null }
  });
});

router.get('/customers', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, 'customers');
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const sinceSql = parseIsoSince(req.query.updatedSince || req.query.since);
  const where = [];
  const params = [];

  if (req.query.status) { where.push('status = ?'); params.push(String(req.query.status)); }
  if (req.query.search) {
    where.push('(LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(id) LIKE ?)');
    const q = `%${String(req.query.search).toLowerCase()}%`;
    params.push(q, q, q);
  }
  if (sinceSql) { where.push('updated_at >= ?'); params.push(sinceSql); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM customers ${whereSql}`, params);
  const [rows] = await db.query(
    `SELECT id, full_name, username, email, contact, address, status, created_at, updated_at
     FROM customers ${whereSql} ORDER BY updated_at DESC, id ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return res.status(200).json({
    data: rows.map((c) => ({
      id: c.id,
      fullName: c.full_name,
      username: c.username,
      email: c.email,
      contact: c.contact,
      address: c.address,
      status: c.status,
      createdAt: toIso(c.created_at),
      updatedAt: toIso(c.updated_at)
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + rows.length < total },
    sync: { serverTime: new Date().toISOString(), updatedSince: req.query.updatedSince || req.query.since || null }
  });
});

router.get('/staff', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, 'staff');
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const where = [];
  const params = [];

  if (req.query.role) { where.push('role = ?'); params.push(String(req.query.role)); }
  if (req.query.status) { where.push('status = ?'); params.push(String(req.query.status)); }
  if (req.query.search) {
    where.push('(LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(id) LIKE ?)');
    const q = `%${String(req.query.search).toLowerCase()}%`;
    params.push(q, q, q);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM staff_accounts ${whereSql}`, params);
  const [rows] = await db.query(
    `SELECT id, full_name, username, email, contact, role, status, created_at
     FROM staff_accounts ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return res.status(200).json({
    data: rows.map((s) => ({
      id: s.id,
      fullName: s.full_name,
      username: s.username,
      email: s.email,
      contact: s.contact,
      role: s.role,
      status: s.status,
      createdAt: toIso(s.created_at)
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + rows.length < total },
    sync: { serverTime: new Date().toISOString() }
  });
});

router.get('/orders', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, 'orders');
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const sinceSql = parseIsoSince(req.query.updatedSince || req.query.since);
  const where = [];
  const params = [];

  if (req.query.orderStatus) { where.push('order_status = ?'); params.push(String(req.query.orderStatus)); }
  if (req.query.paymentStatus) { where.push('payment_status = ?'); params.push(String(req.query.paymentStatus)); }
  if (req.query.customerId) { where.push('customer_id = ?'); params.push(String(req.query.customerId)); }
  if (req.query.dateFrom) { where.push('order_date >= ?'); params.push(String(req.query.dateFrom)); }
  if (req.query.dateTo) { where.push('order_date <= ?'); params.push(String(req.query.dateTo)); }
  if (req.query.search) {
    where.push('(LOWER(id) LIKE ? OR LOWER(customer_name) LIKE ?)');
    const q = `%${String(req.query.search).toLowerCase()}%`;
    params.push(q, q);
  }
  if (sinceSql) { where.push('updated_at >= ?'); params.push(sinceSql); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM orders ${whereSql}`, params);
  const [ordRows] = await db.query(
    `SELECT * FROM orders ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const enriched = await attachOrderItems(db, ordRows);
  const timestampsById = Object.fromEntries(ordRows.map((o) => [o.id, { createdAt: toIso(o.created_at), updatedAt: toIso(o.updated_at) }]));

  return res.status(200).json({
    data: enriched.map((o) => ({
      ...o,
      createdAt: timestampsById[o.id]?.createdAt || null,
      updatedAt: timestampsById[o.id]?.updatedAt || null
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + ordRows.length < total },
    sync: { serverTime: new Date().toISOString(), updatedSince: req.query.updatedSince || req.query.since || null }
  });
});

async function handleTransactionsOrPayments(req, res, scope, isPaymentsView) {
  const ctx = await authenticateIntegration(req, res, scope);
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const sinceSql = parseIsoSince(req.query.updatedSince || req.query.since);
  const where = [];
  const params = [];

  if (req.query.paymentMethod) { where.push('payment_method = ?'); params.push(String(req.query.paymentMethod)); }
  if (req.query.paymentStatus) { where.push('payment_status = ?'); params.push(String(req.query.paymentStatus)); }
  if (req.query.dateFrom) { where.push('tx_date >= ?'); params.push(String(req.query.dateFrom)); }
  if (req.query.dateTo) { where.push('tx_date <= ?'); params.push(String(req.query.dateTo)); }
  if (req.query.search) {
    where.push('(LOWER(id) LIKE ? OR LOWER(order_id) LIKE ? OR LOWER(customer_name) LIKE ?)');
    const q = `%${String(req.query.search).toLowerCase()}%`;
    params.push(q, q, q);
  }
  if (sinceSql) { where.push('updated_at >= ?'); params.push(sinceSql); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM transactions ${whereSql}`, params);
  const [rows] = await db.query(
    `SELECT * FROM transactions ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return res.status(200).json({
    data: rows.map((t) =>
      isPaymentsView
        ? {
            paymentRecordId: t.id,
            orderId: t.order_id,
            customerName: t.customer_name,
            paymentDate: t.tx_date,
            paymentMethod: t.payment_method,
            transactionReference: t.transaction_reference || '',
            amount: Number(t.total_amount),
            paymentStatus: t.payment_status,
            createdAt: toIso(t.created_at),
            updatedAt: toIso(t.updated_at)
          }
        : {
            id: t.id,
            orderId: t.order_id,
            customerName: t.customer_name,
            txDate: t.tx_date,
            paymentMethod: t.payment_method,
            transactionReference: t.transaction_reference || '',
            subtotal: Number(t.subtotal),
            totalAmount: Number(t.total_amount),
            paymentStatus: t.payment_status,
            createdAt: toIso(t.created_at),
            updatedAt: toIso(t.updated_at)
          }
    ),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + rows.length < total },
    sync: { serverTime: new Date().toISOString(), updatedSince: req.query.updatedSince || req.query.since || null }
  });
}

router.get('/transactions', (req, res) => handleTransactionsOrPayments(req, res, 'transactions', false));
router.get('/payments', (req, res) => handleTransactionsOrPayments(req, res, 'payments', true));

router.get('/deletions', async (req, res) => {
  const ctx = await authenticateIntegration(req, res, null);
  if (!ctx) return;
  const { db } = ctx;
  const { page, limit, offset } = parsePagination(req.query);
  const sinceSql = parseIsoSince(req.query.since || req.query.updatedSince);
  const where = [];
  const params = [];

  if (req.query.entityType) { where.push('entity_type = ?'); params.push(String(req.query.entityType)); }
  if (sinceSql) { where.push('deleted_at >= ?'); params.push(sinceSql); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM sync_deletions ${whereSql}`, params);
  const [rows] = await db.query(
    `SELECT id, entity_type, record_id, deleted_at FROM sync_deletions ${whereSql} ORDER BY deleted_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return res.status(200).json({
    data: rows.map((r) => ({
      deletionId: r.id,
      entityType: r.entity_type,
      recordId: r.record_id,
      deletedAt: toIso(r.deleted_at)
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: offset + rows.length < total },
    sync: { serverTime: new Date().toISOString(), since: req.query.since || req.query.updatedSince || null }
  });
});

module.exports = router;
