const db = require('./config/db');

async function checkSchema() {
  try {
    console.log('📊 Checking products table schema...\n');
    
    const [columns] = await db.query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'products' 
      AND TABLE_SCHEMA = 'warung_agen'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('✅ Columns in products table:');
    columns.forEach(col => {
      console.log(`  ✓ ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} (${col.IS_NULLABLE === 'YES' ? 'nullable' : 'NOT NULL'})`);
    });
    
    console.log('\n📋 Checking for warung_id...');
    const hasWarungId = columns.some(c => c.COLUMN_NAME === 'warung_id');
    console.log(hasWarungId ? '✅ warung_id EXISTS' : '❌ warung_id MISSING');
    
    console.log('\n🔗 Checking foreign keys...');
    const [fks] = await db.query(`
      SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_NAME = 'products'
      AND TABLE_SCHEMA = 'warung_agen'
      AND REFERENCED_TABLE_NAME IS NOT NULL
    `);
    
    if (fks.length > 0) {
      fks.forEach(fk => {
        console.log(`  ✓ ${fk.CONSTRAINT_NAME}: ${fk.COLUMN_NAME} → ${fk.REFERENCED_TABLE_NAME}`);
      });
    } else {
      console.log('  ⚠️  No foreign keys found');
    }
    
    console.log('\n🧪 Test Query - Try inserting product for warung...');
    const [warungs] = await db.query('SELECT id FROM warungs LIMIT 1');
    if (warungs.length > 0) {
      const warungId = warungs[0].id;
      console.log(`  Testing with warung_id = ${warungId}`);
      
      try {
        const [result] = await db.query(
          'INSERT INTO products (warung_id, nama_produk, harga, stok) VALUES (?, ?, ?, ?)',
          [warungId, 'test_product_' + Date.now(), 10000, 5]
        );
        console.log(`  ✅ Insert successful! Product ID: ${result.insertId}`);
        
        // Clean up test data
        await db.query('DELETE FROM products WHERE id = ?', [result.insertId]);
        console.log('  🧹 Test data cleaned up');
      } catch (err) {
        console.log(`  ❌ Insert failed: ${err.message}`);
        console.log(`  Code: ${err.code}`);
      }
    }
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

checkSchema();
