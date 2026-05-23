# ⚡ Quick Fix for "Database belum di-upgrade" Error

## 🎯 Just Do This:

### Step 1: Stop Backend
```
Press: Ctrl+C (in terminal)
```

### Step 2: Start Backend
```bash
npm start
```

### Step 3: Watch Logs
Seharusnya muncul:
```
✅ Added warung_id column
✅ Added warung_id index  
✅ Added warung_id foreign key constraint
🎉 Migration completed successfully!
```

### Step 4: Reload Browser
```
Ctrl+F5 (atau Cmd+Shift+R di Mac)
```

### Step 5: Try Again
1. Klik "+ Tambah Produk"
2. Isi form: pisang goreng, harga 1000, stok 99
3. Klik "Tambah Produk"
4. ✅ Done! Produk tersimpan

---

## ✨ That's It!

Backend sekarang auto-migrate database setiap kali start, jadi tidak perlu manual run SQL lagi.

Done! 🎉

