const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'warung_agen',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function fixSchema() {
  try {
    const connection = await pool.getConnection();
    
    // Check if wallet_logs table exists
    const [tables] = await connection.query(
      "SELECT * FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'wallet_logs'",
      [process.env.DB_NAME || 'warung_agen']
    );
    
    if (tables.length === 0) {
      console.log('Creating wallet_logs table...');
      await connection.query(`
        CREATE TABLE wallet_logs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT,
          tipe ENUM('topup', 'topup_in', 'transfer_out', 'transfer_in', 'withdraw', 'withdraw_request', 'order', 'refund') NOT NULL,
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
        )
      `);
      console.log('✓ wallet_logs table created');
    } else {
      console.log('✓ wallet_logs table already exists');
      
      // Check if columns exist and add them if missing
      const [columns] = await connection.query(
        "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'wallet_logs'",
        [process.env.DB_NAME || 'warung_agen']
      );
      
      const columnNames = columns.map(c => c.COLUMN_NAME);
      
      if (!columnNames.includes('saldo_sebelum')) {
        await connection.query('ALTER TABLE wallet_logs ADD COLUMN saldo_sebelum INT');
        console.log('✓ Added saldo_sebelum column');
      }
      if (!columnNames.includes('saldo_sesudah')) {
        await connection.query('ALTER TABLE wallet_logs ADD COLUMN saldo_sesudah INT');
        console.log('✓ Added saldo_sesudah column');
      }
      if (!columnNames.includes('reference')) {
        await connection.query('ALTER TABLE wallet_logs ADD COLUMN reference VARCHAR(100)');
        console.log('✓ Added reference column');
      }
      if (!columnNames.includes('keterangan')) {
        await connection.query('ALTER TABLE wallet_logs ADD COLUMN keterangan TEXT');
        console.log('✓ Added keterangan column');
      }
    }
    
    connection.release();
    console.log('\n✓ Database schema fixed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error fixing schema:', err.message);
    process.exit(1);
  }
}

fixSchema();
