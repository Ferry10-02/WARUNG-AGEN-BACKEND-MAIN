-- Create Customers Table for Warung
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  warung_id INT NOT NULL,
  nama_pelanggan VARCHAR(100) NOT NULL,
  no_telp VARCHAR(20),
  total_transaksi INT DEFAULT 0,
  total_belanja INT DEFAULT 0,
  transaksi_terakhir TIMESTAMP NULL,
  status ENUM('aktif', 'baru', 'tidak_aktif') DEFAULT 'baru',
  tanggal_bergabung TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE,
  INDEX idx_warung (warung_id),
  INDEX idx_status (status),
  INDEX idx_date (tanggal_bergabung)
);
