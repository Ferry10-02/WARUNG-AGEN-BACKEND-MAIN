const db = require('../config/db');

// Helper function to get warung_id from userId
const getWarungId = async (userId) => {
  const [warungResult] = await db.query('SELECT id FROM warungs WHERE user_id = ?', [userId]);
  if (!warungResult || warungResult.length === 0) {
    throw new Error('Warung tidak ditemukan');
  }
  return warungResult[0].id;
};

exports.analytics = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);

    const [sales] = await db.query(
      'SELECT DATE(created_at) AS date, COUNT(*) AS orders, SUM(total_harga) AS revenue FROM orders WHERE warung_id = ? GROUP BY DATE(created_at) ORDER BY DATE(created_at) DESC LIMIT 30',
      [warung_id]
    );
    res.json({ status: 'success', data: sales });
  } catch (err) {
    next(err);
  }
};

exports.getSalesReport = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    const params = [warung_id];

    if (start_date && end_date) {
      dateFilter = ' AND DATE(o.created_at) BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    // Get daily sales
    const [dailySales] = await db.query(
      `SELECT 
        DATE(created_at) as tanggal,
        COUNT(*) as total_pesanan,
        COALESCE(SUM(total_harga), 0) as total_penjualan
      FROM orders 
      WHERE warung_id = ? ${dateFilter}
      GROUP BY DATE(created_at)
      ORDER BY tanggal DESC`,
      params
    );

    // Get product sales
    const [productSales] = await db.query(
      `SELECT 
        p.id,
        p.nama_produk,
        COUNT(oi.id) as terjual,
        COALESCE(SUM(oi.subtotal), 0) as total_penjualan
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      JOIN products p ON oi.product_id = p.id
      WHERE o.warung_id = ? ${dateFilter}
      GROUP BY p.id
      ORDER BY terjual DESC`,
      params
    );

    res.json({
      status: 'success',
      data: {
        daily_sales: dailySales,
        product_sales: productSales
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getTransactionHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);
    const page = req.query.page || 1;
    const limit = req.query.limit || 20;
    const offset = (page - 1) * limit;

    // Get transactions
    const [transactions] = await db.query(
      `SELECT 
        id,
        kode_pesanan,
        customer_id,
        total_harga,
        status,
        payment_method,
        created_at
      FROM orders 
      WHERE warung_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?`,
      [warung_id, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await db.query(
      'SELECT COUNT(*) as total FROM orders WHERE warung_id = ?',
      [warung_id]
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      status: 'success',
      data: transactions,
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

exports.getBestSellingProducts = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warung_id = await getWarungId(userId);
    const limit = req.query.limit || 10;

    const [products] = await db.query(
      `SELECT 
        p.id,
        p.nama_produk,
        p.harga,
        COUNT(oi.id) as terjual,
        COALESCE(SUM(oi.subtotal), 0) as total_penjualan
      FROM products p
      LEFT JOIN order_items oi ON p.id = oi.product_id
      LEFT JOIN orders o ON oi.order_id = o.id AND o.warung_id = ?
      WHERE p.warung_id = ?
      GROUP BY p.id
      ORDER BY terjual DESC
      LIMIT ?`,
      [warung_id, warung_id, parseInt(limit)]
    );

    res.json({
      status: 'success',
      data: products
    });
  } catch (err) {
    next(err);
  }
};

exports.exportPdf = async (req, res) => {
  res.json({ message: 'Export PDF placeholder. Implement with PDF generation library.' });
};

exports.exportExcel = async (req, res) => {
  res.json({ message: 'Export Excel placeholder. Implement with Excel generation library.' });
};

exports.exportPdf = async (req, res) => {
  res.json({ message: 'Export PDF placeholder. Implement with PDF generation library.' });
};

exports.exportExcel = async (req, res) => {
  res.json({ message: 'Export Excel placeholder. Implement with Excel generation library.' });
};
