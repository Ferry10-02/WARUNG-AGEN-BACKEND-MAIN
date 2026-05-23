const tripay = require('../config/tripay');
const db = require('../config/db');

/**
 * Service untuk handle Tripay Pulsa transactions
 */

/**
 * Create Pulsa Order
 */
exports.createPulsaOrder = async ({
  user_id,
  operator,
  phone_number,
  nominal,
  customer_name,
  email,
  phone
}) => {
  try {
    // Validate input
    if (!operator || !phone_number || !nominal) {
      return {
        success: false,
        message: 'Data pulsa tidak lengkap'
      };
    }

    if (nominal < 5000) {
      return {
        success: false,
        message: 'Minimum pembelian pulsa Rp 5.000'
      };
    }

    // Get price dari pricing table (jika ada) atau gunakan nominal
    const [pricingResult] = await db.query(
      `SELECT price FROM pulsa_pricing WHERE operator = ? AND nominal = ? LIMIT 1`,
      [operator.toLowerCase(), nominal]
    );

    const price = pricingResult.length > 0 ? pricingResult[0].price : nominal;

    // Generate reference
    const reference = `PULSA-${Date.now()}-${user_id}`;

    // Create payment record
    const [paymentResult] = await db.query(
      `INSERT INTO payments (user_id, amount, payment_method, reference, status, type) 
       VALUES (?, ?, ?, ?, 'pending', 'pulsa')`,
      [user_id, price, 'tripay-qris', reference]
    );

    // Create pulsa order record
    const [pulsaResult] = await db.query(
      `INSERT INTO pulsa_orders (user_id, payment_id, operator, phone_number, customer_name, nominal, price, reference, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [user_id, paymentResult.insertId, operator.toLowerCase(), phone_number, customer_name, nominal, price, reference]
    );

    // Create QRIS via Tripay
    const tripayResponse = await tripay.buyPulsa({
      phone_number,
      operator,
      nominal,
      customer_name,
      email,
      phone: phone || phone_number,
      reference
    });

    if (!tripayResponse.success) {
      // Delete created records if Tripay fails
      await db.query('DELETE FROM pulsa_orders WHERE id = ?', [pulsaResult.insertId]);
      await db.query('DELETE FROM payments WHERE id = ?', [paymentResult.insertId]);

      return {
        success: false,
        message: tripayResponse.message
      };
    }

    // Update payment dengan QRIS URL
    await db.query(
      `UPDATE payments SET qris_url = ?, pay_code = ? WHERE id = ?`,
      [tripayResponse.qris_url, tripayResponse.pay_code, paymentResult.insertId]
    );

    return {
      success: true,
      message: 'Order pulsa berhasil dibuat',
      payment_id: paymentResult.insertId,
      pulsa_order_id: pulsaResult.insertId,
      reference,
      amount: price,
      operator,
      phone_number,
      nominal,
      payment_url: tripayResponse.payment_url,
      qris_url: tripayResponse.qris_url,
      pay_code: tripayResponse.pay_code,
      expired_time: tripayResponse.expired_time,
      status: 'pending'
    };
  } catch (error) {
    console.error('Tripay Service - createPulsaOrder error:', error);
    return {
      success: false,
      message: 'Gagal membuat order pulsa: ' + error.message
    };
  }
};

/**
 * Create Data Package Order
 */
exports.createDataOrder = async ({
  user_id,
  operator,
  phone_number,
  package_name,
  nominal,
  customer_name,
  email,
  phone
}) => {
  try {
    // Validate input
    if (!operator || !phone_number || !package_name || !nominal) {
      return {
        success: false,
        message: 'Data paket tidak lengkap'
      };
    }

    if (nominal < 5000) {
      return {
        success: false,
        message: 'Minimum pembelian paket data Rp 5.000'
      };
    }

    // Get price dari pricing table (jika ada) atau gunakan nominal
    const [pricingResult] = await db.query(
      `SELECT price FROM data_pricing WHERE operator = ? AND package_name = ? LIMIT 1`,
      [operator.toLowerCase(), package_name]
    );

    const price = pricingResult.length > 0 ? pricingResult[0].price : nominal;

    // Generate reference
    const reference = `DATA-${Date.now()}-${user_id}`;

    // Create payment record
    const [paymentResult] = await db.query(
      `INSERT INTO payments (user_id, amount, payment_method, reference, status, type) 
       VALUES (?, ?, ?, ?, 'pending', 'data')`,
      [user_id, price, 'tripay-qris', reference]
    );

    // Create data order record
    const [dataResult] = await db.query(
      `INSERT INTO data_orders (user_id, payment_id, operator, phone_number, package_name, nominal, price, reference, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [user_id, paymentResult.insertId, operator.toLowerCase(), phone_number, package_name, nominal, price, reference]
    );

    // Create QRIS via Tripay
    const tripayResponse = await tripay.buyData({
      phone_number,
      operator,
      package_name,
      nominal,
      customer_name,
      email,
      phone: phone || phone_number,
      reference
    });

    if (!tripayResponse.success) {
      // Delete created records if Tripay fails
      await db.query('DELETE FROM data_orders WHERE id = ?', [dataResult.insertId]);
      await db.query('DELETE FROM payments WHERE id = ?', [paymentResult.insertId]);

      return {
        success: false,
        message: tripayResponse.message
      };
    }

    // Update payment dengan QRIS URL
    await db.query(
      `UPDATE payments SET qris_url = ?, pay_code = ? WHERE id = ?`,
      [tripayResponse.qris_url, tripayResponse.pay_code, paymentResult.insertId]
    );

    return {
      success: true,
      message: 'Order paket data berhasil dibuat',
      payment_id: paymentResult.insertId,
      data_order_id: dataResult.insertId,
      reference,
      amount: price,
      operator,
      phone_number,
      package_name,
      nominal,
      payment_url: tripayResponse.payment_url,
      qris_url: tripayResponse.qris_url,
      pay_code: tripayResponse.pay_code,
      expired_time: tripayResponse.expired_time,
      status: 'pending'
    };
  } catch (error) {
    console.error('Tripay Service - createDataOrder error:', error);
    return {
      success: false,
      message: 'Gagal membuat order paket data: ' + error.message
    };
  }
};

/**
 * Check Transaction Status
 */
exports.checkTransactionStatus = async (reference) => {
  try {
    // Cek di database terlebih dahulu
    const [payment] = await db.query(
      `SELECT id, user_id, amount, status, payment_method, type FROM payments WHERE reference = ?`,
      [reference]
    );

    if (payment.length === 0) {
      return {
        success: false,
        message: 'Transaksi tidak ditemukan'
      };
    }

    const paymentData = payment[0];

    // Jika sudah paid/success, tidak perlu cek ke Tripay
    if (paymentData.status === 'paid' || paymentData.status === 'success') {
      return {
        success: true,
        data: {
          reference,
          amount: paymentData.amount,
          status: paymentData.status,
          type: paymentData.type
        }
      };
    }

    // Cek status ke Tripay API
    const tripayResponse = await tripay.checkTransaction(reference);

    if (tripayResponse.success) {
      const tripayStatus = tripayResponse.data.status;
      let dbStatus = 'pending';

      if (tripayStatus === 'PAID' || tripayStatus === 'paid') {
        dbStatus = 'paid';
      } else if (tripayStatus === 'EXPIRED') {
        dbStatus = 'expired';
      } else if (tripayStatus === 'FAILED') {
        dbStatus = 'failed';
      }

      // Update status if changed
      if (dbStatus !== paymentData.status) {
        await db.query(
          `UPDATE payments SET status = ? WHERE reference = ?`,
          [dbStatus, reference]
        );
      }

      return {
        success: true,
        data: {
          reference,
          amount: paymentData.amount,
          status: dbStatus,
          type: paymentData.type,
          tripay_data: tripayResponse.data
        }
      };
    }

    return {
      success: true,
      data: {
        reference,
        amount: paymentData.amount,
        status: paymentData.status,
        type: paymentData.type
      }
    };
  } catch (error) {
    console.error('Tripay Service - checkTransactionStatus error:', error);
    return {
      success: false,
      message: 'Gagal mengecek status transaksi: ' + error.message
    };
  }
};

/**
 * Process successful payment (callback handler)
 */
exports.processSuccessfulPayment = async (reference, tripayData) => {
  try {
    // Get payment info
    const [payment] = await db.query(
      `SELECT id, user_id, amount, type FROM payments WHERE reference = ?`,
      [reference]
    );

    if (payment.length === 0) {
      return {
        success: false,
        message: 'Payment not found'
      };
    }

    const paymentData = payment[0];
    const user_id = paymentData.user_id;
    const amount = paymentData.amount;
    const type = paymentData.type;

    // Update payment status
    await db.query(
      `UPDATE payments SET status = 'paid', paid_at = NOW(), callback_data = ? WHERE reference = ?`,
      [JSON.stringify(tripayData), reference]
    );

    if (type === 'topup') {
      // Add to wallet
      const [wallet] = await db.query(
        `SELECT saldo_utama FROM wallets WHERE user_id = ?`,
        [user_id]
      );

      const saldo_sebelum = wallet.length > 0 ? wallet[0].saldo_utama : 0;
      const saldo_sesudah = saldo_sebelum + amount;

      // Create wallet log
      await db.query(
        `INSERT INTO wallet_logs (user_id, tipe, amount, saldo_sebelum, saldo_sesudah, reference, status) 
         VALUES (?, 'topup', ?, ?, ?, ?, 'success')`,
        [user_id, amount, saldo_sebelum, saldo_sesudah, reference]
      );

      // Update wallet
      if (wallet.length > 0) {
        await db.query(
          `UPDATE wallets SET saldo_utama = saldo_utama + ? WHERE user_id = ?`,
          [amount, user_id]
        );
      } else {
        await db.query(
          `INSERT INTO wallets (user_id, saldo_utama) VALUES (?, ?)`,
          [user_id, amount]
        );
      }
    } else if (type === 'pulsa') {
      // Mark pulsa order as paid
      await db.query(
        `UPDATE pulsa_orders SET status = 'processing' WHERE reference = ?`,
        [reference]
      );
    } else if (type === 'data') {
      // Mark data order as paid
      await db.query(
        `UPDATE data_orders SET status = 'processing' WHERE reference = ?`,
        [reference]
      );
    }

    // Create notification
    const messageMap = {
      topup: `Top up sebesar Rp${amount.toLocaleString('id-ID')} berhasil diproses`,
      pulsa: `Pembelian pulsa sebesar Rp${amount.toLocaleString('id-ID')} berhasil diproses`,
      data: `Pembelian paket data sebesar Rp${amount.toLocaleString('id-ID')} berhasil diproses`
    };

    await db.query(
      `INSERT INTO notifications (user_id, tipe, judul, pesan) 
       VALUES (?, 'payment', 'Pembayaran Berhasil', ?)`,
      [user_id, messageMap[type] || 'Pembayaran berhasil diproses']
    );

    return {
      success: true,
      message: 'Payment processed successfully'
    };
  } catch (error) {
    console.error('Tripay Service - processSuccessfulPayment error:', error);
    return {
      success: false,
      message: 'Failed to process payment: ' + error.message
    };
  }
};

module.exports = exports;
