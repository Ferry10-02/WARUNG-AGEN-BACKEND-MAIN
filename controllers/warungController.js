const db = require('../config/db');

exports.listWarungs = async (req, res, next) => {
  try {
    const sql = req.user.role === 'agen'
      ? `SELECT w.*, u.nama AS pemilik, u.email FROM warungs w JOIN users u ON w.user_id = u.id WHERE w.agen_id = ?`
      : `SELECT w.*, u.nama AS pemilik, u.email FROM warungs w JOIN users u ON w.user_id = u.id`;

    const [rows] = await db.query(sql, req.user.role === 'agen' ? [req.user.id] : []);
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.getOwnWarung = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT w.*, u.nama AS pemilik, u.email FROM warungs w JOIN users u ON w.user_id = u.id WHERE w.user_id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Warung tidak ditemukan' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.updateOwnWarung = async (req, res, next) => {
  try {
    const {
      nama_warung,
      alamat,
      no_hp,
      telepon,
      wilayah,
      jenis_warung,
      jam_buka,
      jam_tutup,
      deskripsi,
      foto_warung
    } = req.body;

    const phone = telepon || no_hp;

    await db.query(
      `UPDATE warungs SET
        nama_warung = ?,
        alamat = ?,
        no_hp = ?,
        wilayah = ?,
        jenis_warung = ?,
        jam_buka = ?,
        jam_tutup = ?,
        deskripsi = ?,
        foto_warung = ?
      WHERE user_id = ?`,
      [
        nama_warung || null,
        alamat || null,
        phone || null,
        wilayah || null,
        jenis_warung || null,
        jam_buka || null,
        jam_tutup || null,
        deskripsi || null,
        foto_warung || null,
        req.user.id
      ]
    );

    res.json({ message: 'Profil warung berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
};

exports.approveWarung = async (req, res, next) => {
  try {
    const [result] = await db.query(
      'UPDATE warungs SET status = ?, agen_id = ? WHERE id = ?',
      ['approved', req.user.id, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Warung tidak ditemukan' });
    }

    res.json({ message: 'Warung disetujui' });
  } catch (err) {
    next(err);
  }
};

exports.rejectWarung = async (req, res, next) => {
  try {
    const [result] = await db.query(
      'UPDATE warungs SET status = ? WHERE id = ? AND agen_id = ?',
      ['rejected', req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Warung tidak ditemukan atau tidak berwenang' });
    }

    res.json({ message: 'Warung ditolak' });
  } catch (err) {
    next(err);
  }
};

exports.getSettings = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT 
        email_notif,
        notif_pesanan,
        notif_pembayaran,
        notif_produk,
        two_factor_enabled,
        profil_publik,
        tampilkan_lokasi,
        tampilkan_jam_operasional
      FROM warungs WHERE user_id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Warung tidak ditemukan' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const {
      email_notif,
      notif_pesanan,
      notif_pembayaran,
      notif_produk,
      two_factor_enabled,
      profil_publik,
      tampilkan_lokasi,
      tampilkan_jam_operasional
    } = req.body;

    const [result] = await db.query(
      `UPDATE warungs SET
        email_notif = ?,
        notif_pesanan = ?,
        notif_pembayaran = ?,
        notif_produk = ?,
        two_factor_enabled = ?,
        profil_publik = ?,
        tampilkan_lokasi = ?,
        tampilkan_jam_operasional = ?
      WHERE user_id = ?`,
      [
        email_notif ?? true,
        notif_pesanan ?? true,
        notif_pembayaran ?? true,
        notif_produk ?? true,
        two_factor_enabled ?? true,
        profil_publik ?? true,
        tampilkan_lokasi ?? true,
        tampilkan_jam_operasional ?? true,
        req.user.id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Warung tidak ditemukan' });
    }

    res.json({ message: 'Pengaturan berhasil diperbarui' });
  } catch (err) {
    next(err);
  }
};

// Get warung dashboard statistics
exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Get warung_id
    const [warung] = await db.query('SELECT id FROM warungs WHERE user_id = ?', [userId]);
    if (!warung || warung.length === 0) {
      return res.status(404).json({ message: 'Warung tidak ditemukan' });
    }
    const warung_id = warung[0].id;

    // Get total orders
    const [ordersCount] = await db.query(
      'SELECT COUNT(*) as total FROM orders WHERE warung_id = ?',
      [warung_id]
    );

    // Get total revenue
    const [revenue] = await db.query(
      'SELECT COALESCE(SUM(total_harga), 0) as total FROM orders WHERE warung_id = ? AND status = ?',
      [warung_id, 'completed']
    );

    // Get pending orders
    const [pendingOrders] = await db.query(
      'SELECT COUNT(*) as total FROM orders WHERE warung_id = ? AND status IN (?, ?)',
      [warung_id, 'pending', 'processing']
    );

    // Get total customers
    const [customersCount] = await db.query(
      'SELECT COUNT(*) as total FROM customers WHERE warung_id = ?',
      [warung_id]
    );

    // Get total products
    const [productsCount] = await db.query(
      'SELECT COUNT(*) as total FROM products WHERE warung_id = ?',
      [warung_id]
    );

    // Get recent orders
    const [recentOrders] = await db.query(
      `SELECT id, kode_pesanan, total_harga, status, created_at FROM orders 
       WHERE warung_id = ? 
       ORDER BY created_at DESC 
       LIMIT 10`,
      [warung_id]
    );

    res.json({
      status: 'success',
      data: {
        total_orders: ordersCount[0].total,
        total_revenue: revenue[0].total,
        pending_orders: pendingOrders[0].total,
        total_customers: customersCount[0].total,
        total_products: productsCount[0].total,
        recent_orders: recentOrders
      }
    });
  } catch (err) {
    next(err);
  }
};
