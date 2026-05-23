const db = require('./config/db');

async function createPelanggananTable() {
  try {
    console.log('🔍 Creating pelangganan table...');
    
    await db.query(`
      CREATE TABLE IF NOT EXISTS pelangganan (
        id INT AUTO_INCREMENT PRIMARY KEY,
        warung_id INT NOT NULL,
        kode_pelangganan VARCHAR(30) UNIQUE,
        nama VARCHAR(100) NOT NULL,
        telepon VARCHAR(20),
        email VARCHAR(100),
        alamat TEXT,
        kategori ENUM('baru', 'aktif', 'loyal') DEFAULT 'baru',
        total_transaksi INT DEFAULT 0,
        total_belanja DECIMAL(15,2) DEFAULT 0,
        status ENUM('aktif', 'tidak_aktif') DEFAULT 'aktif',
        catatan TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE,
        INDEX idx_warung_id (warung_id),
        INDEX idx_kode_pelangganan (kode_pelangganan)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ Pelangganan table created successfully!');
    
    // Verify table exists
    const [tables] = await db.query("SHOW TABLES LIKE 'pelangganan'");
    if (tables.length > 0) {
      console.log('✓ Table verified');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error creating table:', err.message);
    process.exit(1);
  }
}

createPelanggananTable();
