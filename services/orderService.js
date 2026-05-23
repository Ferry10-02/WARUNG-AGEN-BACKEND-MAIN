const db = require('../config/db');

exports.getWarungIdByUser = async (userId) => {
  const [result] = await db.query('SELECT id FROM warungs WHERE user_id = ?', [userId]);
  if (result.length === 0) return null;
  return result[0].id;
};

exports.createOrder = async ({ warungId, productId, quantity, hargaSatuan, totalHarga }) => {
  const [result] = await db.query(
    'INSERT INTO orders (warung_id, product_id, quantity, harga_satuan, total_harga, status) VALUES (?, ?, ?, ?, ?, ?)',
    [warungId, productId, quantity, hargaSatuan, totalHarga, 'pending']
  );
  return result.insertId;
};

exports.listOrdersForWarung = async (warungId) => {
  const [rows] = await db.query(
    `SELECT o.id, o.quantity, o.harga_satuan, o.total_harga, o.status, o.created_at, DATE_FORMAT(o.created_at, '%d %b %Y') AS order_date,
            p.nama_produk AS product_name, p.harga AS product_price
     FROM orders o
     JOIN products p ON p.id = o.product_id
     WHERE o.warung_id = ?
     ORDER BY o.created_at DESC`,
    [warungId]
  );
  return rows;
};

exports.getProductById = async (productId) => {
  const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [productId]);
  return rows[0];
};
