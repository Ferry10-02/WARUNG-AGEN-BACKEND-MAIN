const db = require('./config/db');

async function fixSchema() {
  try {
    console.log('🔧 Fixing products table schema...\n');
    
    // Check which columns need to be added
    const missingColumns = [
      {
        name: 'deskripsi',
        sql: 'ALTER TABLE products ADD COLUMN deskripsi TEXT AFTER nama_produk'
      },
      {
        name: 'kategori_id',
        sql: 'ALTER TABLE products ADD COLUMN kategori_id INT AFTER harga'
      },
      {
        name: 'barcode',
        sql: 'ALTER TABLE products ADD COLUMN barcode VARCHAR(50) AFTER stok_minimal'
      }
    ];

    for (const col of missingColumns) {
      try {
        console.log(`⚙️  Adding column: ${col.name}...`);
        await db.query(col.sql);
        console.log(`✅ Added ${col.name}\n`);
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log(`ℹ️  Column ${col.name} already exists\n`);
        } else {
          console.error(`❌ Error adding ${col.name}:`, err.message, '\n');
        }
      }
    }

    // Add foreign key for kategori_id if not exists
    console.log('⚙️  Checking foreign key for kategori_id...');
    try {
      const [fks] = await db.query(`
        SELECT CONSTRAINT_NAME 
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
        WHERE TABLE_NAME='products' 
        AND TABLE_SCHEMA=DATABASE()
        AND COLUMN_NAME='kategori_id'
        AND REFERENCED_TABLE_NAME='categories'
      `);

      if (fks.length === 0) {
        try {
          await db.query(`
            ALTER TABLE products 
            ADD CONSTRAINT fk_products_kategori 
            FOREIGN KEY (kategori_id) REFERENCES categories(id)
          `);
          console.log('✅ Added foreign key for kategori_id\n');
        } catch (fkErr) {
          if (fkErr.code === 'ER_DUP_KEYNAME') {
            console.log('ℹ️  Foreign key already exists\n');
          } else {
            console.warn('⚠️  Could not add foreign key (non-critical):', fkErr.message, '\n');
          }
        }
      } else {
        console.log('✅ Foreign key already exists\n');
      }
    } catch (err) {
      console.warn('⚠️  Error checking foreign key:', err.message, '\n');
    }

    // Verify final schema
    console.log('✅ Schema fix completed!\n');
    console.log('📊 Final products table columns:');
    const [cols] = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME='products' AND TABLE_SCHEMA='warung_agen'
      ORDER BY ORDINAL_POSITION
    `);
    
    cols.forEach((col, i) => {
      console.log(`  ${i + 1}. ${col.COLUMN_NAME}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Schema fix failed:', err.message);
    process.exit(1);
  }
}

fixSchema();
