const db = require('../config/db');

/**
 * Auto Migration
 * Runs required database migrations automatically on server start
 */
const autoMigration = async () => {
  try {
    console.log('🔍 Checking database schema...');

    // Step 1: Check if warung_id column exists
    const [columns] = await db.query(
      `SELECT COLUMN_NAME 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME='products' 
       AND TABLE_SCHEMA=DATABASE()
       AND COLUMN_NAME='warung_id'`
    );

    let columnExists = columns.length > 0;

    // Step 1a: Add warung_id column if not exists
    if (!columnExists) {
      console.log('⚙️  Step 1a/4: Adding warung_id column to products table...');
      try {
        await db.query(
          "ALTER TABLE products ADD COLUMN warung_id INT NULL AFTER agen_id"
        );
        console.log('✅ Added warung_id column');
        columnExists = true;
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log('ℹ️  Column warung_id already exists');
          columnExists = true;
        } else {
          throw err;
        }
      }
    } else {
      console.log('✅ Column warung_id already exists');
    }

    // Step 1b: Add created_at column if not exists
    console.log('⚙️  Step 1b/4: Checking created_at column...');
    const [createdAtCheck] = await db.query(
      `SELECT COLUMN_NAME 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME='products' 
       AND TABLE_SCHEMA=DATABASE()
       AND COLUMN_NAME='created_at'`
    );

    if (createdAtCheck.length === 0) {
      console.log('⚙️  Adding created_at column...');
      try {
        // Add at the end, not after barcode (barcode may not exist)
        await db.query(
          "ALTER TABLE products ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
        );
        console.log('✅ Added created_at column');
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log('ℹ️  Column created_at already exists');
        } else {
          throw err;
        }
      }
    } else {
      console.log('✅ Column created_at already exists');
    }

    // Step 1c: Add updated_at column if not exists
    console.log('⚙️  Step 1c/4: Checking updated_at column...');
    const [updatedAtCheck] = await db.query(
      `SELECT COLUMN_NAME 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME='products' 
       AND TABLE_SCHEMA=DATABASE()
       AND COLUMN_NAME='updated_at'`
    );

    if (updatedAtCheck.length === 0) {
      console.log('⚙️  Adding updated_at column...');
      try {
        // Add at the end
        await db.query(
          "ALTER TABLE products ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
        );
        console.log('✅ Added updated_at column');
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log('ℹ️  Column updated_at already exists');
        } else {
          throw err;
        }
      }
    } else {
      console.log('✅ Column updated_at already exists');
    }

    // Step 2: Add index if not exists
    console.log('⚙️  Step 2/4: Checking warung_id index...');
    try {
      const [indexes] = await db.query(
        `SELECT INDEX_NAME 
         FROM INFORMATION_SCHEMA.STATISTICS 
         WHERE TABLE_NAME='products' 
         AND TABLE_SCHEMA=DATABASE()
         AND INDEX_NAME='idx_warung'`
      );

      if (indexes.length === 0) {
        await db.query("ALTER TABLE products ADD INDEX idx_warung (warung_id)");
        console.log('✅ Added idx_warung index');
      } else {
        console.log('✅ Index idx_warung already exists');
      }
    } catch (err) {
      if (err.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  Index idx_warung already exists');
      } else {
        console.warn('⚠️  Could not add index (non-critical):', err.message);
      }
    }

    // Step 3: Add foreign key constraint if not exists
    console.log('⚙️  Step 3/4: Checking foreign key constraint...');
    try {
      const [constraints] = await db.query(
        `SELECT CONSTRAINT_NAME 
         FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
         WHERE TABLE_NAME='products'
         AND TABLE_SCHEMA=DATABASE()
         AND COLUMN_NAME='warung_id'
         AND REFERENCED_TABLE_NAME='warungs'`
      );

      if (constraints.length === 0) {
        // Check if constraint with different name exists
        const [allConstraints] = await db.query(
          `SELECT CONSTRAINT_NAME 
           FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS 
           WHERE CONSTRAINT_SCHEMA=DATABASE()
           AND TABLE_NAME='products'
           AND REFERENCED_TABLE_NAME='warungs'`
        );

        if (allConstraints.length === 0) {
          // Only add if no warung foreign key exists
          try {
            await db.query(
              `ALTER TABLE products 
               ADD CONSTRAINT fk_product_warung 
               FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE`
            );
            console.log('✅ Added fk_product_warung foreign key');
          } catch (fkErr) {
            if (fkErr.code === 'ER_DUP_KEYNAME') {
              console.log('ℹ️  Foreign key constraint already exists');
            } else {
              console.warn('⚠️  Could not add foreign key (non-critical):', fkErr.message);
            }
          }
        } else {
          console.log('✅ Foreign key constraint already exists');
        }
      } else {
        console.log('✅ Foreign key constraint fk_product_warung already exists');
      }
    } catch (err) {
      console.warn('⚠️  Could not verify foreign key:', err.message);
    }

    console.log('\n🎉 Migration completed successfully!');
    console.log('✨ Warung can now add products independently\n');
    return true;
  } catch (err) {
    console.error('\n❌ Auto-migration error:', err.message);
    console.error('   Code:', err.code);
    
    // Try to provide helpful guidance
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      console.error('⚠️  Field/Column reference error');
    } else if (err.code === 'ER_TABLE_EXISTS_ERROR') {
      console.error('⚠️  Table already exists');
    }
    
    console.log('\n📝 Troubleshooting:');
    console.log('   1. Check database connection in .env file');
    console.log('   2. Ensure database "warung_agen" exists');
    console.log('   3. Run migration manually if error persists:\n');
    console.log('   $ mysql -u root -p warung_agen < MIGRATION_PRODUCTS_WARUNG.sql\n');
    
    // Allow server to start even if migration fails
    // Backend will handle gracefully with fallback logic
    return false;
  }
};

module.exports = autoMigration;
