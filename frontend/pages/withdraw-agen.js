import { useState, useEffect } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import Head from 'next/head';

export default function WithdrawAgen() {
  const [nominal, setNominal] = useState('');
  const [selectedBank, setSelectedBank] = useState('BCA');
  const [accountNum, setAccountNum] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [walletBalance, setWalletBalance] = useState(0);
  const [agentId, setAgentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  const adminFee = 2500;
  const banks = ['BCA', 'BRI', 'Mandiri', 'BNI', 'BSI', 'Dana'];

  useEffect(() => {
    if (!token || role !== 'agen') {
      window.location.href = '/';
    }
    
    // Generate agent ID only once on client side
    setAgentId('AGN-' + new Date().getTime().toString().slice(-8));
    
    const fetchBalance = async () => {
      try {
        const wallet = await apiFetch('/api/wallet', { token });
        setWalletBalance(wallet?.saldo_utama || 0);
      } catch (e) {
        setWalletBalance(0);
      }
    };
    
    fetchBalance();
  }, [token, role]);

  const formatNominal = (value) => {
    const raw = value.replace(/[^0-9]/g, '');
    const num = parseInt(raw) || 0;
    setNominal(num > 0 ? 'Rp ' + num.toLocaleString('id-ID') : '');
  };

  const setQuickAmount = (amount) => {
    setNominal('Rp ' + amount.toLocaleString('id-ID'));
  };

  const getNominalValue = () => {
    return parseInt(nominal.replace(/[^0-9]/g, '')) || 0;
  };

  const getTotalReceived = () => {
    const num = getNominalValue();
    return Math.max(0, num - adminFee);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nominalValue = getNominalValue();
    
    if (!nominalValue || nominalValue === 0) {
      setMessage('Masukkan nominal penarikan!');
      return;
    }
    
    if (!accountNum.trim()) {
      setMessage('Masukkan nomor rekening!');
      return;
    }
    
    if (!accountHolder.trim()) {
      setMessage('Masukkan nama pemilik rekening!');
      return;
    }

    setLoading(true);
    setMessage('');
    
    try {
      const result = await apiFetch('/api/wallet/withdraw', {
        method: 'POST',
        token,
        body: { 
          amount: nominalValue, 
          bank_name: selectedBank, 
          account_number: accountNum,
          account_holder: accountHolder
        }
      });
      setSuccess(true);
      setMessage('Permintaan tarik tunai telah dikirim!');
      setTimeout(() => window.location.href = '/dashboard-agen', 2000);
    } catch (err) {
      setMessage(err.message || 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Tarik Tunai - AGEN STORE</title>
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
          .wrap { display: flex; min-height: 100vh; background: #f0f2f5; }
          .sidebar { width: 190px; min-width: 190px; background: #1a2035; color: #fff; padding: 0; display: flex; flex-direction: column; position: fixed; height: 100vh; left: 0; overflow-y: auto; }
          .sidebar-brand { padding: 16px 16px; font-size: 14px; font-weight: 500; color: #fff; border-bottom: 0.5px solid rgba(255,255,255,.1); display: flex; align-items: center; gap: 8px; }
          .sidebar-brand .dot { width: 26px; height: 26px; background: #4f7cff; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; }
          .sidebar-item { display: flex; align-items: center; padding: 12px 16px; font-size: 13px; color: rgba(255,255,255,.6); cursor: pointer; text-decoration: none; transition: all .2s; }
          .sidebar-item:hover { background: rgba(255,255,255,.07); color: #fff; }
          .sidebar-item.active { color: #fff; font-weight: 500; border-left: 3px solid #4f7cff; background: #4f7cff18; }
          .main { flex: 1; padding: 28px 32px; overflow-y: auto; margin-left: 190px; }
          .page-title { font-size: 22px; font-weight: 500; color: #1a2035; margin-bottom: 20px; }
          .ewallet-card { background: #fff; border-radius: 16px; padding: 24px; max-width: 520px; border: 0.5px solid #e5e7eb; }
          .saldo-box { background: linear-gradient(135deg, #1a2035 0%, #2d3f6b 100%); border-radius: 12px; padding: 20px; color: #fff; margin-bottom: 20px; position: relative; overflow: hidden; }
          .saldo-label { font-size: 12px; color: rgba(255,255,255,.6); margin-bottom: 4px; }
          .saldo-amount { font-size: 28px; font-weight: 500; color: #fff; letter-spacing: -0.5px; }
          .saldo-id { font-size: 11px; color: rgba(255,255,255,.45); margin-top: 8px; }
          .quick-btns { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 20px; }
          .quick-btn { background: #f5f7ff; border: 0.5px solid #e0e7ff; border-radius: 10px; padding: 10px 4px; text-align: center; cursor: pointer; transition: background .15s; }
          .quick-btn:hover { background: #e0e7ff; }
          .quick-btn .qval { font-size: 12px; font-weight: 500; color: #3b4fc4; }
          .quick-btn .qlbl { font-size: 10px; color: #888; margin-top: 2px; }
          .form-group { margin-bottom: 14px; }
          .form-label { font-size: 12px; color: #6b7280; margin-bottom: 6px; display: block; font-weight: 500; }
          .form-input { width: 100%; padding: 11px 14px; border: 1.5px solid #e5e7eb; border-radius: 10px; font-size: 14px; color: #1a2035; background: #fafafa; transition: border .15s; outline: none; }
          .form-input:focus { border-color: #4f7cff; background: #fff; }
          .bank-chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
          .bank-chip { padding: 6px 14px; border-radius: 8px; border: 1.5px solid #e5e7eb; font-size: 12px; color: #6b7280; cursor: pointer; background: #fafafa; transition: all .15s; }
          .bank-chip:hover { background: #e0e7ff; color: #4f7cff; }
          .bank-chip.selected { background: #4f7cff; color: #fff; border-color: #4f7cff; }
          .fee-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: #f9fafb; border-radius: 8px; font-size: 12px; color: #6b7280; margin-bottom: 16px; }
          .fee-row span:last-child { font-weight: 500; color: #1a2035; }
          .fee-row.total { margin-bottom: 16px; }
          .fee-row.total span:last-child { color: #10b981; font-size: 14px; }
          .btn-tarik { width: 100%; padding: 14px; background: #f59e0b; border: none; border-radius: 12px; font-size: 15px; font-weight: 500; color: #fff; cursor: pointer; transition: background .15s; }
          .btn-tarik:hover { background: #d97706; }
          .btn-tarik:disabled { opacity: 0.6; cursor: not-allowed; }
          .pin-hint { text-align: center; font-size: 11px; color: #9ca3af; margin-top: 10px; display: flex; align-items: center; justify-content: center; gap: 5px; }
          .error-msg { color: #ef4444; padding: 12px; background: #fee2e2; border-radius: 8px; margin-bottom: 16px; font-size: 13px; }
          .success-msg { color: #10b981; text-align: center; padding: 20px; }
        `}</style>
      </Head>

      <div className="wrap">
        <div className="sidebar">
          <div className="sidebar-brand">
            <div className="dot">A</div>
            AGEN STORE
          </div>
          <a href="/dashboard-agen" className="sidebar-item">Dashboard</a>
          <a href="/topup-agen" className="sidebar-item">Top Up</a>
          <a href="/withdraw-agen" className="sidebar-item active">Tarik Tunai</a>
          <a href="/transfer-agen" className="sidebar-item">Transfer Bank</a>
          <a href="/pulsa-agen" className="sidebar-item">Pulsa</a>
          <a href="/paket-data-agen" className="sidebar-item">Paket Data</a>
          <a href="/stor-agen" className="sidebar-item">Stor Tunai</a>
          <div style={{ borderTop: '0.5px solid rgba(255,255,255,.1)', margin: '8px 0' }}></div>
          <a href="/laporan-agen" className="sidebar-item">Laporan</a>
        </div>

        <div className="main">
          <div className="page-title">Tarik Tunai</div>
          <div className="ewallet-card">
            {success ? (
              <div className="success-msg">
                <h2>✓ Berhasil!</h2>
                <p style={{ marginTop: 10 }}>{message}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="saldo-box">
                  <div className="saldo-label">Saldo Tersedia</div>
                  <div className="saldo-amount">Rp {walletBalance.toLocaleString('id-ID')}</div>
                  <div className="saldo-id">ID Agen: {agentId}</div>
                </div>

                <div className="form-group">
                  <div className="form-label">Nominal Penarikan</div>
                  <input 
                    className="form-input"
                    type="text"
                    value={nominal}
                    onChange={(e) => formatNominal(e.target.value)}
                    placeholder="Rp 0"
                    required
                  />
                </div>

                <div className="quick-btns">
                  <div className="quick-btn" onClick={() => setQuickAmount(100000)}>
                    <div className="qval">100K</div>
                    <div className="qlbl">Rp 100.000</div>
                  </div>
                  <div className="quick-btn" onClick={() => setQuickAmount(200000)}>
                    <div className="qval">200K</div>
                    <div className="qlbl">Rp 200.000</div>
                  </div>
                  <div className="quick-btn" onClick={() => setQuickAmount(500000)}>
                    <div className="qval">500K</div>
                    <div className="qlbl">Rp 500.000</div>
                  </div>
                  <div className="quick-btn" onClick={() => setQuickAmount(1000000)}>
                    <div className="qval">1 Jt</div>
                    <div className="qlbl">Rp 1.000.000</div>
                  </div>
                </div>

                <div className="form-group">
                  <div className="form-label">Pilih Bank</div>
                  <div className="bank-chips">
                    {banks.map((bank) => (
                      <div
                        key={bank}
                        className={`bank-chip ${selectedBank === bank ? 'selected' : ''}`}
                        onClick={() => setSelectedBank(bank)}
                      >
                        {bank}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <div className="form-label">Nomor Rekening / Akun</div>
                  <input 
                    className="form-input"
                    type="text"
                    value={accountNum}
                    onChange={(e) => setAccountNum(e.target.value)}
                    placeholder="Masukkan nomor rekening"
                    maxLength="20"
                    required
                  />
                </div>

                <div className="form-group">
                  <div className="form-label">Atas Nama</div>
                  <input 
                    className="form-input"
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder="Nama pemilik rekening"
                    required
                  />
                </div>

                <div className="fee-row">
                  <span>Biaya Admin</span>
                  <span>Rp {adminFee.toLocaleString('id-ID')}</span>
                </div>
                <div className="fee-row total">
                  <span>Total Diterima</span>
                  <span>Rp {getTotalReceived().toLocaleString('id-ID')}</span>
                </div>

                {message && <div className="error-msg">{message}</div>}

                <button 
                  type="submit"
                  disabled={loading}
                  className="btn-tarik"
                >
                  {loading ? '⏳ Memproses...' : 'Tarik Tunai'}
                </button>
                <div className="pin-hint">🔒 Transaksi diamankan dengan PIN</div>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
