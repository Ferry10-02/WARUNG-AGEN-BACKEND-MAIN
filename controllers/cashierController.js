const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// ============================================================
// CASHIER SYSTEM CONTROLLER (POS - Point of Sale)
// ============================================================

// 1. OPEN CASHIER SESSION
exports.openSession = async (req, res) => {
  try {
    const { warung_id } = req.params;
    const user_id = req.user.id;
    const { opening_balance = 0 } = req.body;

    const query = `
      INSERT INTO cashier_sessions (warung_id, user_id, opening_balance, is_open)
      VALUES (?, ?, ?, 1)
    `;

    db.query(query, [warung_id, user_id, opening_balance], (err, results) => {
      if (err) return res.status(500).json({ message: 'Error opening session', error: err.message });

      res.json({
        message: 'Cashier session opened',
        session_id: results.insertId,
        opening_balance
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 2. GET ACTIVE SESSION
exports.getActiveSession = async (req, res) => {
  try {
    const { warung_id } = req.params;

    const query = `
      SELECT * FROM cashier_sessions 
      WHERE warung_id = ? AND is_open = 1 
      ORDER BY opened_at DESC LIMIT 1
    `;

    db.query(query, [warung_id], (err, results) => {
      if (err) return res.status(500).json({ message: 'Error fetching session', error: err.message });
      
      res.json(results[0] || { message: 'No active session' });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 3. CREATE TRANSACTION (POS Sale)
exports.createTransaction = async (req, res) => {
  try {
    const { warung_id } = req.params;
    const user_id = req.user.id;
    const { session_id, items, discount_amount = 0, payment_method = 'cash', qris_reference } = req.body;

    const invoice_number = `INV-${Date.now()}-${uuidv4().substring(0, 6).toUpperCase()}`;
    
    // Calculate totals
    let subtotal = 0;
    items.forEach(item => {
      subtotal += item.unit_price * item.quantity;
    });

    const tax_amount = Math.round(subtotal * 0.1); // 10% tax
    const total_amount = subtotal - discount_amount + tax_amount;

    // Begin transaction
    db.query('START TRANSACTION', (err) => {
      if (err) return res.status(500).json({ message: 'Transaction error', error: err.message });

      // 1. Insert main transaction
      const transQuery = `
        INSERT INTO transactions (warung_id, cashier_id, session_id, invoice_number, subtotal, discount_amount, tax_amount, total_amount, payment_method, qris_reference, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'settled')
      `;

      db.query(transQuery, [warung_id, user_id, session_id, invoice_number, subtotal, discount_amount, tax_amount, total_amount, payment_method, qris_reference], (err, results) => {
        if (err) {
          return db.query('ROLLBACK', () => {
            res.status(500).json({ message: 'Error creating transaction', error: err.message });
          });
        }

        const transaction_id = results.insertId;

        // 2. Insert transaction items and update stock
        let itemsProcessed = 0;
        items.forEach((item, index) => {
          const itemQuery = `
            INSERT INTO transaction_items (transaction_id, product_id, quantity, unit_price, line_total)
            VALUES (?, ?, ?, ?, ?)
          `;

          const line_total = item.unit_price * item.quantity;
          db.query(itemQuery, [transaction_id, item.product_id, item.quantity, item.unit_price, line_total], (err) => {
            if (err) {
              return db.query('ROLLBACK', () => {
                res.status(500).json({ message: 'Error adding items', error: err.message });
              });
            }

            // Update product stock
            const stockQuery = `UPDATE products SET stok = stok - ? WHERE id = ?`;
            db.query(stockQuery, [item.quantity, item.product_id], () => {
              itemsProcessed++;

              // If all items processed, update wallet and commit
              if (itemsProcessed === items.length) {
                // Update warung wallet
                const walletQuery = `UPDATE wallets SET saldo_utama = saldo_utama + ? WHERE user_id = ?`;
                db.query(walletQuery, [total_amount, req.user.id], (err) => {
                  if (err) {
                    return db.query('ROLLBACK', () => {
                      res.status(500).json({ message: 'Error updating wallet', error: err.message });
                    });
                  }

                  // Insert wallet log
                  const logQuery = `
                    INSERT INTO wallet_logs (user_id, tipe, amount, saldo_sesudah, reference, keterangan, status)
                    VALUES (?, 'order', ?, ?, ?, ?, 'success')
                  `;
                  
                  db.query(logQuery, [req.user.id, total_amount, total_amount, invoice_number, 'POS Transaction'], () => {
                    db.query('COMMIT', () => {
                      res.json({
                        message: 'Transaction completed successfully',
                        transaction_id,
                        invoice_number,
                        total_amount,
                        payment_method
                      });
                    });
                  });
                });
              }
            });
          });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 4. GET TRANSACTIONS BY DATE
exports.getTransactionsByDate = async (req, res) => {
  try {
    const { warung_id } = req.params;
    const { start_date, end_date } = req.query;

    const query = `
      SELECT t.*, ti.product_id, ti.quantity, ti.unit_price, p.nama_produk
      FROM transactions t
      LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
      LEFT JOIN products p ON ti.product_id = p.id
      WHERE t.warung_id = ? AND DATE(t.created_at) BETWEEN ? AND ?
      ORDER BY t.created_at DESC
    `;

    db.query(query, [warung_id, start_date || new Date().toISOString().split('T')[0], end_date || new Date().toISOString().split('T')[0]], (err, results) => {
      if (err) return res.status(500).json({ message: 'Error fetching transactions', error: err.message });
      
      // Group by transaction
      const grouped = {};
      results.forEach(row => {
        if (!grouped[row.id]) {
          grouped[row.id] = {
            ...row,
            items: []
          };
        }
        if (row.product_id) {
          grouped[row.id].items.push({
            product_id: row.product_id,
            nama_produk: row.nama_produk,
            quantity: row.quantity,
            unit_price: row.unit_price
          });
        }
      });

      res.json(Object.values(grouped));
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 5. CLOSE CASHIER SESSION
exports.closeSession = async (req, res) => {
  try {
    const { session_id } = req.params;
    const { closing_balance } = req.body;

    // Get session data
    const getQuery = `SELECT * FROM cashier_sessions WHERE id = ?`;
    db.query(getQuery, [session_id], (err, results) => {
      if (err) return res.status(500).json({ message: 'Error fetching session', error: err.message });

      const session = results[0];
      const difference = closing_balance - session.opening_balance;

      // Get daily summary
      const summaryQuery = `
        SELECT 
          COUNT(*) as total_transactions,
          SUM(total_amount) as total_sales,
          SUM(discount_amount) as total_discount,
          SUM(tax_amount) as total_tax
        FROM transactions
        WHERE session_id = ?
      `;

      db.query(summaryQuery, [session_id], (err, summaryResults) => {
        if (err) return res.status(500).json({ message: 'Error calculating summary', error: err.message });

        const summary = summaryResults[0];

        // Close session
        const closeQuery = `
          UPDATE cashier_sessions 
          SET is_open = 0, closing_balance = ?, expected_total = ?, actual_total = ?, difference = ?, closed_at = NOW()
          WHERE id = ?
        `;

        db.query(closeQuery, [closing_balance, summary.total_sales, closing_balance, difference, session_id], (err) => {
          if (err) return res.status(500).json({ message: 'Error closing session', error: err.message });

          res.json({
            message: 'Cashier session closed',
            session_summary: {
              total_transactions: summary.total_transactions,
              total_sales: summary.total_sales,
              total_discount: summary.total_discount,
              total_tax: summary.total_tax,
              difference,
              status: difference === 0 ? 'Balanced' : (difference > 0 ? 'Overage' : 'Shortage')
            }
          });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 6. GET SALES SUMMARY (DASHBOARD)
exports.getSalesSummary = async (req, res) => {
  try {
    const { warung_id } = req.params;

    const query = `
      SELECT 
        DATE(created_at) as sale_date,
        COUNT(*) as transaction_count,
        SUM(total_amount) as daily_total,
        SUM(discount_amount) as total_discount,
        SUM(tax_amount) as total_tax,
        COUNT(DISTINCT payment_method) as payment_methods
      FROM transactions
      WHERE warung_id = ? AND DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY sale_date DESC
    `;

    db.query(query, [warung_id], (err, results) => {
      if (err) return res.status(500).json({ message: 'Error fetching summary', error: err.message });
      
      res.json(results);
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 7. APPLY DISCOUNT
exports.applyDiscount = async (req, res) => {
  try {
    const { code } = req.body;

    const query = `
      SELECT * FROM discounts 
      WHERE code = ? AND is_active = 1 
      AND CURDATE() BETWEEN valid_from AND valid_until
      AND usage_count < max_usage
    `;

    db.query(query, [code], (err, results) => {
      if (err) return res.status(500).json({ message: 'Error validating discount', error: err.message });
      
      if (results.length === 0) {
        return res.status(404).json({ message: 'Discount code not found or expired' });
      }

      const discount = results[0];
      res.json({
        discount_id: discount.id,
        discount_type: discount.discount_type,
        discount_value: discount.discount_value,
        min_purchase: discount.min_purchase
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 8. GET PRODUCTS FOR POS
exports.getProductsForPos = async (req, res) => {
  try {
    const { warung_id } = req.params;
    const { search, category_id } = req.query;

    let query = `
      SELECT p.id, p.nama_produk, p.harga, p.stok, p.barcode, c.nama_kategori
      FROM products p
      LEFT JOIN categories c ON p.kategori_id = c.id
      WHERE p.agen_id IN (SELECT agen_id FROM warungs WHERE id = ?)
      AND p.stok > 0
    `;

    const params = [warung_id];

    if (search) {
      query += ` AND (p.nama_produk LIKE ? OR p.barcode LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
      query += ` AND p.kategori_id = ?`;
      params.push(category_id);
    }

    query += ` ORDER BY p.nama_produk ASC LIMIT 100`;

    db.query(query, params, (err, results) => {
      if (err) return res.status(500).json({ message: 'Error fetching products', error: err.message });
      
      res.json(results);
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// 9. VOID TRANSACTION (Cancel)
exports.voidTransaction = async (req, res) => {
  try {
    const { transaction_id } = req.params;
    const { reason } = req.body;

    db.query('START TRANSACTION', (err) => {
      // Get transaction details
      const getQuery = `SELECT * FROM transactions WHERE id = ?`;
      db.query(getQuery, [transaction_id], (err, results) => {
        if (err) return db.query('ROLLBACK');

        const transaction = results[0];

        // Return stock
        const itemsQuery = `SELECT * FROM transaction_items WHERE transaction_id = ?`;
        db.query(itemsQuery, [transaction_id], (err, items) => {
          let itemsProcessed = 0;
          
          items.forEach(item => {
            const restockQuery = `UPDATE products SET stok = stok + ? WHERE id = ?`;
            db.query(restockQuery, [item.quantity, item.product_id], () => {
              itemsProcessed++;
              
              if (itemsProcessed === items.length) {
                // Update wallet
                const walletQuery = `UPDATE wallets SET saldo_utama = saldo_utama - ? WHERE user_id = ?`;
                db.query(walletQuery, [transaction.total_amount, transaction.cashier_id], () => {
                  // Update transaction status
                  const updateQuery = `UPDATE transactions SET status = 'refunded' WHERE id = ?`;
                  db.query(updateQuery, [transaction_id], (err) => {
                    if (err) return db.query('ROLLBACK');

                    db.query('COMMIT', () => {
                      res.json({ message: 'Transaction voided successfully' });
                    });
                  });
                });
              }
            });
          });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
