 -- ============================================================
-- ENHANCED DATABASE SCHEMA FOR ULTRA FINTECH + POS + DISTRIBUTION
-- ============================================================

-- ============================================================
-- 1. AUTHENTICATION & SECURITY ENHANCEMENTS
-- ============================================================

-- Tabel Session Management
CREATE TABLE IF NOT EXISTS sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(500) NOT NULL,
  refresh_token VARCHAR(500),
  device_info VARCHAR(255),
  ip_address VARCHAR(50),
  user_agent TEXT,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_expires (expires_at)
);

-- Tabel Login History
CREATE TABLE IF NOT EXISTS login_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  device_name VARCHAR(100),
  os_type VARCHAR(50),
  browser VARCHAR(100),
  ip_address VARCHAR(50),
  location VARCHAR(100),
  status ENUM('success', 'failed', 'otp_required') DEFAULT 'success',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_date (created_at)
);

-- Tabel 2FA (Two Factor Authentication)
CREATE TABLE IF NOT EXISTS two_factor_auth (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNIQUE,
  secret_key VARCHAR(255),
  is_enabled TINYINT DEFAULT 0,
  backup_codes JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- 2. INVENTORY & SUPPLIER MANAGEMENT
-- ============================================================

-- Tabel Supplier/Vendor Details
CREATE TABLE IF NOT EXISTS suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  agen_id INT,
  nama_supplier VARCHAR(100),
  alamat TEXT,
  no_telp VARCHAR(20),
  email VARCHAR(100),
  bank_name VARCHAR(50),
  account_number VARCHAR(50),
  account_name VARCHAR(100),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (agen_id) REFERENCES agens(id) ON DELETE CASCADE,
  INDEX idx_agen (agen_id)
);

-- Tabel Supplier Products (Pricing & Availability)
CREATE TABLE IF NOT EXISTS supplier_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT,
  product_id INT,
  supplier_sku VARCHAR(50),
  purchase_price INT,
  min_order_qty INT DEFAULT 1,
  lead_time_days INT DEFAULT 1,
  is_available TINYINT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY unique_supplier_product (supplier_id, product_id),
  INDEX idx_product (product_id)
);

-- Tabel Stock Mutations (In/Out Log)
CREATE TABLE IF NOT EXISTS stock_mutations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  product_id INT,
  mutation_type ENUM('in', 'out', 'adjustment', 'return', 'damage') DEFAULT 'out',
  quantity INT,
  reference_id INT,
  reference_type VARCHAR(50),
  notes TEXT,
  user_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_warung (warung_id),
  INDEX idx_product (product_id),
  INDEX idx_date (created_at)
);

-- Tabel Product Batch/Lot
CREATE TABLE IF NOT EXISTS product_batches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT,
  batch_number VARCHAR(50) UNIQUE,
  supplied_by INT,
  quantity_received INT,
  quantity_remaining INT,
  purchase_price INT,
  manufacture_date DATE,
  expiry_date DATE,
  received_at TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (supplied_by) REFERENCES agens(id),
  INDEX idx_product (product_id),
  INDEX idx_expiry (expiry_date)
);

-- ============================================================
-- 3. CASHIER & POS SYSTEM
-- ============================================================

-- Tabel Cashier Sessions
CREATE TABLE IF NOT EXISTS cashier_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  user_id INT,
  opening_balance INT,
  closing_balance INT,
  expected_total INT,
  actual_total INT,
  difference INT,
  is_open TINYINT DEFAULT 1,
  opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  closed_at TIMESTAMP NULL,
  FOREIGN KEY (warung_id) REFERENCES warungs(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_warung (warung_id),
  INDEX idx_date (opened_at)
);

-- Tabel Cart/Transaksi POS
CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  cashier_id INT,
  session_id INT,
  invoice_number VARCHAR(50) UNIQUE,
  subtotal INT,
  discount_amount INT DEFAULT 0,
  tax_amount INT DEFAULT 0,
  total_amount INT,
  payment_method ENUM('cash', 'qris', 'transfer', 'split') DEFAULT 'cash',
  payment_status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
  qris_reference VARCHAR(100),
  notes TEXT,
  status ENUM('draft', 'settled', 'refunded') DEFAULT 'settled',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id),
  FOREIGN KEY (cashier_id) REFERENCES users(id),
  FOREIGN KEY (session_id) REFERENCES cashier_sessions(id),
  INDEX idx_warung (warung_id),
  INDEX idx_status (status),
  INDEX idx_date (created_at)
);

-- Tabel Transaction Line Items
CREATE TABLE IF NOT EXISTS transaction_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT,
  product_id INT,
  quantity INT,
  unit_price INT,
  discount_percent DECIMAL(5,2) DEFAULT 0,
  tax_percent DECIMAL(5,2) DEFAULT 0,
  line_total INT,
  FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  INDEX idx_transaction (transaction_id)
);

-- Tabel Discount
CREATE TABLE IF NOT EXISTS discounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) UNIQUE,
  description VARCHAR(200),
  discount_type ENUM('percentage', 'fixed') DEFAULT 'percentage',
  discount_value INT,
  min_purchase INT,
  max_usage INT,
  usage_count INT DEFAULT 0,
  is_active TINYINT DEFAULT 1,
  valid_from DATE,
  valid_until DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE
);

-- Tabel Cash Drawer/Kas
CREATE TABLE IF NOT EXISTS cash_drawers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  session_id INT,
  amount INT,
  transaction_type ENUM('in', 'out') DEFAULT 'in',
  category VARCHAR(50),
  description TEXT,
  user_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id),
  FOREIGN KEY (session_id) REFERENCES cashier_sessions(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_warung (warung_id),
  INDEX idx_date (created_at)
);

-- ============================================================
-- 4. PRODUCT RETURNS & WARRANTY
-- ============================================================

CREATE TABLE IF NOT EXISTS product_returns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT,
  product_id INT,
  quantity INT,
  reason ENUM('defect', 'expired', 'wrong_item', 'customer_request') DEFAULT 'defect',
  return_status ENUM('pending', 'approved', 'rejected', 'completed') DEFAULT 'pending',
  refund_amount INT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (transaction_id) REFERENCES transactions(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  INDEX idx_status (return_status)
);

-- ============================================================
-- 5. ADVANCED LEDGER & ACCOUNTING
-- ============================================================

-- Tabel Double-Entry Ledger
CREATE TABLE IF NOT EXISTS ledger_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  debit_account VARCHAR(100),
  credit_account VARCHAR(100),
  amount INT,
  description TEXT,
  reference_id INT,
  reference_type VARCHAR(50),
  entry_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_date (entry_date)
);

-- Tabel Tax Settings
CREATE TABLE IF NOT EXISTS tax_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  tax_type VARCHAR(50),
  tax_rate DECIMAL(5,2),
  is_enabled TINYINT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE
);

-- ============================================================
-- 6. ADVANCED REPORTING & ANALYTICS
-- ============================================================

-- Tabel Daily Sales Summary
CREATE TABLE IF NOT EXISTS daily_sales_summary (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  sale_date DATE,
  total_transactions INT,
  total_sales INT,
  total_discount INT,
  total_tax INT,
  total_cash_in INT,
  total_cash_out INT,
  net_cash INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id),
  UNIQUE KEY unique_daily (warung_id, sale_date),
  INDEX idx_date (sale_date)
);

-- ============================================================
-- 7. AUDIT & SECURITY
-- ============================================================

-- Tabel Audit Log (Detailed)
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action VARCHAR(100),
  entity_type VARCHAR(50),
  entity_id INT,
  old_value JSON,
  new_value JSON,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user (user_id),
  INDEX idx_entity (entity_type, entity_id),
  INDEX idx_date (created_at)
);

-- Tabel Fraud Detection Rules
CREATE TABLE IF NOT EXISTS fraud_detection_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  transaction_id INT,
  risk_level ENUM('low', 'medium', 'high', 'critical') DEFAULT 'low',
  reason TEXT,
  is_flagged TINYINT DEFAULT 0,
  is_resolved TINYINT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (transaction_id) REFERENCES transactions(id),
  INDEX idx_risk (risk_level),
  INDEX idx_date (created_at)
);

-- ============================================================
-- 12. STOR TUNAI (CASH DEPOSIT) TRANSACTION MANAGEMENT
-- ============================================================

CREATE TABLE IF NOT EXISTS stor_tunai_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  nominal INT NOT NULL COMMENT 'Nominal yang di-setor',
  fee INT NOT NULL COMMENT 'Biaya layanan (0.5% max Rp 5.000)',
  total INT NOT NULL COMMENT 'Total nominal + fee',
  bank_tujuan VARCHAR(50) NOT NULL COMMENT 'Bank penerima (BCA, BRI, Mandiri, etc)',
  nomor_rekening VARCHAR(50) NOT NULL,
  nama_pemilik VARCHAR(100),
  no_handphone VARCHAR(20),
  reference VARCHAR(100) UNIQUE,
  status ENUM('pending', 'processing', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
  approval_status ENUM('pending_approval', 'approved', 'rejected') DEFAULT 'pending_approval',
  notes TEXT,
  admin_notes TEXT,
  processed_by INT,
  approved_by INT,
  processed_at TIMESTAMP NULL,
  approved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_approval (approval_status),
  INDEX idx_bank (bank_tujuan),
  INDEX idx_reference (reference),
  INDEX idx_date (created_at)
);

-- Tabel Riwayat Perubahan Status Stor Tunai
CREATE TABLE IF NOT EXISTS stor_tunai_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT NOT NULL,
  old_status VARCHAR(50),
  new_status VARCHAR(50),
  changed_by INT,
  reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (transaction_id) REFERENCES stor_tunai_transactions(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_transaction (transaction_id),
  INDEX idx_date (created_at)
);

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX idx_wallet_user ON wallets(user_id);
CREATE INDEX idx_payment_user ON payments(user_id);
CREATE INDEX idx_transfer_user ON transfers(user_id);
CREATE INDEX idx_withdraw_user ON withdraws(user_id);
CREATE INDEX idx_transaction_date ON transactions(created_at);
CREATE INDEX idx_sales_warung_date ON sales(warung_id, created_at);

-- ============================================================
-- VIEW: Dashboard Summary untuk Warung
-- ============================================================

CREATE OR REPLACE VIEW warung_dashboard_summary AS
SELECT 
  w.id as warung_id,
  w.nama_warung,
  COUNT(DISTINCT t.id) as total_transactions_today,
  COALESCE(SUM(CASE WHEN DATE(t.created_at) = CURDATE() THEN t.total_amount ELSE 0 END), 0) as sales_today,
  COALESCE(SUM(CASE WHEN DATE(t.created_at) = CURDATE() THEN t.discount_amount ELSE 0 END), 0) as discount_today,
  wo.saldo_utama as current_balance,
  COUNT(DISTINCT ord.id) as pending_orders
FROM warungs w
LEFT JOIN transactions t ON w.id = t.warung_id
LEFT JOIN wallets wo ON w.user_id = wo.user_id
LEFT JOIN orders ord ON w.id = ord.warung_id AND ord.status = 'pending'
GROUP BY w.id;

-- ============================================================
-- VIEW: Agen Revenue Summary
-- ============================================================

CREATE OR REPLACE VIEW agen_revenue_summary AS
SELECT 
  a.id as agen_id,
  a.nama_agen,
  COUNT(DISTINCT ord.id) as total_orders,
  COALESCE(SUM(ord.total_harga), 0) as total_revenue,
  COALESCE(SUM(CASE WHEN DATE(ord.created_at) = CURDATE() THEN ord.total_harga ELSE 0 END), 0) as revenue_today,
  wo.saldo_utama as wallet_balance,
  COUNT(DISTINCT w.id) as active_warungs
FROM agens a
LEFT JOIN orders ord ON a.id = ord.agen_id
LEFT JOIN wallets wo ON a.user_id = wo.user_id
LEFT JOIN warungs w ON a.id = w.agen_id
GROUP BY a.id;

-- ============================================================
-- STORED PROCEDURES
-- ============================================================

DELIMITER //

-- Procedure untuk menciptakan transaksi dengan ledger otomatis
CREATE PROCEDURE IF NOT EXISTS create_transaction_with_ledger(
  IN p_warung_id INT,
  IN p_user_id INT,
  IN p_total_amount INT,
  IN p_payment_method VARCHAR(50)
)
BEGIN
  DECLARE v_wallet_id INT;
  
  -- Insert transaction
  INSERT INTO transactions (warung_id, cashier_id, total_amount, payment_method, status)
  VALUES (p_warung_id, p_user_id, p_total_amount, p_payment_method, 'settled');
  
  -- Get wallet ID
  SELECT id INTO v_wallet_id FROM wallets WHERE user_id = p_user_id LIMIT 1;
  
  -- Update wallet
  UPDATE wallets SET saldo_utama = saldo_utama + p_total_amount WHERE id = v_wallet_id;
  
  -- Insert ledger entry
  INSERT INTO ledger_entries (user_id, debit_account, credit_account, amount, description, reference_type)
  VALUES (p_user_id, 'cash', 'revenue', p_total_amount, 'POS Transaction', 'transaction');
END//

-- Procedure untuk closing cashier
CREATE PROCEDURE IF NOT EXISTS close_cashier_session(
  IN p_session_id INT,
  IN p_closing_balance INT
)
BEGIN
  UPDATE cashier_sessions 
  SET is_open = 0, closing_balance = p_closing_balance, closed_at = NOW()
  WHERE id = p_session_id;
END//

DELIMITER ;
