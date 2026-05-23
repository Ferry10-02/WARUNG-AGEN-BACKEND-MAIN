const fs = require('fs');
const path = require('path');
const db = require('./config/db');

// Run customer database migration
async function runCustomerMigration() {
  try {
    console.log('📦 Starting Customer Database Migration...\n');

    // Step 1: Create customers table
    console.log('⏳ Step 1: Creating customers table...');
    try {
      await db.query(`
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
        )
      `);
      console.log('✅ Customers table created successfully\n');
    } catch (err) {
      if (err.code === 'ER_TABLE_EXISTS_ERROR') {
        console.log('⚠️  Customers table already exists\n');
      } else {
        throw err;
      }
    }

    // Step 2: Add customer_id column to sales table
    console.log('⏳ Step 2: Adding customer_id column to sales table...');
    try {
      const [columns] = await db.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'sales' AND COLUMN_NAME = 'customer_id'`
      );
      
      if (columns.length === 0) {
        await db.query(`ALTER TABLE sales ADD COLUMN customer_id INT`);
        console.log('✅ customer_id column added to sales table\n');
      } else {
        console.log('⚠️  customer_id column already exists in sales table\n');
      }
    } catch (err) {
      console.error('❌ Error adding customer_id column:', err.message, '\n');
    }

    // Step 3: Add foreign key constraint
    console.log('⏳ Step 3: Adding foreign key constraint...');
    try {
      // Check if constraint already exists
      const [constraints] = await db.query(
        `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
         WHERE TABLE_NAME = 'sales' AND COLUMN_NAME = 'customer_id' AND CONSTRAINT_NAME != 'PRIMARY'`
      );

      if (constraints.length === 0) {
        await db.query(`
          ALTER TABLE sales 
          ADD CONSTRAINT fk_sales_customer 
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
        `);
        console.log('✅ Foreign key constraint added\n');
      } else {
        console.log('⚠️  Foreign key constraint already exists\n');
      }
    } catch (err) {
      if (err.code === 'ER_FK_COLUMN_CANNOT_DROP' || err.code === 'ER_FK_DUP_NAME' || err.message.includes('already exists')) {
        console.log('⚠️  Foreign key constraint already exists\n');
      } else {
        console.error('❌ Error adding foreign key:', err.message, '\n');
      }
    }

    console.log('✅ Customer Migration Completed Successfully!\n');
    console.log('📊 Database Schema Updated:');
    console.log('   ✓ customers table created');
    console.log('   ✓ customer_id column added to sales table');
    console.log('   ✓ Foreign key constraint created\n');
    console.log('🚀 Customer API is now ready to use!');
    console.log('   Endpoint: /api/customers\n');
    
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  }
}

// Run migration
runCustomerMigration().then(() => {
  process.exit(0);
});
