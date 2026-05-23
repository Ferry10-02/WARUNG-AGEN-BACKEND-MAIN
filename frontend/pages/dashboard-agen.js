import { useEffect, useState } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import Chart from 'chart.js/auto';
import Head from 'next/head';

export default function DashboardAgen() {
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  useEffect(() => {
    if (!token || role !== 'agen') {
      window.location.href = '/';
      return;
    }

    const load = async () => {
      try {
        // Fetch wallet data
        try {
          const wallet = await apiFetch('/api/wallet', { token });
          setWalletBalance(wallet?.saldo_utama || 0);
        } catch (walletErr) {
          console.log('Wallet fetch error:', walletErr.message);
          setWalletBalance(0);
        }

        // Fetch wallet history (transactions)
        try {
          const history = await apiFetch('/api/wallet/history', { token });
          setTransactions(history || []);
        } catch (txnErr) {
          console.log('Transaction fetch error:', txnErr.message);
          setTransactions([]);
        }

        setLoading(false);
      } catch (err) {
        if (err.status === 401) {
          logout();
          return;
        }
        setError(err.message || 'Gagal memuat data');
        setLoading(false);
      }
    };

    load();
  }, [token, role]);

  useEffect(() => {
    if (typeof window !== 'undefined' && !loading && !error) {
      const barData = {
        labels: ['Jan','Feb','Mar','Apr','Mei','Jun'],
        datasets: [
          {
            label: 'Top Up',
            data: [400, 550, 480, 620, 500, 680],
            backgroundColor: '#4f7cff99',
            borderRadius: 3,
          },
          {
            label: 'Pulsa',
            data: [200, 180, 220, 250, 210, 280],
            backgroundColor: '#f59e0b99',
            borderRadius: 3,
          }
        ]
      };

      try {
        new Chart(document.getElementById('barChartAgen'), {
          type: 'bar',
          data: barData,
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
            },
            scales: {
              x: {
                stacked: true,
                grid: { display: false },
                ticks: { font: { size: 10 }, color: '#888' }
              },
              y: {
                stacked: true,
                grid: { color: 'rgba(128,128,128,.1)' },
                ticks: { font: { size: 10 }, color: '#888' }
              }
            }
          }
        });
      } catch (e) {
        console.error('Bar chart error:', e);
      }

      try {
        new Chart(document.getElementById('donutChartAgen'), {
          type: 'doughnut',
          data: {
            labels: ['Sukses','Gagal','Pending'],
            datasets: [{
              data: [70, 15, 15],
              backgroundColor: ['#10b981','#ef4444','#f59e0b'],
              borderWidth: 0,
              hoverOffset: 4
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: { legend: { display: false } }
          }
        });
      } catch (e) {
        console.error('Donut chart error:', e);
      }
    }
  }, [loading, error]);

  if (loading) {
    return (
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh',background:'var(--color-background-tertiary)'}}>
        <div style={{textAlign:'center'}}>
          <h2>Memuat dashboard agen...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh',background:'var(--color-background-tertiary)'}}>
        <div style={{textAlign:'center',maxWidth:400}}>
          <h2>Terjadi kesalahan</h2>
          <p style={{marginTop:8,marginBottom:16}}>{error}</p>
          <button onClick={logout} style={{padding:'8px 16px',background:'#4f7cff',color:'#fff',border:'none',borderRadius:'6px',cursor:'pointer'}}>Kembali ke login</button>
        </div>
      </div>
    );
  }

  const formatRupiah = (num) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
  };

  return (
    <>
      <Head>
        <link rel="stylesheet" href="/css/dashboard-agen.css" />
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f7fa; }
          .wrap { display: flex; min-height: 100vh; background: #f5f7fa; }
          .sidebar { width: 200px; min-width: 200px; background: #1a2035; color: #fff; padding: 0; display: flex; flex-direction: column; position: fixed; height: 100vh; left: 0; overflow-y: auto; }
          .sidebar-brand { padding: 18px 16px; font-size: 15px; font-weight: 500; color: #fff; border-bottom: 0.5px solid rgba(255,255,255,.1); display: flex; align-items: center; gap: 8px; }
          .sidebar-brand .dot { width: 28px; height: 28px; background: #4f7cff; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; }
          .sidebar-section { padding: 14px 16px 4px; font-size: 10px; color: rgba(255,255,255,.4); letter-spacing: .05em; text-transform: uppercase; }
          .sidebar-item { display: flex; align-items: center; gap: 10px; padding: 10px 16px; font-size: 13px; color: rgba(255,255,255,.7); cursor: pointer; transition: background .15s; }
          .sidebar-item:hover { background: rgba(255,255,255,.07); }
          .sidebar-item.active { background: #4f7cff22; color: #fff; border-left: 3px solid #4f7cff; }
          .sidebar-item a { transition: color .15s; }
          .sidebar-item a:hover { color: #fff; }
          .sidebar-item .badge { margin-left: auto; background: #ef4444; color: #fff; font-size: 10px; padding: 1px 6px; border-radius: 10px; }
          .sidebar-icon { width: 16px; height: 16px; opacity: .7; }
          .main { flex: 1; margin-left: 200px; overflow-y: auto; }
          .topbar { background: #fff; border-bottom: 0.5px solid #e5e7eb; padding: 10px 20px; display: flex; align-items: center; gap: 12px; }
          .topbar input { flex: 1; max-width: 280px; padding: 7px 12px; border: 0.5px solid #e5e7eb; border-radius: 6px; font-size: 13px; background: #f9fafb; color: #1f2937; }
          .topbar-right { margin-left: auto; display: flex; align-items: center; gap: 10px; font-size: 13px; color: #6b7280; }
          .topbar-avatar { width: 32px; height: 32px; border-radius: 50%; background: #4f7cff; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px; font-weight: 500; }
          .content { padding: 20px; }
          .breadcrumb { font-size: 12px; color: #6b7280; margin-bottom: 4px; }
          .page-title { font-size: 22px; font-weight: 500; color: #1f2937; margin-bottom: 16px; }
          .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
          .stat-card { background: #fff; border: 0.5px solid #e5e7eb; border-radius: 8px; padding: 14px 16px; position: relative; overflow: hidden; }
          .stat-label { font-size: 12px; color: #6b7280; margin-bottom: 6px; }
          .stat-value { font-size: 24px; font-weight: 500; color: #1f2937; }
          .stat-icon { position: absolute; right: 14px; top: 14px; width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 17px; }
          .stat-bar { height: 4px; border-radius: 2px; margin-top: 10px; background: #f3f4f6; }
          .stat-bar-fill { height: 100%; border-radius: 2px; }
          .stat-prev { font-size: 11px; color: #9ca3af; margin-top: 4px; display: flex; justify-content: space-between; }
          .charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
          @media (max-width: 1200px) { .charts-row { grid-template-columns: 1fr; } }
          .chart-card { background: #fff; border: 0.5px solid #e5e7eb; border-radius: 8px; padding: 16px; }
          .chart-title { font-size: 13px; font-weight: 500; color: #1f2937; }
          .chart-sub { font-size: 11px; color: #6b7280; margin-bottom: 12px; }
          .chart-nums { display: flex; gap: 16px; margin-bottom: 12px; }
          .chart-num-item .num { font-size: 18px; font-weight: 500; color: #1f2937; }
          .chart-num-item .lbl { font-size: 11px; color: #6b7280; }
          .legend { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
          .legend-item { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #6b7280; }
          .legend-dot { width: 10px; height: 10px; border-radius: 2px; }
          .table-card { background: #fff; border: 0.5px solid #e5e7eb; border-radius: 8px; padding: 16px; }
          .table-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
          .table-title { font-size: 13px; font-weight: 500; color: #1f2937; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { text-align: left; padding: 8px 10px; color: #6b7280; font-weight: 400; border-bottom: 0.5px solid #e5e7eb; }
          td { padding: 9px 10px; color: #1f2937; border-bottom: 0.5px solid #e5e7eb; }
          tr:last-child td { border-bottom: none; }
          .badge-status { padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 500; }
          .badge-sukses { background: #d1fae5; color: #065f46; }
          .badge-pending { background: #fef9c3; color: #854d0e; }
          .badge-gagal { background: #fee2e2; color: #991b1b; }
        `}</style>
      </Head>

      <div className="wrap">
        <div className="sidebar">
          <div className="sidebar-brand">
            <div className="dot">A</div>
            AGEN STORE
          </div>
          <div className="sidebar-section">Menu</div>
          <div className="sidebar-item active">
            <svg className="sidebar-icon" viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="1.5">
              <rect x="1" y="1" width="6" height="6" rx="1"/>
              <rect x="9" y="1" width="6" height="6" rx="1"/>
              <rect x="1" y="9" width="6" height="6" rx="1"/>
              <rect x="9" y="9" width="6" height="6" rx="1"/>
            </svg>
            Dashboard <span className="badge">5+</span>
          </div>
          <div className="sidebar-item">
            <a href="/topup-agen" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', width: '100%' }}>
              <svg className="sidebar-icon" viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
                <circle cx="8" cy="5" r="3"/>
                <path d="M2 13c0-3 2.7-5 6-5s6 2 6 5"/>
              </svg>
              Top Up
            </a>
          </div>
          <div className="sidebar-item">
            <a href="/withdraw-agen" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', width: '100%' }}>
              <svg className="sidebar-icon" viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
                <rect x="1" y="3" width="14" height="10" rx="1.5"/>
                <path d="M1 7h14"/>
              </svg>
              Tarik Tunai
            </a>
          </div>
          <div className="sidebar-item">
            <a href="/pulsa-agen" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', width: '100%' }}>
              <svg className="sidebar-icon" viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
                <rect x="5" y="1" width="6" height="14" rx="1"/>
                <path d="M5 4H3a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2M11 4h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/>
              </svg>
              Pulsa
            </a>
          </div>
          <div className="sidebar-item">
            <a href="/paket-data-agen" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', width: '100%' }}>
              <svg className="sidebar-icon" viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
                <path d="M2 12a6 6 0 0 1 12 0"/>
                <path d="M5 9a3 3 0 0 1 6 0"/>
                <circle cx="8" cy="12" r="1"/>
              </svg>
              Paket Data
            </a>
          </div>
          <div className="sidebar-item">
            <a href="/stor-agen" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', width: '100%' }}>
              <svg className="sidebar-icon" viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
                <rect x="1" y="4" width="14" height="9" rx="1.5"/>
                <path d="M5 4V3a3 3 0 0 1 6 0v1"/>
              </svg>
              Stor Tunai
            </a>
          </div>
          <div className="sidebar-section">Report</div>
          <div className="sidebar-item">
            <a href="/laporan-agen" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'inherit', width: '100%' }}>
              <svg className="sidebar-icon" viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
                <path d="M2 2h12v12H2z"/>
                <path d="M5 9l2 2 4-4"/>
              </svg>
              Laporan
            </a>
          </div>
          <div style={{marginTop: 'auto', padding: '14px 16px', borderTop: '0.5px solid rgba(255,255,255,.1)'}}>
            <button
              onClick={logout}
              style={{
                width: '100%',
                padding: '8px 12px',
                background: '#ef4444',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '500',
                transition: 'opacity .15s'
              }}
              onMouseEnter={(e) => e.target.style.opacity = '0.9'}
              onMouseLeave={(e) => e.target.style.opacity = '1'}
            >
              🚪 Keluar
            </button>
          </div>
        </div>

        <div className="main">
          <div className="topbar">
            <input placeholder="Search.." />
            <div className="topbar-right">
              Bahasa ▾
              <div 
                className="topbar-avatar" 
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                style={{cursor: 'pointer', position: 'relative'}}
              >
                A
                {showProfileMenu && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    background: '#fff',
                    border: '0.5px solid #e5e7eb',
                    borderRadius: '6px',
                    marginTop: '8px',
                    minWidth: '150px',
                    boxShadow: '0 4px 6px rgba(0,0,0,.1)',
                    zIndex: 1000
                  }}>
                    <div style={{padding: '8px 0'}}>
                      <div style={{padding: '8px 12px', fontSize: '12px', color: '#6b7280', borderBottom: '0.5px solid #e5e7eb'}}>
                        Profile
                      </div>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          logout();
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          textAlign: 'left',
                          border: 'none',
                          background: 'none',
                          cursor: 'pointer',
                          fontSize: '12px',
                          color: '#ef4444',
                          fontWeight: '500',
                          transition: 'background .15s'
                        }}
                        onMouseEnter={(e) => e.target.style.background = '#fee2e2'}
                        onMouseLeave={(e) => e.target.style.background = 'none'}
                      >
                        🚪 Keluar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="content">
            <div className="breadcrumb">Dashboard › Home</div>
            <div className="page-title">Dashboard Agen</div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Saldo Aktif</div>
                <div className="stat-value">{formatRupiah(walletBalance)}</div>
                <div className="stat-icon" style={{background:'#4f7cff22'}}>💰</div>
                <div className="stat-bar"><div className="stat-bar-fill" style={{width:'72%',background:'#4f7cff'}}></div></div>
                <div className="stat-prev"><span>Previous period</span><span>72%</span></div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Top Up</div>
                <div className="stat-value">Rp 8,1 Jt</div>
                <div className="stat-icon" style={{background:'#10b98122'}}>📱</div>
                <div className="stat-bar"><div className="stat-bar-fill" style={{width:'85%',background:'#10b981'}}></div></div>
                <div className="stat-prev"><span>Previous period</span><span>85%</span></div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Tarik Tunai</div>
                <div className="stat-value">Rp 1,2 Jt</div>
                <div className="stat-icon" style={{background:'#f59e0b22'}}>🏧</div>
                <div className="stat-bar"><div className="stat-bar-fill" style={{width:'40%',background:'#f59e0b'}}></div></div>
                <div className="stat-prev"><span>Previous period</span><span>40%</span></div>
              </div>
            </div>

            <div className="charts-row">
              <div className="chart-card">
                <div className="chart-title">Chart Transaksi Bulanan</div>
                <div className="chart-sub">Semua jenis layanan per bulan</div>
                <div className="chart-nums">
                  <div className="chart-num-item"><div className="num">1.240</div><div className="lbl">Bulan Lalu</div></div>
                  <div className="chart-num-item"><div className="num">980</div><div className="lbl">Minggu Lalu</div></div>
                  <div className="chart-num-item"><div className="num">3.100</div><div className="lbl">Total Bulan Ini</div></div>
                </div>
                <div style={{position:'relative',height:'160px'}}>
                  <canvas id="barChartAgen" role="img" aria-label="Bar chart transaksi bulanan per layanan">Data transaksi bar chart.</canvas>
                </div>
                <div className="legend">
                  <div className="legend-item"><div className="legend-dot" style={{background:'#4f7cff'}}></div>Top Up</div>
                  <div className="legend-item"><div className="legend-dot" style={{background:'#f59e0b'}}></div>Pulsa</div>
                </div>
              </div>
              <div className="chart-card">
                <div className="chart-title">Chart Status Transaksi</div>
                <div className="chart-sub">Monitoring status semua layanan</div>
                <div style={{position:'relative',height:'160px'}}>
                  <canvas id="donutChartAgen" role="img" aria-label="Donut chart status transaksi sukses gagal pending">Status transaksi donut chart.</canvas>
                </div>
                <div className="legend">
                  <div className="legend-item"><div className="legend-dot" style={{background:'#10b981'}}></div>Sukses 70%</div>
                  <div className="legend-item"><div className="legend-dot" style={{background:'#ef4444'}}></div>Gagal 15%</div>
                  <div className="legend-item"><div className="legend-dot" style={{background:'#f59e0b'}}></div>Pending 15%</div>
                </div>
              </div>
            </div>

            <div className="table-card">
              <div className="table-header">
                <div className="table-title">Transaksi Terbaru</div>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Layanan</th>
                    <th>Pelanggan</th>
                    <th>Nominal</th>
                    <th>Status</th>
                    <th>Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length > 0 ? (
                    transactions.map((txn, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td>{txn.type || 'Top Up'}</td>
                        <td>{txn.nama || 'Customer'}</td>
                        <td>{formatRupiah(txn.amount || 0)}</td>
                        <td>
                          <span className={`badge-status badge-${txn.status === 'success' ? 'sukses' : txn.status === 'pending' ? 'pending' : 'gagal'}`}>
                            {txn.status === 'success' ? 'Sukses' : txn.status === 'pending' ? 'Pending' : 'Gagal'}
                          </span>
                        </td>
                        <td>{txn.time || '08.45'}</td>
                      </tr>
                    ))
                  ) : (
                    <>
                      <tr><td>1</td><td>Top Up Saldo</td><td>Budi Santoso</td><td>Rp 200.000</td><td><span className="badge-status badge-sukses">Sukses</span></td><td>08.45</td></tr>
                      <tr><td>2</td><td>Pulsa Telkomsel</td><td>Siti Rahma</td><td>Rp 50.000</td><td><span className="badge-status badge-sukses">Sukses</span></td><td>08.32</td></tr>
                      <tr><td>3</td><td>Paket Data XL</td><td>Andi Pratama</td><td>Rp 75.000</td><td><span className="badge-status badge-pending">Pending</span></td><td>08.20</td></tr>
                      <tr><td>4</td><td>Tarik Tunai</td><td>Reza Firmansyah</td><td>Rp 300.000</td><td><span className="badge-status badge-gagal">Gagal</span></td><td>07.58</td></tr>
                      <tr><td>6</td><td>Stor Tunai</td><td>Nurul Hidayah</td><td>Rp 1.000.000</td><td><span className="badge-status badge-sukses">Sukses</span></td><td>07.45</td></tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
