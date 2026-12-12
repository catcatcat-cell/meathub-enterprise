const mysql = require('mysql2/promise');
const { hashPassword } = require('./auth');
const {
  DEFAULT_SETTINGS,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_STAFF,
  DEFAULT_CUSTOMERS,
  DEFAULT_ORDERS,
  HISTORICAL_ORDERS_25,
  computeStockStatus
} = require('./catalog');

let pool = null;
let initPromise = null;

function isDbConfigured() {
  return Boolean(process.env.TIDB_HOST && process.env.TIDB_USER && process.env.TIDB_PASSWORD);
}

function getPool() {
  if (!isDbConfigured()) {
    throw new Error('TiDB Cloud environment variables (TIDB_HOST, TIDB_USER, TIDB_PASSWORD) are not configured.');
  }
  if (!pool) {
    const sslEnabled = process.env.TIDB_SSL !== 'false';
    pool = mysql.createPool({
      host: process.env.TIDB_HOST,
      port: Number(process.env.TIDB_PORT || 4000),
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE || 'meathub_enterprise',
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      ssl: sslEnabled ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
      decimalNumbers: true
    });
  }
  return pool;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS settings (
    id INT PRIMARY KEY DEFAULT 1,
    business_name VARCHAR(120) NOT NULL DEFAULT 'MeatHub Enterprise',
    description TEXT NOT NULL,
    contact_number VARCHAR(50) NOT NULL,
    email VARCHAR(120) NOT NULL,
    address VARCHAR(255) NOT NULL,
    admin_name VARCHAR(120) NOT NULL,
    admin_email VARCHAR(120) NOT NULL,
    default_reorder_level INT NOT NULL DEFAULT 5,
    low_stock_notifications TINYINT(1) NOT NULL DEFAULT 1,
    expiration_alerts TINYINT(1) NOT NULL DEFAULT 1,
    delivery_fee DECIMAL(10,2) NOT NULL DEFAULT 50.00,
    deduct_stock_on VARCHAR(32) NOT NULL DEFAULT 'Confirmed',
    payment_methods_json TEXT NOT NULL,
    delivery_options_json TEXT NOT NULL,
    order_statuses_json TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(140) NOT NULL,
    category VARCHAR(80) NOT NULL,
    unit VARCHAR(24) NOT NULL DEFAULT 'kg',
    price DECIMAL(10,2) NOT NULL,
    stock DECIMAL(10,2) NOT NULL DEFAULT 0,
    reorder_level DECIMAL(10,2) NOT NULL DEFAULT 5,
    image VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    batch_number VARCHAR(64) DEFAULT '',
    expiration_date VARCHAR(32) DEFAULT '',
    status VARCHAR(32) NOT NULL DEFAULT 'In Stock',
    updated_at VARCHAR(32) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    synced_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS staff_accounts (
    id VARCHAR(32) PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    contact VARCHAR(50) NOT NULL DEFAULT '',
    role VARCHAR(32) NOT NULL DEFAULT 'Staff',
    status VARCHAR(32) NOT NULL DEFAULT 'Active',
    is_protected TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(32) PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    contact VARCHAR(50) NOT NULL DEFAULT '',
    address VARCHAR(500) NOT NULL DEFAULT '',
    region_code VARCHAR(32) NOT NULL DEFAULT '',
    region_name VARCHAR(120) NOT NULL DEFAULT '',
    province_code VARCHAR(32) NOT NULL DEFAULT '',
    province_name VARCHAR(120) NOT NULL DEFAULT '',
    city_code VARCHAR(32) NOT NULL DEFAULT '',
    city_name VARCHAR(120) NOT NULL DEFAULT '',
    barangay_code VARCHAR(32) NOT NULL DEFAULT '',
    barangay_name VARCHAR(120) NOT NULL DEFAULT '',
    street_address VARCHAR(255) NOT NULL DEFAULT '',
    status VARCHAR(32) NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(40) PRIMARY KEY,
    client_request_id VARCHAR(80) UNIQUE,
    customer_id VARCHAR(32) NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    order_date VARCHAR(32) NOT NULL,
    fulfillment VARCHAR(32) NOT NULL DEFAULT 'Delivery',
    address VARCHAR(500) NOT NULL,
    payment_method VARCHAR(48) NOT NULL,
    payment_status VARCHAR(32) NOT NULL DEFAULT 'Unpaid',
    order_status VARCHAR(32) NOT NULL DEFAULT 'Pending',
    delivery_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stock_deducted TINYINT(1) NOT NULL DEFAULT 0,
    timeline_json TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL,
    product_id VARCHAR(32) NOT NULL,
    product_name VARCHAR(140) NOT NULL,
    qty DECIMAL(10,2) NOT NULL,
    unit VARCHAR(24) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    line_total DECIMAL(10,2) NOT NULL,
    INDEX idx_order_items_order_id (order_id)
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id VARCHAR(40) PRIMARY KEY,
    order_id VARCHAR(40) NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    tx_date VARCHAR(32) NOT NULL,
    payment_method VARCHAR(48) NOT NULL,
    transaction_reference VARCHAR(120) NOT NULL DEFAULT '',
    subtotal DECIMAL(10,2) NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    payment_status VARCHAR(32) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS stock_movements (
    id VARCHAR(40) PRIMARY KEY,
    product_id VARCHAR(32) NOT NULL,
    product_name VARCHAR(140) NOT NULL,
    movement_type VARCHAR(32) NOT NULL,
    qty DECIMAL(10,2) NOT NULL,
    previous_stock DECIMAL(10,2) NOT NULL,
    new_stock DECIMAL(10,2) NOT NULL,
    note VARCHAR(255) NOT NULL DEFAULT '',
    actor_name VARCHAR(120) NOT NULL DEFAULT 'System',
    created_at VARCHAR(32) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS login_logs (
    id VARCHAR(40) PRIMARY KEY,
    user_id VARCHAR(32) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    role VARCHAR(32) NOT NULL,
    action_type VARCHAR(32) NOT NULL DEFAULT 'Login',
    logged_in_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS integration_clients (
    id VARCHAR(40) PRIMARY KEY,
    client_name VARCHAR(120) NOT NULL,
    contact_email VARCHAR(120) NOT NULL DEFAULT '',
    token_prefix VARCHAR(24) NOT NULL DEFAULT '',
    token_hash VARCHAR(128) NOT NULL,
    allowed_scopes_json TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Pending Approval',
    notes VARCHAR(255) NOT NULL DEFAULT '',
    approved_by VARCHAR(120) DEFAULT '',
    approved_at VARCHAR(40) DEFAULT '',
    last_used_at VARCHAR(40) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS sync_deletions (
    id VARCHAR(48) PRIMARY KEY,
    entity_type VARCHAR(40) NOT NULL,
    record_id VARCHAR(48) NOT NULL,
    deleted_by VARCHAR(120) NOT NULL DEFAULT 'System',
    deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sync_del_entity_time (entity_type, deleted_at)
  )`,
  `CREATE OR REPLACE VIEW users AS
   SELECT id, full_name, username, email, role, status, 'staff_accounts' AS account_table, created_at FROM staff_accounts
   UNION ALL
   SELECT id, full_name, username, email, 'Customer' AS role, status, 'customers' AS account_table, created_at FROM customers`
];

async function seedIfNeeded(db) {
  // 1. Settings
  const [settingsRows] = await db.query('SELECT id FROM settings WHERE id = 1');
  if (settingsRows.length === 0) {
    await db.query(
      `INSERT INTO settings (id, business_name, description, contact_number, email, address, admin_name, admin_email,
       default_reorder_level, low_stock_notifications, expiration_alerts, delivery_fee, deduct_stock_on,
       payment_methods_json, delivery_options_json, order_statuses_json)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        DEFAULT_SETTINGS.businessName,
        DEFAULT_SETTINGS.description,
        DEFAULT_SETTINGS.contactNumber,
        DEFAULT_SETTINGS.email,
        DEFAULT_SETTINGS.address,
        DEFAULT_SETTINGS.adminName,
        DEFAULT_SETTINGS.adminEmail,
        DEFAULT_SETTINGS.defaultReorderLevel,
        DEFAULT_SETTINGS.lowStockNotifications ? 1 : 0,
        DEFAULT_SETTINGS.expirationAlerts ? 1 : 0,
        DEFAULT_SETTINGS.deliveryFee,
        DEFAULT_SETTINGS.deductStockOn,
        JSON.stringify(DEFAULT_SETTINGS.paymentMethods),
        JSON.stringify(DEFAULT_SETTINGS.deliveryOptions),
        JSON.stringify(DEFAULT_SETTINGS.orderStatuses)
      ]
    );
  }

  // 2. Categories
  const [catCount] = await db.query('SELECT COUNT(*) AS cnt FROM categories');
  if (catCount[0].cnt === 0) {
    for (const c of DEFAULT_CATEGORIES) {
      await db.query('INSERT IGNORE INTO categories (id, name, description, status) VALUES (?, ?, ?, ?)', [
        c.id, c.name, c.description, c.status
      ]);
    }
  }

  // 3. Products (50 Philippine Meat & Poultry Products)
  const [prodCount] = await db.query('SELECT COUNT(*) AS cnt FROM products');
  if (prodCount[0].cnt === 0) {
    const nowDate = new Date().toISOString().slice(0, 10);
    for (const p of DEFAULT_PRODUCTS) {
      const status = computeStockStatus(p.stock, p.reorderLevel);
      await db.query(
        `INSERT IGNORE INTO products (id, name, category, unit, price, stock, reorder_level, image, description, batch_number, expiration_date, status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.id, p.name, p.category, p.unit, p.price, p.stock, p.reorderLevel, p.image, p.description, p.batchNumber, p.expirationDate, status, nowDate]
      );
    }
  }

  // 4. Staff, Manager & Admin Accounts (INSERT IGNORE so Admin@gmail.com, Manager@gmail.com, Staff@gmail.com are always preserved)
  for (const s of DEFAULT_STAFF) {
    const [existing] = await db.query('SELECT id FROM staff_accounts WHERE LOWER(email) = LOWER(?)', [s.email]);
    if (existing.length === 0) {
      await db.query(
        `INSERT IGNORE INTO staff_accounts (id, full_name, username, email, password_hash, contact, role, status, is_protected)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [s.id, s.fullName, s.username, s.email, hashPassword(s.plainPassword), s.contact, s.role, s.status, s.isProtected ? 1 : 0]
      );
    }
  }

  // 5. Sample Customers
  const [custCount] = await db.query('SELECT COUNT(*) AS cnt FROM customers');
  if (custCount[0].cnt === 0) {
    for (const c of DEFAULT_CUSTOMERS) {
      await db.query(
        `INSERT IGNORE INTO customers (id, full_name, username, email, password_hash, contact, address, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.fullName, c.username, c.email, hashPassword(c.plainPassword), c.contact, c.address, c.status]
      );
    }
  }

  // 6. Sample Orders & Transactions
  const [ordCount] = await db.query('SELECT COUNT(*) AS cnt FROM orders');
  if (ordCount[0].cnt === 0) {
    let txSeq = 1001;
    for (const o of DEFAULT_ORDERS) {
      const subtotal = o.items.reduce((sum, it) => sum + Number(it.qty) * Number(it.unitPrice), 0);
      const total = subtotal + Number(o.deliveryFee || 0);
      await db.query(
        `INSERT IGNORE INTO orders (id, client_request_id, customer_id, customer_name, order_date, fulfillment, address, payment_method, payment_status, order_status, delivery_fee, subtotal, total_amount, stock_deducted, timeline_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          o.id, `seed-${o.id}`, o.customerId, o.customerName, o.date, o.fulfillment, o.address,
          o.paymentMethod, o.paymentStatus, o.orderStatus, o.deliveryFee, subtotal, total,
          o.stockDeducted ? 1 : 0, JSON.stringify(o.timeline || [])
        ]
      );
      for (const it of o.items) {
        await db.query(
          `INSERT INTO order_items (order_id, product_id, product_name, qty, unit, unit_price, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [o.id, it.productId, it.name, it.qty, it.unit, it.unitPrice, Number(it.qty) * Number(it.unitPrice)]
        );
      }
      await db.query(
        `INSERT IGNORE INTO transactions (id, order_id, customer_name, tx_date, payment_method, subtotal, total_amount, payment_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [`TXN-2026-${txSeq++}`, o.id, o.customerName, o.date, o.paymentMethod, subtotal, total, o.paymentStatus]
      );
    }
  }

  // 7. 25 Historical Orders & Transactions (idempotent seed for analytics & BI history)
  const [histCheck] = await db.query("SELECT id FROM orders WHERE id = 'ORD-HIST-001' LIMIT 1");
  if (histCheck.length === 0) {
    let histIdx = 1;
    for (const o of HISTORICAL_ORDERS_25) {
      const subtotal = Number(o.items.reduce((sum, it) => sum + Number(it.qty) * Number(it.unitPrice), 0).toFixed(2));
      const total = Number((subtotal + Number(o.deliveryFee || 0)).toFixed(2));
      const timeline = o.orderStatus === 'Cancelled'
        ? [{ status: 'Pending', at: `${o.date} 09:00` }, { status: 'Cancelled', at: `${o.date} 09:30` }]
        : [{ status: 'Pending', at: `${o.date} 09:00` }, { status: 'Confirmed', at: `${o.date} 09:15` }, { status: 'Completed', at: `${o.date} 13:00` }];

      await db.query(
        `INSERT IGNORE INTO orders (id, client_request_id, customer_id, customer_name, order_date, fulfillment, address, payment_method, payment_status, order_status, delivery_fee, subtotal, total_amount, stock_deducted, timeline_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          o.id, `hist-${o.id}`, o.customerId, o.customerName, o.date, o.fulfillment, o.address,
          o.paymentMethod, o.paymentStatus, o.orderStatus, o.deliveryFee, subtotal, total,
          o.stockDeducted ? 1 : 0, JSON.stringify(timeline)
        ]
      );
      const [itemExists] = await db.query('SELECT id FROM order_items WHERE order_id = ? LIMIT 1', [o.id]);
      if (itemExists.length === 0) {
        for (const it of o.items) {
          await db.query(
            `INSERT INTO order_items (order_id, product_id, product_name, qty, unit, unit_price, line_total)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [o.id, it.productId, it.name, it.qty, it.unit, it.unitPrice, Number((Number(it.qty) * Number(it.unitPrice)).toFixed(2))]
          );
        }
      }
      const txId = `TXN-HIST-${String(histIdx++).padStart(3, '0')}`;
      await db.query(
        `INSERT IGNORE INTO transactions (id, order_id, customer_name, tx_date, payment_method, transaction_reference, subtotal, total_amount, payment_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [txId, o.id, o.customerName, o.date, o.paymentMethod, o.transactionReference || '', subtotal, total, o.paymentStatus]
      );
    }
  }
}

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      if (!isDbConfigured()) {
        throw new Error('TiDB Cloud environment variables (TIDB_HOST, TIDB_USER, TIDB_PASSWORD) are not configured.');
      }
      const dbName = String(process.env.TIDB_DATABASE || 'meathub_enterprise').trim();
      if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        throw new Error('Invalid TIDB_DATABASE name. Use letters, numbers, and underscores only.');
      }
      const sslEnabled = process.env.TIDB_SSL !== 'false';
      const bootstrapConn = await mysql.createConnection({
        host: process.env.TIDB_HOST,
        port: Number(process.env.TIDB_PORT || 4000),
        user: process.env.TIDB_USER,
        password: process.env.TIDB_PASSWORD,
        ssl: sslEnabled ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined
      });
      try {
        await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
      } finally {
        await bootstrapConn.end();
      }
      const db = getPool();
      for (const stmt of SCHEMA_STATEMENTS) {
        await db.query(stmt);
      }
      const [refCol] = await db.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'transactions' AND COLUMN_NAME = 'transaction_reference'`,
        [dbName]
      );
      if (refCol.length === 0) {
        await db.query(`ALTER TABLE transactions ADD COLUMN transaction_reference VARCHAR(120) NOT NULL DEFAULT ''`);
      }
      const migrations = [
        ['categories', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'],
        ['products', 'created_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP'],
        ['products', 'synced_updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'],
        ['customers', 'region_code', "VARCHAR(32) NOT NULL DEFAULT ''"],
        ['customers', 'region_name', "VARCHAR(120) NOT NULL DEFAULT ''"],
        ['customers', 'province_code', "VARCHAR(32) NOT NULL DEFAULT ''"],
        ['customers', 'province_name', "VARCHAR(120) NOT NULL DEFAULT ''"],
        ['customers', 'city_code', "VARCHAR(32) NOT NULL DEFAULT ''"],
        ['customers', 'city_name', "VARCHAR(120) NOT NULL DEFAULT ''"],
        ['customers', 'barangay_code', "VARCHAR(32) NOT NULL DEFAULT ''"],
        ['customers', 'barangay_name', "VARCHAR(120) NOT NULL DEFAULT ''"],
        ['customers', 'street_address', "VARCHAR(255) NOT NULL DEFAULT ''"],
        ['customers', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'],
        ['orders', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'],
        ['transactions', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP']
      ];
      for (const [tbl, col, ddl] of migrations) {
        const [colRows] = await db.query(
          `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
          [dbName, tbl, col]
        );
        if (colRows.length === 0) {
          await db.query(`ALTER TABLE \`${tbl}\` ADD COLUMN \`${col}\` ${ddl}`);
        }
      }
      for (const tbl of ['customers', 'orders']) {
        const [addrLen] = await db.query(
          `SELECT CHARACTER_MAXIMUM_LENGTH AS maxLen FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = 'address'`,
          [dbName, tbl]
        );
        if (addrLen.length && Number(addrLen[0].maxLen || 0) < 500) {
          await db.query(`ALTER TABLE \`${tbl}\` MODIFY COLUMN address VARCHAR(500) NOT NULL DEFAULT ''`);
        }
      }
      await db.query(`UPDATE products SET image = REPLACE(image, '.png', '.jpg') WHERE image LIKE 'images/products/%.png'`);
      await seedIfNeeded(db);
      return db;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

function mapSettingsRow(row) {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    businessName: row.business_name,
    description: row.description,
    contactNumber: row.contact_number,
    email: row.email,
    address: row.address,
    adminName: row.admin_name,
    adminEmail: row.admin_email,
    defaultReorderLevel: Number(row.default_reorder_level),
    lowStockNotifications: Boolean(row.low_stock_notifications),
    expirationAlerts: Boolean(row.expiration_alerts),
    deliveryFee: Number(row.delivery_fee),
    deductStockOn: row.deduct_stock_on || 'Confirmed',
    paymentMethods: JSON.parse(row.payment_methods_json || '[]'),
    deliveryOptions: JSON.parse(row.delivery_options_json || '[]'),
    orderStatuses: JSON.parse(row.order_statuses_json || '[]')
  };
}

function mapProductRow(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    unit: row.unit,
    price: Number(row.price),
    stock: Number(row.stock),
    reorderLevel: Number(row.reorder_level),
    image: row.image,
    description: row.description,
    batchNumber: row.batch_number || '',
    expirationDate: row.expiration_date || '',
    status: computeStockStatus(row.stock, row.reorder_level),
    updatedAt: row.updated_at
  };
}

async function getBootstrapData(user) {
  const db = await ensureInitialized();
  const [settingsRows] = await db.query('SELECT * FROM settings WHERE id = 1');
  const [catRows] = await db.query('SELECT id, name, description, status FROM categories ORDER BY id');
  const [prodRows] = await db.query('SELECT * FROM products ORDER BY id');

  const settings = mapSettingsRow(settingsRows[0]);
  const categories = catRows;
  const products = prodRows.map(mapProductRow);

  if (user.role === 'Customer') {
    const [custRows] = await db.query(
      `SELECT id, full_name, username, email, contact, address, region_code, region_name, province_code, province_name,
              city_code, city_name, barangay_code, barangay_name, street_address, status
       FROM customers WHERE id = ?`,
      [user.id]
    );
    const [ordRows] = await db.query('SELECT * FROM orders WHERE customer_id = ? ORDER BY order_date DESC, id DESC', [user.id]);
    const orders = await attachOrderItems(db, ordRows);
    return {
      settings,
      categories,
      products,
      customers: custRows.map(mapCustomerRow),
      staff: [],
      orders,
      transactions: [],
      stockMovements: []
    };
  }

  const [custRows] = await db.query(
    `SELECT id, full_name, username, email, contact, address, region_code, region_name, province_code, province_name,
            city_code, city_name, barangay_code, barangay_name, street_address, status
     FROM customers ORDER BY id`
  );
  const [staffRows] =
    user.role === 'Admin' || user.role === 'Manager' || user.role === 'Staff'
      ? await db.query('SELECT id, full_name, username, email, contact, role, status, is_protected FROM staff_accounts ORDER BY id')
      : [[]];
  const [ordRows] = await db.query('SELECT * FROM orders ORDER BY order_date DESC, id DESC');
  const [txRows] = await db.query('SELECT * FROM transactions ORDER BY tx_date DESC, id DESC');
  const [movRows] = await db.query('SELECT * FROM stock_movements ORDER BY created_at DESC, id DESC LIMIT 200');

  return {
    settings,
    categories,
    products,
    customers: custRows.map(mapCustomerRow),
    staff: staffRows.map(mapStaffRow),
    orders: await attachOrderItems(db, ordRows),
    transactions: txRows.map((t) => ({
      id: t.id,
      orderId: t.order_id,
      customerName: t.customer_name,
      date: t.tx_date,
      paymentMethod: t.payment_method,
      transactionReference: t.transaction_reference || '',
      subtotal: Number(t.subtotal),
      totalAmount: Number(t.total_amount),
      paymentStatus: t.payment_status
    })),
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
  };
}

function mapCustomerRow(c) {
  return {
    id: c.id,
    fullName: c.full_name,
    username: c.username,
    email: c.email,
    contact: c.contact,
    address: c.address,
    regionCode: c.region_code || '',
    regionName: c.region_name || '',
    provinceCode: c.province_code || '',
    provinceName: c.province_name || '',
    cityCode: c.city_code || '',
    cityName: c.city_name || '',
    barangayCode: c.barangay_code || '',
    barangayName: c.barangay_name || '',
    streetAddress: c.street_address || '',
    status: c.status
  };
}

function mapStaffRow(s) {
  return {
    id: s.id,
    fullName: s.full_name,
    username: s.username,
    email: s.email,
    contact: s.contact,
    role: s.role,
    status: s.status,
    isProtected: Boolean(s.is_protected)
  };
}

async function attachOrderItems(db, ordRows) {
  if (!ordRows.length) return [];
  const ids = ordRows.map((o) => o.id);
  const [itemRows] = await db.query('SELECT * FROM order_items WHERE order_id IN (?)', [ids]);
  const byOrder = {};
  for (const it of itemRows) {
    if (!byOrder[it.order_id]) byOrder[it.order_id] = [];
    byOrder[it.order_id].push({
      productId: it.product_id,
      name: it.product_name,
      qty: Number(it.qty),
      unit: it.unit,
      unitPrice: Number(it.unit_price)
    });
  }
  return ordRows.map((o) => ({
    id: o.id,
    customerId: o.customer_id,
    customerName: o.customer_name,
    date: o.order_date,
    fulfillment: o.fulfillment,
    address: o.address,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    orderStatus: o.order_status,
    deliveryFee: Number(o.delivery_fee),
    subtotal: Number(o.subtotal),
    totalAmount: Number(o.total_amount),
    stockDeducted: Boolean(o.stock_deducted),
    timeline: JSON.parse(o.timeline_json || '[]'),
    items: byOrder[o.id] || []
  }));
}

async function recordDeletion(db, entityType, recordId, deletedBy = 'System') {
  const id = `DEL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  await db.query(
    'INSERT INTO sync_deletions (id, entity_type, record_id, deleted_by) VALUES (?, ?, ?, ?)',
    [id, entityType, String(recordId), String(deletedBy)]
  );
}

module.exports = {
  isDbConfigured,
  getPool,
  ensureInitialized,
  getBootstrapData,
  mapSettingsRow,
  mapProductRow,
  mapCustomerRow,
  mapStaffRow,
  attachOrderItems,
  recordDeletion
};
