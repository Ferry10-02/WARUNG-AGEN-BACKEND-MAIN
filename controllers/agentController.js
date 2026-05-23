const db = require('../config/db');

exports.listAgents = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT u.id, u.nama, u.email, a.nama_agen FROM users u JOIN agens a ON a.user_id = u.id WHERE u.role = ?', ['agen']);
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.profile = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT u.id, u.nama, u.email, a.nama_agen FROM users u JOIN agens a ON a.user_id = u.id WHERE u.id = ?', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Agen tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.managedWarungs = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM warungs WHERE agen_id = ?', [req.user.id]);
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.createTransfer = async (req, res, next) => {
  try {
    const { amount, bank_code, account_number, description } = req.body;
    const [result] = await db.query(
      'INSERT INTO transfers (agen_id, amount, bank_code, account_number, description, status) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, amount, bank_code, account_number, description || null, 'pending']
    );
    res.status(201).json({ message: 'Permintaan transfer dibuat', transferId: result.insertId });
  } catch (err) {
    next(err);
  }
};

exports.requestWithdraw = async (req, res, next) => {
  try {
    const { amount, bank_code, account_number } = req.body;
    const [result] = await db.query(
      'INSERT INTO withdraws (user_id, amount, bank_code, account_number, status) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, amount, bank_code, account_number, 'pending']
    );
    res.status(201).json({ message: 'Permintaan penarikan berhasil dibuat', withdrawId: result.insertId });
  } catch (err) {
    next(err);
  }
};
