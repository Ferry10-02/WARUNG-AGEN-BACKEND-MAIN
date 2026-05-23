require('dotenv').config();
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const cors = require('cors');

const rateLimiter = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const autoMigration = require('./middleware/autoMigration');

const authRoutes = require('./routes/authRoutes');
const warungRoutes = require('./routes/warungRoutes');
const agentRoutes = require('./routes/agentRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const walletRoutes = require('./routes/walletRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const salesRoutes = require('./routes/salesRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reportRoutes = require('./routes/reportRoutes');
const cashierRoutes = require('./routes/cashierRoutes');
const customerRoutes = require('./routes/customerRoutes');
const pelanggananRoutes = require('./routes/pelanggananRoutes');

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(rateLimiter);

app.use(express.static('public'));

app.use('/api/auth', authRoutes);
app.use('/api/warung', warungRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/report', reportRoutes);
app.use('/api/cashier', cashierRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/pelangganan', pelanggananRoutes);

app.get('/', (req, res) => {
  res.json({
    status: 'OK',
    message: 'API Warung Agen Nodejs Running ✅',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      payment: '/api/payment',
      wallet: '/api/wallet',
      products: '/api/products',
      orders: '/api/orders',
      sales: '/api/sales'
    }
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

// Run auto-migration before starting server
autoMigration().then((migrationSuccess) => {
  const status = migrationSuccess ? '✅ Ready' : '⚠️ Check logs';
  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Database ${status}\n`);
  });
}).catch((err) => {
  console.error('🛑 Failed to start server:', err.message);
  process.exit(1);
});