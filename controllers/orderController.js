const orderService = require('../services/orderService');

exports.createOrder = async (req, res, next) => {
  try {
    const { product_id, quantity } = req.body;
    const userId = req.user.id;

    if (!product_id || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Product dan quantity harus diisi dengan benar' });
    }

    const warungId = await orderService.getWarungIdByUser(userId);
    if (!warungId) {
      return res.status(404).json({ message: 'Warung tidak ditemukan' });
    }

    const product = await orderService.getProductById(product_id);
    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }

    const totalHarga = product.harga * quantity;
    const orderId = await orderService.createOrder({ warungId, productId: product_id, quantity, hargaSatuan: product.harga, totalHarga });

    res.status(201).json({ message: 'Order berhasil dibuat', orderId, totalHarga });
  } catch (err) {
    next(err);
  }
};

exports.getWarungOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const warungId = await orderService.getWarungIdByUser(userId);
    if (!warungId) {
      return res.status(404).json({ message: 'Warung tidak ditemukan' });
    }

    const orders = await orderService.listOrdersForWarung(warungId);
    res.json(orders);
  } catch (err) {
    next(err);
  }
};
