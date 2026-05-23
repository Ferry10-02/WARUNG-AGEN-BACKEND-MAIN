-- =====================================================
-- Tripay & Xendit Integration Database Schema
-- =====================================================

-- =====================================================
-- PAYMENTS TABLE (Updated)
-- Store all payment transactions (topup, pulsa, data)
-- =====================================================
ALTER TABLE payments ADD COLUMN IF NOT EXISTS type VARCHAR(20);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS pay_code VARCHAR(50);

-- =====================================================
-- PULSA ORDERS TABLE
-- Store pulsa purchase orders
-- =====================================================
CREATE TABLE IF NOT EXISTS pulsa_orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  payment_id INT NOT NULL,
  operator VARCHAR(50) NOT NULL COMMENT 'telkomsel, indosat, axis, tri, smartfren',
  phone_number VARCHAR(20) NOT NULL,
  customer_name VARCHAR(100),
  nominal INT NOT NULL COMMENT 'Nominal pulsa',
  price DECIMAL(12, 2) NOT NULL COMMENT 'Harga yang dibayar',
  reference VARCHAR(100) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' COMMENT 'pending, processing, success, failed',
  sent_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_reference (reference),
  INDEX idx_status (status)
);

-- =====================================================
-- DATA ORDERS TABLE
-- Store data package purchase orders
-- =====================================================
CREATE TABLE IF NOT EXISTS data_orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  payment_id INT NOT NULL,
  operator VARCHAR(50) NOT NULL COMMENT 'telkomsel, indosat, axis, tri, smartfren',
  phone_number VARCHAR(20) NOT NULL,
  package_name VARCHAR(100) NOT NULL COMMENT 'Nama paket data (e.g., Internet 10GB 30 hari)',
  nominal INT NOT NULL COMMENT 'Nominal paket',
  price DECIMAL(12, 2) NOT NULL COMMENT 'Harga yang dibayar',
  reference VARCHAR(100) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' COMMENT 'pending, processing, success, failed',
  sent_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_reference (reference),
  INDEX idx_status (status)
);

-- =====================================================
-- PULSA PRICING TABLE (Optional)
-- Store pulsa pricing for each operator
-- =====================================================
CREATE TABLE IF NOT EXISTS pulsa_pricing (
  id INT PRIMARY KEY AUTO_INCREMENT,
  operator VARCHAR(50) NOT NULL,
  nominal INT NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  margin DECIMAL(12, 2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_operator_nominal (operator, nominal),
  INDEX idx_operator (operator),
  INDEX idx_is_active (is_active)
);

-- =====================================================
-- DATA PRICING TABLE (Optional)
-- Store data package pricing for each operator
-- =====================================================
CREATE TABLE IF NOT EXISTS data_pricing (
  id INT PRIMARY KEY AUTO_INCREMENT,
  operator VARCHAR(50) NOT NULL,
  package_name VARCHAR(100) NOT NULL,
  nominal INT NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  margin DECIMAL(12, 2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_operator_package (operator, package_name),
  INDEX idx_operator (operator),
  INDEX idx_is_active (is_active)
);

-- =====================================================
-- WITHDRAWALS TABLE
-- Store withdrawal/transfer requests (Xendit)
-- =====================================================
CREATE TABLE IF NOT EXISTS withdrawals (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  bank_code VARCHAR(50) NOT NULL COMMENT 'BCA, MANDIRI, BNI, etc',
  account_number VARCHAR(50) NOT NULL,
  account_holder_name VARCHAR(100) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  external_id VARCHAR(100) UNIQUE NOT NULL COMMENT 'Xendit external_id',
  xendit_id VARCHAR(100) UNIQUE COMMENT 'Xendit disbursement ID',
  status VARCHAR(20) DEFAULT 'pending' COMMENT 'pending, success, failed',
  description VARCHAR(255),
  failure_code VARCHAR(50),
  fee DECIMAL(12, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_external_id (external_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- =====================================================
-- Sample Data - Pulsa Pricing
-- =====================================================
INSERT INTO pulsa_pricing (operator, nominal, price, margin) VALUES
('telkomsel', 5000, 5000, 0),
('telkomsel', 10000, 10000, 0),
('telkomsel', 20000, 20000, 0),
('telkomsel', 50000, 50000, 0),
('telkomsel', 100000, 100000, 0),
('indosat', 5000, 5000, 0),
('indosat', 10000, 10000, 0),
('indosat', 20000, 20000, 0),
('indosat', 50000, 50000, 0),
('indosat', 100000, 100000, 0),
('axis', 5000, 4900, 100),
('axis', 10000, 9800, 200),
('axis', 20000, 19600, 400),
('axis', 50000, 49000, 1000),
('axis', 100000, 98000, 2000)
ON DUPLICATE KEY UPDATE price = VALUES(price), margin = VALUES(margin);

-- =====================================================
-- Sample Data - Data Pricing
-- =====================================================
INSERT INTO data_pricing (operator, package_name, nominal, price, margin) VALUES
('telkomsel', 'Internet 1GB 7 Hari', 1000000000, 12000, 0),
('telkomsel', 'Internet 3GB 30 Hari', 3000000000, 30000, 0),
('telkomsel', 'Internet 5GB 30 Hari', 5000000000, 50000, 0),
('telkomsel', 'Internet 10GB 30 Hari', 10000000000, 100000, 0),
('indosat', 'Internet 1GB 7 Hari', 1000000000, 12000, 0),
('indosat', 'Internet 5GB 30 Hari', 5000000000, 50000, 0),
('indosat', 'Internet 10GB 30 Hari', 10000000000, 100000, 0),
('axis', 'Internet 1GB 30 Hari', 1000000000, 11000, 0),
('axis', 'Internet 3GB 30 Hari', 3000000000, 25000, 0),
('axis', 'Internet 10GB 30 Hari', 10000000000, 85000, 0)
ON DUPLICATE KEY UPDATE price = VALUES(price), margin = VALUES(margin);

-- =====================================================
-- Indexes for better performance
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_type ON payments(type);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);

-- =====================================================
-- Views for reporting (optional)
-- =====================================================

-- Payment Summary View
CREATE OR REPLACE VIEW v_payment_summary AS
SELECT 
  DATE(p.created_at) as transaction_date,
  p.type,
  COUNT(*) as count,
  SUM(p.amount) as total_amount,
  SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END) as paid_amount,
  COUNT(CASE WHEN p.status = 'paid' THEN 1 END) as paid_count
FROM payments p
GROUP BY DATE(p.created_at), p.type;

-- User Withdrawal Summary View
CREATE OR REPLACE VIEW v_user_withdrawal_summary AS
SELECT 
  user_id,
  COUNT(*) as total_withdrawals,
  SUM(CASE WHEN status = 'success' THEN amount ELSE 0 END) as total_success,
  SUM(CASE WHEN status = 'failed' THEN amount ELSE 0 END) as total_failed,
  SUM(fee) as total_fees
FROM withdrawals
GROUP BY user_id;

-- =====================================================
-- End of Schema
-- =====================================================
