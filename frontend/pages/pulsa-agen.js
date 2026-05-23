import { useState, useEffect } from 'react';
import Head from 'next/head';
import { getAuth, apiFetch } from '../lib/api';

const OPERATORS = [
  { id: 'telkomsel', name: 'Telkomsel', color: '#fef3c7', icon: 'TLS', textColor: '#92400e' },
  { id: 'indosat', name: 'Indosat', color: '#dbeafe', icon: 'IND', textColor: '#1e40af' },
  { id: 'xl', name: 'XL Axiata', color: '#dcfce7', icon: 'XL', textColor: '#166534' },
  { id: 'tri', name: 'Tri', color: '#fce7f3', icon: 'TRI', textColor: '#9d174d' }
];

const NOMINAL_OPTIONS = [
  { value: 5000, label: '5.000' },
  { value: 10000, label: '10.000' },
  { value: 20000, label: '20.000' },
  { value: 25000, label: '25.000' },
  { value: 50000, label: '50.000' },
  { value: 100000, label: '100.000' }
];

const PAYMENT_METHODS = [
  { id: 'qris', name: 'QRIS', icon: '📱' },
  { id: 'bank_transfer', name: 'Transfer Bank', icon: '🏦' },
  { id: 'e_wallet', name: 'E-Wallet', icon: '💳' }
];

const STYLES = `* {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", sans-serif;
        }
        .app {
          display: flex;
          height: 100vh;
          background: #f3f4f6;
        }
        .sidebar {
          width: 200px;
          background: #1a2035;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          padding: 0;
          position: fixed;
          height: 100vh;
          left: 0;
          top: 0;
          overflow-y: auto;
        }
        .sidebar-brand {
          padding: 20px 16px 16px;
          border-bottom: 0.5px solid rgba(255,255,255,0.08);
        }
        .sidebar-brand-icon {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .sidebar-brand-icon span {
          color: #fff;
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0.3px;
        }
        .grid-icon {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 2px;
          width: 16px;
          height: 16px;
        }
        .grid-icon div {
          background: #a78bfa;
          border-radius: 1px;
        }
        .nav {
          padding: 12px 0;
          flex: 1;
        }
        .nav-item {
          padding: 10px 16px;
          font-size: 13px;
          color: rgba(255,255,255,0.55);
          cursor: pointer;
          border-left: 2px solid transparent;
          transition: all 0.15s;
          text-decoration: none;
          display: block;
        }
        .nav-item:hover {
          color: rgba(255,255,255,0.85);
          background: rgba(255,255,255,0.04);
        }
        .nav-item.active {
          color: #fff;
          border-left: 2px solid #a78bfa;
          background: rgba(167,139,250,0.12);
        }
        .nav-divider {
          height: 0.5px;
          background: rgba(255,255,255,0.08);
          margin: 8px 16px;
        }
        .main {
          flex: 1;
          background: #f3f4f6;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          margin-left: 200px;
        }
        .topbar {
          padding: 24px 28px 0;
          background: #f3f4f6;
        }
        .topbar h1 {
          font-size: 24px;
          font-weight: 600;
          color: #111827;
          margin-bottom: 24px;
        }
        .content {
          padding: 0 28px 28px;
          flex: 1;
          max-width: 1000px;
        }
        .saldo-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          background: rgba(124,58,237,0.08);
          border-radius: 10px;
          margin-bottom: 20px;
          border: 0.5px solid rgba(124,58,237,0.15);
        }
        .saldo-label {
          font-size: 12px;
          color: #6b7280;
          font-weight: 500;
        }
        .saldo-val {
          font-size: 14px;
          font-weight: 600;
          color: #7c3aed;
        }
        .card {
          background: #fff;
          border-radius: 12px;
          border: 0.5px solid #e5e7eb;
          padding: 20px 22px;
          margin-bottom: 16px;
        }
        .card-title {
          font-size: 11px;
          font-weight: 600;
          color: #6b7280;
          margin-bottom: 16px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .op-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          margin-bottom: 0;
        }
        .op-card {
          border: 1.5px solid #e5e7eb;
          border-radius: 10px;
          padding: 12px 8px;
          text-align: center;
          cursor: pointer;
          transition: all 0.15s;
          background: #fff;
        }
        .op-card:hover {
          border-color: #a78bfa;
          background: rgba(167,139,250,0.05);
        }
        .op-card.selected {
          border-color: #7c3aed;
          background: rgba(124,58,237,0.07);
        }
        .op-dot {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          margin: 0 auto 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 600;
        }
        .op-card span {
          font-size: 11px;
          color: #6b7280;
          display: block;
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
          margin-bottom: 14px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .form-group label {
          font-size: 12px;
          color: #6b7280;
          font-weight: 500;
        }
        .form-group input,
        .form-group select {
          border: 0.5px solid #d1d5db;
          border-radius: 8px;
          padding: 9px 12px;
          font-size: 13px;
          color: #111827;
          background: #fff;
          outline: none;
          font-family: inherit;
        }
        .form-group input:focus,
        .form-group select:focus {
          border-color: #a78bfa;
          box-shadow: 0 0 0 2px rgba(167,139,250,0.15);
        }
        .nom-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .nom-btn {
          border: 0.5px solid #e5e7eb;
          border-radius: 8px;
          padding: 9px 6px;
          font-size: 12px;
          font-weight: 500;
          color: #6b7280;
          background: #fff;
          cursor: pointer;
          text-align: center;
          transition: all 0.15s;
          font-family: inherit;
        }
        .nom-btn:hover {
          border-color: #a78bfa;
          color: #7c3aed;
          background: rgba(124,58,237,0.05);
        }
        .nom-btn.selected {
          border-color: #7c3aed;
          color: #7c3aed;
          background: rgba(124,58,237,0.07);
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 0;
          border-bottom: 0.5px solid #e5e7eb;
        }
        .info-row:last-child {
          border-bottom: none;
        }
        .info-label {
          font-size: 12px;
          color: #6b7280;
        }
        .info-val {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
        }
        .info-val.green {
          color: #059669;
        }
        .btn-primary {
          width: 100%;
          padding: 11px;
          background: #7c3aed;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          margin-top: 16px;
          font-family: inherit;
          transition: background 0.15s;
        }
        .btn-primary:hover {
          background: #6d28d9;
        }
        .btn-primary:disabled {
          background: #d1d5db;
          cursor: not-allowed;
        }
        .payment-modal {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .payment-modal.show {
          display: flex;
        }
        .payment-modal-content {
          background: #fff;
          border-radius: 12px;
          padding: 30px;
          max-width: 500px;
          width: 90%;
          box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        }
        .payment-modal-title {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 20px;
          color: #111827;
        }
        .payment-method-selector {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 10px;
          margin-bottom: 20px;
        }
        .payment-method-btn {
          border: 1.5px solid #e5e7eb;
          border-radius: 10px;
          padding: 15px 10px;
          text-align: center;
          cursor: pointer;
          transition: all 0.15s;
          background: #fff;
          font-size: 30px;
          line-height: 1;
        }
        .payment-method-btn:hover {
          border-color: #a78bfa;
          background: rgba(167,139,250,0.05);
        }
        .payment-method-btn.selected {
          border-color: #7c3aed;
          background: rgba(124,58,237,0.07);
        }
        .payment-method-btn span {
          display: block;
          font-size: 12px;
          margin-top: 8px;
          color: #6b7280;
          font-weight: 500;
        }
        .qris-code {
          text-align: center;
          margin: 20px 0;
          padding: 20px;
          background: #f3f4f6;
          border-radius: 10px;
        }
        .qris-code img {
          max-width: 200px;
          height: 200px;
          margin-bottom: 10px;
        }
        .virtual-account {
          text-align: center;
          margin: 20px 0;
          padding: 15px;
          background: #f3f4f6;
          border-radius: 10px;
          font-family: monospace;
        }
        .virtual-account-label {
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 5px;
        }
        .virtual-account-number {
          font-size: 18px;
          font-weight: 600;
          color: #111827;
          word-break: break-all;
        }
        .payment-info {
          background: #f3f4f6;
          padding: 15px;
          border-radius: 10px;
          margin-bottom: 20px;
          font-size: 13px;
        }
        .payment-info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        .payment-info-row:last-child {
          margin-bottom: 0;
        }
        .modal-buttons {
          display: flex;
          gap: 10px;
        }
        .modal-buttons button {
          flex: 1;
          padding: 11px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          transition: background 0.15s;
        }
        .btn-verify {
          background: #059669;
          color: #fff;
        }
        .btn-verify:hover {
          background: #047857;
        }
        .btn-verify:disabled {
          background: #d1d5db;
          cursor: not-allowed;
        }
        .btn-cancel {
          background: #e5e7eb;
          color: #6b7280;
        }
        .btn-cancel:hover {
          background: #d1d5db;
        }
        .payment-timer {
          text-align: center;
          font-size: 12px;
          color: #dc2626;
          margin-top: 15px;
        }
        .payment-methods-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin-bottom: 14px;
        }
        .payment-method-card {
          border: 1.5px solid #e5e7eb;
          border-radius: 10px;
          padding: 12px 8px;
          text-align: center;
          cursor: pointer;
          transition: all 0.15s;
          background: #fff;
        }
        .payment-method-card:hover {
          border-color: #a78bfa;
          background: rgba(167,139,250,0.05);
        }
        .payment-method-card.selected {
          border-color: #7c3aed;
          background: rgba(124,58,237,0.07);
        }
        .payment-method-card-icon {
          font-size: 24px;
          margin-bottom: 6px;
        }
        .payment-method-card-name {
          font-size: 11px;
          color: #6b7280;
          font-weight: 500;
        }`;

export default function PulsaAgen() {
  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  const [selectedOperator, setSelectedOperator] = useState('telkomsel');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [selectedNominal, setSelectedNominal] = useState(20000);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('qris');
  const [balance, setBalance] = useState(2450000);
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!token || role !== 'agen') {
      window.location.href = '/';
    }
    // Load balance from API
    loadBalance();
  }, [token, role]);

  const loadBalance = async () => {
    try {
      // TODO: Replace with actual API call to get wallet balance
      setBalance(2450000);
    } catch (err) {
      console.error('Error loading balance:', err);
    }
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    setPhoneNumber(value);
    if (value.length > 8) {
      setCustomerName('Pelanggan Aktif');
    } else {
      setCustomerName('');
    }
  };

  const getPrice = () => {
    const basePrice = selectedNominal;
    return Math.round(basePrice * 0.975);
  };

  const getProfit = () => {
    return selectedNominal - getPrice();
  };

  const handleSubmit = async () => {
    if (!phoneNumber || !selectedNominal) {
      alert('Mohon lengkapi semua data');
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        operator: selectedOperator,
        phone_number: phoneNumber,
        customer_name: customerName,
        nominal: selectedNominal,
        price: getPrice(),
        profit: getProfit(),
        payment_method: selectedPaymentMethod,
        amount: getPrice(),
        reference: `PULSA-${Date.now()}-${phoneNumber}`
      };

      // Create payment order via API
      const response = await apiFetch('/api/payments/create-order', {
        method: 'POST',
        body: orderData,
        token
      });

      if (response.success || response.payment_id) {
        setPaymentData({
          ...orderData,
          payment_id: response.payment_id,
          reference: response.reference,
          qris_url: response.qris_url,
          virtual_account: response.virtual_account,
          expired_at: response.expired_at
        });
        setShowPaymentModal(true);
      } else {
        alert('Gagal membuat order pembayaran');
      }
    } catch (error) {
      alert(error.message || 'Gagal membuat order pembayaran');
    } finally {
      setLoading(false);
    }
  };

  const verifyPayment = async () => {
    if (!paymentData) return;
    
    setVerifying(true);
    try {
      const response = await apiFetch(`/api/payments/verify/${paymentData.reference}`, {
        method: 'GET',
        token
      });

      if (response.status === 'paid' || response.status === 'success') {
        alert('Pembayaran berhasil! Pulsa sedang dikirim...');
        setShowPaymentModal(false);
        setPaymentData(null);
        setPhoneNumber('');
        setCustomerName('');
        // Reload balance
        loadBalance();
      } else if (response.status === 'pending') {
        alert('Pembayaran masih menunggu. Mohon selesaikan pembayaran Anda.');
      } else {
        alert('Pembayaran gagal atau dibatalkan');
      }
    } catch (error) {
      alert('Gagal memverifikasi pembayaran: ' + error.message);
    } finally {
      setVerifying(false);
    }
  };

  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setPaymentData(null);
  };

  const formatRupiah = (value) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  const selectedOpData = OPERATORS.find(op => op.id === selectedOperator);

  return (
    <>
      <Head>
        <title>Pulsa - AGEN STORE</title>
      </Head>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />

      <div className="app">
        <div className="sidebar">
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <div className="grid-icon">
                <div></div>
                <div></div>
                <div></div>
                <div></div>
              </div>
              <span>AGEN STORE</span>
            </div>
          </div>
          <nav className="nav">
            <a href="/dashboard-agen" className="nav-item">Dashboard</a>
            <a href="/topup-agen" className="nav-item">Top Up</a>
            <a href="/withdraw-agen" className="nav-item">Tarik Tunai</a>
            <a href="/transfer-agen" className="nav-item">Transfer Bank</a>
            <a href="/pulsa-agen" className="nav-item active">Pulsa</a>
            <a href="/paket-data-agen" className="nav-item">Paket Data</a>
            <a href="/stor-agen" className="nav-item">Stor Tunai</a>
            <div className="nav-divider"></div>
            <a href="/laporan-agen" className="nav-item">Laporan</a>
          </nav>
        </div>

        <div className="main">
          <div className="topbar">
            <h1>Pulsa</h1>
          </div>
          <div className="content">
            <div className="saldo-bar">
              <span className="saldo-label">Saldo Agen</span>
              <span className="saldo-val">{formatRupiah(balance)}</span>
            </div>

            <div className="card">
              <div className="card-title">Pilih Operator</div>
              <div className="op-grid">
                {OPERATORS.map(op => (
                  <div
                    key={op.id}
                    className={`op-card ${selectedOperator === op.id ? 'selected' : ''}`}
                    onClick={() => setSelectedOperator(op.id)}
                  >
                    <div
                      className="op-dot"
                      style={{ background: op.color, color: op.textColor }}
                    >
                      {op.icon}
                    </div>
                    <span>{op.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-title">Detail Transaksi</div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nomor Tujuan</label>
                  <input
                    type="tel"
                    placeholder="08xx xxxx xxxx"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                  />
                </div>
                <div className="form-group">
                  <label>Nama Pelanggan</label>
                  <input
                    type="text"
                    placeholder="Otomatis terisi"
                    value={customerName}
                    readOnly
                  />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Nominal Pulsa</label>
                <div className="nom-grid">
                  {NOMINAL_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      className={`nom-btn ${selectedNominal === opt.value ? 'selected' : ''}`}
                      onClick={() => setSelectedNominal(opt.value)}
                    >
                      Rp {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Metode Pembayaran</div>
              <div className="payment-methods-grid">
                {PAYMENT_METHODS.map(method => (
                  <div
                    key={method.id}
                    className={`payment-method-card ${selectedPaymentMethod === method.id ? 'selected' : ''}`}
                    onClick={() => setSelectedPaymentMethod(method.id)}
                  >
                    <div className="payment-method-card-icon">{method.icon}</div>
                    <div className="payment-method-card-name">{method.name}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-title">Ringkasan</div>
              <div className="info-row">
                <span className="info-label">Operator</span>
                <span className="info-val">{selectedOpData?.name}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Nominal</span>
                <span className="info-val">{formatRupiah(selectedNominal)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Harga Beli</span>
                <span className="info-val">{formatRupiah(getPrice())}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Keuntungan</span>
                <span className="info-val green">{formatRupiah(getProfit())}</span>
              </div>
              <button
                className="btn-primary"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? 'Memproses...' : 'Kirim Pulsa'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      <div className={`payment-modal ${showPaymentModal ? 'show' : ''}`}>
        <div className="payment-modal-content">
          <div className="payment-modal-title">Selesaikan Pembayaran</div>
          
          <div className="payment-info">
            <div className="payment-info-row">
              <span>Operator</span>
              <span style={{ fontWeight: 600 }}>{selectedOpData?.name}</span>
            </div>
            <div className="payment-info-row">
              <span>Nominal</span>
              <span style={{ fontWeight: 600 }}>{formatRupiah(selectedNominal)}</span>
            </div>
            <div className="payment-info-row">
              <span>Total Bayar</span>
              <span style={{ fontWeight: 600, color: '#7c3aed' }}>{formatRupiah(paymentData?.amount || 0)}</span>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500, marginBottom: 10, display: 'block' }}>
              Pilih Metode Pembayaran
            </label>
            <div className="payment-method-selector">
              {PAYMENT_METHODS.map(method => (
                <button
                  key={method.id}
                  className={`payment-method-btn ${selectedPaymentMethod === method.id ? 'selected' : ''}`}
                  onClick={() => setSelectedPaymentMethod(method.id)}
                >
                  {method.icon}
                  <span>{method.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* QRIS Display */}
          {selectedPaymentMethod === 'qris' && (
            <div className="qris-code">
              {paymentData?.qris_url ? (
                <>
                  <img src={paymentData.qris_url} alt="QRIS Code" />
                  <p style={{ fontSize: '12px', color: '#6b7280' }}>
                    Scan dengan aplikasi pembayaran Anda
                  </p>
                </>
              ) : (
                <p style={{ fontSize: '12px', color: '#6b7280' }}>
                  Loading QRIS Code...
                </p>
              )}
            </div>
          )}

          {/* Virtual Account Display */}
          {selectedPaymentMethod === 'bank_transfer' && (
            <div className="virtual-account">
              <div className="virtual-account-label">Nomor Rekening Virtual</div>
              <div className="virtual-account-number">
                {paymentData?.virtual_account || '1234567890123456'}
              </div>
              <p style={{ fontSize: '11px', color: '#6b7280', marginTop: 8 }}>
                Transfer ke nomor di atas sesuai nominal
              </p>
            </div>
          )}

          {/* E-Wallet Instructions */}
          {selectedPaymentMethod === 'e_wallet' && (
            <div style={{ background: '#f3f4f6', padding: '15px', borderRadius: '10px', marginBottom: '20px' }}>
              <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px' }}>
                📲 Pembayaran via E-Wallet
              </p>
              <p style={{ fontSize: '12px', color: '#6b7280' }}>
                Anda akan diarahkan ke aplikasi pembayaran e-wallet Anda. Total pembayaran: <strong>{formatRupiah(paymentData?.amount || 0)}</strong>
              </p>
            </div>
          )}

          <div className="payment-timer">
            Pembayaran berlaku hingga {paymentData?.expired_at ? new Date(paymentData.expired_at).toLocaleTimeString('id-ID') : ''}
          </div>

          <div className="modal-buttons">
            <button
              className="btn-verify"
              onClick={verifyPayment}
              disabled={verifying}
            >
              {verifying ? 'Memverifikasi...' : '✓ Sudah Bayar'}
            </button>
            <button
              className="btn-cancel"
              onClick={closePaymentModal}
              disabled={verifying}
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
