const db = require('../config/db');

// Helper function to get warung_id from userId
const getWarungId = async (userId) => {
  const [warungResult] = await db.query('SELECT id FROM warungs WHERE user_id = ?', [userId]);
  if (!warungResult || warungResult.length === 0) {
    throw new Error('Warung tidak ditemukan');
  }
  return warungResult[0].id;
};

// Get all subscriptions for a warung
exports.getPelangganan = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const status = req.query.status || '';
    const search = req.query.search || '';

    const offset = (page - 1) * limit;

    // Get warung_id from userId
    const warung_id = await getWarungId(userId);

    // Build base query
    let baseQuery = 'SELECT * FROM pelangganan WHERE warung_id = ?';
    let countQuery = 'SELECT COUNT(*) as total FROM pelangganan WHERE warung_id = ?';
    const params = [warung_id];

    // Add status filter
    if (status && status !== 'semua') {
      baseQuery += ' AND status = ?';
      countQuery += ' AND status = ?';
      params.push(status);
    }

    // Add search filter
    if (search) {
      baseQuery += ' AND (nama LIKE ? OR kode_pelangganan LIKE ? OR telepon LIKE ?)';
      countQuery += ' AND (nama LIKE ? OR kode_pelangganan LIKE ? OR telepon LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Get total count
    const [countResult] = await db.query(countQuery, params);
    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // Get paginated results
    const [pelangganan] = await db.query(
      baseQuery + ' ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [...params, parseInt(limit), parseInt(offset)]
    );

    res.json({
      status: 'success',
      data: pelangganan,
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

// Get single subscription detail
exports.getPelanggananDetail = async (req, res, next) => {
  try {
    const pelangganan_id = req.params.id;
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    const [pelangganan] = await db.query(
      'SELECT * FROM pelangganan WHERE id = ? AND warung_id = ?',
      [pelangganan_id, warung_id]
    );

    if (pelangganan.length === 0) {
      return res.status(404).json({ message: 'Pelangganan tidak ditemukan' });
    }

    res.json({
      status: 'success',
      data: pelangganan[0]
    });
  } catch (err) {
    next(err);
  }
};

// Create subscription
exports.createPelangganan = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);
    const { kode_pelangganan, nama, telepon, email, alamat, kategori, total_transaksi, total_belanja, status } = req.body;

    if (!nama) {
      return res.status(400).json({ message: 'Nama pelangganan wajib diisi' });
    }

    const [result] = await db.query(
      `INSERT INTO pelangganan (warung_id, kode_pelangganan, nama, telepon, email, alamat, kategori, total_transaksi, total_belanja, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [warung_id, kode_pelangganan || null, nama, telepon || null, email || null, alamat || null, kategori || 'baru', total_transaksi || 0, total_belanja || 0, status || 'aktif']
    );

    res.status(201).json({
      status: 'success',
      message: 'Pelangganan berhasil ditambahkan',
      data: {
        id: result.insertId,
        kode_pelangganan,
        nama,
        status: status || 'aktif'
      }
    });
  } catch (err) {
    next(err);
  }
};

// Update subscription
exports.updatePelangganan = async (req, res, next) => {
  try {
    const pelangganan_id = req.params.id;
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);
    const { nama, telepon, email, alamat, kategori, status } = req.body;

    // Verify pelangganan belongs to warung
    const [pelangganan] = await db.query(
      'SELECT id FROM pelangganan WHERE id = ? AND warung_id = ?',
      [pelangganan_id, warung_id]
    );

    if (pelangganan.length === 0) {
      return res.status(404).json({ message: 'Pelangganan tidak ditemukan' });
    }

    const updates = [];
    const params = [];

    if (nama !== undefined) {
      updates.push('nama = ?');
      params.push(nama);
    }
    if (telepon !== undefined) {
      updates.push('telepon = ?');
      params.push(telepon);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email);
    }
    if (alamat !== undefined) {
      updates.push('alamat = ?');
      params.push(alamat);
    }
    if (kategori !== undefined) {
      updates.push('kategori = ?');
      params.push(kategori);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      params.push(status);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'Tidak ada data untuk diupdate' });
    }

    updates.push('updated_at = NOW()');
    params.push(pelangganan_id);

    await db.query(
      `UPDATE pelangganan SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    res.json({
      status: 'success',
      message: 'Pelangganan berhasil diupdate'
    });
  } catch (err) {
    next(err);
  }
};

// Delete subscription
exports.deletePelangganan = async (req, res, next) => {
  try {
    const pelangganan_id = req.params.id;
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    // Verify pelangganan belongs to warung
    const [pelangganan] = await db.query(
      'SELECT id FROM pelangganan WHERE id = ? AND warung_id = ?',
      [pelangganan_id, warung_id]
    );

    if (pelangganan.length === 0) {
      return res.status(404).json({ message: 'Pelangganan tidak ditemukan' });
    }

    await db.query('DELETE FROM pelangganan WHERE id = ?', [pelangganan_id]);

    res.json({
      status: 'success',
      message: 'Pelangganan berhasil dihapus'
    });
  } catch (err) {
    next(err);
  }
};

// Get pelangganan stats
exports.getPelanggananStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    const [stats] = await db.query(
      `SELECT 
        COUNT(*) as total_pelangganan,
        SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) as pelangganan_aktif,
        SUM(CASE WHEN status = 'tidak_aktif' THEN 1 ELSE 0 END) as pelangganan_tidak_aktif,
        COALESCE(SUM(total_belanja), 0) as total_nilai_pelangganan,
        COALESCE(AVG(total_belanja), 0) as rata_rata_belanja
      FROM pelangganan WHERE warung_id = ?`,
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
