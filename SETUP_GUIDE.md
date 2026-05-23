# SETUP GUIDE - Tripay & Xendit Integration

Panduan lengkap untuk setup dan mengintegrasikan Tripay (Pulsa & Data) dan Xendit (Transfer) ke dalam sistem.

## Prerequisites

- Node.js v14+
- MySQL 5.7+
- npm atau yarn
- Akun Tripay (https://tripay.co.id)
- Akun Xendit (https://xendit.co)

## Step 1: Daftar ke Tripay

1. Kunjungi https://dashboard.tripay.co.id
2. Daftar dengan email dan password Anda
3. Verifikasi email Anda
4. Lengkapi data merchant:
   - Nama Bisnis
   - Nomor NPWP (optional)
   - Rekening Bank
5. Dapatkan credentials:
   - **API Key** (dari Settings → API Keys)
   - **Private Key** (dari Settings → API Keys)
   - **Merchant Code** (ditampilkan di dashboard)

## Step 2: Daftar ke Xendit

1. Kunjungi https://dashboard.xendit.co
2. Daftar dengan email dan password Anda
3. Verifikasi email Anda
4. Lengkapi KYC (Know Your Customer)
5. Dapatkan **API Secret Key** dari Settings → API Keys

## Step 3: Konfigurasi Environment Variables

1. Copy file `.env.example` ke `.env`:
```bash
cp .env.example .env
```

2. Edit `.env` dan isi dengan credentials Tripay dan Xendit:
```env
# Tripay Configuration
TRIPAY_API_KEY=your_tripay_api_key_here
TRIPAY_PRIVATE_KEY=your_tripay_private_key_here
TRIPAY_MERCHANT_CODE=your_merchant_code_here

# Xendit Configuration  
XENDIT_API_KEY=your_xendit_api_key_here

# Callback URLs (sesuaikan dengan domain Anda)
TRIPAY_CALLBACK_URL=https://yourdomain.com/api/payment/callback/tripay
XENDIT_CALLBACK_URL=https://yourdomain.com/api/payment/callback/xendit
```

## Step 4: Setup Database

1. Jalankan SQL migration untuk membuat table-table yang diperlukan:
```bash
mysql -h localhost -u root -p warung_agen < DATABASE_MIGRATION_TRIPAY_XENDIT.sql
```

Atau jika menggunakan GUI (phpMyAdmin):
1. Buka phpMyAdmin
2. Select database `warung_agen_db`
3. Tab SQL
4. Copy paste isi dari `DATABASE_MIGRATION_TRIPAY_XENDIT.sql`
5. Execute

## Step 5: Verifikasi Instalasi Dependencies

Pastikan semua dependencies sudah terinstall:
```bash
npm install
```

Jika ada yang belum, install axios untuk HTTP requests:
```bash
npm install axios
```

## Step 6: Setup Tripay Webhook

1. Login ke https://dashboard.tripay.co.id
2. Settings → Webhooks
3. Tambah webhook baru:
   - **Callback URL:** `https://yourdomain.com/api/payment/callback/tripay`
   - **Event:** Pilih semua event (Payment Received, dll)
4. Simpan dan catat **Private Key** untuk verifikasi signature

## Step 7: Setup Xendit Webhook

1. Login ke https://dashboard.xendit.co  
2. Settings → Webhooks
3. Tambah webhook baru:
   - **Webhook URL:** `https://yourdomain.com/api/payment/callback/xendit`
   - **Events:** Pilih `disbursement.completed` dan `disbursement.failed`
4. Simpan

## Step 8: Testing Endpoints

### Test Top Up (Tripay)
```bash
curl -X POST http://localhost:3000/api/payment/topup \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100000,
    "customer_name": "Test User",
    "email": "test@example.com",
    "phone": "081234567890"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Permintaan top up berhasil dibuat",
  "payment_id": 1,
  "reference": "TOPUP-1713446400000-1",
  "amount": 100000,
  "qris_url": "https://...",
  "status": "pending"
}
```

### Test Pulsa (Tripay)
```bash
curl -X POST http://localhost:3000/api/payment/pulsa \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "operator": "telkomsel",
    "phone_number": "081234567890",
    "nominal": 50000,
    "customer_name": "Test User"
  }'
```

### Test Get Available Banks (Xendit)
```bash
curl -X GET http://localhost:3000/api/payment/banks \
  -H "Authorization: Bearer <your_jwt_token>"
```

### Test Create Withdrawal (Xendit)
```bash
curl -X POST http://localhost:3000/api/payment/withdraw \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "bank_code": "BCA",
    "account_number": "1234567890",
    "account_holder_name": "Test User",
    "amount": 500000
  }'
```

## Step 9: Check Logs

Monitor aplikasi untuk memastikan semuanya berjalan:

```bash
# Terminal 1 - Jalankan server
npm run dev

# Terminal 2 - Monitor logs
tail -f logs/application.log
```

## Struktur Folder Implementation

```
warung_agen_nodejs/
├── config/
│   ├── tripay.js                 ← Updated with full API implementation
│   └── xendit.js                 ← NEW Xendit API integration
├── services/
│   ├── tripayService.js          ← NEW Tripay business logic
│   └── xenditService.js          ← NEW Xendit business logic
├── controllers/
│   └── paymentController.js      ← Updated with all endpoints
├── routes/
│   └── paymentRoutes.js          ← Updated with new routes
├── .env.example                  ← Updated with Tripay/Xendit configs
├── DATABASE_MIGRATION_TRIPAY_XENDIT.sql  ← NEW Database migration
├── PAYMENT_API_DOCS.md           ← NEW Complete API documentation
└── SETUP_GUIDE.md                ← This file
```

## API Endpoints Summary

### Tripay Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/payment/topup` | Create top-up order |
| POST | `/api/payment/pulsa` | Create pulsa order |
| POST | `/api/payment/data` | Create data order |
| POST | `/api/payment/check-status` | Check transaction status |
| GET | `/api/payment/verify/:reference` | Verify payment |
| POST | `/api/payment/callback/tripay` | Tripay webhook |

### Xendit Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/payment/banks` | Get available banks |
| POST | `/api/payment/verify-account` | Verify bank account |
| POST | `/api/payment/withdraw` | Create withdrawal |
| GET | `/api/payment/withdraw/:id` | Check withdrawal status |
| GET | `/api/payment/withdraw-history` | Get withdrawal history |
| POST | `/api/payment/callback/xendit` | Xendit webhook |

### General Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/payment/history` | Get payment history |
| GET | `/api/payment/:reference` | Get payment details |

## Security Best Practices

1. **Signature Verification**: Semua webhook sudah diverifikasi signature-nya
2. **JWT Authentication**: Semua endpoint memerlukan JWT token (kecuali webhook)
3. **HTTPS Only**: Pastikan gunakan HTTPS untuk production
4. **Sensitive Data**: Jangan commit credentials ke git, gunakan environment variables
5. **Rate Limiting**: Middleware sudah ada di server untuk rate limiting

## Troubleshooting

### Error: "Gagal terhubung ke Tripay"
- Verifikasi API Key dan Private Key di `.env`
- Pastikan domain callback URL sudah benar di Tripay dashboard
- Cek internet connection

### Error: "Invalid signature"
- Pastikan Private Key Tripay sudah benar
- Webhook callback body harus raw JSON
- Pastikan Tripay dashboard webhook URL sesuai

### Error: "Xendit API key invalid"
- Copy API key dengan benar dari Xendit dashboard
- Pastikan API key sudah activated
- Jangan tambahkan spasi di awal/akhir

### Error: "Saldo tidak cukup"
- User harus melakukan top-up terlebih dahulu
- Verifikasi saldo di wallet table di database

### Webhook tidak trigger
- Pastikan callback URL public dan bisa diakses dari internet
- Untuk local testing, gunakan Ngrok:
  ```bash
  ngrok http 3000
  # Gunakan URL dari ngrok untuk webhook setup
  ```

## Monitoring & Logging

### Check Payment Status
```sql
SELECT * FROM payments WHERE reference = 'PULSA-xxxx';
```

### Check Withdrawal Status
```sql
SELECT * FROM withdrawals WHERE external_id = 'WITHDRAW-xxxx';
```

### View Payment by User
```sql
SELECT * FROM payments WHERE user_id = 1 ORDER BY created_at DESC;
```

### View Wallet Logs
```sql
SELECT * FROM wallet_logs WHERE user_id = 1 ORDER BY created_at DESC;
```

## Common Use Cases

### 1. User melakukan Top Up
1. POST `/api/payment/topup` → Generate QRIS
2. User scan QRIS dan bayar
3. Tripay kirim webhook callback
4. Sistem update payment status → paid
5. Sistem tambah saldo wallet
6. User melihat saldo bertambah

### 2. User membeli Pulsa
1. GET `/api/payment/banks` → List banks
2. POST `/api/payment/pulsa` → Create pulsa order + QRIS
3. User bayar via QRIS
4. Tripay kirim webhook
5. Sistem update status → success
6. Pulsa terkirim otomatis ke nomor tujuan

### 3. User melakukan Withdrawal
1. GET `/api/payment/banks` → List banks
2. POST `/api/payment/verify-account` → Verify rekening
3. POST `/api/payment/withdraw` → Create withdrawal
4. Saldo wallet otomatis berkurang
5. Xendit proses transfer ke bank
6. Xendit kirim webhook saat transfer berhasil/gagal
7. Sistem update withdrawal status

## FAQ

**Q: Berapa biaya transaksi?**
A: Tergantung pricing agreement dengan Tripay dan Xendit. Biasa 1-2% untuk pulsa, flat untuk transfer.

**Q: Apakah ada minimum saldo untuk top-up?**
A: Ya, minimum Rp 10.000 untuk top-up.

**Q: Berapa lama pulsa terkirim?**
A: Instant, biasanya 1-5 detik setelah pembayaran confirmed.

**Q: Apakah bisa refund?**
A: Tergantung policy Tripay. Jika gagal, akan ada automatic reversal.

**Q: Bagaimana jika webhook gagal dikirim?**
A: Xendit/Tripay akan retry beberapa kali. Bisa juga manual check via API.

## Support & Resources

- Tripay Docs: https://tripay.co.id/developer
- Xendit Docs: https://xendit.io/docs  
- GitHub Issues: [Repo Link]
- Email Support: support@yourdomain.com

---

**Last Updated:** April 2024  
**Version:** 1.0.0
