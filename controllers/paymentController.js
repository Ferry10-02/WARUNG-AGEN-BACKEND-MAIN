const tripay = require('../config/tripay');
const db = require('../config/db');
const tripayService = require('../services/tripayService');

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
// GENERAL - PAYMENT HISTORY
// ===================================================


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

