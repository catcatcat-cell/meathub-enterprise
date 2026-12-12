-- MeatHub Enterprise - TiDB Cloud / MySQL 8+ Compatible Schema

CREATE TABLE IF NOT EXISTS settings (
  id INT PRIMARY KEY DEFAULT 1,
  business_name VARCHAR(120) NOT NULL DEFAULT 'MeatHub Enterprise',
  description TEXT NOT NULL,
  contact_number VARCHAR(50) NOT NULL,
  email VARCHAR(120) NOT NULL,
  address VARCHAR(500) NOT NULL,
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
);

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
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
);

CREATE TABLE IF NOT EXISTS staff_accounts (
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
);

CREATE TABLE IF NOT EXISTS customers (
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
);

CREATE TABLE IF NOT EXISTS orders (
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
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(40) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  product_name VARCHAR(140) NOT NULL,
  qty DECIMAL(10,2) NOT NULL,
  unit VARCHAR(24) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  line_total DECIMAL(10,2) NOT NULL,
  INDEX idx_order_items_order_id (order_id)
);

CREATE TABLE IF NOT EXISTS transactions (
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
);

CREATE TABLE IF NOT EXISTS stock_movements (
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
);

CREATE TABLE IF NOT EXISTS login_logs (
  id VARCHAR(40) PRIMARY KEY,
  user_id VARCHAR(32) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL,
  role VARCHAR(32) NOT NULL,
  action_type VARCHAR(32) NOT NULL DEFAULT 'Login',
  logged_in_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS integration_clients (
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
);

CREATE TABLE IF NOT EXISTS sync_deletions (
  id VARCHAR(48) PRIMARY KEY,
  entity_type VARCHAR(40) NOT NULL,
  record_id VARCHAR(48) NOT NULL,
  deleted_by VARCHAR(120) NOT NULL DEFAULT 'System',
  deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sync_del_entity_time (entity_type, deleted_at)
);

CREATE OR REPLACE VIEW users AS
SELECT id, full_name, username, email, role, status, 'staff_accounts' AS account_table, created_at
FROM staff_accounts
UNION ALL
SELECT id, full_name, username, email, 'Customer' AS role, status, 'customers' AS account_table, created_at
FROM customers;
