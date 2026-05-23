
CREATE DATABASE warung_agen;
USE warung_agen;

-- Tabel Users & Roles
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role ENUM('admin', 'agen', 'warung') DEFAULT 'warung',
  status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role)
);

-- Tabel Agen
CREATE TABLE agens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNIQUE NOT NULL,
  nama_agen VARCHAR(100),
  alamat TEXT,
  no_telp VARCHAR(20),
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Tabel Warung
CREATE TABLE warungs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNIQUE NOT NULL,
  nama_warung VARCHAR(100),
  alamat TEXT,
  no_hp VARCHAR(20),
  wilayah VARCHAR(100),
  jenis_warung VARCHAR(50),
  jam_buka TIME,
  jam_tutup TIME,
  deskripsi TEXT,
  foto_warung VARCHAR(255),
  latitude FLOAT,
  longitude FLOAT,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  agen_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (agen_id) REFERENCES agens(id) ON DELETE SET NULL,
  INDEX idx_agen (agen_id),
  INDEX idx_status (status)
);

-- Tabel Kategori Produk
CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_kategori VARCHAR(100),
  deskripsi TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Produk (dari Agen)
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  agen_id INT,
  nama_produk VARCHAR(100) NOT NULL,
  deskripsi TEXT,
  kategori_id INT,
  harga INT NOT NULL,
  stok INT DEFAULT 0,
  stok_minimal INT DEFAULT 10,
  barcode VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (agen_id) REFERENCES agens(id) ON DELETE CASCADE,
  FOREIGN KEY (kategori_id) REFERENCES categories(id),
  INDEX idx_agen (agen_id),
  INDEX idx_stok (stok)
);

-- Tabel Wallet (Saldo User)
CREATE TABLE wallets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNIQUE NOT NULL,
  saldo_utama INT DEFAULT 0,
  saldo_pending INT DEFAULT 0,
  saldo_hold INT DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id)
);

-- Tabel Wallet Logs (Riwayat Saldo)
CREATE TABLE wallet_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  tipe ENUM('topup', 'transfer_out', 'transfer_in', 'withdraw', 'order', 'refund', 'pulsa', 'stor_tunai') NOT NULL,
  amount INT NOT NULL,
  saldo_sebelum INT,
  saldo_sesudah INT,
  reference VARCHAR(100),
  keterangan TEXT,
  status ENUM('pending', 'success', 'failed') DEFAULT 'success',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_date (created_at),
  INDEX idx_tipe (tipe)
);

-- Tabel Transaksi/Orders Warung ke Agen
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  agen_id INT,
  product_id INT,
  quantity INT,
  harga_satuan INT,
  total_harga INT,
  status ENUM('pending', 'confirmed', 'sent', 'delivered', 'cancelled') DEFAULT 'pending',
  tanggal_order DATE,
  tanggal_kirim DATE,
  tanggal_terima DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE,
  FOREIGN KEY (agen_id) REFERENCES agens(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  INDEX idx_warung (warung_id),
  INDEX idx_agen (agen_id),
  INDEX idx_status (status),
  INDEX idx_date (created_at)
);

-- Tabel Sales/Penjualan Warung (QRIS/Cash)
CREATE TABLE sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT,
  total_amount INT,
  payment_method ENUM('qris', 'cash', 'transfer') DEFAULT 'cash',
  diskon INT DEFAULT 0,
  pajak INT DEFAULT 0,
  status ENUM('pending', 'success', 'failed', 'refund') DEFAULT 'pending',
  reference VARCHAR(100),
  keterangan TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE,
  INDEX idx_warung (warung_id),
  INDEX idx_status (status),
  INDEX idx_date (created_at)
);

-- Tabel Sales Detail
CREATE TABLE sales_detail (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT,
  product_id INT,
  quantity INT,
  harga_satuan INT,
  subtotal INT,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Tabel Pembayaran (Top Up via Tripay)
CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  amount INT,
  payment_method VARCHAR(50),
  reference VARCHAR(100) UNIQUE,
  invoice_id VARCHAR(100),
  status ENUM('pending', 'paid', 'expired', 'failed') DEFAULT 'pending',
  qris_url TEXT,
  callback_data JSON,
  expired_at TIMESTAMP NULL,
  paid_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_reference (reference),
  INDEX idx_date (created_at)
);

-- Tabel Transfer Bank
CREATE TABLE transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  amount INT,
  bank_name VARCHAR(50),
  bank_code VARCHAR(10),
  account_number VARCHAR(50),
  account_name VARCHAR(100),
  fee INT DEFAULT 0,
  reference VARCHAR(100) UNIQUE,
  status ENUM('pending', 'success', 'failed') DEFAULT 'pending',
  api_response JSON,
  transfer_date TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_date (created_at)
);

-- Tabel Withdraw (Tarik Tunai)
CREATE TABLE withdraws (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  amount INT,
  bank_name VARCHAR(50),
  bank_code VARCHAR(10),
  account_number VARCHAR(50),
  account_name VARCHAR(100),
  fee INT DEFAULT 0,
  status ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled') DEFAULT 'pending',
  approval_status ENUM('pending_approval', 'approved', 'rejected') DEFAULT 'pending_approval',
  approved_by INT,
  approval_date TIMESTAMP NULL,
  rejection_reason TEXT,
  reference_code VARCHAR(50) UNIQUE,
  completed_date TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (approved_by) REFERENCES users(id),
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_approval (approval_status),
  INDEX idx_date (created_at)
);

-- Tabel Notifikasi
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  tipe VARCHAR(50),
  judul VARCHAR(200),
  pesan TEXT,
  is_read TINYINT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_read (is_read),
  INDEX idx_date (created_at)
);

-- Tabel Logs Sistem
CREATE TABLE logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action VARCHAR(100),
  description TEXT,
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user (user_id),
  INDEX idx_action (action),
  INDEX idx_date (created_at)
);

-- Tabel Settings
CREATE TABLE settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  key_name VARCHAR(100) UNIQUE,
  value TEXT,
  description TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default settings
INSERT INTO settings (key_name, value, description) VALUES
('admin_fee_transfer', '2500', 'Biaya admin transfer bank'),
('admin_fee_withdraw', '5000', 'Biaya admin tarik tunai'),
('max_daily_withdraw', '50000000', 'Limit tarik tunai harian');

-- Tabel Pulsa Orders
CREATE TABLE pulsa_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  payment_id INT,
  operator VARCHAR(50),
  phone_number VARCHAR(20),
  customer_name VARCHAR(100),
  nominal INT,
  price INT,
  reference VARCHAR(100) UNIQUE,
  status ENUM('pending', 'success', 'failed', 'cancelled') DEFAULT 'pending',
  sent_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_phone (phone_number),
  INDEX idx_operator (operator),
  INDEX idx_status (status),
  INDEX idx_date (created_at)
);

