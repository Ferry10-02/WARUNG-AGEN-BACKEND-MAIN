# Pemisahan Produk Warung dan Agen - Implementation Guide

## Overview
Sebelumnya, sistem hanya mendukung produk dari **Agen** saja. Warung harus terhubung ke Agen untuk bisa menambahkan produk. Sekarang sistem sudah diupdate untuk memisahkan produk Warung dan Agen, sehingga keduanya dapat beroperasi secara independen.

## Perubahan yang Dilakukan

### 1. Database Schema (SEPARATE_WARUNG_AGEN_PRODUCTS.sql)
- Tambah kolom `warung_id` pada table `products`
- Add foreign key constraint untuk `warung_id`
- Add check constraint untuk memastikan produk hanya memiliki SATU owner (warung OR agen, tidak keduanya)

**SQL Migration:**
```sql
ALTER TABLE products ADD COLUMN warung_id INT NULL AFTER agen_id;
ALTER TABLE products ADD CONSTRAINT fk_product_warung 
FOREIGN KEY (warung_id) REFERENCES warungs(id) ON DELETE CASCADE;
ALTER TABLE products ADD INDEX idx_warung (warung_id);
ALTER TABLE products ADD CONSTRAINT chk_product_owner CHECK (
  (agen_id IS NOT NULL AND warung_id IS NULL) OR 
  (agen_id IS NULL AND warung_id IS NOT NULL)
);
```

### 2. API Routes (routes/productRoutes.js)
**Perubahan Endpoints:**

| Endpoint | Old Behavior | New Behavior |
|----------|--------------|--------------|
| `GET /api/products` | Return agen products only | Return products berdasarkan role (warung or agen) |
| `GET /api/products/warung` | Return agen products linked to warung | Return warung's own products |
| `POST /api/products` | Create agen product | Create products untuk warung atau agen based on role |
| `PUT /api/products/:id` | Update agen product | Update products milik user (warung atau agen) |
| `DELETE /api/products/:id` | Delete agen product | Delete products milik user |
| `GET /api/products/agen/:agen_id` | (NEW) Get agen's products by ID |

**Key Features:**
- Role-based access control (warung vs agen)
- Products ownership validation
- Automatic warung/agen detection based on user role
- Proper error handling and authorization checks

### 3. Frontend Changes (frontend/pages/produk-warung.js)
**Removed:**
- ❌ Check untuk warung.agen_id dalam button
- ❌ Warning message "Warung belum terhubung ke Agen"
- ❌ Disable button saat warung tidak terhubung ke agen
- ❌ Blocking logic di handleFormSubmit

**Updated:**
- ✅ API call dari `/api/products/warung` → `/api/products`
- ✅ Warung sekarang bisa menambah produk tanpa perlu terhubung ke Agen
- ✅ Full CRUD operations untuk warung products

## Implementasi Steps

### Step 1: Run Database Migration
```bash
mysql -u root -p warung_agen < SEPARATE_WARUNG_AGEN_PRODUCTS.sql
```

### Step 2: Restart Backend Server
```bash
npm start
# atau
node server.js
```

### Step 3: Test Frontend
1. Login sebagai Warung
2. Buka halaman "Daftar Produk" 
3. Button "+ Tambah Produk" sekarang enabled dan tidak perlu terhubung ke Agen
4. Coba tambah produk baru
5. Produk akan tersimpan dengan `warung_id` (bukan `agen_id`)

## Benefits

✅ **Independence**: Warung bisa manage produk sendiri tanpa perlu Agen
✅ **Scalability**: Sistem lebih fleksibel untuk pertumbuhan bisnis
✅ **Separation of Concerns**: Produk Warung dan Agen terpisah dan tidak saling menggangu
✅ **Backward Compatible**: Produk Agen yang sudah ada tetap bekerja normal

## API Usage Examples

### Add Product as Warung
```javascript
const response = await fetch('/api/products', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: JSON.stringify({
    nama_produk: 'Nasi Goreng',
    harga: 15000,
    stok: 50
  })
});
```

### Get Warung Products
```javascript
const products = await fetch('/api/products', {
  headers: { Authorization: `Bearer ${token}` }
});
```

### Update Product
```javascript
const response = await fetch(`/api/products/${productId}`, {
  method: 'PUT',
  headers: { Authorization: `Bearer ${token}` },
  body: JSON.stringify({
    nama_produk: 'Nasi Goreng Spesial',
    harga: 18000,
    stok: 45
  })
});
```

## Notes
- Produk lama (dengan agen_id) tetap valid dan tidak perlu dimigrasi
- Sistem akan automatically menggunakan warung_id atau agen_id berdasarkan role pengguna
- Warung tidak perlu lagi terhubung ke Agen untuk menambah produk
- Agen tetap bisa manage produk mereka sendiri

## Troubleshooting

**Q: Products tidak muncul di halaman Produk**
- A: Pastikan sudah run database migration
- A: Check backend logs untuk error messages
- A: Verify role user adalah 'warung'

**Q: Button Tambah Produk masih disabled**
- A: Clear browser cache (Ctrl+F5)
- A: Restart frontend server

**Q: Error saat upload produk**
- A: Check network tab di DevTools untuk error message
- A: Verify token masih valid
- A: Check backend logs

