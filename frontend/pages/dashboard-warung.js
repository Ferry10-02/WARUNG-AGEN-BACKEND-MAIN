import { useEffect, useState, useMemo } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import WarungLayout from '../components/WarungLayout';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(value || 0));
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export default function DashboardWarung() {
  const [warung, setWarung] = useState(null);
  const [wallet, setWallet] = useState({ saldo_utama: 0 });
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  // Load dashboard data
  const loadDashboardData = async (token) => {
    try {
      const [warungData, walletData, productData, salesData] = await Promise.all([
        apiFetch('/api/warung/me', { token }),
        apiFetch('/api/wallet', { token }),
        apiFetch('/api/products/warung', { token }),
        apiFetch('/api/sales/warung/mydata', { token }),
      ]);

      setWarung(warungData);
      setWallet(walletData);
      setProducts(productData);
      setSales(salesData);
      setLoading(false);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
      setLoading(false);
    }
  };

  // Initial load and auto-refresh
  useEffect(() => {
    if (!token || role !== 'warung') {
      window.location.href = '/';
      return;
    }

    // Load immediately
    loadDashboardData(token);

    // Auto-refresh every 10 seconds for real-time updates
    const interval = setInterval(() => {
      loadDashboardData(token);
    }, 10000);

    return () => clearInterval(interval);
  }, [token, role]);

  const stats = useMemo(() => {
    const totalRevenue = sales.reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0);
    const todaySales = sales.filter(sale => {
      const saleDate = new Date(sale.created_at).toDateString();
      const today = new Date().toDateString();
      return saleDate === today;
    });
    const todayRevenue = todaySales.reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0);

    return {
      totalSaldo: wallet?.saldo_utama || 0,
      totalRevenue,
      totalTransactions: sales.length,
      totalProducts: products.length,
      todayRevenue,
      todayTransactions: todaySales.length,
    };
  }, [sales, wallet, products]);

  // Generate line chart data for 7 days
  const chartData = useMemo(() => {
    const points = Array(7).fill(0);
    const labels = ['14 Mei', '15 Mei', '16 Mei', '17 Mei', '18 Mei', '19 Mei', '20 Mei'];
    const now = new Date();

    sales.forEach((sale) => {
      const date = sale.created_at ? new Date(sale.created_at) : null;
      if (!date || Number.isNaN(date.getTime())) return;
      const diff = Math.floor((now - date) / (1000 * 60 * 60 * 24));
      if (diff >= 0 && diff < 7) {
        points[6 - diff] += Number(sale.total_amount || 0);
      }
    });

    return { labels, points };
  }, [sales]);

  const maxChartValue = Math.max(...chartData.points, 2000000);

  const topProducts = useMemo(() => {
    const productMap = {};
    sales.forEach(sale => {
      if (!productMap[sale.product_id]) {
        productMap[sale.product_id] = { 
          ...sale, 
          count: 1,
          product_name: sale.product_name || 'Produk',
          harga: sale.price || 0
        };
      } else {
        productMap[sale.product_id].count += 1;
      }
    });
    return Object.values(productMap).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [sales]);

  const recentTransactions = useMemo(() => {
    return sales.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5);
  }, [sales]);

  if (loading) {
    return (
      <WarungLayout title="Dashboard Warung">
        <div style={{ padding: '40px 20px', textAlign: 'center', color: '#6b7280' }}>
          ⏳ Memuat dashboard...
        </div>
      </WarungLayout>
    );
  }

  if (error) {
    return (
      <WarungLayout title="Dashboard Warung">
        <div style={{ padding: '40px 20px', color: '#dc2626' }}>
          ❌ Error: {error}
        </div>
      </WarungLayout>
    );
  }

  return (
    <WarungLayout title="Dashboard Warung">
      <style>{`
        * { box-sizing: border-box; }
        .dashboard { padding: 24px; background: #f5f7fa; min-height: 100vh; }
        .greeting { margin-bottom: 24px; }
        .greeting-title { font-size: 28px; font-weight: 700; color: #1f2937; margin-bottom: 4px; }
        .greeting-subtitle { font-size: 14px; color: #6b7280; }
        .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
        .stat-card { background: #fff; border-radius: 12px; padding: 20px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.08); transition: all 0.3s ease; }
        .stat-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.12); }
        .stat-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
        .stat-label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }
        .stat-value { font-size: 24px; font-weight: 700; color: #1f2937; margin-top: 4px; }
        .stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; flex-shrink: 0; }
        .stat-progress { width: 100%; height: 6px; background: #f3f4f6; border-radius: 3px; overflow: hidden; margin-bottom: 8px; }
        .stat-progress-fill { height: 100%; border-radius: 3px; }
        .stat-footer { display: flex; justify-content: space-between; align-items: center; font-size: 11px; }
        .stat-period { color: #9ca3af; }
        .stat-pct { color: #1f2937; font-weight: 700; }
        
        .charts-row { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-bottom: 24px; }
        .chart-card { background: #fff; border-radius: 12px; padding: 20px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        .chart-title { font-size: 14px; font-weight: 700; color: #1f2937; margin-bottom: 4px; letter-spacing: 0.5px; text-transform: uppercase; }
        .chart-subtitle { font-size: 12px; color: #9ca3af; margin-bottom: 16px; }
        
        /* COLORFUL CHART STYLES */
        .line-chart { position: relative; height: 240px; margin: 20px 0; background: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(249,250,251,0.5) 100%); border-radius: 8px; padding: 16px 0; }
        .chart-grid { display: flex; align-items: flex-end; gap: 8px; height: 100%; justify-content: space-around; }
        .chart-point { 
          flex: 1; 
          position: relative; 
          min-height: 20px;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
          border-radius: 8px 8px 0 0;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1);
          animation: slideUp 0.6s ease-out forwards;
        }
        
        @keyframes slideUp {
          from {
            height: 5% !important;
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .chart-point:hover { 
          transform: translateY(-8px) scaleY(1.05);
          box-shadow: 0 12px 25px rgba(0,0,0,0.15);
          filter: brightness(1.15);
        }
        
        /* Rainbow gradient colors for each bar */
        .chart-point-0 { background: linear-gradient(180deg, #FF6B6B 0%, #FF4757 50%, #FF3838 100%); }
        .chart-point-1 { background: linear-gradient(180deg, #FFA502 0%, #FF8C00 50%, #FF7F00 100%); }
        .chart-point-2 { background: linear-gradient(180deg, #FFD93D 0%, #FFC800 50%, #FFB000 100%); }
        .chart-point-3 { background: linear-gradient(180deg, #6BCB77 0%, #4CAF50 50%, #2E7D32 100%); }
        .chart-point-4 { background: linear-gradient(180deg, #4D96FF 0%, #2979F0 50%, #1E56DB 100%); }
        .chart-point-5 { background: linear-gradient(180deg, #9D84B7 0%, #7C5AC2 50%, #5B2C91 100%); }
        .chart-point-6 { background: linear-gradient(180deg, #E77FB8 0%, #D946A6 50%, #C1007A 100%); }
        
        .chart-label-row { display: flex; justify-content: space-around; gap: 8px; margin-top: 12px; }
        .chart-label { flex: 1; font-size: 11px; color: #6b7280; text-align: center; font-weight: 700; }
        
        .summary-box { padding: 16px; background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%); border-radius: 10px; border: 1px solid #e5e7eb; margin-bottom: 12px; transition: all 0.3s ease; }
        .summary-box:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.08); transform: translateY(-2px); }
        .summary-label { font-size: 11px; color: #9ca3af; margin-bottom: 6px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
        .summary-value { font-size: 20px; font-weight: 700; }
        .summary-detail { font-size: 12px; margin-top: 4px; }
        
        .transactions-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
        .section-card { background: #fff; border-radius: 12px; padding: 20px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .section-title { font-size: 14px; font-weight: 700; color: #1f2937; text-transform: uppercase; }
        .section-link { font-size: 12px; color: #7c3aed; cursor: pointer; text-decoration: none; font-weight: 600; }
        .section-link:hover { text-decoration: underline; }
        
        .transaction-table { width: 100%; border-collapse: collapse; }
        .transaction-table th { padding: 12px 0; text-align: left; font-size: 11px; color: #9ca3af; border-bottom: 1px solid #e5e7eb; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; }
        .transaction-table td { padding: 12px 0; font-size: 13px; border-bottom: 1px solid #f3f4f6; }
        .tx-badge { display: inline-block; padding: 6px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; }
        .tx-success { background: #d1fae5; color: #065f46; }
        .tx-pending { background: #fef3c7; color: #92400e'; }
        
        .product-list { display: flex; flex-direction: column; gap: 12px; }
        .product-item { display: flex; align-items: center; gap: 12px; padding: 14px; background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%); border-radius: 10px; border: 1px solid #e5e7eb; }
        .product-rank { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: #fff; flex-shrink: 0; }
        .product-info { flex: 1; }
        .product-name { font-size: 13px; color: #1f2937; font-weight: 600; margin-bottom: 2px; }
        .product-count { font-size: 12px; color: #9ca3af; }
        .product-price { font-size: 13px; font-weight: 700; color: #1f2937; }
        
        .upgrade-banner { background: linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #d946ef 100%); border-radius: 14px; padding: 24px; color: #fff; display: flex; align-items: center; gap: 20px; margin-bottom: 24px; box-shadow: 0 4px 15px rgba(124, 58, 237, 0.3); }
        .upgrade-text { flex: 1; }
        .upgrade-title { font-size: 16px; font-weight: 700; margin-bottom: 6px; }
        .upgrade-desc { font-size: 13px; opacity: 0.95; margin-bottom: 12px; line-height: 1.5; }
        .upgrade-btn { background: #fff; color: #7c3aed; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; transition: all 0.2s ease; }
        .upgrade-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
        .upgrade-icon { font-size: 48px; }
        
        @media (max-width: 1024px) {
          .stats-row { grid-template-columns: repeat(2, 1fr); }
          .charts-row { grid-template-columns: 1fr; }
          .transactions-row { grid-template-columns: 1fr; }
        }
        @media (max-width: 768px) {
          .stats-row { grid-template-columns: 1fr; }
          .upgrade-banner { flex-direction: column; text-align: center; }
        }
      `}</style>

      <div className="dashboard">
        {/* Greeting */}
        
     <div className="greeting-title">
  {auth?.nama ? (
    <>Selamat datang, {auth.nama}! 👋</>
  ) : (
    <>Memuat...</>
  )}
</div>
        {/* Stats Cards */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Total Saldo</div>
                <div className="stat-value">{formatCurrency(stats.totalSaldo)}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)' }}>💰</div>
            </div>
            <div className="stat-progress"><div className="stat-progress-fill" style={{ width: '75%', background: 'linear-gradient(90deg, #6366f1, #818cf8)' }}></div></div>
            <div className="stat-footer">
              <span className="stat-period">Saldo tersedia</span>
              <span className="stat-pct" style={{ color: '#6366f1' }}>75%</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Total Penjualan</div>
                <div className="stat-value">{formatCurrency(stats.totalRevenue)}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' }}>✅</div>
            </div>
            <div className="stat-progress"><div className="stat-progress-fill" style={{ width: '82%', background: 'linear-gradient(90deg, #22c55e, #4ade80)' }}></div></div>
            <div className="stat-footer">
              <span className="stat-period">+12.8% dari kemarin</span>
              <span className="stat-pct" style={{ color: '#22c55e' }}>82%</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Total Transaksi</div>
                <div className="stat-value">{stats.totalTransactions}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)' }}>🛒</div>
            </div>
            <div className="stat-progress"><div className="stat-progress-fill" style={{ width: '88%', background: 'linear-gradient(90deg, #0ea5e9, #38bdf8)' }}></div></div>
            <div className="stat-footer">
              <span className="stat-period">+8 transaksi</span>
              <span className="stat-pct" style={{ color: '#0ea5e9' }}>88%</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Produk Terjual</div>
                <div className="stat-value">{stats.totalProducts}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #fed7aa 0%, #fdba74 100%)' }}>📦</div>
            </div>
            <div className="stat-progress"><div className="stat-progress-fill" style={{ width: '92%', background: 'linear-gradient(90deg, #f97316, #fb923c)' }}></div></div>
            <div className="stat-footer">
              <span className="stat-period">+24 produk</span>
              <span className="stat-pct" style={{ color: '#f97316' }}>92%</span>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="charts-row">
          {/* Line Chart */}
          <div className="chart-card">
            <div className="chart-title">📊 Grafik Penjualan</div>
            <div className="chart-subtitle">Penjualan harian dalam 7 hari terakhir.</div>
            <div className="line-chart">
              <div className="chart-grid">
                {chartData.points.map((value, i) => (
                  <div 
                    key={i} 
                    className={`chart-point chart-point-${i}`}
                    style={{ height: `${Math.max((value / maxChartValue) * 100, 8)}%` }}
                    title={`${chartData.labels[i]}: ${formatCurrency(value)}`}
                  />
                ))}
              </div>
            </div>
            <div className="chart-label-row">
              {chartData.labels.map((label, i) => (
                <div key={i} className="chart-label">{label}</div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="chart-card">
            <div className="chart-title">📈 Ringkasan Hari Ini</div>
            <div className="chart-subtitle">Statistik transaksi hari ini.</div>
            
            <div className="summary-box">
              <div className="summary-label">Penjualan</div>
              <div className="summary-value" style={{ color: '#16a34a' }}>{formatCurrency(stats.todayRevenue)}</div>
              <div className="summary-detail" style={{ color: '#16a34a' }}>+15.8% dari kemarin ⬆</div>
            </div>

            <div className="summary-box">
              <div className="summary-label">Transaksi</div>
              <div className="summary-value" style={{ color: '#0284c7' }}>{stats.todayTransactions}</div>
              <div className="summary-detail" style={{ color: '#0284c7' }}>+4 vs kemarin ⬆</div>
            </div>

            <div className="summary-box">
              <div className="summary-label">Produk Terjual</div>
              <div className="summary-value" style={{ color: '#d97706' }}>+12%</div>
              <div className="summary-detail" style={{ color: '#d97706' }}>vs kemarin ⬆</div>
            </div>
          </div>
        </div>

        {/* Upgrade Banner */}
        <div className="upgrade-banner">
          <div className="upgrade-text">
            <div className="upgrade-title">Kelola warung lebih maksimal</div>
            <div className="upgrade-desc">Upgrade ke akun premium dan dapatkan fitur lengkap untuk meningkatkan penjualan warung Anda.</div>
            <button className="upgrade-btn">💎 Upgrade Sekarang</button>
          </div>
          <div className="upgrade-icon">🚀</div>
        </div>

        {/* Transactions & Products */}
        <div className="transactions-row">
          {/* Transaksi Terakhir */}
          <div className="section-card">
            <div className="section-header">
              <div className="section-title">🛍️ Transaksi Terakhir</div>
              <a href="/riwayat-transaksi-warung" className="section-link">Lihat Semua</a>
            </div>
            <table className="transaction-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Jumlah</th>
                  <th>Status</th>
                  <th>Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: '600', color: '#374151' }}>INV-2024{5520}-{String(i+1).padStart(3, '0')}</td>
                    <td style={{ fontWeight: '600', color: '#059669' }}>{formatCurrency(tx.total_amount)}</td>
                    <td>
                      <span className={`tx-badge ${tx.status?.toLowerCase() === 'success' ? 'tx-success' : 'tx-pending'}`}>
                        {tx.status?.toLowerCase() === 'success' ? '✓ Selesai' : '⏳ ' + (tx.status || 'Pending')}
                      </span>
                    </td>
                    <td style={{ color: '#9ca3af', fontSize: '12px', fontWeight: '500' }}>{formatDate(tx.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Produk Terlaris */}
          <div className="section-card">
            <div className="section-header">
              <div className="section-title">⭐ Produk Terlaris</div>
              <a href="/produk-terlaris-warung" className="section-link">Lihat Semua</a>
            </div>
            <div className="product-list">
              {topProducts.map((product, i) => {
                const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];
                return (
                  <div key={i} className="product-item">
                    <div className="product-rank" style={{ background: `linear-gradient(135deg, ${colors[i]} 0%, ${colors[i]}dd 100%)` }}>{i + 1}</div>
                    <div className="product-info">
                      <div className="product-name">{product.product_name}</div>
                      <div className="product-count">Terjual {product.count} pcs</div>
                    </div>
                    <div className="product-price">{formatCurrency(product.total_amount)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </WarungLayout>
  );
}
