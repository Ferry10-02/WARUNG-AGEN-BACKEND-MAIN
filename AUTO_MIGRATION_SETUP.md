# Auto-Migration Setup

## ✅ What Changed
Backend server sekarang akan **otomatis menjalankan database migration** saat startup, tanpa perlu manual run SQL command.

## 🚀 How to Enable

### Step 1: Restart Backend Server

```bash
# Stop current server (if running)
# Press: Ctrl+C

# Restart with auto-migration
npm start
```

### Step 2: Watch the Logs
Saat server start, Anda akan melihat:

```
🔍 Checking database schema...
⚙️  Running migration: Adding warung_id column to products table...
✅ Added warung_id column
✅ Added warung_id index
✅ Added warung_id foreign key constraint
🎉 Migration completed successfully!
✨ Warung can now add products independently

🚀 Server running on http://localhost:3000
📊 Database ✅ Ready
```

### Step 3: Reload Browser
- Press: **Ctrl+F5** (clear cache)
- Or: **Ctrl+Shift+Delete** → Clear all → Reload

### Step 4: Test
1. Buka form "Tambah Produk" lagi
2. Isi data produk
3. Klik "Tambah Produk"
4. Produk berhasil ditambahkan ✅

---

## 📋 Migration Details

### Files Added
- **middleware/autoMigration.js** - Auto-migration logic

### Files Updated
- **server.js** - Call autoMigration on startup

### What Gets Migrated
```sql
-- Add warung_id column
ALTER TABLE products ADD COLUMN warung_id INT NULL;

-- Add index
ALTER TABLE products ADD INDEX idx_warung (warung_id);

-- Add foreign key
ALTER TABLE products ADD CONSTRAINT fk_product_warung
FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE;
```

---

## ✨ Features

✅ **Automatic** - Runs on every server start
✅ **Safe** - Detects if migration already exists
✅ **Non-blocking** - Server starts even if migration fails
✅ **Idempotent** - Can run multiple times safely
✅ **Logged** - Clear console messages about status

---

## 🔍 Verify Migration

After server starts, run this in MySQL:

```sql
-- Check if warung_id column exists
DESC products;

-- Should show:
-- warung_id | int(11) | YES | MUL | NULL
```

---

## ❓ Troubleshooting

### Migration doesn't run?
Check:
1. Database connection is working
2. MySQL user has ALTER TABLE permission
3. Check backend logs for errors

### Still getting "Unknown column" error?
1. Make sure server fully restarted (watch logs)
2. Clear browser cache: Ctrl+Shift+Delete
3. Reload page

### Want to skip auto-migration?
Comment out in server.js:
```javascript
// autoMigration().then(...)
app.listen(PORT, () => {...})
```

---

## 📞 What to Do If Error

If you see errors in server logs, you can still **manual run migration**:

```bash
mysql -u root -p
USE warung_agen;
ALTER TABLE products ADD COLUMN warung_id INT NULL AFTER agen_id;
ALTER TABLE products ADD INDEX idx_warung (warung_id);
ALTER TABLE products ADD CONSTRAINT fk_product_warung 
FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE;
```

---

**Now just restart backend and auto-migration will run!** 🎉

