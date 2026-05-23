const db = require('../config/db');

// Get wallet info
exports.getWallet = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const [rows] = await db.query('SELECT * FROM wallets WHERE user_id = ?', [user_id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Wallet tidak ditemukan' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

// Get wallet history
exports.getWalletHistory = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const limit = req.query.limit || 50;

    const [logs] = await db.query(
      `SELECT id, tipe, amount, saldo_sebelum, saldo_sesudah, reference, keterangan, status, created_at 
       FROM wallet_logs 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT ?`,
      [user_id, parseInt(limit)]
    );

    res.json(logs);
  } catch (err) {
    next(err);
  }
};

// Transfer Bank
exports.transfer = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { amount, recipient_bank, recipient_account, recipient_name, notes } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount harus lebih dari 0' });
    }

    // Get wallet
    const [wallet] = await db.query('SELECT saldo_utama FROM wallets WHERE user_id = ?', [user_id]);
    if (wallet.length === 0 || wallet[0].saldo_utama < amount) {
      return res.status(400).json({ message: 'Saldo tidak cukup' });
    }

    // Get fee from settings
    const [settings] = await db.query("SELECT value FROM settings WHERE key_name = 'admin_fee_transfer'");
    const fee = settings.length > 0 ? parseInt(settings[0].value) : 6500;

    const total_charge = amount + fee;
    if (wallet[0].saldo_utama < total_charge) {
      return res.status(400).json({ message: 'Saldo tidak cukup untuk transfer + biaya' });
    }

    // Create transfer request
    const reference = `TRF-${Date.now()}-${user_id}`;
    const [result] = await db.query(
      `INSERT INTO transfers (user_id, amount, bank_name, account_number, account_name, fee, reference, notes, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [user_id, amount, recipient_bank, recipient_account, recipient_name, fee, reference, notes]
    );

    // Deduct from wallet
    const saldo_sebelum = wallet[0].saldo_utama;
    const saldo_sesudah = saldo_sebelum - total_charge;

    await db.query(
      `UPDATE wallets SET saldo_utama = ? WHERE user_id = ?`,
      [saldo_sesudah, user_id]
    );

    // Log transaction
    await db.query(
      `INSERT INTO wallet_logs (user_id, tipe, amount, saldo_sebelum, saldo_sesudah, reference, status, keterangan) 
       VALUES (?, 'transfer_out', ?, ?, ?, ?, 'pending', ?)`,
      [user_id, total_charge, saldo_sebelum, saldo_sesudah, reference, `Transfer ke ${recipient_bank} (${recipient_account})`]
    );

    res.status(201).json({
      message: 'Permintaan transfer dibuat',
      transfer_id: result.insertId,
      reference,
      amount,
      fee,
      total_charge,
      account: `${recipient_bank} - ${recipient_account}`,
      status: 'pending'
    });
  } catch (err) {
    next(err);
  }
};

// Request Withdraw (Tarik Tunai)
exports.requestWithdraw = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { amount, bank_name, account_number, account_holder } = req.body;

    if (!amount || amount <= 0 || amount < 50000) {
      return res.status(400).json({ message: 'Minimum tarik tunai Rp 50.000' });
    }

    // Get wallet
    const [wallet] = await db.query('SELECT saldo_utama FROM wallets WHERE user_id = ?', [user_id]);
    if (wallet.length === 0 || wallet[0].saldo_utama < amount) {
      return res.status(400).json({ message: 'Saldo tidak cukup' });
    }

    // Get fee from settings
    const [settings] = await db.query("SELECT value FROM settings WHERE key_name = 'admin_fee_withdraw'");
    const fee = settings.length > 0 ? parseInt(settings[0].value) : 2500;

    const total_charge = amount + fee;
    if (wallet[0].saldo_utama < total_charge) {
      return res.status(400).json({ message: 'Saldo tidak cukup untuk tarik + biaya' });
    }

    // Create withdraw request
    const reference_code = `WDRAW-${Date.now()}`;
    const [result] = await db.query(
      `INSERT INTO withdraws (user_id, amount, bank_name, account_number, account_name, fee, reference_code, approval_status, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_approval', 'pending')`,
      [user_id, amount, bank_name, account_number, account_holder, fee, reference_code]
    );

    // Put saldo on hold
    const saldo_hold = wallet[0].saldo_utama - total_charge;
    await db.query(
      `UPDATE wallets SET saldo_hold = saldo_hold + ? WHERE user_id = ?`,
      [total_charge, user_id]
    );

    res.status(201).json({
      message: 'Permintaan tarik tunai dibuat, menunggu approval admin',
      withdraw_id: result.insertId,
      reference_code,
      amount,
      fee,
      total_charge,
      account: `${bank_name} - ${account_number}`,
      status: 'pending_approval'
    });
  } catch (err) {
    next(err);
  }
};

// List withdrawal requests (for admin)
exports.listWithdrawals = async (req, res, next) => {
  try {
    const approval_status = req.query.approval_status || 'pending_approval';
    const [rows] = await db.query(
      `SELECT w.id, w.user_id, u.nama, u.email, w.amount, w.bank_name, w.account_number, 
              w.reference_code, w.approval_status, w.created_at 
       FROM withdraws w 
       JOIN users u ON w.user_id = u.id 
       WHERE w.approval_status = ? 
       ORDER BY w.created_at DESC`,
      [approval_status]
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
};

// Approve withdrawal (admin only)
exports.approveWithdrawal = async (req, res, next) => {
  try {
    const withdraw_id = req.params.id;
    const admin_id = req.user.id;

    // Get withdrawal data
    const [withdraw] = await db.query(
      `SELECT user_id, amount, fee FROM withdraws WHERE id = ?`,
      [withdraw_id]
    );

    if (withdraw.length === 0) {
      return res.status(404).json({ message: 'Permintaan tidak ditemukan' });
    }

    const user_id = withdraw[0].user_id;
    const total_charge = withdraw[0].amount + withdraw[0].fee;

    // Update withdrawal status
    await db.query(
      `UPDATE withdraws SET approval_status = 'approved', approved_by = ?, approval_date = NOW() 
       WHERE id = ?`,
      [admin_id, withdraw_id]
    );

    // Deduct from wallet
    const [wallet] = await db.query(
      `SELECT saldo_utama, saldo_hold FROM wallets WHERE user_id = ?`,
      [user_id]
    );

    if (wallet.length > 0) {
      await db.query(
        `UPDATE wallets SET saldo_utama = saldo_utama - ?, saldo_hold = saldo_hold - ? 
         WHERE user_id = ?`,
        [total_charge, total_charge, user_id]
      );

      // Log transaction
      const saldo_sebelum = wallet[0].saldo_utama;
      const saldo_sesudah = saldo_sebelum - total_charge;

      await db.query(
        `INSERT INTO wallet_logs (user_id, tipe, amount, saldo_sebelum, saldo_sesudah, reference, status) 
         VALUES (?, 'withdraw', ?, ?, ?, ?, 'success')`,
        [user_id, total_charge, saldo_sebelum, saldo_sesudah, `WDRAW-${withdraw_id}`]
      );
    }

    res.json({ message: 'Penarikan disetujui', withdraw_id });
  } catch (err) {
    next(err);
  }
};

// Reject withdrawal
exports.rejectWithdrawal = async (req, res, next) => {
  try {
    const withdraw_id = req.params.id;
    const { rejection_reason } = req.body;

    // Get withdrawal data
    const [withdraw] = await db.query(
      `SELECT user_id, amount, fee FROM withdraws WHERE id = ?`,
      [withdraw_id]
    );

    if (withdraw.length === 0) {
      return res.status(404).json({ message: 'Permintaan tidak ditemukan' });
    }

    const user_id = withdraw[0].user_id;
    const total_charge = withdraw[0].amount + withdraw[0].fee;

    // Update withdrawal status
    await db.query(
      `UPDATE withdraws SET approval_status = 'rejected', rejection_reason = ? 
       WHERE id = ?`,
      [rejection_reason, withdraw_id]
    );

    // Return saldo to utama
    await db.query(
      `UPDATE wallets SET saldo_utama = saldo_utama + ?, saldo_hold = saldo_hold - ? 
       WHERE user_id = ?`,
      [total_charge, total_charge, user_id]
    );

    res.json({ message: 'Penarikan ditolak', withdraw_id });
  } catch (err) {
    next(err);
  }
};

// Top Up Wallet
exports.topup = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { amount, payment_method } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Amount harus lebih dari 0' });
    }

    if (!payment_method) {
      return res.status(400).json({ message: 'Pilih metode pembayaran' });
    }

    // Create top up request as payment
    const reference = `TOPUP-${Date.now()}-${user_id}`;
    const [result] = await db.query(
      `INSERT INTO payments (user_id, amount, payment_method, reference, status) 
       VALUES (?, ?, ?, ?, 'pending')`,
      [user_id, amount, payment_method, reference]
    );

    res.status(201).json({
      message: 'Permintaan top up dibuat',
      payment_id: result.insertId,
      reference,
      amount,
      payment_method,
      status: 'pending'
    });
  } catch (err) {
    next(err);
  }
};

// Stor Tunai (Cash Deposit to Customer's Bank)
exports.storTunai = async (req, res, next) => {
  try {
    const user_id = req.user.id;
    const { nominal, bank_tujuan, nomor_rekening, nama_pemilik, no_handphone } = req.body;

    if (!nominal || nominal <= 0) {
      return res.status(400).json({ message: 'Nominal harus lebih dari 0' });
    }

    if (!bank_tujuan || !nomor_rekening) {
      return res.status(400).json({ message: 'Bank tujuan dan nomor rekening harus diisi' });
    }

    // Get wallet
    const [wallet] = await db.query('SELECT saldo_utama FROM wallets WHERE user_id = ?', [user_id]);
    if (wallet.length === 0) {
      return res.status(404).json({ message: 'Wallet tidak ditemukan' });
    }

    // Calculate fee: 0.5% max Rp 5.000
    const fee = Math.min(Math.round(nominal * 0.005), 5000);
    const total_charge = nominal + fee;

    if (wallet[0].saldo_utama < total_charge) {
      return res.status(400).json({ message: 'Saldo tidak cukup. Saldo Anda: Rp ' + wallet[0].saldo_utama });
    }

    // Create stor tunai record
    const reference = `STOR-${Date.now()}-${user_id}`;
    const [result] = await db.query(
      `INSERT INTO wallet_logs (user_id, tipe, amount, saldo_sebelum, saldo_sesudah, reference, status, keterangan) 
       VALUES (?, 'stor_tunai', ?, ?, ?, ?, 'pending', ?)`,
      [user_id, total_charge, wallet[0].saldo_utama, wallet[0].saldo_utama - total_charge, reference, `Stor Tunai ke ${bank_tujuan} (${nomor_rekening})`]
    );

    // Deduct from wallet
    const saldo_sesudah = wallet[0].saldo_utama - total_charge;
    await db.query(
      `UPDATE wallets SET saldo_utama = ? WHERE user_id = ?`,
      [saldo_sesudah, user_id]
    );

    // Create stor tunai transaction record (for tracking)
    if (global.db_table_exists) {
      try {
        await db.query(
          `INSERT INTO stor_tunai_transactions (user_id, nominal, fee, total, bank_tujuan, nomor_rekening, nama_pemilik, no_handphone, reference, status) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
          [user_id, nominal, fee, total_charge, bank_tujuan, nomor_rekening, nama_pemilik || 'Auto', no_handphone || '', reference, 'pending']
        );
      } catch (e) {
        // Table might not exist, continue with just wallet log
        console.log('stor_tunai_transactions table not found, skipping');
      }
    }

    res.status(201).json({
      message: 'Permintaan stor tunai dibuat',
      transaction_id: result.insertId,
      reference,
      nominal,
      fee,
      total_charge,
      bank_tujuan,
      nomor_rekening,
      saldo_sebelum: wallet[0].saldo_utama,
      saldo_sesudah,
      status: 'pending'
    });
  } catch (err) {
    next(err);
  }
};

