# Error Fix: Unknown column 'warung_id' in 'where clause'

## ⚠️ Problem
Saat login sebagai Warung, Anda melihat error:
```
Terjadi kesalahan: Unknown column 'warung_id' in 'where clause'
```

## 🔧 Root Cause
Database belum di-upgrade dengan kolom `warung_id`. Migration SQL belum dijalankan di database Anda.

## ✅ Solution

### Option 1: Run Migration (RECOMMENDED)

#### Step 1: Open MySQL Command Line
```bash
# Windows Command Prompt / PowerShell
mysql -u root -p
# Enter your password

# Or specify password directly
mysql -u root -pYOUR_PASSWORD
```

#### Step 2: Run Migration
```sql
USE warung_agen;

-- Add warung_id column to products table
ALTER TABLE products ADD COLUMN warung_id INT NULL AFTER agen_id;

-- Add index for warung_id
ALTER TABLE products ADD INDEX idx_warung (warung_id);

-- Add foreign key constraint for warung_id
ALTER TABLE products ADD CONSTRAINT fk_product_warung 
FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE;

-- Verify migration
DESC products;
```

**Expected Output** untuk `DESC products`:
- Should show new column: `warung_id | int(11) | YES | MUL | NULL`

#### Step 3: Restart Backend
```bash
npm start
```

#### Step 4: Restart Frontend
```bash
npm run dev
```

#### Step 5: Clear Browser Cache
- Press: **Ctrl + Shift + Delete** (Windows)
- Or: **Cmd + Shift + Delete** (Mac)
- Or manually: Open DevTools → Application → Clear storage

#### Step 6: Test
1. Go to dashboard
2. Error should be gone
3. Try adding product

---

### Option 2: Using SQL File (Alternative)

#### Step 1: Run Migration File
```bash
mysql -u root -pYOUR_PASSWORD warung_agen < SEPARATE_WARUNG_AGEN_PRODUCTS.sql
```

#### Step 2: Verify
```bash
mysql -u root -pYOUR_PASSWORD warung_agen -e "DESC products;"
```

#### Step 3: Restart services
```bash
npm start  # Backend
npm run dev # Frontend
```

---

### Option 3: Auto-Migration (For Future Deployments)

Create a file `middleware/autoMigrate.js`:

```javascript
const db = require('../config/db');

const autoMigrate = async () => {
  try {
    // Check if warung_id column exists
    const [columns] = await db.query(
      "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='products' AND COLUMN_NAME='warung_id'"
    );
    
    if (columns.length === 0) {
      console.log('Running migration: Adding warung_id column...');
      
      await db.query("ALTER TABLE products ADD COLUMN warung_id INT NULL AFTER agen_id");
      await db.query("ALTER TABLE products ADD INDEX idx_warung (warung_id)");
      await db.query(`ALTER TABLE products ADD CONSTRAINT fk_product_warung 
                      FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE`);
      
      console.log('✅ Migration completed successfully!');
    }
  } catch (err) {
    console.error('⚠️ Auto-migration failed:', err.message);
    console.log('Please run migration manually');
  }
};

module.exports = autoMigrate;
```

Then in `server.js`, add before starting server:
```javascript
const autoMigrate = require('./middleware/autoMigrate');

// Run migration before starting
autoMigrate().then(() => {
  app.listen(3000, () => {
    console.log('Server running on port 3000');
  });
});
```

---

## 🆘 Troubleshooting

### Q: Still getting error after migration?
**A:** 
- [ ] Verify column exists: `DESC products;` should show `warung_id`
- [ ] Restart backend server: `npm start`
- [ ] Clear browser cache: Ctrl+Shift+Delete
- [ ] Check backend logs for errors

### Q: Error "ER_DUP_FIELDNAME"?
**A:** Column already exists (migration ran twice). This is OK, just restart.

### Q: MySQL connection error?
**A:**
```bash
# Check MySQL is running
mysql -u root -p
# Should connect successfully

# If not, restart MySQL:
# Windows: services.msc → MySQL → Restart
# Mac: brew services restart mysql
# Linux: sudo systemctl restart mysql
```

### Q: Can't find SEPARATE_WARUNG_AGEN_PRODUCTS.sql?
**A:** File is in root of project:
```bash
ls SEPARATE_WARUNG_AGEN_PRODUCTS.sql
# Should show: SEPARATE_WARUNG_AGEN_PRODUCTS.sql
```

---

## ✨ After Migration

Once migration is complete:
- ✅ Warung can add products independently
- ✅ No more "Unknown column" error
- ✅ Button "+ Tambah Produk" works
- ✅ Products save correctly

---

## 📋 Verification Checklist

After completing migration:

```bash
# 1. Check column exists
mysql -u root -pYOUR_PASSWORD warung_agen -e "DESC products LIKE 'warung_id';"

# 2. Check index exists
mysql -u root -pYOUR_PASSWORD warung_agen -e "SHOW INDEXES FROM products;"

# 3. Check foreign key
mysql -u root -pYOUR_PASSWORD warung_agen -e "SHOW CREATE TABLE products\G"
```

All three should show:
- ✅ `warung_id` column exists
- ✅ `idx_warung` index exists
- ✅ `fk_product_warung` constraint exists

---

## 📞 Need Help?

If error still persists after migration:

1. Check backend logs: Look for SQL errors
2. Check MySQL logs: `/var/log/mysql/error.log`
3. Verify MySQL user has permission: 
   ```sql
   SHOW GRANTS FOR 'root'@'localhost';
   ```
4. Contact admin with error message

---

**Status**: Follow this guide and error should be resolved! ✅

