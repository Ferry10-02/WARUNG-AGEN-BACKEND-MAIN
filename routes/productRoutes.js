
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/authMiddleware');

router.get('/', auth, async (req, res) => {
  try {
    const agen_id = req.query.agen_id;
    const query = agen_id ?
      ["SELECT * FROM products WHERE agen_id=?", [agen_id]] :
      ["SELECT * FROM products WHERE agen_id=?", [req.user.id]];

    const [result] = await db.query(query[0], query[1]);
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

router.get('/warung', auth, async (req, res) => {
  try {
    const [warungResult] = await db.query("SELECT agen_id FROM warungs WHERE user_id = ?", [req.user.id]);
    if (warungResult.length === 0) return res.status(404).json({ message: 'Warung tidak ditemukan' });

    const agenId = warungResult[0].agen_id;
    // If no agen is assigned, return empty array instead of error
    if (!agenId) return res.json([]);

    const [result] = await db.query("SELECT * FROM products WHERE agen_id = ?", [agenId]);
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

router.post('/', auth, async (req, res) => {
  try {
    const { nama_produk, harga, stok } = req.body;
    const [result] = await db.query(
      "INSERT INTO products (agen_id, nama_produk, harga, stok) VALUES (?,?,?,?)",
      [req.user.id, nama_produk, harga, stok]
    );
    res.json({ message: "Produk ditambahkan", id: result.insertId });
  } catch (err) {
    res.status(500).json(err);
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { nama_produk, harga, stok } = req.body;
    const productId = req.params.id;

    const [result] = await db.query("SELECT * FROM products WHERE id=? AND agen_id=?", [productId, req.user.id]);
    if (result.length === 0) return res.status(403).json({ message: "Unauthorized" });

    await db.query("UPDATE products SET nama_produk=?, harga=?, stok=? WHERE id=?", [nama_produk, harga, stok, productId]);
    res.json({ message: "Produk diupdate" });
  } catch (err) {
    res.status(500).json(err);
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const productId = req.params.id;

    const [result] = await db.query("SELECT * FROM products WHERE id=? AND agen_id=?", [productId, req.user.id]);
    if (result.length === 0) return res.status(403).json({ message: "Unauthorized" });

    await db.query("DELETE FROM products WHERE id=?", [productId]);
    res.json({ message: "Produk dihapus" });
  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;
