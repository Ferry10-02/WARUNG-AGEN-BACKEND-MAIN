const xendit = require('../config/xendit');
const db = require('../config/db');

/**
 * Service untuk handle Xendit Disbursement (Transfer) transactions
 */

/**
 * Get available banks
 */
exports.getAvailableBanks = async () => {
  try {
    const result = await xendit.getBankCodes();
    
    if (result.success) {
      // Filter hanya bank yang bisa digunakan untuk disbursement
      const banks = result.data.filter(bank => bank.can_disburse);
      
      return {
        success: true,
        banks: banks.map(bank => ({
          code: bank.code,
          name: bank.name,
          is_disabled: bank.is_disabled
        }))
      };
    }

    return result;
  } catch (error) {
    console.error('Xendit Service - getAvailableBanks error:', error);
    return {
      success: false,
      message: 'Gagal mengambil daftar bank'
    };
  }
};

/**
 * Verify Bank Account
 */
exports.verifyBankAccount = async ({ bank_code, account_number, account_name = null }) => {
  try {
    // Verify via Xendit
    const result = await xendit.verifyBankAccount({
      bank_code,
      account_number
    });

    if (!result.success) {
      return {
        success: false,
        message: result.message || 'Verifikasi rekening gagal'
      };
    }

    // Jika ada account_name yang dikirim, bandingkan dengan hasil verifikasi
    let is_verified = true;
    let verification_message = 'Rekening terverifikasi';

    if (account_name && result.account_holder_name) {
      // Simple name matching (case-insensitive)
      const normalizedInput = account_name.toUpperCase().replace(/\s+/g, '');
      const normalizedXendit = result.account_holder_name.toUpperCase().replace(/\s+/g, '');
      
      if (normalizedInput !== normalizedXendit) {
        is_verified = false;
        verification_message = `Nama rekening tidak cocok. Terdaftar: ${result.account_holder_name}`;
      }
    }

    return {
      success: true,
      is_verified,
      verification_message,
      account_holder_name: result.account_holder_name,
      bank_code: result.bank_code,
      account_number: result.account_number
    };
  } catch (error) {
    console.error('Xendit Service - verifyBankAccount error:', error);
    return {
      success: false,
      message: 'Gagal verifikasi rekening: ' + error.message
    };
  }
};

/**
 * Create Withdrawal/Transfer Request
 */
exports.createWithdrawal = async ({
  user_id,
  bank_code,
  account_number,
  account_holder_name,
  amount,
  description = 'Penarikan Dana'
}) => {
  try {
    // Validate amount
    if (!amount || amount < 10000) {
      return {
        success: false,
        message: 'Minimum penarikan Rp 10.000'
      };
    }

    // Check user wallet balance
    const [wallet] = await db.query(
      `SELECT saldo_utama FROM wallets WHERE user_id = ?`,
      [user_id]
    );

    if (wallet.length === 0 || wallet[0].saldo_utama < amount) {
      return {
        success: false,
        message: 'Saldo tidak cukup untuk penarikan'
      };
    }

    // Verify bank account first
    const verification = await exports.verifyBankAccount({
      bank_code,
      account_number,
      account_name: account_holder_name
    });

    if (!verification.success) {
      return {
        success: false,
        message: verification.message || 'Gagal verifikasi rekening'
      };
    }

    if (!verification.is_verified) {
      return {
        success: false,
        message: verification.verification_message
      };
    }

    // Generate external ID (unique reference)
    const external_id = `WITHDRAW-${Date.now()}-${user_id}`;

    // Get user email and phone for disbursement
    const [user] = await db.query(
      `SELECT email, phone FROM users WHERE id = ?`,
      [user_id]
    );

    const email = user.length > 0 ? user[0].email : '';
    const phone = user.length > 0 ? user[0].phone : '';

    // Create disbursement via Xendit
    const disbursement = await xendit.createDisbursement({
      external_id,
      bank_code,
      account_number,
      amount,
      description,
      recipient_name: account_holder_name,
      email_to: email,
      phone_number: phone
    });

    if (!disbursement.success) {
      return {
        success: false,
        message: disbursement.message || 'Gagal membuat permintaan penarikan'
      };
    }

    // Create withdrawal record in database
    const [result] = await db.query(
      `INSERT INTO withdrawals (user_id, bank_code, account_number, account_holder_name, amount, external_id, xendit_id, status, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [user_id, bank_code, account_number, account_holder_name, amount, external_id, disbursement.disbursement_id, description]
    );

    // Create wallet log
    const saldo_sebelum = wallet[0].saldo_utama;
    const saldo_sesudah = saldo_sebelum - amount;

    await db.query(
      `INSERT INTO wallet_logs (user_id, tipe, amount, saldo_sebelum, saldo_sesudah, reference, status) 
       VALUES (?, 'withdraw', ?, ?, ?, ?, 'pending')`,
      [user_id, amount, saldo_sebelum, saldo_sesudah, external_id]
    );

    // Deduct from wallet (mark as reserved/pending)
    await db.query(
      `UPDATE wallets SET saldo_utama = saldo_utama - ? WHERE user_id = ?`,
      [amount, user_id]
    );

    // Create notification
    await db.query(
      `INSERT INTO notifications (user_id, tipe, judul, pesan) 
       VALUES (?, 'withdrawal', 'Permintaan Penarikan Dibuat', ?)`,
      [user_id, `Permintaan penarikan sebesar Rp${amount.toLocaleString('id-ID')} sedang diproses`]
    );

    return {
      success: true,
      message: 'Permintaan penarikan berhasil dibuat',
      withdrawal_id: result.insertId,
      external_id,
      xendit_id: disbursement.disbursement_id,
      amount,
      bank_code,
      account_number,
      account_holder_name,
      status: 'pending',
      created_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Xendit Service - createWithdrawal error:', error);
    return {
      success: false,
      message: 'Gagal membuat permintaan penarikan: ' + error.message
    };
  }
};

/**
 * Check Withdrawal Status
 */
exports.checkWithdrawalStatus = async (withdrawal_id) => {
  try {
    // Get withdrawal info
    const [withdrawal] = await db.query(
      `SELECT * FROM withdrawals WHERE id = ?`,
      [withdrawal_id]
    );

    if (withdrawal.length === 0) {
      return {
        success: false,
        message: 'Penarikan tidak ditemukan'
      };
    }

    const withdrawalData = withdrawal[0];

    // Check status dari Xendit
    const xenditStatus = await xendit.getDisbursement(withdrawalData.xendit_id);

    if (!xenditStatus.success) {
      // Return last known status from DB
      return {
        success: true,
        data: {
          id: withdrawalData.id,
          amount: withdrawalData.amount,
          status: withdrawalData.status,
          bank_code: withdrawalData.bank_code,
          account_number: withdrawalData.account_number,
          created_at: withdrawalData.created_at,
          updated_at: withdrawalData.updated_at
        }
      };
    }

    const xenditData = xenditStatus.data;
    let dbStatus = withdrawalData.status;

    // Map Xendit status to our status
    if (xenditData.status === 'COMPLETED') {
      dbStatus = 'success';
    } else if (xenditData.status === 'FAILED') {
      dbStatus = 'failed';
    } else if (xenditData.status === 'PENDING') {
      dbStatus = 'pending';
    }

    // Update status if changed
    if (dbStatus !== withdrawalData.status) {
      await db.query(
        `UPDATE withdrawals SET status = ?, updated_at = NOW() WHERE id = ?`,
        [dbStatus, withdrawal_id]
      );

      // If failed, return funds to wallet
      if (dbStatus === 'failed') {
        const [wallet] = await db.query(
          `SELECT saldo_utama FROM wallets WHERE user_id = ?`,
          [withdrawalData.user_id]
        );

        const saldo_sebelum = wallet.length > 0 ? wallet[0].saldo_utama : 0;
        const saldo_sesudah = saldo_sebelum + withdrawalData.amount;

        await db.query(
          `UPDATE wallets SET saldo_utama = saldo_utama + ? WHERE user_id = ?`,
          [withdrawalData.amount, withdrawalData.user_id]
        );

        // Update wallet log
        await db.query(
          `UPDATE wallet_logs SET status = 'reversed', saldo_sesudah = ? WHERE reference = ?`,
          [saldo_sesudah, withdrawalData.external_id]
        );

        // Create notification
        await db.query(
          `INSERT INTO notifications (user_id, tipe, judul, pesan) 
           VALUES (?, 'withdrawal', 'Penarikan Gagal', ?)`,
          [withdrawalData.user_id, `Penarikan sebesar Rp${withdrawalData.amount.toLocaleString('id-ID')} gagal. Dana telah dikembalikan ke wallet Anda.`]
        );
      } else if (dbStatus === 'success') {
        // Create notification
        await db.query(
          `INSERT INTO notifications (user_id, tipe, judul, pesan) 
           VALUES (?, 'withdrawal', 'Penarikan Berhasil', ?)`,
          [withdrawalData.user_id, `Penarikan sebesar Rp${withdrawalData.amount.toLocaleString('id-ID')} berhasil diproses.`]
        );
      }
    }

    return {
      success: true,
      data: {
        id: withdrawalData.id,
        amount: withdrawalData.amount,
        status: dbStatus,
        bank_code: withdrawalData.bank_code,
        account_number: withdrawalData.account_number,
        account_holder_name: withdrawalData.account_holder_name,
        created_at: withdrawalData.created_at,
        updated_at: withdrawalData.updated_at,
        xendit_data: xenditData
      }
    };
  } catch (error) {
    console.error('Xendit Service - checkWithdrawalStatus error:', error);
    return {
      success: false,
      message: 'Gagal mengecek status penarikan: ' + error.message
    };
  }
};

/**
 * Get withdrawal history
 */
exports.getWithdrawalHistory = async (user_id, limit = 10, offset = 0) => {
  try {
    const [withdrawals] = await db.query(
      `SELECT * FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [user_id, limit, offset]
    );

    const [total] = await db.query(
      `SELECT COUNT(*) as count FROM withdrawals WHERE user_id = ?`,
      [user_id]
    );

    return {
      success: true,
      data: withdrawals.map(w => ({
        id: w.id,
        amount: w.amount,
        status: w.status,
        bank_code: w.bank_code,
        account_number: w.account_number,
        account_holder_name: w.account_holder_name,
        created_at: w.created_at,
        updated_at: w.updated_at
      })),
      pagination: {
        limit,
        offset,
        total: total[0].count
      }
    };
  } catch (error) {
    console.error('Xendit Service - getWithdrawalHistory error:', error);
    return {
      success: false,
      message: 'Gagal mengambil riwayat penarikan: ' + error.message
    };
  }
};

module.exports = exports;
