# 🚀 PRODUCT INPUT FIX - DEPLOYMENT CHECKLIST

## ⚙️ Pre-Deployment

- [ ] Backup database `warung_agen` sebelum migration
- [ ] Pastikan MySQL/MariaDB running
- [ ] Check koneksi database dari aplikasi Node.js

---

## 📝 Step 1: Run Migration SQL

### Windows MySQL Command Line:
```bash
cd c:\project-node\warung_agen_backend-main

# Connect ke MySQL
mysql -u root -p

# Di dalam MySQL console:
USE warung_agen;
SOURCE MIGRATION_PRODUCTS_WARUNG.sql;
```

### Expected Output:
```
Query OK, 0 rows affected
Query OK, 0 rows affected
Query OK, 0 rows affected (CREATE INDEX)
Query OK, 0 rows affected (CREATE TRIGGER)
+-------------------+-----------+------------+----------+
| COLUMN_NAME       | COLUMN_TYPE| IS_NULLABLE| COLUMN_KEY|
+-------------------+-----------+------------+----------+
| id                | int(11)   | NO         | PRI      |
| agen_id           | int(11)   | YES        | MUL      |
| warung_id         | int(11)   | YES        | MUL      |
| nama_produk       | varchar...| NO         |          |
...
```

### Verify Migration Berhasil:
```sql
-- Check kolom warung_id ada
DESCRIBE products;

-- Cek index
SHOW INDEXES FROM products;

-- Cek trigger
SHOW TRIGGERS FROM warung_agen;
```

---

## 🔄 Step 2: Verify Backend Files

- [ ] [productRoutes.js](routes/productRoutes.js) - updated dengan validation
- [ ] [PRODUCT_INPUT_FIX.md](PRODUCT_INPUT_FIX.md) - documentation

Kalau file sudah updated, skip ke Step 3.

---

## 🧪 Step 3: Testing

### Test 3.1: Agen Create Product
```bash
# Terminal 1: Start Node server
npm start

# Terminal 2: Test create product sebagai agen
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AGEN_TOKEN" \
  -d '{
    "nama_produk": "Test Produk Agen",
    "harga": 50000,
    "stok": 100,
    "kategori_id": 1
  }'
```

**Expected**:
```json
{
  "message": "Produk berhasil ditambahkan",
  "id": 1,
  "data": {...}
}
```

### Test 3.2: Warung Create Product
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_WARUNG_TOKEN" \
  -d '{
    "nama_produk": "Test Produk Warung",
    "harga": 25000,
    "stok": 50
  }'
```

**Expected**:
```json
{
  "message": "Produk berhasil ditambahkan",
  "id": 2,
  "data": {...}
}
```

### Test 3.3: Validation - Invalid Harga
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "nama_produk": "Bad Product",
    "harga": -5000
  }'
```

**Expected Error**:
```json
{
  "message": "harga harus angka positif"
}
```

### Test 3.4: Validation - Missing Required Field
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "nama_produk": "No Price Product"
  }'
```

**Expected Error**:
```json
{
  "message": "nama_produk dan harga diperlukan"
}
```

### Test 3.5: Validation - Invalid Kategori
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "nama_produk": "Test",
    "harga": 10000,
    "kategori_id": 999
  }'
```

**Expected Error**:
```json
{
  "message": "kategori_id tidak valid"
}
```

### Test 3.6: GET Products
```bash
curl -X GET http://localhost:3000/api/products \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected**: Array of products owned by user

### Test 3.7: UPDATE Product
```bash
curl -X PUT http://localhost:3000/api/products/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AGEN_TOKEN" \
  -d '{
    "harga": 60000,
    "stok": 120
  }'
```

**Expected**:
```json
{
  "message": "Produk berhasil diupdate"
}
```

### Test 3.8: DELETE Product
```bash
curl -X DELETE http://localhost:3000/api/products/1 \
  -H "Authorization: Bearer YOUR_AGEN_TOKEN"
```

**Expected**:
```json
{
  "message": "Produk berhasil dihapus"
}
```

---

## ✅ Final Verification

- [ ] Database migration berhasil: `warung_id` column exists
- [ ] Agen bisa create produk
- [ ] Warung bisa create produk  
- [ ] Validation harga negatif ditolak
- [ ] Validation stok negatif ditolak
- [ ] Validation kategori tidak ada ditolak
- [ ] Validation nama_produk kosong ditolak
- [ ] User hanya bisa access produk milik mereka
- [ ] Error message informatif dan jelas
- [ ] Response format konsisten untuk semua endpoint

---

## 📱 Frontend Integration Notes

### Create Product Form
```javascript
const createProduct = async (data) => {
  try {
    const response = await fetch('/api/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        nama_produk: data.nama_produk,
        harga: parseFloat(data.harga),
        stok: parseInt(data.stok) || 0,
        deskripsi: data.deskripsi || null,
        kategori_id: data.kategori_id || null
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    const result = await response.json();
    console.log('Product created:', result.data);
    return result;
  } catch (error) {
    console.error('Error creating product:', error.message);
    // Show error to user
  }
};
```

### Form Validation (Frontend)
```javascript
const validateProductInput = (data) => {
  const errors = {};

  if (!data.nama_produk || data.nama_produk.trim() === '') {
    errors.nama_produk = 'Nama produk diperlukan';
  }
  
  if (!data.harga || parseFloat(data.harga) < 0) {
    errors.harga = 'Harga harus angka positif';
  }
  
  if (data.stok && parseInt(data.stok) < 0) {
    errors.stok = 'Stok tidak boleh negatif';
  }

  return errors;
};
```

---

## 🐛 Troubleshooting

### Error: "Unknown column 'warung_id'"
- Migration belum dijalankan
- **Fix**: Jalankan `MIGRATION_PRODUCTS_WARUNG.sql`

### Error: "Database belum di-upgrade"
- Response HTTP 503
- **Fix**: Jalankan migration SQL di atas

### Error: "Warung tidak ditemukan"
- User login sebagai warung tapi tidak punya record di tabel `warungs`
- **Fix**: Check tabel warungs, pastikan user_id ada

### Error: "Unauthorized: Produk bukan milik Anda"
- User mencoba update/delete produk orang lain
- **Fix**: Pastikan hanya owner yang bisa modify

### Product tidak bisa dilihat
- GET /api/products return empty array
- **Fix**: Check tabel products, pastikan ada produk dengan agen_id atau warung_id yang benar

---

## 📞 Support

Jika ada masalah:
1. Check error message di response
2. Check server logs di terminal Node.js
3. Verify database dengan `SELECT * FROM products;`
4. Pastikan migration sudah dijalankan

---

## 📋 Files Changed

1. **NEW**: [MIGRATION_PRODUCTS_WARUNG.sql](MIGRATION_PRODUCTS_WARUNG.sql)
2. **UPDATED**: [routes/productRoutes.js](routes/productRoutes.js)
3. **NEW**: [PRODUCT_INPUT_FIX.md](PRODUCT_INPUT_FIX.md)
4. **NEW**: [PRODUCT_INPUT_DEPLOYMENT.md](PRODUCT_INPUT_DEPLOYMENT.md) ← You are here

---

**Last Updated**: May 4, 2026
**Version**: 1.1
**Status**: Ready for deployment ✅
