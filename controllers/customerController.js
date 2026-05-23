const db = require('../config/db');

// Helper function to get warung_id from userId
const getWarungId = async (userId) => {
  const [warungResult] = await db.query('SELECT id FROM warungs WHERE user_id = ?', [userId]);
  if (!warungResult || warungResult.length === 0) {
    throw new Error('Warung tidak ditemukan');
  }
  return warungResult[0].id;
};

// Get all customers for a warung
exports.getCustomers = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const status = req.query.status || '';
    const search = req.query.search || '';

    const offset = (page - 1) * limit;

    // Get warung_id from userId
    const warung_id = await getWarungId(userId);

    // Build query
    let query = 'SELECT * FROM customers WHERE warung_id = ?';
    const params = [warung_id];

    if (status && status !== 'semua') {
      query += ' AND status = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (nama_pelanggan LIKE ? OR no_telp LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Get total count
    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM customers WHERE warung_id = ?${
        status && status !== 'semua' ? ' AND status = ?' : ''
      }${search ? ' AND (nama_pelanggan LIKE ? OR no_telp LIKE ?)' : ''}`,
      params
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get paginated results
    const [customers] = await db.query(
      query + ' ORDER BY transaksi_terakhir DESC, tanggal_bergabung DESC LIMIT ? OFFSET ?',
      [...params, parseInt(limit), parseInt(offset)]
    );

    res.json({
      status: 'success',
      data: customers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages
      }
    });
  } catch (err) {
    next(err);
  }
};

// Get customer stats
exports.getCustomerStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    const [stats] = await db.query(
      `SELECT 
        COUNT(*) as total_pelanggan,
        SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) as pelanggan_aktif,
        SUM(CASE WHEN status = 'baru' THEN 1 ELSE 0 END) as pelanggan_baru,
        SUM(CASE WHEN status = 'tidak_aktif' THEN 1 ELSE 0 END) as pelanggan_tidak_aktif,
        SUM(CASE WHEN total_transaksi >= 10 THEN 1 ELSE 0 END) as pelanggan_loyal,
        COALESCE(SUM(total_belanja), 0) as total_pendapatan_pelanggan,
        ROUND(AVG(total_belanja), 0) as rata_rata_belanja
      FROM customers WHERE warung_id = ?`,
      [warung_id]
    );

    res.json({
      status: 'success',
      data: stats[0]
    });
  } catch (err) {
    next(err);
  }
};

// Create/register customer
exports.createCustomer = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);
    const { nama_pelanggan, no_telp } = req.body;

    if (!nama_pelanggan) {
      return res.status(400).json({ message: 'Nama pelanggan wajib diisi' });
    }

    const [result] = await db.query(
      `INSERT INTO customers (warung_id, nama_pelanggan, no_telp, status) 
       VALUES (?, ?, ?, 'baru')`,
      [warung_id, nama_pelanggan, no_telp || null]
    );

    res.status(201).json({
      status: 'success',
      message: 'Pelanggan berhasil ditambahkan',
      data: {
        id: result.insertId,
        nama_pelanggan,
        no_telp,
        total_transaksi: 0,
        total_belanja: 0,
        status: 'baru'
      }
    });
  } catch (err) {
    next(err);
  }
};

// Update customer
exports.updateCustomer = async (req, res, next) => {
  try {
    const customer_id = req.params.id;
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);
    const { nama_pelanggan, no_telp } = req.body;

    // Verify customer belongs to warung
    const [customer] = await db.query(
      'SELECT id FROM customers WHERE id = ? AND warung_id = ?',
      [customer_id, warung_id]
    );

    if (customer.length === 0) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });
    }

    const updates = [];
    const params = [];

    if (nama_pelanggan !== undefined) {
      updates.push('nama_pelanggan = ?');
      params.push(nama_pelanggan);
    }

    if (no_telp !== undefined) {
      updates.push('no_telp = ?');
      params.push(no_telp);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'Tidak ada data untuk diupdate' });
    }

    updates.push('updated_at = NOW()');
    params.push(customer_id);

    await db.query(
      `UPDATE customers SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    res.json({
      status: 'success',
      message: 'Pelanggan berhasil diupdate'
    });
  } catch (err) {
    next(err);
  }
};

// Get single customer detail
exports.getCustomerDetail = async (req, res, next) => {
  try {
    const customer_id = req.params.id;
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    const [customer] = await db.query(
      `SELECT c.*, 
              COUNT(s.id) as total_transaksi_verified,
              COALESCE(SUM(s.total_amount), 0) as total_belanja_verified
       FROM customers c
       LEFT JOIN sales s ON c.id = s.customer_id AND s.status = 'success'
       WHERE c.id = ? AND c.warung_id = ?
       GROUP BY c.id`,
      [customer_id, warung_id]
    );

    if (customer.length === 0) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });
    }

    res.json({
      status: 'success',
      data: customer[0]
    });
  } catch (err) {
    next(err);
  }
};

// Delete customer
exports.deleteCustomer = async (req, res, next) => {
  try {
    const customer_id = req.params.id;
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    // Verify customer belongs to warung
    const [customer] = await db.query(
      'SELECT id FROM customers WHERE id = ? AND warung_id = ?',
      [customer_id, warung_id]
    );

    if (customer.length === 0) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });
    }

    await db.query('DELETE FROM customers WHERE id = ?', [customer_id]);

    res.json({
      status: 'success',
      message: 'Pelanggan berhasil dihapus'
    });
  } catch (err) {
    next(err);
  }
};

// Get customer transactions
exports.getCustomerTransactions = async (req, res, next) => {
  try {
    const customer_id = req.params.id;
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    // Verify customer belongs to warung
    const [customer] = await db.query(
      'SELECT id FROM customers WHERE id = ? AND warung_id = ?',
      [customer_id, warung_id]
    );

    if (customer.length === 0) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });
    }

    const [transactions] = await db.query(
      `SELECT s.id, s.total_amount, s.payment_method, s.status, s.created_at,
              COUNT(sd.id) as item_count
       FROM sales s
       LEFT JOIN sales_detail sd ON s.id = sd.sale_id
       WHERE s.customer_id = ? AND s.warung_id = ?
       GROUP BY s.id
       ORDER BY s.created_at DESC
       LIMIT 20`,
      [customer_id, warung_id]
    );

    res.json({
      status: 'success',
      data: transactions
    });
  } catch (err) {
    next(err);
  }
};
