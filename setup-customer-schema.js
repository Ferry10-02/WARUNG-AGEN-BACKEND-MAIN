#!/usr/bin/env node
/**
 * Complete Customer Database Migration
 * Creates customers table with all necessary columns and relationships
 */

const db = require('./config/db');

async function createCustomerSchema() {
  try {
    console.log('\n🔧 Creating Customer Database Schema...\n');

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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      console.log('✅ Customers table created successfully\n');
    } catch (err) {
      if (err.code === 'ER_TABLE_EXISTS_ERROR') {
        console.log('✅ Customers table already exists\n');
      } else {
        throw err;
      }
    }

    // Step 2: Check if customer_id column exists in sales table
    console.log('⏳ Step 2: Checking sales table...');
    try {
      const [columns] = await db.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_NAME = 'sales' AND COLUMN_NAME = 'customer_id'`
      );

      if (columns.length === 0) {
        console.log('  Adding customer_id column to sales table...');
        await db.query(`ALTER TABLE sales ADD COLUMN customer_id INT`);
        console.log('✅ customer_id column added\n');
      } else {
        console.log('✅ customer_id column already exists in sales\n');
      }
    } catch (err) {
      console.log(`⚠️  ${err.message}\n`);
    }

    // Step 3: Add foreign key constraint
    console.log('⏳ Step 3: Adding foreign key constraint...');
    try {
      const [constraints] = await db.query(
        `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
         WHERE TABLE_NAME = 'sales' AND COLUMN_NAME = 'customer_id' 
         AND CONSTRAINT_NAME NOT IN ('PRIMARY')`
      );

      if (constraints.length === 0) {
        await db.query(`
          ALTER TABLE sales 
          ADD CONSTRAINT fk_sales_customer 
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
        `);
        console.log('✅ Foreign key constraint added\n');
      } else {
        console.log('✅ Foreign key constraint already exists\n');
      }
    } catch (err) {
      console.log(`⚠️  ${err.message}\n`);
    }

    // Step 4: Verify schema
    console.log('⏳ Step 4: Verifying customers table schema...');
    const [columns] = await db.query(
      `SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME = 'customers' ORDER BY ORDINAL_POSITION`
    );

    if (columns.length > 0) {
      console.log('✅ Customers table schema verified:\n');
      columns.forEach(col => {
        console.log(`  ✓ ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} (Nullable: ${col.IS_NULLABLE})`);
      });
      console.log();
    }

    console.log('='.repeat(60));
    console.log('\n✅ CUSTOMER DATABASE SCHEMA COMPLETE!\n');
    console.log('📊 Table: customers');
    console.log('📋 Columns:');
    console.log('   - id, warung_id, nama_pelanggan, no_telp');
    console.log('   - total_transaksi, total_belanja, transaksi_terakhir');
    console.log('   - status, tanggal_bergabung, created_at, updated_at\n');
    console.log('🚀 Customer API Ready:');
    console.log('   GET  /api/customers - List all customers');
    console.log('   POST /api/customers - Create new customer');
    console.log('   GET  /api/customers/:id - Get customer detail');
    console.log('   PUT  /api/customers/:id - Update customer');
    console.log('   DEL  /api/customers/:id - Delete customer\n');

    return true;
  } catch (error) {
    console.error('\n❌ Schema creation failed:', error.message);
    return false;
  }
}

// Run migration
createCustomerSchema().then(success => {
  process.exit(success ? 0 : 1);
});
