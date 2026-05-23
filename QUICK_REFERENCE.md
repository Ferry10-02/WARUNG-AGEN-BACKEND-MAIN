# QUICK REFERENCE - Tripay & Xendit Implementation

## File Structure

```
config/
├── tripay.js          # Tripay API client
└── xendit.js          # Xendit API client

services/
├── tripayService.js   # Tripay business logic
└── xenditService.js   # Xendit business logic

controllers/
└── paymentController.js  # All payment endpoints

routes/
└── paymentRoutes.js   # Payment routes

DATABASE_MIGRATION_TRIPAY_XENDIT.sql  # Database schema
PAYMENT_API_DOCS.md                   # Full API documentation
SETUP_GUIDE.md                        # Implementation guide
```

## Key Files & Functions

### 1. Config - Tripay (config/tripay.js)

| Function | Purpose |
|----------|---------|
| `createQr()` | Generate QRIS for payment |
| `buyPulsa()` | Create pulsa order with QRIS |
| `buyData()` | Create data order with QRIS |
| `checkTransaction()` | Check payment status |
| `verifyCallback()` | Verify webhook signature |

**Usage:**
```javascript
const tripay = require('../config/tripay');

// Create QRIS for top-up
const result = await tripay.createQr({
  amount: 100000,
  order_id: 'TOPUP-123',
  description: 'Top Up Saldo'
});
```

### 2. Config - Xendit (config/xendit.js)

| Function | Purpose |
|----------|---------|
| `createDisbursement()` | Create transfer/withdrawal |
| `getDisbursement()` | Get transfer status by ID |
| `getDisbursementByExternalId()` | Get transfer by external ID |
| `getBankCodes()` | List available banks |
| `verifyBankAccount()` | Verify bank account name |
| `verifyWebhook()` | Verify webhook signature |

**Usage:**
```javascript
const xendit = require('../config/xendit');

// Create withdrawal
const result = await xendit.createDisbursement({
  external_id: 'WITHDRAW-123',
  bank_code: 'BCA',
  account_number: '1234567890',
  amount: 500000,
  recipient_name: 'John Doe'
});
```

### 3. Service - Tripay (services/tripayService.js)

| Function | Purpose |
|----------|---------|
| `createPulsaOrder()` | Create pulsa order + DB record |
| `createDataOrder()` | Create data order + DB record |
| `checkTransactionStatus()` | Check status in DB & Tripay |
| `processSuccessfulPayment()` | Update DB on successful payment |

**Usage:**
```javascript
const tripayService = require('../services/tripayService');

// Create pulsa order
const result = await tripayService.createPulsaOrder({
  user_id: 1,
  operator: 'telkomsel',
  phone_number: '081234567890',
  nominal: 50000,
  customer_name: 'John Doe'
});
```

### 4. Service - Xendit (services/xenditService.js)

| Function | Purpose |
|----------|---------|
| `createWithdrawal()` | Create withdrawal + DB record + wallet update |
| `checkWithdrawalStatus()` | Check withdrawal status + handle reversal |
| `getWithdrawalHistory()` | Get user withdrawal history |
| `verifyBankAccount()` | Verify bank account |
| `getAvailableBanks()` | Get list of banks |

**Usage:**
```javascript
const xenditService = require('../services/xenditService');

// Create withdrawal
const result = await xenditService.createWithdrawal({
  user_id: 1,
  bank_code: 'BCA',
  account_number: '1234567890',
  account_holder_name: 'John Doe',
  amount: 500000
});
```

### 5. Controller - Payment (controllers/paymentController.js)

#### Top Up Endpoints
```javascript
// Create top-up order
exports.createTopupOrder(req, res, next)

// Check status
exports.checkTransactionStatus(req, res, next)
exports.verifyPayment(req, res, next)
```

#### Pulsa Endpoints
```javascript
// Create pulsa order
exports.createPulsaOrder(req, res, next)
```

#### Data Endpoints
```javascript
// Create data order
exports.createDataOrder(req, res, next)
```

#### Withdrawal Endpoints
```javascript
// Get available banks
exports.getAvailableBanks(req, res, next)

// Verify account
exports.verifyBankAccount(req, res, next)

// Create withdrawal
exports.createWithdrawal(req, res, next)

// Check status
exports.checkWithdrawalStatus(req, res, next)

// Get history
exports.getWithdrawalHistory(req, res, next)
```

#### Webhook Endpoints
```javascript
// Tripay callback
exports.tripayCallback(req, res, next)

// Xendit callback
exports.xenditCallback(req, res, next)
```

#### General Endpoints
```javascript
// Payment history
exports.listUserPayments(req, res, next)

// Payment details
exports.getPaymentDetails(req, res, next)
```

## API Routes Summary

### Base URL
```
POST/GET /api/payment/...
```

### Tripay Routes
```
POST   /topup                    → Create top-up
POST   /pulsa                    → Create pulsa
POST   /data                     → Create data
POST   /check-status             → Check status
GET    /verify/:reference        → Verify payment
POST   /callback/tripay          → Webhook
```

### Xendit Routes
```
GET    /banks                    → List banks
POST   /verify-account           → Verify account
POST   /withdraw                 → Create withdrawal
GET    /withdraw/:withdrawal_id  → Check status
GET    /withdraw-history         → Get history
POST   /callback/xendit          → Webhook
```

### General Routes
```
GET    /history                  → Payment history
GET    /:reference               → Payment details
```

## Database Tables

### payments
```sql
id | user_id | amount | reference | status | type | created_at
```

### pulsa_orders
```sql
id | user_id | payment_id | operator | phone_number | nominal | status
```

### data_orders
```sql
id | user_id | payment_id | operator | package_name | nominal | status
```

### withdrawals
```sql
id | user_id | bank_code | account_number | amount | external_id | xendit_id | status
```

### wallets
```sql
id | user_id | saldo_utama | created_at
```

### wallet_logs
```sql
id | user_id | tipe | amount | saldo_sebelum | saldo_sesudah | status
```

## Flow Diagrams

### Top Up Flow
```
User → POST /topup → Controller → Service → Tripay API
                        ↓
                    Create DB record
                        ↓
                    Return QRIS URL
                        ↓
User scans QRIS → Tripay processes payment
                        ↓
                    Tripay webhook → Controller
                        ↓
                    Service: Process payment
                        ↓
                    Update DB + Wallet + Notification
```

### Pulsa Flow
```
User → POST /pulsa → Controller → Service → Check pricing
                        ↓
                    Create payment record
                        ↓
                    Create pulsa order
                        ↓
                    Call Tripay.buyPulsa()
                        ↓
                    Return QRIS URL
                        ↓
User pays via QRIS → Tripay webhook
                        ↓
                    Service: Process payment
                        ↓
                    Update DB + Mark as success
                        ↓
                    Pulsa auto-sent by Tripay
```

### Withdrawal Flow
```
User → GET /banks → List available banks
         ↓
      User selects bank
         ↓
      POST /verify-account → Verify nama rekening
         ↓
      POST /withdraw → Controller → Service
         ↓
      Check saldo wallet
         ↓
      Verify bank account
         ↓
      Create Xendit disbursement
         ↓
      Update DB + Deduct wallet
         ↓
      Return withdrawal ID
         ↓
Xendit processes transfer
         ↓
      Xendit webhook
         ↓
      Service: Update status
         ↓
      If failed: Reverse wallet
         ↓
      Send notification
```

## Common Status Values

### Payment Status
- `pending` - Menunggu pembayaran
- `paid` - Pembayaran berhasil
- `expired` - Waktu pembayaran habis
- `failed` - Pembayaran gagal

### Pulsa/Data Status
- `pending` - Menunggu pembayaran
- `processing` - Sedang diproses
- `success` - Berhasil dikirim
- `failed` - Gagal

### Withdrawal Status
- `pending` - Sedang diproses
- `success` - Transfer berhasil
- `failed` - Transfer gagal

## Error Handling

### Common Errors
```json
{
  "success": false,
  "message": "Error description"
}
```

### By HTTP Status
```
400 - Bad request / Validation error
401 - Unauthorized (missing JWT)
403 - Forbidden (invalid signature)
404 - Not found
500 - Server error
```

## Testing Commands

### Test Top Up
```bash
curl -X POST http://localhost:3000/api/payment/topup \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":100000,"customer_name":"Test"}'
```

### Test Pulsa
```bash
curl -X POST http://localhost:3000/api/payment/pulsa \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"operator":"telkomsel","phone_number":"081234567890","nominal":50000}'
```

### Test Banks List
```bash
curl -X GET http://localhost:3000/api/payment/banks \
  -H "Authorization: Bearer TOKEN"
```

### Test Withdrawal
```bash
curl -X POST http://localhost:3000/api/payment/withdraw \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"bank_code":"BCA","account_number":"1234567890","account_holder_name":"Test","amount":500000}'
```

## Environment Variables

```env
# Tripay
TRIPAY_API_KEY=xxx
TRIPAY_PRIVATE_KEY=xxx
TRIPAY_MERCHANT_CODE=xxx

# Xendit
XENDIT_API_KEY=xxx

# Callbacks
TRIPAY_CALLBACK_URL=https://yourdomain.com/api/payment/callback/tripay
XENDIT_CALLBACK_URL=https://yourdomain.com/api/payment/callback/xendit
```

## Useful SQL Queries

### Get payment details
```sql
SELECT * FROM payments WHERE reference = 'PULSA-xxx';
```

### Get user's total top-up
```sql
SELECT SUM(amount) as total FROM payments 
WHERE user_id = 1 AND type = 'topup' AND status = 'paid';
```

### Get withdrawal history
```sql
SELECT * FROM withdrawals WHERE user_id = 1 
ORDER BY created_at DESC LIMIT 10;
```

### Check pending transactions
```sql
SELECT * FROM payments WHERE status = 'pending' 
AND created_at < NOW() - INTERVAL 24 HOUR;
```

## Tips & Tricks

1. **Testing Webhooks Locally**: Use Ngrok to expose local server
2. **Debug Payment Flow**: Check wallet_logs table for all changes
3. **Check Signatures**: Log webhook body and signature for debugging
4. **Pricing Updates**: Update pricing table regularly from provider
5. **Monitoring**: Monitor transaction volume and failure rates
6. **Reconciliation**: Daily reconciliation with Tripay/Xendit reports

---

**Quick Links**
- [Full API Documentation](PAYMENT_API_DOCS.md)
- [Setup Guide](SETUP_GUIDE.md)
- [Database Migration](DATABASE_MIGRATION_TRIPAY_XENDIT.sql)
