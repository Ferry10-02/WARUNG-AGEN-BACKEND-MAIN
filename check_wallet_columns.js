const mysql = require('mysql2/promise');

async function checkAndAddColumns() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'warung_agen',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true
  });

  try {
    // Step 1: Check existing columns
    console.log('=== Checking existing columns in wallet_logs ===');
    const [columns] = await pool.query(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='warung_agen' AND TABLE_NAME='wallet_logs' ORDER BY ORDINAL_POSITION"
    );
    
    console.log('Existing columns:');
    columns.forEach(col => console.log('  - ' + col.COLUMN_NAME));

    // Step 2: Add missing columns
    const columnsToAdd = [
      { name: 'reference', definition: 'VARCHAR(100)', exists: columns.some(c => c.COLUMN_NAME === 'reference') },
      { name: 'keterangan', definition: 'TEXT', exists: columns.some(c => c.COLUMN_NAME === 'keterangan') },
      { name: 'saldo_sebelum', definition: 'INT', exists: columns.some(c => c.COLUMN_NAME === 'saldo_sebelum') },
      { name: 'saldo_sesudah', definition: 'INT', exists: columns.some(c => c.COLUMN_NAME === 'saldo_sesudah') }
    ];

    console.log('\n=== Adding missing columns ===');
    for (const col of columnsToAdd) {
      if (col.exists) {
        console.log("Column '" + col.name + "' already exists");
      } else {
        try {
          await pool.query("ALTER TABLE wallet_logs ADD COLUMN " + col.name + " " + col.definition);
          console.log("Column '" + col.name + "' added successfully");
        } catch (error) {
          console.log("Error adding column '" + col.name + "': " + error.message);
        }
      }
    }

    console.log('\n=== Final column list ===');
    const [finalColumns] = await pool.query(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='warung_agen' AND TABLE_NAME='wallet_logs' ORDER BY ORDINAL_POSITION"
    );
    finalColumns.forEach(col => console.log('  - ' + col.COLUMN_NAME));

    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkAndAddColumns();
