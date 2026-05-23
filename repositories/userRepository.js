const db = require('../config/db');

exports.findByEmail = async (email) => {
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0];
};

exports.findById = async (id) => {
  const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
  return rows[0];
};

exports.createUser = async ({ nama, email, password, role, nama_depan, nama_belakang, jenis_kelamin, tanggal_lahir, otp_code, otp_expired, email_verified }) => {
  return db.query(
    'INSERT INTO users (nama, email, password, role, nama_depan, nama_belakang, jenis_kelamin, tanggal_lahir, otp_code, otp_expired, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [nama, email, password, role, nama_depan || null, nama_belakang || null, jenis_kelamin || null, tanggal_lahir || null, otp_code || null, otp_expired || null, email_verified || 0]
  );
};

exports.createWarung = async (userId) => {
  return db.query('INSERT INTO warungs (user_id, status) VALUES (?, ?)', [userId, 'pending']);
};

exports.createAgen = async (userId) => {
  return db.query('INSERT INTO agens (user_id, status) VALUES (?, ?)', [userId, 'pending']);
};

exports.updateWarungProfile = async (userId, warungData) => {
  const {
    nama_warung,
    alamat,
    jenis_warung,
    tahun_berdiri
  } = warungData;

  return db.query(
    `UPDATE warungs SET 
      nama_warung = ?,
      alamat = ?,
      jenis_warung = ?,
      tahun_berdiri = ?
    WHERE user_id = ?`,
    [nama_warung, alamat, jenis_warung, tahun_berdiri, userId]
  );
};

exports.createWarungProfile = async (userId, warungData) => {
  const {
    nama_warung,
    alamat,
    no_hp,
    wilayah,
    jenis_warung,
    jam_buka,
    jam_tutup,
    deskripsi,
    foto_warung,
    latitude,
    longitude
  } = warungData;

  return db.query(
    `INSERT INTO warungs (
      user_id,
      nama_warung,
      alamat,
      no_hp,
      wilayah,
      jenis_warung,
      jam_buka,
      jam_tutup,
      deskripsi,
      foto_warung,
      latitude,
      longitude,
      status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      nama_warung,
      alamat,
      no_hp,
      wilayah,
      jenis_warung,
      jam_buka,
      jam_tutup,
      deskripsi || null,
      foto_warung || null,
      latitude || null,
      longitude || null,
      'pending'
    ]
  );
};

exports.findWarungStatus = async (userId) => {
  const [rows] = await db.query('SELECT status, agen_id FROM warungs WHERE user_id = ?', [userId]);
  return rows[0];
};

exports.findWarungByUserId = async (userId) => {
  const [rows] = await db.query('SELECT * FROM warungs WHERE user_id = ?', [userId]);
  return rows[0];
};

exports.findAgenByUserId = async (userId) => {
  const [rows] = await db.query('SELECT * FROM agens WHERE user_id = ?', [userId]);
  return rows[0];
};

exports.updateAgenProfile = async (userId, agenData) => {
  const {
    nama_agen,
    alamat,
    no_telp
  } = agenData;

  return db.query(
    `UPDATE agens SET 
      nama_agen = ?,
      alamat = ?,
      no_telp = ?
    WHERE user_id = ?`,
    [nama_agen, alamat, no_telp, userId]
  );
};

exports.createWallet = async (userId) => {
  // Avoid hard-coding columns that may be missing in local DB schema.
  // The wallet table already defaults saldo_utama and saldo_pending to 0.
  return db.query('INSERT INTO wallets (user_id) VALUES (?)', [userId]);
};

exports.verifyUserEmail = async (userId) => {
  return db.query(
    'UPDATE users SET email_verified = 1, otp_code = NULL, otp_expired = NULL WHERE id = ?',
    [userId]
  );
};

exports.resendOTP = async (userId, otp, otpExpired) => {
  return db.query(
    'UPDATE users SET otp_code = ?, otp_expired = ? WHERE id = ?',
    [otp, otpExpired, userId]
  );
};
