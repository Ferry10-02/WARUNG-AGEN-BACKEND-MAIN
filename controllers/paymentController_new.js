const tripay = require('../config/tripay');
const xendit = require('../config/xendit');
const db = require('../config/db');
const tripayService = require('../services/tripayService');
const xenditService = require('../services/xenditService');

// =============================================
// TRIPAY - TOPUP
// =============================================

/**
 * Create Top Up Order via Tripay QRIS
 */
exports.createTopupOrder = async (req, res, next) => {
  try {
    const { amount, customer_name, email, phone } = req.body;
    const user_id = req.user.id;

    if (!amount || amount < 10000) {
      return res.status(400).json({
        success: false,
        message: 'Minimum top up Rp 10.000'
      });
    }

    const reference = `TOPUP-${Date.now()}-${user_id}`;

    // Create payment record
    const [paymentResult] = await db.query(
      `INSERT INTO payments (user_id, amount, payment_method, reference, status, type) 
       VALUES (?, ?, ?, ?, 'pending', 'topup')`,
      [user_id, amount, 'tripay-qris', reference]
    );

    // Create QRIS via Tripay
    const tripayResponse = await tripay.createQr({
      amount,
      order_id: reference,
      description: 'Top Up Saldo',
      name: customer_name,
      email,
      phone
    });

    if (!tripayResponse.success) {
      // Delete payment record if Tripay fails
      await db.query('DELETE FROM payments WHERE id = ?', [paymentResult.insertId]);
      return res.status(400).json({
        success: false,
        message: tripayResponse.message
      });
    }

    // Update payment dengan QRIS URL
    await db.query(
      `UPDATE payments SET qris_url = ?, pay_code = ? WHERE id = ?`,
      [tripayResponse.qris_url, tripayResponse.pay_code, paymentResult.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Permintaan top up berhasil dibuat',
      payment_id: paymentResult.insertId,
      reference,
      amount,
      payment_url: tripayResponse.payment_url,
      qris_url: tripayResponse.qris_url,
      pay_code: tripayResponse.pay_code,
      expired_time: tripayResponse.expired_time,
      status: 'pending'
    });
  } catch (err) {
    next(err);
  }
};

// =============================================
// TRIPAY - PULSA
// =============================================

/**
 * Create Pulsa Order via Tripay QRIS
 */
exports.createPulsaOrder = async (req, res, next) => {
  try {
    const { operator, phone_number, customer_name, nominal, email, phone } = req.body;
    const user_id = req.user.id;

    if (!operator || !phone_number || !nominal) {
      return res.status(400).json({
        success: false,
        message: 'Data pulsa tidak lengkap (operator, phone_number, nominal)'
      });
    }

    // Create pulsa order via service
    const result = await tripayService.createPulsaOrder({
      user_id,
      operator,
      phone_number,
      nominal,
      customer_name: customer_name || 'Customer',
      email,
      phone: phone || phone_number
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

// =============================================
// TRIPAY - DATA
// =============================================

/**
 * Create Data Package Order via Tripay QRIS
 */
exports.createDataOrder = async (req, res, next) => {
  try {
    const { operator, phone_number, package_name, nominal, customer_name, email, phone } = req.body;
    const user_id = req.user.id;

    if (!operator || !phone_number || !package_name || !nominal) {
      return res.status(400).json({
        success: false,
        message: 'Data paket tidak lengkap (operator, phone_number, package_name, nominal)'
      });
    }

    // Create data order via service
    const result = await tripayService.createDataOrder({
      user_id,
      operator,
      phone_number,
      package_name,
      nominal,
      customer_name: customer_name || 'Customer',
      email,
      phone: phone || phone_number
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

// =============================================
// TRIPAY - VERIFY & CHECK STATUS
// =============================================

/**
 * Check Transaction Status
 */
exports.checkTransactionStatus = async (req, res, next) => {
  try {
    const { reference } = req.body;
    const user_id = req.user.id;

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'Reference tidak ditemukan'
      });
    }

    // Check ownership
    const [payment] = await db.query(
      `SELECT user_id FROM payments WHERE reference = ?`,
      [reference]
    );

    if (payment.length === 0 || payment[0].user_id !== user_id) {
      return res.status(403).json({
        success: false,
        message: 'Transaksi tidak ditemukan atau tidak akses'
      });
    }

    const result = await tripayService.checkTransactionStatus(reference);

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
};

/**
 * Verify Payment (alternative endpoint)
 */
exports.verifyPayment = async (req, res, next) => {
  try {
    const reference = req.params.reference;
    const user_id = req.user.id;

    // Check ownership
    const [payment] = await db.query(
      `SELECT * FROM payments WHERE reference = ? AND user_id = ?`,
      [reference, user_id]
    );

    if (payment.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaksi tidak ditemukan'
      });
    }

    const paymentData = payment[0];

    res.json({
      success: true,
      data: {
        reference: paymentData.reference,
        amount: paymentData.amount,
        status: paymentData.status,
        type: paymentData.type,
        paid_at: paymentData.paid_at,
        created_at: paymentData.created_at
      }
    });
  } catch (err) {
    next(err);
  }
};

// =============================================
// TRIPAY - WEBHOOK CALLBACK
// =============================================

/**
 * Tripay Webhook Callback
 */
exports.tripayCallback = async (req, res, next) => {
  try {
    const signature = req.headers['x-callback-signature'];
    const body = req.body;

    // Verify signature
    const verified = tripay.verifyCallback(signature, body);
    if (!verified) {
      console.warn('Invalid Tripay signature');
      return res.status(403).json({ success: false, message: 'Invalid signature' });
    }

    const { reference, amount, status: tripay_status } = body;

    // Check if payment is paid
    if (tripay_status === 'PAID' || tripay_status === 'paid') {
      // Process successful payment
      const result = await tripayService.processSuccessfulPayment(reference, body);

      if (result.success) {
        return res.json({ success: true, message: 'Callback processed' });
      } else {
        console.error('Failed to process callback:', result);
        return res.status(500).json({ success: false, message: result.message });
      }
    }

    res.json({ success: true, message: 'Callback received' });
  } catch (err) {
    console.error('Tripay callback error:', err);
    next(err);
  }
};

// =============================================
// XENDIT - WITHDRAWAL / TRANSFER
// =============================================

/**
 * Get Available Banks
 */
exports.getAvailableBanks = async (req, res, next) => {
  try {
    const result = await xenditService.getAvailableBanks();

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
};

/**
 * Verify Bank Account
 */
exports.verifyBankAccount = async (req, res, next) => {
  try {
    const { bank_code, account_number, account_name } = req.body;

    if (!bank_code || !account_number) {
      return res.status(400).json({
        success: false,
        message: 'Bank code dan account number diperlukan'
      });
    }

    const result = await xenditService.verifyBankAccount({
      bank_code,
      account_number,
      account_name
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
};

/**
 * Create Withdrawal Request (Transfer ke Bank Account)
 */
exports.createWithdrawal = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { bank_code, account_number, account_holder_name, amount, description } = req.body;

    if (!bank_code || !account_number || !account_holder_name || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Data penarikan tidak lengkap'
      });
    }

    const result = await xenditService.createWithdrawal({
      user_id,
      bank_code,
      account_number,
      account_holder_name,
      amount,
      description
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

/**
 * Check Withdrawal Status
 */
exports.checkWithdrawalStatus = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const withdrawal_id = req.params.withdrawal_id;

    // Check ownership
    const [withdrawal] = await db.query(
      `SELECT user_id FROM withdrawals WHERE id = ?`,
      [withdrawal_id]
    );

    if (withdrawal.length === 0 || withdrawal[0].user_id !== user_id) {
      return res.status(403).json({
        success: false,
        message: 'Penarikan tidak ditemukan atau tidak ada akses'
      });
    }

    const result = await xenditService.checkWithdrawalStatus(withdrawal_id);

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
};

/**
 * Get Withdrawal History
 */
exports.getWithdrawalHistory = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { limit = 10, offset = 0 } = req.query;

    const result = await xenditService.getWithdrawalHistory(
      user_id,
      parseInt(limit),
      parseInt(offset)
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
};

// =============================================
// XENDIT - WEBHOOK CALLBACK
// =============================================

/**
 * Xendit Webhook Callback for Disbursement
 */
exports.xenditCallback = async (req, res, next) => {
  try {
    const xSignatureToken = req.headers['x-callback-token'] || req.headers['x-signature-token'];
    const body = req.body;

    // Verify webhook
    const verified = xendit.verifyWebhook(xSignatureToken, body);
    if (!verified) {
      console.warn('Invalid Xendit signature');
      return res.status(403).json({ success: false, message: 'Invalid signature' });
    }

    const { external_id, status } = body;

    if (!external_id) {
      return res.status(400).json({ success: false, message: 'external_id not provided' });
    }

    // Get withdrawal by external ID
    const [withdrawal] = await db.query(
      `SELECT * FROM withdrawals WHERE external_id = ?`,
      [external_id]
    );

    if (withdrawal.length > 0) {
      const w = withdrawal[0];
      let dbStatus = w.status;

      // Map Xendit status to our status
      if (status === 'COMPLETED') {
        dbStatus = 'success';
      } else if (status === 'FAILED') {
        dbStatus = 'failed';
        // Return funds to wallet if failed
        const saldo_before = await db.query(
          `SELECT saldo_utama FROM wallets WHERE user_id = ?`,
          [w.user_id]
        );

        if (saldo_before[0].length > 0) {
          await db.query(
            `UPDATE wallets SET saldo_utama = saldo_utama + ? WHERE user_id = ?`,
            [w.amount, w.user_id]
          );
        }
      }

      // Update withdrawal status
      await db.query(
        `UPDATE withdrawals SET status = ?, updated_at = NOW() WHERE id = ?`,
        [dbStatus, w.id]
      );
    }

    res.json({ success: true, message: 'Callback received' });
  } catch (err) {
    console.error('Xendit callback error:', err);
    next(err);
  }
};

// =============================================
// GENERAL - PAYMENT HISTORY
// =============================================

/**
 * Get User Payment History
 */
exports.listUserPayments = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { type = null, limit = 10, offset = 0 } = req.query;

    let query = `SELECT id, reference, amount, payment_method, type, status, created_at, paid_at FROM payments WHERE user_id = ?`;
    const params = [user_id];

    if (type && ['topup', 'pulsa', 'data'].includes(type)) {
      query += ` AND type = ?`;
      params.push(type);
    }

    query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [payments] = await db.query(query, params);

    // Get total count
    let countQuery = `SELECT COUNT(*) as count FROM payments WHERE user_id = ?`;
    const countParams = [user_id];

    if (type && ['topup', 'pulsa', 'data'].includes(type)) {
      countQuery += ` AND type = ?`;
      countParams.push(type);
    }

    const [countResult] = await db.query(countQuery, countParams);

    res.json({
      success: true,
      data: payments,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: countResult[0].count
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Payment Details
 */
exports.getPaymentDetails = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { reference } = req.params;

    const [payment] = await db.query(
      `SELECT * FROM payments WHERE reference = ? AND user_id = ?`,
      [reference, user_id]
    );

    if (payment.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment tidak ditemukan'
      });
    }

    const paymentData = payment[0];

    // Get related order details
    let relatedData = null;

    if (paymentData.type === 'pulsa') {
      const [pulsa] = await db.query(
        `SELECT * FROM pulsa_orders WHERE reference = ?`,
        [reference]
      );
      if (pulsa.length > 0) {
        relatedData = pulsa[0];
      }
    } else if (paymentData.type === 'data') {
      const [data] = await db.query(
        `SELECT * FROM data_orders WHERE reference = ?`,
        [reference]
      );
      if (data.length > 0) {
        relatedData = data[0];
      }
    }

    res.json({
      success: true,
      data: {
        payment: paymentData,
        related: relatedData
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = exports;
