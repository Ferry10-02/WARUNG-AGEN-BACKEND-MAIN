import { useState, useEffect } from 'react';
import Head from 'next/head';
import { getAuth, apiFetch } from '../lib/api';

export default function StorAgen() {
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nominal, setNominal] = useState('');
  const [fee, setFee] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [responseMessage, setResponseMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({
    bank: 'BCA',
    accountNumber: '',
    ownerName: '',
    phoneNumber: '',
  });
  const [activeTab, setActiveTab] = useState('semua');
  const [chartData, setChartData] = useState(null);

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;
  const userLocation = auth?.location || 'Location';

  useEffect(() => {
    if (!token || role !== 'agen') {
      window.location.href = '/';
      return;
    }

    const fetchData = async () => {
      try {
        const wallet = await apiFetch('/api/wallet', { token });
        setWalletBalance(wallet?.saldo_utama || 0);

        const history = await apiFetch('/api/wallet/history', { token });
        setTransactions(history || []);

        setLoading(false);
      } catch (err) {
        console.error('Error loading data:', err);
        setLoading(false);
      }
    };

    fetchData();
    initChart();
  }, [token, role]);

  const initChart = () => {
    const days = ['Jum', 'Sab', 'Min', 'Sen', 'Sel', 'Rab', 'Kam'];
    const vals = [8, 5, 3, 11, 9, 14, 12];
    setChartData({ days, vals });
  };

  const calculateFee = (value) => {
    const num = parseInt(value) || 0;
    if (!num) {
      setFee(0);
      return;
    }
    const calculatedFee = Math.min(Math.round(num * 0.005), 5000);
    setFee(calculatedFee);
  };

  const handleNominalChange = (e) => {
    const value = e.target.value;
    setNominal(value);
    calculateFee(value);
  };

  const handleChipClick = (value) => {
    setNominal(value);
    calculateFee(value);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!nominal || parseInt(nominal) <= 0) {
      setResponseMessage({ type: 'error', text: 'Nominal harus lebih dari 0' });
      return;
    }

    if (!formData.accountNumber) {
      setResponseMessage({ type: 'error', text: 'Nomor rekening harus diisi' });
      return;
    }

    if (!formData.phoneNumber) {
      setResponseMessage({ type: 'error', text: 'Nomor handphone harus diisi' });
      return;
    }

    setSubmitting(true);
    setResponseMessage({ type: '', text: '' });

    try {
      const payload = {
        nominal: parseInt(nominal),
        bank_tujuan: formData.bank,
        nomor_rekening: formData.accountNumber,
        nama_pemilik: formData.ownerName || 'Auto',
        no_handphone: formData.phoneNumber,
      };

      const response = await apiFetch('/api/wallet/stor-tunai', {
        token,
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setResponseMessage({ 
        type: 'success', 
        text: `✓ Stor Tunai berhasil! Referensi: ${response.reference}` 
      });

      // Reset form
      setNominal('');
      setFee(0);
      setFormData({
        bank: 'BCA',
        accountNumber: '',
        ownerName: '',
        phoneNumber: '',
      });

      // Refresh wallet balance and transactions
      const updatedWallet = await apiFetch('/api/wallet', { token });
      setWalletBalance(updatedWallet?.saldo_utama || 0);

      const updatedHistory = await apiFetch('/api/wallet/history', { token });
      setTransactions(updatedHistory || []);

      setTimeout(() => setResponseMessage({ type: '', text: '' }), 5000);
    } catch (err) {
      setResponseMessage({ 
        type: 'error', 
        text: err.message || 'Gagal membuat stor tunai. Coba lagi.' 
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (num) => {
    return 'Rp ' + Number(num).toLocaleString('id-ID');
  };

  const filteredTransactions = activeTab === 'semua' ? transactions : transactions.filter(t => t.tipe === 'stor_tunai');

  const nominalChips = [100000, 200000, 500000, 1000000, 2000000, 5000000];

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <>
      <Head>
        <title>Stor Tunai - AGEN STORE</title>
      </Head>
      <style jsx>{`
        :root {
          --color-text-primary: #1f2937;
          --color-text-secondary: #6b7280;
          --color-background-primary: #ffffff;
          --color-background-secondary: #f9fafb;
          --color-background-tertiary: #f3f4f6;
          --color-border-secondary: #d1d5db;
          --color-border-tertiary: #e5e7eb;
          --border-radius-md: 6px;
          --border-radius-lg: 8px;
        }
        
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          padding: 0;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        }

        .container {
          display: flex;
          min-height: 100vh;
          background: var(--color-background-tertiary);
        }

        .sidebar {
          width: 200px;
          min-height: 100vh;
          background: #1a2035;
          position: fixed;
          top: 0;
          left: 0;
          display: flex;
          flex-direction: column;
          border-right: 0.5px solid rgba(255,255,255,0.08);
        }

        .sb-brand {
          padding: 18px 16px;
          display: flex;
          align-items: center;
          gap: 8px;
          border-bottom: 0.5px solid rgba(255,255,255,0.08);
        }

        .sb-brand-icon {
          width: 28px;
          height: 28px;
          background: #4f46e5;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 500;
          color: #fff;
        }

        .sb-brand-name {
          font-size: 13px;
          font-weight: 500;
          color: #fff;
          letter-spacing: 0.02em;
        }

        .sb-nav {
          flex: 1;
          padding: 12px 0;
        }

        .sb-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 16px;
          font-size: 13px;
          color: rgba(255,255,255,0.55);
          cursor: pointer;
          border-left: 2px solid transparent;
          transition: all 0.15s;
          text-decoration: none;
        }

        .sb-item:hover {
          color: rgba(255,255,255,0.85);
          background: rgba(255,255,255,0.05);
        }

        .sb-item.active {
          color: #fff;
          background: rgba(255,255,255,0.08);
          border-left-color: #4f46e5;
        }

        .sb-divider {
          height: 0.5px;
          background: rgba(255,255,255,0.08);
          margin: 8px 16px;
        }

        .main {
          margin-left: 200px;
          min-height: 100vh;
          background: var(--color-background-tertiary);
          padding: 24px;
          flex: 1;
        }

        .page-header {
          margin-bottom: 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .page-title {
          font-size: 20px;
          font-weight: 500;
          color: var(--color-text-primary);
        }

        .page-sub {
          font-size: 13px;
          color: var(--color-text-secondary);
          margin-top: 2px;
        }

        .status-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
        }

        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #639922;
        }

        .metrics {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }

        .metric-card {
          background: var(--color-background-primary);
          border: 0.5px solid var(--color-border-tertiary);
          border-radius: var(--border-radius-lg);
          padding: 14px 16px;
        }

        .metric-label {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin-bottom: 6px;
        }

        .metric-value {
          font-size: 22px;
          font-weight: 500;
          color: var(--color-text-primary);
        }

        .metric-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 11px;
          margin-top: 4px;
          padding: 2px 7px;
          border-radius: 20px;
          background: #eaf3de;
          color: #3B6D11;
        }

        .grid2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .card {
          background: var(--color-background-primary);
          border: 0.5px solid var(--color-border-tertiary);
          border-radius: var(--border-radius-lg);
          padding: 16px;
        }

        .card-title {
          font-size: 13px;
          font-weight: 500;
          color: var(--color-text-primary);
          margin-bottom: 14px;
        }

        .form-group {
          margin-bottom: 12px;
        }

        .form-label {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin-bottom: 4px;
          display: block;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        select, input[type="text"], input[type="number"] {
          width: 100%;
          padding: 8px 10px;
          font-size: 13px;
          border: 0.5px solid var(--color-border-secondary);
          border-radius: var(--border-radius-md);
          background: var(--color-background-secondary);
          color: var(--color-text-primary);
        }

        input[readonly] {
          background: var(--color-background-tertiary);
          color: var(--color-text-secondary);
        }

        input::-webkit-outer-spin-button,
        input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        .nom-input {
          display: flex;
          align-items: center;
          border: 0.5px solid var(--color-border-secondary);
          border-radius: var(--border-radius-md);
          overflow: hidden;
          background: var(--color-background-secondary);
        }

        .nom-prefix {
          padding: 0 10px;
          font-size: 13px;
          color: var(--color-text-secondary);
          border-right: 0.5px solid var(--color-border-tertiary);
          height: 36px;
          display: flex;
          align-items: center;
          background: var(--color-background-tertiary);
        }

        .nom-input input {
          border: none;
          background: transparent;
          padding: 0 10px;
          font-size: 13px;
          color: var(--color-text-primary);
          flex: 1;
          height: 36px;
          outline: none;
        }

        .nominal-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 8px;
        }

        .chip {
          padding: 4px 10px;
          font-size: 12px;
          border: 0.5px solid var(--color-border-secondary);
          border-radius: 20px;
          cursor: pointer;
          color: var(--color-text-secondary);
          background: var(--color-background-secondary);
          transition: all 0.2s;
        }

        .chip:hover {
          background: #eeedfe;
          border-color: #AFA9EC;
          color: #3C3489;
        }

        .btn-submit {
          width: 100%;
          padding: 10px;
          background: #4f46e5;
          color: #fff;
          border: none;
          border-radius: var(--border-radius-md);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          margin-top: 4px;
          transition: background 0.2s;
        }

        .btn-submit:hover:not(:disabled) {
          background: #4338ca;
        }

        .btn-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .fee-box {
          background: var(--color-background-secondary);
          border-radius: var(--border-radius-md);
          padding: 10px 12px;
          margin-bottom: 12px;
          font-size: 12px;
          display: none;
        }

        .fee-box.show {
          display: block;
        }

        .fee-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 4px;
        }

        .fee-row:last-child {
          border-top: 0.5px solid var(--color-border-tertiary);
          margin-top: 6px;
          padding-top: 6px;
          margin-bottom: 0;
        }

        .fee-label {
          color: var(--color-text-secondary);
        }

        .fee-value {
          color: var(--color-text-primary);
        }

        .fee-total {
          font-weight: 500;
          color: #4f46e5;
        }

        .info-banner {
          background: #eeedfe;
          border: 0.5px solid #AFA9EC;
          border-radius: var(--border-radius-md);
          padding: 10px 12px;
          font-size: 12px;
          color: #3C3489;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .alert {
          padding: 10px 12px;
          border-radius: var(--border-radius-md);
          margin-bottom: 12px;
          font-size: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .alert.success {
          background: #eaf3de;
          border: 0.5px solid #c6e5a8;
          color: #3B6D11;
        }

        .alert.error {
          background: #fcebeb;
          border: 0.5px solid #f5c6c6;
          color: #A32D2D;
        }

        .txn-list {
          display: flex;
          flex-direction: column;
          gap: 0;
        }

        .txn-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 0;
          border-bottom: 0.5px solid var(--color-border-tertiary);
        }

        .txn-item:last-child {
          border-bottom: none;
        }

        .txn-icon {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 14px;
        }

        .txn-icon.in {
          background: #eaf3de;
        }

        .txn-meta {
          flex: 1;
        }

        .txn-name {
          font-size: 13px;
          font-weight: 500;
          color: var(--color-text-primary);
        }

        .txn-time {
          font-size: 11px;
          color: var(--color-text-secondary);
        }

        .txn-amount {
          font-size: 13px;
          font-weight: 500;
          color: #3B6D11;
        }

        .tab-row {
          display: flex;
          gap: 0;
          border-bottom: 0.5px solid var(--color-border-tertiary);
          margin-bottom: 14px;
        }

        .tab {
          padding: 6px 12px;
          font-size: 12px;
          cursor: pointer;
          color: var(--color-text-secondary);
          border-bottom: 2px solid transparent;
          transition: all 0.2s;
        }

        .tab.active {
          color: #4f46e5;
          border-bottom-color: #4f46e5;
        }

        .chart-bars {
          display: flex;
          align-items: flex-end;
          gap: 6px;
          height: 100px;
          margin-top: 8px;
        }

        .bar-wrap {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .bar {
          width: 100%;
          border-radius: 4px 4px 0 0;
          background: #eeedfe;
          transition: all 0.2s;
          cursor: pointer;
        }

        .bar:hover {
          background: #4f46e5;
        }

        .bar-label {
          font-size: 10px;
          color: var(--color-text-secondary);
        }

        .bar.active {
          background: #4f46e5;
        }

        .saldo-card {
          margin-bottom: 12px;
        }

        .saldo-label {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin-bottom: 6px;
        }

        .saldo-value {
          font-size: 24px;
          font-weight: 500;
          color: var(--color-text-primary);
          display: flex;
          align-items: baseline;
          gap: 6px;
        }

        .saldo-unit {
          font-size: 12px;
          color: var(--color-text-secondary);
        }

        .saldo-actions {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }

        .saldo-btn {
          flex: 1;
          padding: 8px;
          background: var(--color-background-secondary);
          border: 0.5px solid var(--color-border-secondary);
          border-radius: var(--border-radius-md);
          font-size: 12px;
          color: var(--color-text-secondary);
          text-align: center;
          cursor: pointer;
          transition: all 0.2s;
        }

        .saldo-btn:hover {
          background: #eeedfe;
          border-color: #AFA9EC;
          color: #3C3489;
        }

        .profile-section {
          padding: 12px 16px;
          border-top: 0.5px solid rgba(255,255,255,0.08);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .profile-avatar {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #4f46e5;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 500;
          color: #fff;
        }

        .profile-info {
          flex: 1;
        }

        .profile-name {
          font-size: 12px;
          font-weight: 500;
          color: #fff;
        }

        .profile-location {
          font-size: 10px;
          color: rgba(255,255,255,0.45);
        }
      `}</style>

      <div className="container">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sb-brand">
            <div className="sb-brand-icon">A</div>
            <span className="sb-brand-name">AGEN STORE</span>
          </div>
          <nav className="sb-nav">
            <a href="/dashboard-agen" className="sb-item">
              📊 Dashboard
            </a>
            <a href="/topup-agen" className="sb-item">
              ⬆️ Top Up
            </a>
            <a href="/withdraw-agen" className="sb-item">
              ➡️ Tarik Tunai
            </a>
            <a href="/transfer-agen" className="sb-item">
              💳 Transfer Bank
            </a>
            <a href="/pulsa-agen" className="sb-item">
              📱 Pulsa
            </a>
            <a href="/paket-data-agen" className="sb-item">
              📡 Paket Data
            </a>
            <a href="/stor-agen" className="sb-item active">
              ⭐ Stor Tunai
            </a>
            <div className="sb-divider"></div>
            <a href="/laporan-agen" className="sb-item">
              📋 Laporan
            </a>
          </nav>
          <div className="profile-section">
            <div className="profile-avatar">AG</div>
            <div className="profile-info">
              <div className="profile-name">Agen 001</div>
              <div className="profile-location">{userLocation}</div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="main">
          <div className="page-header">
            <div>
              <div className="page-title">Stor Tunai</div>
              <div className="page-sub">Setor uang tunai ke rekening bank pelanggan</div>
            </div>
            <div className="status-badge">
              <div>Jum, 17 Apr 2026</div>
              <div className="status-dot"></div>
              <div>Online</div>
            </div>
          </div>

          {/* Metrics */}
          <div className="metrics">
            <div className="metric-card">
              <div className="metric-label">Saldo Agen</div>
              <div className="metric-value" style={{ fontSize: '18px' }}>{formatCurrency(walletBalance)}</div>
              <div className="metric-badge">+Rp 500rb hari ini</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Transaksi Hari Ini</div>
              <div className="metric-value">{transactions.length}</div>
              <div className="metric-badge">+3 dari kemarin</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Total Stor Hari Ini</div>
              <div className="metric-value" style={{ fontSize: '18px' }}>Rp 3.750.000</div>
              <div className="metric-badge">+18%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Komisi Bulan Ini</div>
              <div className="metric-value" style={{ fontSize: '18px' }}>Rp 187.500</div>
              <div className="metric-badge">+Rp 12.500</div>
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid2">
            {/* Form Card */}
            <div className="card">
              <div className="card-title">Form Stor Tunai</div>
              
              {responseMessage.text && (
                <div className={`alert ${responseMessage.type}`}>
                  {responseMessage.text}
                </div>
              )}
              
              <div className="info-banner">
                ℹ️ Biaya layanan 0.5% dari nominal (maks. Rp 5.000)
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Bank Tujuan</label>
                  <select name="bank" value={formData.bank} onChange={handleFormChange} required>
                    <option value="BCA">BCA — Bank Central Asia</option>
                    <option value="BRI">BRI — Bank Rakyat Indonesia</option>
                    <option value="Mandiri">Mandiri</option>
                    <option value="BNI">BNI — Bank Negara Indonesia</option>
                    <option value="CIMB">CIMB Niaga</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Nomor Rekening</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: 1234567890" 
                    name="accountNumber" 
                    value={formData.accountNumber} 
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="form-row" style={{ marginBottom: '12px' }}>
                  <div>
                    <label className="form-label">Nama Pemilik</label>
                    <input type="text" placeholder="Nama otomatis terisi" readOnly />
                  </div>
                  <div>
                    <label className="form-label">No. Handphone</label>
                    <input 
                      type="text" 
                      placeholder="08xx-xxxx-xxxx" 
                      name="phoneNumber" 
                      value={formData.phoneNumber} 
                      onChange={handleFormChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Nominal Stor</label>
                  <div className="nom-input">
                    <span className="nom-prefix">Rp</span>
                    <input 
                      type="number" 
                      placeholder="0" 
                      value={nominal} 
                      onChange={handleNominalChange}
                      required
                    />
                  </div>
                  <div className="nominal-chips">
                    {nominalChips.map(chip => (
                      <div 
                        key={chip} 
                        className="chip" 
                        onClick={() => handleChipClick(chip)}
                      >
                        {chip >= 1000000 ? `${chip / 1000000}jt` : `${chip / 1000}rb`}
                      </div>
                    ))}
                  </div>
                </div>

                {nominal && (
                  <div className="fee-box show">
                    <div className="fee-row">
                      <span className="fee-label">Nominal</span>
                      <span className="fee-value">{formatCurrency(nominal)}</span>
                    </div>
                    <div className="fee-row">
                      <span className="fee-label">Biaya layanan</span>
                      <span className="fee-value">{formatCurrency(fee)}</span>
                    </div>
                    <div className="fee-row">
                      <span style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>Total bayar</span>
                      <span className="fee-total">{formatCurrency(parseInt(nominal) + fee)}</span>
                    </div>
                  </div>
                )}

                <button 
                  className="btn-submit" 
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? 'Memproses...' : 'Lanjutkan Transaksi'}
                </button>
              </form>
            </div>

            {/* Right Sidebar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Balance Card */}
              <div className="card saldo-card">
                <div className="saldo-label">Saldo Agen Anda</div>
                <div className="saldo-value">
                  <span>{formatCurrency(walletBalance)}</span>
                  <span className="saldo-unit">tersedia</span>
                </div>
                <div className="saldo-actions">
                  <a href="/topup-agen" style={{ textDecoration: 'none', width: '100%' }}>
                    <button className="saldo-btn">+ Top Up</button>
                  </a>
                  <a href="/withdraw-agen" style={{ textDecoration: 'none', width: '100%' }}>
                    <button className="saldo-btn">Tarik Tunai</button>
                  </a>
                </div>
              </div>

              {/* Transaction History Card */}
              <div className="card">
                <div className="card-title">Transaksi Terkini</div>
                <div className="tab-row">
                  <div 
                    className={`tab ${activeTab === 'semua' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('semua')}
                  >
                    Semua
                  </div>
                  <div 
                    className={`tab ${activeTab === 'stor' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('stor')}
                  >
                    Stor Tunai
                  </div>
                  <div 
                    className={`tab ${activeTab === 'lain' ? 'active' : ''}`} 
                    onClick={() => setActiveTab('lain')}
                  >
                    Lainnya
                  </div>
                </div>
                <div className="txn-list">
                  {filteredTransactions.length > 0 ? (
                    filteredTransactions.slice(0, 4).map((txn, idx) => (
                      <div key={idx} className="txn-item">
                        <div className="txn-icon in">↑</div>
                        <div className="txn-meta">
                          <div className="txn-name">
                            {txn.keterangan || txn.description || 'Stor Tunai'}
                          </div>
                          <div className="txn-time">
                            {new Date(txn.created_at).toLocaleDateString('id-ID')}
                          </div>
                        </div>
                        <div className="txn-amount">
                          {txn.tipe?.includes('out') ? '-' : '+'}{formatCurrency(txn.amount)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '10px', color: 'var(--color-text-secondary)', fontSize: '12px' }}>
                      Tidak ada transaksi
                    </div>
                  )}
                </div>
              </div>

              {/* Chart Card */}
              <div className="card">
                <div className="card-title">Volume Stor 7 Hari</div>
                {chartData && (
                  <div className="chart-bars">
                    {chartData.days.map((day, idx) => {
                      const max = Math.max(...chartData.vals);
                      const height = Math.round((chartData.vals[idx] / max) * 90);
                      return (
                        <div key={day} className="bar-wrap">
                          <div 
                            className={`bar ${idx === 6 ? 'active' : ''}`} 
                            style={{ height: `${height}px` }}
                          ></div>
                          <div className="bar-label">{day}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Jum lalu</span>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Hari ini</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
