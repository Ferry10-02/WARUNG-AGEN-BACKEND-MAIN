# API Documentation - Smart Warung Agen System

## Base URL
```
http://localhost:3000/api
```

## Authentication
Semua endpoint (kecuali `/auth/login`, `/auth/register`, `/payment/callback`) memerlukan JWT token di header:
```
Authorization: Bearer <token>
```

---

## 1. AUTH ENDPOINTS

### Register User
```
POST /auth/register
Body:
{
  "nama": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "warung" | "agen"
}

Response (201):
{
  "accessToken": "eyJhbGc...",
  "role": "warung",
  "message": "Register berhasil"
}
```

### Login
```
POST /auth/login
Body:
{
  "email": "john@example.com",
  "password": "password123"
}

Response (200):
{
  "accessToken": "eyJhbGc...",
  "role": "warung",
  "user": {
    "id": 1,
    "nama": "John Doe",
    "email": "john@example.com",
    "role": "warung"
  }
}
```

### Get Profile
```
GET /auth/profile
Response (200):
{
  "user": {
    "id": 1,
    "nama": "John Doe",
    "email": "john@example.com",
    "role": "warung"
  }
}
```

---

## 2. WALLET ENDPOINTS (Saldo Management)

### Get Wallet Balance
```
GET /wallet
Response (200):
{
  "id": 1,
  "user_id": 2,
  "saldo_utama": 500000,
  "saldo_pending": 0,
  "saldo_hold": 0,
  "last_updated": "2026-04-11T12:00:00Z"
}
```

### Get Wallet History
```
GET /wallet/history?limit=50
Response (200):
[
  {
    "id": 100,
    "tipe": "topup",
    "amount": 100000,
    "saldo_sebelum": 400000,
    "saldo_sesudah": 500000,
    "reference": "TOPUP-xyz",
    "status": "success",
    "created_at": "2026-04-11T12:00:00Z"
  }
]
```

### Transfer Bank
```
POST /wallet/transfer
Body:
{
  "amount": 100000,
  "bank_name": "BCA",
  "bank_code": "002",
  "account_number": "1234567890",
  "account_name": "John Doe"
}

Response (201):
{
  "message": "Permintaan transfer dibuat",
  "transfer_id": 1,
  "reference": "TRF-1712828400000-2",
  "amount": 100000,
  "fee": 2500,
  "total_charge": 102500,
  "account": "BCA - 1234567890",
  "status": "pending"
}
```

### Request Withdraw (Tarik Tunai)
```
POST /wallet/withdraw
Body:
{
  "amount": 500000,
  "bank_name": "BCA",
  "bank_code": "002",
  "account_number": "1234567890",
  "account_name": "John Doe"
}

Response (201):
{
  "message": "Permintaan tarik tunai dibuat, menunggu approval admin",
  "withdraw_id": 1,
  "reference_code": "WDRAW-1712828400000",
  "amount": 500000,
  "fee": 5000,
  "total_charge": 505000,
  "account": "BCA - 1234567890",
  "status": "pending_approval"
}
```

---

## 3. PAYMENT ENDPOINTS (Top Up & QRIS)

### Generate QRIS untuk Penjualan Warung
```
POST /payment/qris
Body:
{
  "amount": 50000,
  "order_id": "ORDER-123",
  "description": "Pembayaran penjualan",
  "payment_method": "qris"
}

Response (201):
{
  "message": "QR Code berhasil dibuat",
  "payment_id": 1,
  "reference": "QRIS-1712828400000-1",
  "amount": 50000,
  "qris_url": "https://...",
  "status": "pending",
  "expired_at": "2026-04-11T12:15:00Z"
}
```

### Create Top Up Order
```
POST /payment/topup
Body:
{
  "amount": 100000,
  "payment_method": "qris"
}

Response (201):
{
  "message": "Permintaan top up dibuat",
  "payment_id": 2,
  "reference": "TOPUP-1712828400000-2",
  "amount": 100000,
  "payment_method": "qris",
  "status": "pending",
  "expired_at": "2026-04-12T12:00:00Z"
}
```

### Validate Transaction Status
```
POST /payment/validate
Body:
{
  "reference": "QRIS-1712828400000-1"
}

Response (200):
{
  "reference": "QRIS-1712828400000-1",
  "amount": 50000,
  "status": "paid | pending | expired",
  "paid_at": "2026-04-11T12:05:00Z"
}
```

### Webhook Callback dari Tripay (Automatic - tidak perlu di-call manual)
```
POST /payment/callback
(Tripay akan send callback ke sini otomatis ketika pembayaran masuk)
```

---

## 4. SALES ENDPOINTS (POS & Penjualan Warung)

### Create Sale (Buat Transaksi Penjualan)
```
POST /sales
Body:
{
  "warung_id": 1,
  "payment_method": "cash" | "qris" | "transfer",
  "items": [
    {
      "product_id": 10,
      "quantity": 2,
      "harga_satuan": 15000
    },
    {
      "product_id": 11,
      "quantity": 1,
      "harga_satuan": 25000
    }
  ]
}

Response (201):
{
  "message": "Penjualan dibuat",
  "sale_id": 50,
  "total_amount": 55000,
  "payment_method": "cash",
  "status": "pending",
  "items_count": 2
}
```

### Confirm Cash Payment
```
POST /sales/50/confirm-cash
Response (200):
{
  "message": "Pembayaran cash dikonfirmasi",
  "sale_id": 50,
  "total": 55000
}
```

### Generate QRIS untuk Penjualan
```
POST /sales/50/generate-qris
Response (200):
{
  "message": "QR Code untuk penjualan siap",
  "sale_id": 50,
  "payment_reference": "SALE-QRIS-50-...",
  "amount": 55000,
  "qris_url": "https://...",
  "expired_at": "2026-04-11T12:15:00Z"
}
```

### Get Sale Details
```
GET /sales/50
Response (200):
{
  "sale": {
    "id": 50,
    "warung_id": 1,
    "nama_warung": "Warung Maju",
    "total_amount": 55000,
    "payment_method": "cash",
    "status": "success",
    "created_at": "2026-04-11T12:00:00Z"
  },
  "items": [
    {
      "id": 1,
      "nama_produk": "Gula 1kg",
      "quantity": 2,
      "harga_satuan": 15000,
      "subtotal": 30000
    }
  ]
}
```

### List Sales by Warung
```
GET /sales/warung/1?limit=50
Response (200):
[
  {
    "id": 50,
    "total_amount": 55000,
    "payment_method": "cash",
    "status": "success",
    "created_at": "2026-04-11T12:00:00Z"
  }
]
```

### Sales Summary/Analytics
```
GET /sales/warung/1/summary?date=2026-04-11
Response (200):
{
  "date": "2026-04-11",
  "total_transaksi": 15,
  "total_revenue": 825000,
  "breakdown": [
    {
      "payment_method": "cash",
      "total_transaksi": 10,
      "total_revenue": 500000
    },
    {
      "payment_method": "qris",
      "total_transaksi": 5,
      "total_revenue": 325000
    }
  ]
}
```

---

## 5. PRODUCT ENDPOINTS

### Get Products (Agen - Produk Milik Agen)
```
GET /products
Response (200):
[
  {
    "id": 1,
    "agen_id": 1,
    "nama_produk": "Gula 1kg",
    "harga": 15000,
    "stok": 100,
    "created_at": "2026-04-11T12:00:00Z"
  }
]
```

### Get Products untuk Warung (dari Agen yang memasok)
```
GET /products/warung
Response (200):
[
  {
    "id": 1,
    "nama_produk": "Gula 1kg",
    "harga": 15000,
    "stok": 100
  }
]
```

### Create Product (Agen)
```
POST /products
Body:
{
  "nama_produk": "Gula 1kg",
  "harga": 15000,
  "stok": 100
}

Response (201):
{
  "message": "Produk ditambahkan",
  "id": 1
}
```

### Update Product (Agen)
```
PUT /products/1
Body:
{
  "nama_produk": "Gula 1kg",
  "harga": 16000,
  "stok": 95
}

Response (200):
{
  "message": "Produk diupdate"
}
```

### Delete Product (Agen)
```
DELETE /products/1
Response (200):
{
  "message": "Produk dihapus"
}
```

---

## 6. ORDER ENDPOINTS (Warung pesan ke Agen)

### Create Order
```
POST /orders
Body:
{
  "product_id": 1,
  "quantity": 10
}

Response (201):
{
  "message": "Order created"
}
```

### Get Warung Orders
```
GET /orders/warung
Response (200):
[
  {
    "id": 1,
    "quantity": 10,
    "status": "pending",
    "order_date": "11 Apr 2026",
    "product_name": "Gula 1kg",
    "product_price": 15000,
    "total": 150000
  }
]
```

---

## 7. WARUNG ENDPOINTS

### Get Own Warung Profile
```
GET /warung/me
Response (200):
{
  "id": 1,
  "user_id": 1,
  "nama_warung": "Warung Maju",
  "alamat": "Jl. Raya 123",
  "no_hp": "081234567890",
  "wilayah": "Jakarta Utara",
  "jenis_warung": "Sembako",
  "jam_buka": "08:00:00",
  "jam_tutup": "21:00:00",
  "status": "approved",
  "agen_id": 1,
  "pemilik": "John Doe"
}
```

### Update Warung Profile
```
PUT /warung/me
Body:
{
  "nama_warung": "Warung Maju Jaya",
  "alamat": "Jl. Raya 123",
  "no_hp": "081234567890",
  "wilayah": "Jakarta Utara",
  "jenis_warung": "Sembako",
  "jam_buka": "08:00:00",
  "jam_tutup": "21:00:00"
}

Response (200):
{
  "message": "Profil warung berhasil diperbarui"
}
```

---

## 8. ADMIN ENDPOINTS

### Get Dashboard Statistics
```
GET /admin/dashboard
Response (200):
{
  "users": [
    {"role": "agen", "count": 5},
    {"role": "warung", "count": 20}
  ],
  "system_balance": {"total_saldo": 50000000},
  "today_transactions": {"count": 150, "total": 10000000},
  "pending_withdrawals": {"count": 5, "total": 2500000}
}
```

### List All Users
```
GET /admin/users
Response (200):
[
  {
    "id": 1,
    "nama": "John Doe",
    "email": "john@example.com",
    "role": "agen",
    "status": "active",
    "created_at": "2026-04-11T12:00:00Z"
  }
]
```

### List Global Transactions
```
GET /admin/transactions?limit=100
Response (200):
[
  {
    "id": 100,
    "user_id": 2,
    "nama": "Jane Smith",
    "role": "agen",
    "tipe": "topup",
    "amount": 500000,
    "reference": "TOPUP-xyz",
    "status": "success",
    "created_at": "2026-04-11T12:00:00Z"
  }
]
```

### Get Pending Withdrawals
```
GET /admin/withdrawals/pending
Response (200):
[
  {
    "id": 1,
    "user_id": 2,
    "nama": "Jane Smith",
    "email": "jane@example.com",
    "amount": 500000,
    "bank_name": "BCA",
    "account_number": "1234567890",
    "account_name": "Jane Smith",
    "fee": 5000,
    "reference_code": "WDRAW-1712828400000",
    "created_at": "2026-04-11T12:00:00Z"
  }
]
```

### Approve Withdrawal
```
POST /wallet/withdrawals/1/approve
Response (200):
{
  "message": "Penarikan disetujui",
  "withdraw_id": 1
}
```

### Reject Withdrawal
```
POST /wallet/withdrawals/1/reject
Body:
{
  "rejection_reason": "Data rekening tidak sesuai"
}

Response (200):
{
  "message": "Penarikan ditolak",
  "withdraw_id": 1
}
```

### Get System Settings
```
GET /admin/settings
Response (200):
[
  {
    "key_name": "admin_fee_transfer",
    "value": "2500",
    "description": "Biaya admin transfer bank"
  },
  {
    "key_name": "admin_fee_withdraw",
    "value": "5000",
    "description": "Biaya admin tarik tunai"
  }
]
```

### Update Settings
```
PUT /admin/settings
Body:
{
  "key_name": "admin_fee_transfer",
  "value": "3000"
}

Response (200):
{
  "message": "Pengaturan berhasil diperbarui"
}
```

---

## FLOW EXAMPLES

### 1. Agen Top Up (Normal Flow)
1. Agen POST `/payment/topup` → dapat reference `TOPUP-xyz`
2. Agen mendapat QRIS (dari Tripay API)
3. Agen bayar via QRIS
4. Tripay callback ke `/payment/callback`
5. Wallet agen otomatis ter-update

### 2. Warung Jual di Toko
1. Warung POST `/sales` dengan item produk
2. Customer bayar cash → POST `/sales/50/confirm-cash`
3. Atau customer pakai QRIS → POST `/sales/50/generate-qris` → QRIS dibayar
4. Stok produk berkurang otomatis

### 3. Agen Transfer Bank
1. Agen POST `/wallet/transfer` → saldo langsung dipotong
2. Status `pending` sampai Tripay confirm
3. Admin bisa monitor di `/admin/transactions`

### 4. Agen Tarik Tunai (Dengan Approval)
1. Agen POST `/wallet/withdraw` → status `pending_approval`
2. Saldo di-hold (tidak bisa dipakai)
3. Admin lihat di `/wallet/withdrawals/list`
4. Admin POST `/wallet/withdrawals/1/approve`
5. Saldo ter-deduct, status → `completed`

---

## Error Responses

```
400 Bad Request:
{
  "message": "Deskripsi error"
}

401 Unauthorized:
{
  "message": "Token tidak valid atau expired"
}

403 Forbidden:
{
  "message": "Akses ditolak"
}

404 Not Found:
{
  "message": "Resource tidak ditemukan"
}

500 Internal Server Error:
{
  "message": "Terjadi kesalahan server"
}
```

---

**Last Updated: April 11, 2026**
