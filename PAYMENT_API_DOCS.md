# API Dokumentasi - Tripay & Xendit Integration

Dokumentasi lengkap untuk integrasi Tripay (Pulsa, Data, Top Up) dan Xendit (Transfer/Withdrawal).

## Daftar Isi
1. [Tripay - Top Up Saldo](#tripay---top-up-saldo)
2. [Tripay - Pembelian Pulsa](#tripay---pembelian-pulsa)
3. [Tripay - Pembelian Paket Data](#tripay---pembelian-paket-data)
4. [Tripay - Check Status Transaksi](#tripay---check-status-transaksi)
5. [Xendit - List Bank Tersedia](#xendit---list-bank-tersedia)
6. [Xendit - Verifikasi Rekening Bank](#xendit---verifikasi-rekening-bank)
7. [Xendit - Buat Permintaan Penarikan](#xendit---buat-permintaan-penarikan)
8. [Xendit - Check Status Penarikan](#xendit---check-status-penarikan)
9. [Xendit - Riwayat Penarikan](#xendit---riwayat-penarikan)
10. [Webhook Callbacks](#webhook-callbacks)

---

## TRIPAY - TOP UP SALDO

### Endpoint
```
POST /api/payment/topup
```

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Request Body
```json
{
  "amount": 100000,
  "customer_name": "John Doe",
  "email": "john@example.com",
  "phone": "081234567890"
}
```

### Response (201 Created)
```json
{
  "success": true,
  "message": "Permintaan top up berhasil dibuat",
  "payment_id": 123,
  "reference": "TOPUP-1713446400000-1",
  "amount": 100000,
  "payment_url": "https://tripay.co.id/checkout/...",
  "qris_url": "https://tripay.co.id/qris/...",
  "pay_code": "QRIS001",
  "expired_time": "2024-04-18T12:00:00Z",
  "status": "pending"
}
```

### Keterangan
- User dapat membayar melalui QRIS atau metode pembayaran lain yang tersedia di Tripay
- Setelah pembayaran berhasil, saldo user akan otomatis bertambah
- Status payment akan terupdate via webhook callback

---

## TRIPAY - PEMBELIAN PULSA

### Endpoint
```
POST /api/payment/pulsa
```

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Request Body
```json
{
  "operator": "telkomsel",
  "phone_number": "081234567890",
  "nominal": 50000,
  "customer_name": "John Doe",
  "email": "john@example.com",
  "phone": "081234567890"
}
```

### Supported Operators
- `telkomsel` - Telkomsel
- `indosat` - Indosat Ooredoo
- `axis` - Axis
- `tri` - Tri Indonesia
- `smartfren` - Smartfren

### Response (201 Created)
```json
{
  "success": true,
  "message": "Order pulsa berhasil dibuat",
  "payment_id": 124,
  "pulsa_order_id": 50,
  "reference": "PULSA-1713446400000-1",
  "amount": 50000,
  "operator": "telkomsel",
  "phone_number": "081234567890",
  "nominal": 50000,
  "payment_url": "https://tripay.co.id/checkout/...",
  "qris_url": "https://tripay.co.id/qris/...",
  "pay_code": "QRIS002",
  "expired_time": "2024-04-18T12:15:00Z",
  "status": "pending"
}
```

### Alur Pembelian Pulsa
1. User membuat order pulsa
2. User melakukan pembayaran via QRIS
3. Sistem menerima callback dari Tripay saat pembayaran berhasil
4. Pulsa otomatis terkirim ke nomor tujuan
5. Saldo wallet user berkurang sesuai nominal pulsa

---

## TRIPAY - PEMBELIAN PAKET DATA

### Endpoint
```
POST /api/payment/data
```

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Request Body
```json
{
  "operator": "telkomsel",
  "phone_number": "081234567890",
  "package_name": "Internet 10GB 30 hari",
  "nominal": 100000,
  "customer_name": "John Doe",
  "email": "john@example.com",
  "phone": "081234567890"
}
```

### Response (201 Created)
```json
{
  "success": true,
  "message": "Order paket data berhasil dibuat",
  "payment_id": 125,
  "data_order_id": 25,
  "reference": "DATA-1713446400000-1",
  "amount": 100000,
  "operator": "telkomsel",
  "phone_number": "081234567890",
  "package_name": "Internet 10GB 30 hari",
  "nominal": 100000,
  "payment_url": "https://tripay.co.id/checkout/...",
  "qris_url": "https://tripay.co.id/qris/...",
  "pay_code": "QRIS003",
  "expired_time": "2024-04-18T12:15:00Z",
  "status": "pending"
}
```

---

## TRIPAY - CHECK STATUS TRANSAKSI

### Endpoint
```
POST /api/payment/check-status
```

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Request Body
```json
{
  "reference": "PULSA-1713446400000-1"
}
```

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "reference": "PULSA-1713446400000-1",
    "amount": 50000,
    "status": "paid",
    "type": "pulsa",
    "tripay_data": {
      "status": "PAID",
      "paid_at": "2024-04-18T12:05:00Z",
      ...
    }
  }
}
```

### Status Values
- `pending` - Menunggu pembayaran
- `paid` - Pembayaran berhasil
- `expired` - Waktu pembayaran habis
- `failed` - Pembayaran gagal

---

## XENDIT - LIST BANK TERSEDIA

### Endpoint
```
GET /api/payment/banks
```

### Headers
```
Authorization: Bearer <jwt_token>
```

### Response (200 OK)
```json
{
  "success": true,
  "banks": [
    {
      "code": "BCA",
      "name": "Bank Central Asia",
      "is_disabled": false
    },
    {
      "code": "MANDIRI",
      "name": "Bank Mandiri",
      "is_disabled": false
    },
    {
      "code": "BNI",
      "name": "Bank Negara Indonesia",
      "is_disabled": false
    },
    ...
  ]
}
```

---

## XENDIT - VERIFIKASI REKENING BANK

### Endpoint
```
POST /api/payment/verify-account
```

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Request Body
```json
{
  "bank_code": "BCA",
  "account_number": "1234567890",
  "account_name": "John Doe"
}
```

### Response (200 OK)
```json
{
  "success": true,
  "is_verified": true,
  "verification_message": "Rekening terverifikasi",
  "account_holder_name": "JOHN DOE",
  "bank_code": "BCA",
  "account_number": "1234567890"
}
```

### Response (400 Bad Request) - Nama tidak cocok
```json
{
  "success": true,
  "is_verified": false,
  "verification_message": "Nama rekening tidak cocok. Terdaftar: JANE DOE",
  "account_holder_name": "JANE DOE",
  "bank_code": "BCA",
  "account_number": "1234567890"
}
```

---

## XENDIT - BUAT PERMINTAAN PENARIKAN

### Endpoint
```
POST /api/payment/withdraw
```

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Request Body
```json
{
  "bank_code": "BCA",
  "account_number": "1234567890",
  "account_holder_name": "John Doe",
  "amount": 500000,
  "description": "Penarikan Dana"
}
```

### Constraints
- Minimum withdrawal: Rp 10.000
- Saldo harus cukup
- Rekening harus terverifikasi

### Response (201 Created)
```json
{
  "success": true,
  "message": "Permintaan penarikan berhasil dibuat",
  "withdrawal_id": 15,
  "external_id": "WITHDRAW-1713446400000-1",
  "xendit_id": "5f7e8d9c0a1b2c3d4e5f6g7h",
  "amount": 500000,
  "bank_code": "BCA",
  "account_number": "1234567890",
  "account_holder_name": "John Doe",
  "status": "pending",
  "created_at": "2024-04-18T12:00:00Z"
}
```

### Status Values
- `pending` - Diproses oleh Xendit
- `success` - Penarikan berhasil
- `failed` - Penarikan gagal (dana dikembalikan)

---

## XENDIT - CHECK STATUS PENARIKAN

### Endpoint
```
GET /api/payment/withdraw/:withdrawal_id
```

### Headers
```
Authorization: Bearer <jwt_token>
```

### URL Parameters
- `withdrawal_id` - ID penarikan (dari response create withdrawal)

### Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 15,
    "amount": 500000,
    "status": "pending",
    "bank_code": "BCA",
    "account_number": "1234567890",
    "account_holder_name": "John Doe",
    "created_at": "2024-04-18T12:00:00Z",
    "updated_at": "2024-04-18T12:05:00Z",
    "xendit_data": {
      "id": "5f7e8d9c0a1b2c3d4e5f6g7h",
      "status": "PENDING",
      "amount": 500000,
      "fee": 5500,
      ...
    }
  }
}
```

---

## XENDIT - RIWAYAT PENARIKAN

### Endpoint
```
GET /api/payment/withdraw-history?limit=10&offset=0
```

### Headers
```
Authorization: Bearer <jwt_token>
```

### Query Parameters
- `limit` - Jumlah data (default: 10)
- `offset` - Offset (default: 0)

### Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 15,
      "amount": 500000,
      "status": "success",
      "bank_code": "BCA",
      "account_number": "1234567890",
      "account_holder_name": "John Doe",
      "created_at": "2024-04-18T12:00:00Z",
      "updated_at": "2024-04-18T12:30:00Z"
    },
    ...
  ],
  "pagination": {
    "limit": 10,
    "offset": 0,
    "total": 25
  }
}
```

---

## WEBHOOK CALLBACKS

### Tripay Callback

**URL:** `POST /api/payment/callback/tripay`

**Headers yang dikirim Tripay:**
```
X-Callback-Signature: <signature>
Content-Type: application/json
```

**Body:**
```json
{
  "reference": "PULSA-1713446400000-1",
  "amount": 50000,
  "status": "PAID",
  "paid_at": "2024-04-18T12:05:00Z",
  ...
}
```

**Cara setup di Tripay Dashboard:**
1. Login ke https://dashboard.tripay.co.id
2. Settings → Webhook
3. Input Callback URL: `https://yourdomain.com/api/payment/callback/tripay`
4. Copy Private Key untuk verifikasi signature

---

### Xendit Callback

**URL:** `POST /api/payment/callback/xendit`

**Headers yang dikirim Xendit:**
```
X-Callback-Token: <signature>
Content-Type: application/json
```

**Body:**
```json
{
  "id": "5f7e8d9c0a1b2c3d4e5f6g7h",
  "external_id": "WITHDRAW-1713446400000-1",
  "amount": 500000,
  "status": "COMPLETED",
  ...
}
```

**Cara setup di Xendit Dashboard:**
1. Login ke https://dashboard.xendit.co
2. Settings → Webhooks
3. Input Callback URL: `https://yourdomain.com/api/payment/callback/xendit`
4. Select event: `disbursement.completed`, `disbursement.failed`

---

## ERROR HANDLING

### Common Error Responses

**400 Bad Request - Missing Fields**
```json
{
  "success": false,
  "message": "Data pulsa tidak lengkap (operator, phone_number, nominal)"
}
```

**403 Forbidden - Invalid Signature**
```json
{
  "success": false,
  "message": "Invalid signature"
}
```

**404 Not Found**
```json
{
  "success": false,
  "message": "Transaksi tidak ditemukan"
}
```

---

## Database Tables

Pastikan database memiliki table berikut:

### Payments
```sql
CREATE TABLE payments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  payment_method VARCHAR(50),
  reference VARCHAR(100) UNIQUE,
  status VARCHAR(20),
  type VARCHAR(20),
  qris_url TEXT,
  pay_code VARCHAR(50),
  paid_at TIMESTAMP,
  callback_data JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Pulsa Orders
```sql
CREATE TABLE pulsa_orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  payment_id INT,
  operator VARCHAR(50),
  phone_number VARCHAR(20),
  customer_name VARCHAR(100),
  nominal INT,
  price DECIMAL(12, 2),
  reference VARCHAR(100),
  status VARCHAR(20),
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Data Orders
```sql
CREATE TABLE data_orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  payment_id INT,
  operator VARCHAR(50),
  phone_number VARCHAR(20),
  package_name VARCHAR(100),
  nominal INT,
  price DECIMAL(12, 2),
  reference VARCHAR(100),
  status VARCHAR(20),
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Withdrawals
```sql
CREATE TABLE withdrawals (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  bank_code VARCHAR(50),
  account_number VARCHAR(50),
  account_holder_name VARCHAR(100),
  amount DECIMAL(12, 2),
  external_id VARCHAR(100) UNIQUE,
  xendit_id VARCHAR(100),
  status VARCHAR(20),
  description VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

## Environment Variables

Pastikan `.env` file sudah dikonfigurasi dengan:

```env
# Tripay
TRIPAY_API_KEY=your_api_key
TRIPAY_PRIVATE_KEY=your_private_key
TRIPAY_MERCHANT_CODE=your_merchant_code

# Xendit
XENDIT_API_KEY=your_api_key

# Callbacks
TRIPAY_CALLBACK_URL=https://yourdomain.com/api/payment/callback/tripay
XENDIT_CALLBACK_URL=https://yourdomain.com/api/payment/callback/xendit
```

---

## Testing

### Test Topup
```bash
curl -X POST http://localhost:3000/api/payment/topup \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100000,
    "customer_name": "Test User",
    "email": "test@example.com",
    "phone": "081234567890"
  }'
```

### Test Pulsa
```bash
curl -X POST http://localhost:3000/api/payment/pulsa \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "operator": "telkomsel",
    "phone_number": "081234567890",
    "nominal": 50000,
    "customer_name": "Test User"
  }'
```

### Test Withdrawal
```bash
curl -X POST http://localhost:3000/api/payment/withdraw \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "bank_code": "BCA",
    "account_number": "1234567890",
    "account_holder_name": "Test User",
    "amount": 500000
  }'
```

---

## Support & Resources

- Tripay Documentation: https://tripay.co.id/developer
- Xendit Documentation: https://xendit.io/docs
- GitHub Issues: [Project Repository]

