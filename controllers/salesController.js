const db = require('../config/db');

// Create sales / checkout
exports.createSale = async (req, res, next) => {
  try {
    const warung_id = req.body.warung_id;
    const items = req.body.items; // Array of {product_id, quantity, harga_satuan}
    const payment_method = req.body.payment_method || 'cash'; // 'cash', 'qris', 'transfer'

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Produk tidak boleh kosong' });
    }

    // Calculate total
    let total_amount = 0;
    for (const item of items) {
      total_amount += item.quantity * item.harga_satuan;
    }

    // Create sale
    const [saleResult] = await db.query(
      `INSERT INTO sales (warung_id, total_amount, payment_method, status) 
       VALUES (?, ?, ?, 'pending')`,
      [warung_id, total_amount, payment_method]
    );

    const sale_id = saleResult.insertId;

    // Insert sale details
    for (const item of items) {
      const subtotal = item.quantity * item.harga_satuan;
      await db.query(
        `INSERT INTO sales_detail (sale_id, product_id, quantity, harga_satuan, subtotal) 
         VALUES (?, ?, ?, ?, ?)`,
        [sale_id, item.product_id, item.quantity, item.harga_satuan, subtotal]
      );

      // Update product stock jika cash
      if (payment_method === 'cash') {
        await db.query(
          `UPDATE products SET stok = stok - ? WHERE id = ?`,
          [item.quantity, item.product_id]
        );
      }
    }

    res.status(201).json({
      message: 'Penjualan dibuat',
      sale_id,
      total_amount,
      payment_method,
      status: 'pending',
      items_count: items.length
    });
  } catch (err) {
    next(err);
  }
};

// Confirm payment (cash)
exports.confirmCashPayment = async (req, res, next) => {
  try {
    const sale_id = req.params.id;

    const [sale] = await db.query('SELECT * FROM sales WHERE id = ?', [sale_id]);
    if (sale.length === 0) {
      return res.status(404).json({ message: 'Penjualan tidak ditemukan' });
    }

    // Update sale status
    await db.query('UPDATE sales SET status = ?, reference = ? WHERE id = ?', [
      'success',
      `CASH-${sale_id}-${Date.now()}`,
      sale_id
    ]);

    // Update stock (in case not updated yet)
    const [details] = await db.query('SELECT product_id, quantity FROM sales_detail WHERE sale_id = ?', [sale_id]);
    for (const detail of details) {
      await db.query('UPDATE products SET stok = stok - ? WHERE id = ?', [detail.quantity, detail.product_id]);
    }

    res.json({ message: 'Pembayaran cash dikonfirmasi', sale_id, total: sale[0].total_amount });
  } catch (err) {
    next(err);
  }
};

// Generate QRIS untuk penjualan
exports.generateQrisForSale = async (req, res, next) => {
  try {
    const sale_id = req.params.id;

    const [sale] = await db.query('SELECT * FROM sales WHERE id = ?', [sale_id]);
    if (sale.length === 0) {
      return res.status(404).json({ message: 'Penjualan tidak ditemukan' });
    }

    const reference = `SALE-QRIS-${sale_id}-${Date.now()}`;

    // Create payment request untuk QRIS
    const [paymentResult] = await db.query(
      `INSERT INTO payments (amount, payment_method, reference, status) 
       VALUES (?, 'qris', ?, 'pending')`,
      [sale[0].total_amount, reference]
    );

    // Generate QR via Tripay
    const tripay = require('../config/tripay');
    const qrResponse = await tripay.createQr({
      amount: sale[0].total_amount,
      order_id: reference,
      description: `Pembayaran Penjualan #${sale_id}`
    });

    // Update payment dengan QR URL
    await db.query('UPDATE payments SET qris_url = ? WHERE reference = ?', [qrResponse.qris_url, reference]);

    res.json({
      message: 'QR Code untuk penjualan siap',
      sale_id,
      payment_reference: reference,
      amount: sale[0].total_amount,
      qris_url: qrResponse.qris_url,
      expired_at: new Date(Date.now() + 15 * 60 * 1000)
    });
  } catch (err) {
    next(err);
  }
};

// Get sale detail
exports.getSaleDetail = async (req, res, next) => {
  try {
    const sale_id = req.params.id;

    const [sale] = await db.query(
      `SELECT s.*, w.nama_warung FROM sales s 
       LEFT JOIN warungs w ON s.warung_id = w.id 
       WHERE s.id = ?`,
      [sale_id]
    );

    if (sale.length === 0) {
      return res.status(404).json({ message: 'Penjualan tidak ditemukan' });
    }

    const [details] = await db.query(
      `SELECT sd.id, p.nama_produk, sd.quantity, sd.harga_satuan, sd.subtotal 
       FROM sales_detail sd 
       JOIN products p ON sd.product_id = p.id 
       WHERE sd.sale_id = ?`,
      [sale_id]
    );

    res.json({
      sale: sale[0],
      items: details
    });
  } catch (err) {
    next(err);
  }
};

// List sales warung
exports.listSalesByWarung = async (req, res, next) => {
  try {
    const warung_id = req.query.warung_id || req.params.warung_id;
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 50));
    const offset = Math.max(0, parseInt(req.query.offset) || 0);

    const [sales] = await db.query(
      `SELECT s.id, s.total_amount, s.payment_method, s.status, s.created_at 
       FROM sales s 
       WHERE s.warung_id = ? 
       ORDER BY s.created_at DESC 
       LIMIT ${offset},${limit}`,
      [warung_id]
    );

    res.json(sales);
  } catch (err) {
    next(err);
  }
};

// Summary sales warung
exports.getSalesSummary = async (req, res, next) => {
  try {
    const warung_id = req.query.warung_id || req.params.warung_id;
    const date = req.query.date || new Date().toISOString().split('T')[0];

    // Total sales hari ini
    const [summary] = await db.query(
      `SELECT COUNT(*) as total_transaksi, SUM(total_amount) as total_revenue, SUM(CASE WHEN status='success' THEN 1 ELSE 0 END) as success_count, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending_count
       FROM sales 
       WHERE warung_id = ? AND DATE(created_at) = ?`,
      [warung_id, date]
    );

    res.json(summary[0] || { total_transaksi: 0, total_revenue: 0, success_count: 0, pending_count: 0 });
  } catch (err) {
    next(err);
  }
};

// Get sales for report (range)
exports.getSalesReport = async (req, res, next) => {
  try {
    const warung_id = req.query.warung_id || req.params.warung_id;
    const start_date = req.query.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const end_date = req.query.end_date || new Date().toISOString().split('T')[0];

    const [sales] = await db.query(
      `SELECT DATE(created_at) as date, COUNT(*) as transaksi, SUM(total_amount) as revenue, SUM(CASE WHEN status='success' THEN 1 ELSE 0 END) as success_count
       FROM sales
       WHERE warung_id = ? AND DATE(created_at) BETWEEN ? AND ? 
       GROUP BY DATE(created_at)
       ORDER BY DATE(created_at) DESC`,
      [warung_id, start_date, end_date]
    );

    const [detailed] = await db.query(
      `SELECT s.id, s.total_amount, s.payment_method, s.status, s.created_at, COUNT(sd.id) as items
       FROM sales s
       LEFT JOIN sales_detail sd ON s.id = sd.sale_id
       WHERE s.warung_id = ? AND DATE(s.created_at) BETWEEN ? AND ?
       GROUP BY s.id
       ORDER BY s.created_at DESC`,
      [warung_id, start_date, end_date]
    );

    res.json({
      summary: sales,
      detailed: detailed,
      period: { start_date, end_date }
    });
  } catch (err) {
    next(err);
  }
};
