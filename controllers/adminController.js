const db = require('../config/db');

// List all users
exports.listUsers = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT id, nama, email, role, status, created_at FROM users');
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

// List all transactions (global monitoring)
exports.globalTransactions = async (req, res, next) => {
  try {
    const limit = req.query.limit || 100;
    const [rows] = await db.query(
      `SELECT w.id, w.user_id, u.nama, u.role, w.tipe, w.amount, w.reference, w.status, w.created_at 
       FROM wallet_logs w 
       JOIN users u ON w.user_id = u.id 
       ORDER BY w.created_at DESC 
       LIMIT ?`,
      [parseInt(limit)]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

// Get withdrawal requests pending approval
exports.getPendingWithdrawals = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT w.id, w.user_id, u.nama, u.email, w.amount, w.bank_name, w.account_number, 
              w.account_name, w.fee, w.reference_code, w.created_at 
       FROM withdraws w 
       JOIN users u ON w.user_id = u.id 
       WHERE w.approval_status = 'pending_approval' 
       ORDER BY w.created_at ASC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

// Get transfer requests
exports.getTransfers = async (req, res, next) => {
  try {
    const status = req.query.status || 'pending';
    const [rows] = await db.query(
      `SELECT t.id, t.user_id, u.nama, t.amount, t.bank_name, t.account_number, 
              t.status, t.reference, t.created_at 
       FROM transfers t 
       JOIN users u ON t.user_id = u.id 
       WHERE t.status = ? 
       ORDER BY t.created_at DESC`,
      [status]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

// Dashboard statistics
exports.getDashboardStats = async (req, res, next) => {
  try {
    // Total users
    const [userStats] = await db.query(
      `SELECT role, COUNT(*) as count FROM users GROUP BY role`
    );

    // Total balance in system
    const [balanceStats] = await db.query(
      `SELECT SUM(saldo_utama) as total_saldo FROM wallets`
    );

    // Today's transactions
    const [todayTx] = await db.query(
      `SELECT COUNT(*) as count, SUM(amount) as total FROM wallet_logs WHERE DATE(created_at) = CURDATE()`
    );

    // Pending withdrawals
    const [pendingWd] = await db.query(
      `SELECT COUNT(*) as count, SUM(amount) as total FROM withdraws WHERE approval_status = 'pending_approval'`
    );

    res.json({
      users: userStats,
      system_balance: balanceStats[0],
      today_transactions: todayTx[0],
      pending_withdrawals: pendingWd[0]
    });
  } catch (err) {
    next(err);
  }
};

// Settings management
exports.getSettings = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT key_name, value, description FROM settings');
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const { key_name, value } = req.body;
    await db.query(
      'INSERT INTO settings (key_name, value, updated_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE value = ?, updated_at = NOW()',
      [key_name, value, value]
    );
    res.json({ message: 'Pengaturan berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
};

