import { useState, useEffect } from 'react';
import { apiFetch, getAuth } from '../lib/api';
import Head from 'next/head';

export default function LaporanAgen() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  useEffect(() => {
    if (!token || role !== 'agen') {
      window.location.href = '/';
      return;
    }

    const loadTransactions = async () => {
      try {
        const txns = await apiFetch('/api/wallet/history', { token });
        setTransactions(txns || []);
      } catch (err) {
        console.error('Error loading transactions:', err);
      } finally {
        setLoading(false);
      }
    };

    loadTransactions();
  }, [token, role]);

  return (
    <>
      <Head>
        <title>Laporan - AGEN STORE</title>
      </Head>
      <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f7fa' }}>
        <div style={{ width: 200, background: '#1a2035', color: '#fff', padding: '20px', position: 'fixed', height: '100vh', left: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>📱 AGEN STORE</div>
          <nav>
            <a href="/dashboard-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8 }}>Dashboard</a>
            <a href="/topup-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8 }}>Top Up</a>
            <a href="/withdraw-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8 }}>Tarik Tunai</a>
            <a href="/transfer-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8 }}>Transfer Bank</a>
            <a href="/pulsa-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8 }}>Pulsa</a>
            <a href="/paket-data-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8 }}>Paket Data</a>
            <a href="/stor-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8 }}>Stor Tunai</a>
            <hr style={{ borderColor: 'rgba(255,255,255,.1)', margin: '20px 0' }} />
            <a href="/laporan-agen" style={{ display: 'block', padding: '10px 0', color: '#4f7cff', textDecoration: 'none', marginBottom: 8, fontWeight: 500 }}>Laporan</a>
          </nav>
        </div>

        <div style={{ marginLeft: 200, flex: 1, padding: 30 }}>
          <h1 style={{ fontSize: 24, marginBottom: 20 }}>Laporan Transaksi</h1>
          
          <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,.1)', overflow: 'hidden' }}>
            {loading ? (
              <div style={{ padding: 30, textAlign: 'center' }}>Memuat laporan...</div>
            ) : transactions.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center', color: '#666' }}>Tidak ada transaksi</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 500 }}>Tanggal</th>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 500 }}>Tipe</th>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 500 }}>Nominal</th>
                    <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 500 }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((txn, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: 12, fontSize: 13 }}>{new Date(txn.created_at).toLocaleDateString('id-ID')}</td>
                      <td style={{ padding: 12, fontSize: 13, textTransform: 'capitalize' }}>{txn.tipe || 'Transfer'}</td>
                      <td style={{ padding: 12, fontSize: 13 }}>Rp {txn.amount?.toLocaleString('id-ID') || 0}</td>
                      <td style={{ padding: 12, fontSize: 13 }}><span style={{ background: '#d1fae5', color: '#065f46', padding: '2px 8px', borderRadius: 4 }}>Selesai</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
