# ✅ Product Input System - FIXED

## 📋 Overview

Sistem input produk telah diperbaiki dengan:
- ✅ Database schema lengkap untuk support warung dan agen
- ✅ Input validation ketat untuk semua field
- ✅ Error handling yang proper dan informative
- ✅ Response format yang konsisten

---

## 🔧 Perbaikan yang Dilakukan

### 1. **Database Migration**
**File**: [MIGRATION_PRODUCTS_WARUNG.sql](MIGRATION_PRODUCTS_WARUNG.sql)

**Masalah**:
- Kolom `warung_id` tidak ada di tabel `products`
- Hanya ada `agen_id` untuk produk agen
- Warung tidak bisa membuat produk sendiri

**Solusi**:
```sql
ALTER TABLE products ADD COLUMN warung_id INT NULL AFTER agen_id;
ALTER TABLE products ADD CONSTRAINT fk_products_warung 
  FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE;
CREATE INDEX idx_warung ON products(warung_id);
```

**Result**: Warung sekarang bisa membuat dan mengelola produk mereka sendiri ✅

---

### 2. **Input Validation** 
**File**: [routes/productRoutes.js](routes/productRoutes.js) - endpoint POST

#### Validasi yang ditambahkan:

| Field | Validasi | Error Message |
|-------|----------|---------------|
| `nama_produk` | Required, string, max 100 char | "nama_produk harus string dan tidak kosong" |
| `harga` | Required, number, >= 0 | "harga harus angka positif" |
| `stok` | Optional, number, >= 0 | "stok harus angka non-negatif" |
| `deskripsi` | Optional, string, max 500 char | "deskripsi maksimal 500 karakter" |
| `kategori_id` | Optional, valid kategori exists | "kategori_id tidak valid" |

**Contoh Request yang akan ditolak**:
```json
// ❌ Missing nama_produk
{ "harga": 10000 }

// ❌ Harga negatif
{ "nama_produk": "Produk A", "harga": -5000 }

// ❌ Kategori tidak ada
{ "nama_produk": "Produk B", "harga": 10000, "kategori_id": 999 }

// ✅ Valid
{ "nama_produk": "Produk C", "harga": 10000, "stok": 100, "kategori_id": 1 }
```

---

### 3. **Error Handling**
**File**: [routes/productRoutes.js](routes/productRoutes.js)

#### Perbaikan Error Handling:

**Sebelum (RUSAK)**:
```javascript
try {
  insertQuery = `INSERT INTO products (warung_id, ...)` // Variable assignment
  insertParams = [...]
} catch (colErr) {
  // TIDAK akan catch INSERT error! (error terjadi saat db.query())
}
```

**Sesudah (BENAR)**:
```javascript
// Try-catch hanya untuk variable assignment validation
// Actual db.query error ditangani di outer catch block

const [result] = await db.query(insertQuery, insertParams); // Error di sini!
```

#### Error Response yang Ditangani:
- `400 Bad Request` - Validasi input gagal
- `403 Forbidden` - User tidak punya akses ke produk
- `404 Not Found` - Warung/Agen tidak ditemukan
- `503 Service Unavailable` - Database belum di-upgrade
- `500 Internal Server Error` - Database error lainnya

---

### 4. **Response Format yang Konsisten**

#### CREATE (POST) - Sebelum:
```json
{
  "message": "Produk ditambahkan",
  "id": 123
}
```

#### CREATE (POST) - Sesudah:
```json
{
  "message": "Produk berhasil ditambahkan",
  "id": 123,
  "data": {
    "id": 123,
    "nama_produk": "Produk A",
    "harga": 10000,
    "stok": 50,
    "deskripsi": "Deskripsi produk",
    "kategori_id": 1
  }
}
```

#### UPDATE (PUT) - Improved:
- Hanya field yang dikirim yang akan diupdate (partial update)
- Validasi setiap field sebelum execute
- Return message yang jelas

#### DELETE (DELETE) - Improved:
- Validasi ID format
- Better error messages
- Return message yang jelas

---

## 🚀 Implementation Steps

### Step 1: Run Migration SQL
```bash
# Login ke MySQL/MariaDB
mysql -u root -p

# Jalankan migration
USE warung_agen;
SOURCE MIGRATION_PRODUCTS_WARUNG.sql;
```

**Verify**:
```sql
DESCRIBE products;
-- Harus melihat kolom: agen_id, warung_id
```

### Step 2: Update Routes (Already Done)
File [routes/productRoutes.js](routes/productRoutes.js) sudah diupdate dengan:
- Validasi input ketat
- Error handling proper
- Response format konsisten

### Step 3: Test Endpoints

#### Test 1: Create Produk Agen
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [TOKEN]" \
  -d '{
    "nama_produk": "Produk Agen 1",
    "harga": 50000,
    "stok": 100,
    "kategori_id": 1
  }'
```

**Response (SUCCESS)**:
```json
{
  "message": "Produk berhasil ditambahkan",
  "id": 1,
  "data": {
    "id": 1,
    "nama_produk": "Produk Agen 1",
    "harga": 50000,
    "stok": 100,
    "deskripsi": null,
    "kategori_id": 1
  }
}
```

#### Test 2: Create Produk Warung
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [TOKEN]" \
  -d '{
    "nama_produk": "Produk Warung 1",
    "harga": 25000,
    "stok": 50
  }'
```

**Expected Result**: Produk akan tersimpan dengan `warung_id` (bukan `agen_id`)

#### Test 3: Invalid Input
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [TOKEN]" \
  -d '{
    "nama_produk": "Test",
    "harga": -5000  # Harga negatif!
  }'
```

**Response (ERROR)**:
```json
{
  "message": "harga harus angka positif"
}
```

---

## 📊 API Endpoints

### GET All Products
```
GET /api/products
```
- **Auth**: Required (agen/warung)
- **Response**: Array of products owned by user

### GET Products by Warung (Legacy)
```
GET /api/products/warung
```
- **Auth**: Required (warung only)
- **Response**: Array of warung's products

### GET Products by Agen
```
GET /api/products/agen/:agen_id
```
- **Auth**: Required
- **Response**: Array of agen's products

### CREATE Product ✅ FIXED
```
POST /api/products
Content-Type: application/json

{
  "nama_produk": "string (required, max 100)",
  "harga": "number (required, >= 0)",
  "stok": "number (optional, >= 0)",
  "deskripsi": "string (optional, max 500)",
  "kategori_id": "number (optional, must exist)"
}
```
- **Auth**: Required (agen/warung)
- **Response**: 201 Created with product data

### UPDATE Product ✅ FIXED
```
PUT /api/products/:id
Content-Type: application/json

{
  "nama_produk": "string (optional)",
  "harga": "number (optional, >= 0)",
  "stok": "number (optional, >= 0)",
  "deskripsi": "string (optional)",
  "kategori_id": "number (optional)"
}
```
- **Auth**: Required (owner only)
- **Response**: 200 OK with update confirmation

### DELETE Product ✅ FIXED
```
DELETE /api/products/:id
```
- **Auth**: Required (owner only)
- **Response**: 200 OK with deletion confirmation

---

## ⚠️ Important Notes

1. **Migration MUST dijalankan dulu** sebelum warung bisa membuat produk
2. **Token-based authentication** diperlukan untuk semua endpoint
3. **Input validation ketat** - semua data akan dicek sebelum INSERT/UPDATE
4. **Ownership check** - user hanya bisa manage produk milik mereka
5. **Kategori validation** - kategori_id harus ada di tabel `categories`

---

## 🔍 Testing Checklist

- [ ] Migration SQL berhasil dijalankan
- [ ] Agen bisa membuat produk
- [ ] Warung bisa membuat produk
- [ ] Validasi input harga negatif
- [ ] Validasi input stok negatif
- [ ] Validasi kategori tidak ada
- [ ] Validasi nama_produk kosong
- [ ] Update produk hanya update field tertentu
- [ ] Delete produk hanya jika owner
- [ ] GET produk hanya menampilkan milik user

---

## 📝 Changelog

### v1.1 - May 4, 2026
- ✅ Add `warung_id` column to products table
- ✅ Fix error handling in POST/PUT/DELETE
- ✅ Add strict input validation
- ✅ Add kategori_id validation
- ✅ Improve response format dengan full product data
- ✅ Add better error messages

### v1.0 - Original
- Hanya basic validation
- Error handling yang rusak
- Warung tidak bisa membuat produk

