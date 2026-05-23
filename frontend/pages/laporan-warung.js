import { useEffect, useState } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import Head from 'next/head';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(value || 0));
};

export default function LaporanWarung() {
  const [salesData, setSalesData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [warung, setWarung] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');
  
  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  // Initialize dates to today
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7*24*60*60*1000).toISOString().split('T')[0];
    setStartDate(weekAgo);
    setEndDate(today);
  }, []);

  useEffect(() => {
    if (!token || role !== 'warung') {
      window.location.href = '/';
      return;
    }

    const load = async () => {
      try {
        // Load warung info
        const warungData = await apiFetch('/api/warung/me', { token });
        setWarung(warungData);
        
        // Load today's summary
        const summaryData = await apiFetch('/api/sales/warung/mysummary', { token });
        setSummary(summaryData);

        // Load transaction history
        const txData = await apiFetch('/api/sales/warung/mydata', { token });
        setTransactions(txData || []);

        // Load report with date range if dates are set
        if (startDate && endDate) {
          const reportData = await apiFetch(
            `/api/sales/warung/myreport?start_date=${startDate}&end_date=${endDate}`,
            { token }
          );
          setSalesData(reportData);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token, role, startDate, endDate]);

  if (loading) {
    return (
      <div style={{padding:'20px', textAlign:'center'}}>
        <h2>Memuat laporan...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{padding:'20px'}}>
        <div style={{color:'#c00'}}>Terjadi kesalahan: {error}</div>
        <button onClick={logout}>Kembali ke login</button>
      </div>
    );
  }

  // Generate stats from transactions
  const filteredTransactions = transactions.filter(tx => {
    if (paymentMethodFilter !== 'all' && tx.payment_method !== paymentMethodFilter) {
      return false;
    }
    return true;
  });

  const totalRevenue = filteredTransactions.reduce((sum, tx) => sum + Number(tx.total_amount || 0), 0);
  const totalTransactions = filteredTransactions.length;
  const successCount = filteredTransactions.filter(tx => tx.status === 'success').length;
  const pendingCount = filteredTransactions.filter(tx => tx.status === 'pending').length;
  const failedCount = filteredTransactions.filter(tx => tx.status === 'failed').length;
  const cashCount = filteredTransactions.filter(tx => tx.payment_method === 'cash').length;
  const qrisCount = filteredTransactions.filter(tx => tx.payment_method === 'qris').length;
  const cashAmount = filteredTransactions.filter(tx => tx.payment_method === 'cash').reduce((sum, tx) => sum + Number(tx.total_amount || 0), 0);
  const qrisAmount = filteredTransactions.filter(tx => tx.payment_method === 'qris').reduce((sum, tx) => sum + Number(tx.total_amount || 0), 0);

  return (
    <>
      <Head>
        <title>Laporan - Warung</title>
      </Head>
      <div style={{display:'flex', minHeight:'100vh', background:'#f0f2f5'}}>
        {/* Sidebar */}
        <div style={{width:'175px', background:'#1a2035', color:'#fff', display:'flex', flexDirection:'column', padding:'0', overflow:'auto'}}>
          <div style={{display:'flex', alignItems:'center', gap:'8px', padding:'16px 14px', background:'#141c2f'}}>
            <div style={{width:'22px', height:'22px', background:'#5b9cf6', borderRadius:'6px', display:'flex', alignItems:'center', justifyContent:'center'}}>
              <svg viewBox="0 0 12 12"><rect x="1" y="1" width="4" height="4" rx="1"/><rect x="7" y="1" width="4" height="4" rx="1"/><rect x="1" y="7" width="4" height="4" rx="1"/><rect x="7" y="7" width="4" height="4" rx="1"/></svg>
            </div>
            <span style={{fontSize:'13px', fontWeight:'500'}}>WARUNG</span>
          </div>

          <div style={{fontSize:'10px', color:'#8a96b0', padding:'14px 14px 6px', letterSpacing:'1px'}}>MENU</div>
          <div style={{display:'flex', alignItems:'center', gap:'9px', padding:'9px 14px', cursor:'pointer', fontSize:'13px', color:'#c2c9d9'}}>
            <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor"/></svg>
            <a href="/dashboard-warung" style={{color:'inherit', textDecoration:'none', flex:1}}>Dashboard</a>
          </div>
          <div style={{display:'flex', alignItems:'center', gap:'9px', padding:'9px 14px', cursor:'pointer', fontSize:'13px', color:'#c2c9d9'}}>
            <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="1.5" rx="0.5" fill="currentColor"/><rect x="1" y="7" width="6" height="6" rx="1" fill="currentColor" opacity="0.7"/><rect x="9" y="7" width="6" height="6" rx="1" fill="currentColor" opacity="0.7"/></svg>
            <a href="/produk-warung" style={{color:'inherit', textDecoration:'none', flex:1}}>Produk</a>
          </div>
          <div style={{display:'flex', alignItems:'center', gap:'9px', padding:'9px 14px', cursor:'pointer', fontSize:'13px', color:'#c2c9d9'}}>
            <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><path d="M2 4h12l-1 8H3L2 4z" stroke="currentColor" strokeWidth="1.3"/><circle cx="5.5" cy="13.5" r="1" fill="currentColor"/><circle cx="10.5" cy="13.5" r="1" fill="currentColor"/></svg>
            <a href="/transaksi-warung" style={{color:'inherit', textDecoration:'none', flex:1}}>Transaksi</a>
          </div>

          <div style={{fontSize:'10px', color:'#8a96b0', padding:'14px 14px 6px', letterSpacing:'1px'}}>REPORT</div>
          <div style={{background:'rgba(91,156,246,0.15)', color:'#fff', borderLeft:'3px solid #5b9cf6', display:'flex', alignItems:'center', gap:'9px', padding:'9px 14px', cursor:'pointer', fontSize:'13px'}}>
            <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><path d="M2 12V4l5 4 3-5 4 6" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg>
            <span style={{flex:1}}>Laporan</span>
          </div>
        </div>

        {/* Main Content */}
        <div style={{flex:1, display:'flex', flexDirection:'column', overflow:'hidden'}}>
          {/* Header */}
          <div style={{background:'#fff', padding:'0 20px', height:'54px', borderBottom:'1px solid #e8ecf0', display:'flex', alignItems:'center', justifyContent:'space-between'}}>
            <div style={{fontSize:'18px', fontWeight:'500', color:'#1a2035'}}>Laporan Penjualan - {warung?.nama_warung || 'Loading'}</div>
            <button onClick={logout} style={{padding:'6px 12px', background:'#dc2626', color:'#fff', border:'none', borderRadius:'6px', cursor:'pointer', fontSize:'12px'}}>Logout</button>
          </div>

          <div style={{flex:1, padding:'18px', overflowY:'auto'}}>
            {/* Date & Filter Controls */}
            <div style={{background:'#fff', padding:'14px 16px', borderRadius:'12px', marginBottom:'14px', display:'flex', gap:'12px', alignItems:'flex-end', flexWrap:'wrap'}}>
              <div>
                <label style={{display:'block', fontSize:'12px', fontWeight:'500', color:'#8a9bb5', marginBottom:'4px'}}>Dari Tanggal</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{padding:'6px 10px', border:'1px solid #e8ecf0', borderRadius:'6px', fontSize:'13px'}} />
              </div>
              <div>
                <label style={{display:'block', fontSize:'12px', fontWeight:'500', color:'#8a9bb5', marginBottom:'4px'}}>Sampai Tanggal</label>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{padding:'6px 10px', border:'1px solid #e8ecf0', borderRadius:'6px', fontSize:'13px'}} />
              </div>
              <div>
                <label style={{display:'block', fontSize:'12px', fontWeight:'500', color:'#8a9bb5', marginBottom:'4px'}}>Metode Bayar</label>
                <select value={paymentMethodFilter} onChange={(e) => setPaymentMethodFilter(e.target.value)} style={{padding:'6px 10px', border:'1px solid #e8ecf0', borderRadius:'6px', fontSize:'13px', background:'#fff', cursor:'pointer'}}>
                  <option value="all">Semua</option>
                  <option value="cash">Cash</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>
            </div>

            {/* Summary Cards */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:'12px', marginBottom:'14px'}}>
              <div style={{background:'#fff', padding:'16px', borderRadius:'12px', borderLeft:'3px solid #5b9cf6'}}>
                <div style={{fontSize:'12px', color:'#8a9bb5', fontWeight:'500', marginBottom:'8px'}}>Total Penjualan</div>
                <div style={{fontSize:'24px', fontWeight:'700', color:'#5b9cf6'}}>{formatCurrency(totalRevenue)}</div>
              </div>
              <div style={{background:'#fff', padding:'16px', borderRadius:'12px', borderLeft:'3px solid #2ecc71'}}>
                <div style={{fontSize:'12px', color:'#8a9bb5', fontWeight:'500', marginBottom:'8px'}}>Total Transaksi</div>
                <div style={{fontSize:'24px', fontWeight:'700', color:'#2ecc71'}}>{totalTransactions}</div>
              </div>
              <div style={{background:'#fff', padding:'16px', borderRadius:'12px', borderLeft:'3px solid #f0b429'}}>
                <div style={{fontSize:'12px', color:'#8a9bb5', fontWeight:'500', marginBottom:'8px'}}>Rata-rata Transaksi</div>
                <div style={{fontSize:'24px', fontWeight:'700', color:'#f0b429'}}>{totalTransactions > 0 ? formatCurrency(totalRevenue / totalTransactions) : formatCurrency(0)}</div>
              </div>
            </div>

            {/* Status & Payment Breakdown */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(150px, 1fr))', gap:'12px', marginBottom:'14px'}}>
              <div style={{background:'#d4edda', padding:'12px', borderRadius:'8px'}}>
                <div style={{fontSize:'11px', color:'#155724', fontWeight:'500'}}>Transaksi Sukses</div>
                <div style={{fontSize:'18px', fontWeight:'700', color:'#155724'}}>{successCount}</div>
              </div>
              <div style={{background:'#fff3cd', padding:'12px', borderRadius:'8px'}}>
                <div style={{fontSize:'11px', color:'#856404', fontWeight:'500'}}>Transaksi Pending</div>
                <div style={{fontSize:'18px', fontWeight:'700', color:'#856404'}}>{pendingCount}</div>
              </div>
              <div style={{background:'#f8d7da', padding:'12px', borderRadius:'8px'}}>
                <div style={{fontSize:'11px', color:'#721c24', fontWeight:'500'}}>Transaksi Gagal</div>
                <div style={{fontSize:'18px', fontWeight:'700', color:'#721c24'}}>{failedCount}</div>
              </div>
              <div style={{background:'#d1ecf1', padding:'12px', borderRadius:'8px'}}>
                <div style={{fontSize:'11px', color:'#0c5460', fontWeight:'500'}}>Cash ({cashCount})</div>
                <div style={{fontSize:'14px', fontWeight:'600', color:'#0c5460'}}>{formatCurrency(cashAmount)}</div>
              </div>
              <div style={{background:'#e2e3ff', padding:'12px', borderRadius:'8px'}}>
                <div style={{fontSize:'11px', color:'#4a4aff', fontWeight:'500'}}>QRIS ({qrisCount})</div>
                <div style={{fontSize:'14px', fontWeight:'600', color:'#4a4aff'}}>{formatCurrency(qrisAmount)}</div>
              </div>
            </div>

            {/* Transaction Table */}
            <div style={{background:'#fff', borderRadius:'12px', overflow:'hidden'}}>
              <div style={{padding:'16px 20px', borderBottom:'1px solid #e8ecf0'}}>
                <h3 style={{margin:'0', fontSize:'14px', fontWeight:'600', color:'#1a2035'}}>Riwayat Transaksi ({filteredTransactions.length})</h3>
              </div>
              <table style={{width:'100%', borderCollapse:'collapse', fontSize:'13px'}}>
                <thead>
                  <tr style={{background:'#f4f6f9', borderBottom:'1px solid #e8ecf0'}}>
                    <th style={{padding:'12px 16px', textAlign:'left', fontWeight:'600', color:'#1a2035'}}>ID</th>
                    <th style={{padding:'12px 16px', textAlign:'left', fontWeight:'600', color:'#1a2035'}}>Waktu</th>
                    <th style={{padding:'12px 16px', textAlign:'right', fontWeight:'600', color:'#1a2035'}}>Total</th>
                    <th style={{padding:'12px 16px', textAlign:'center', fontWeight:'600', color:'#1a2035'}}>Metode</th>
                    <th style={{padding:'12px 16px', textAlign:'center', fontWeight:'600', color:'#1a2035'}}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{padding:'20px', textAlign:'center', color:'#aab'}}>Belum ada transaksi</td>
                    </tr>
                  ) : (
                    filteredTransactions.map(tx => (
                      <tr key={tx.id} style={{borderBottom:'1px solid #e8ecf0'}}>
                        <td style={{padding:'12px 16px', fontWeight:'500'}}>#{tx.id}</td>
                        <td style={{padding:'12px 16px'}}>
                          {new Date(tx.created_at).toLocaleString('id-ID', {
                            dateStyle: 'short',
                            timeStyle: 'short'
                          })}
                        </td>
                        <td style={{padding:'12px 16px', textAlign:'right', fontWeight:'600'}}>{formatCurrency(tx.total_amount)}</td>
                        <td style={{padding:'12px 16px', textAlign:'center'}}>
                          <span style={{background:'#e8e8ff', color:'#5b5bff', padding:'3px 8px', borderRadius:'4px', fontSize:'11px', fontWeight:'500'}}>
                            {tx.payment_method === 'cash' ? '💵 Cash' : '📱 QRIS'}
                          </span>
                        </td>
                        <td style={{padding:'12px 16px', textAlign:'center'}}>
                          <span style={{
                            background: tx.status === 'success' ? '#d4edda' : tx.status === 'pending' ? '#fff3cd' : '#f8d7da',
                            color: tx.status === 'success' ? '#155724' : tx.status === 'pending' ? '#856404' : '#721c24',
                            padding:'4px 8px',
                            borderRadius:'4px',
                            fontSize:'11px',
                            fontWeight:'500'
                          }}>
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))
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
