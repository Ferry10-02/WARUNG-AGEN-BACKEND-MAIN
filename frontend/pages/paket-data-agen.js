import { useState, useEffect } from 'react';
import Head from 'next/head';
import { getAuth, apiFetch } from '../lib/api';

const OPERATORS = [
  { id: 'telkomsel', name: 'Telkomsel', color: '#fef3c7', icon: 'TLS', textColor: '#92400e' },
  { id: 'indosat', name: 'Indosat', color: '#dbeafe', icon: 'IND', textColor: '#1e40af' },
  { id: 'xl', name: 'XL Axiata', color: '#dcfce7', icon: 'XL', textColor: '#166534' },
  { id: 'tri', name: 'Tri', color: '#fce7f3', icon: 'TRI', textColor: '#9d174d' },
  { id: 'smartfren', name: 'Smartfren', color: '#ede9fe', icon: 'SMR', textColor: '#6d28d9' }
];

const TABS = [
  { id: 'reguler', label: 'Reguler' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'netflix', label: 'Netflix' },
  { id: 'combo', label: 'Combo' }
];

const PACKAGES = {
  reguler: [
    { id: 1, kuota: '1 GB', masa: '3 hari', harga: 12000, beli: 11500, badge: 'net', label: 'All Network' },
    { id: 2, kuota: '5 GB', masa: '7 hari', harga: 35000, beli: 33500, badge: 'all', label: 'All Network', popular: true },
    { id: 3, kuota: '10 GB', masa: '14 hari', harga: 60000, beli: 58000, badge: 'net', label: 'All Network' },
    { id: 4, kuota: '20 GB', masa: '30 hari', harga: 100000, beli: 97000, badge: 'yt', label: '4G LTE' },
    { id: 5, kuota: '50 GB', masa: '30 hari', harga: 180000, beli: 175000, badge: 'yt', label: '4G LTE' },
    { id: 6, kuota: '100 GB', masa: '30 hari', harga: 300000, beli: 293000, badge: 'all', label: 'All Network' }
  ],
  youtube: [
    { id: 7, kuota: 'Unlimited YT', masa: '3 hari', harga: 18000, beli: 17000, badge: 'yt', label: 'YouTube Only' },
    { id: 8, kuota: 'Unlimited YT', masa: '7 hari', harga: 40000, beli: 38000, badge: 'yt', label: 'YouTube Only', popular: true },
    { id: 9, kuota: 'Unlimited YT', masa: '30 hari', harga: 120000, beli: 115000, badge: 'yt', label: 'YouTube Only' }
  ],
  netflix: [
    { id: 10, kuota: '5 GB', masa: '7 hari', harga: 45000, beli: 42500, badge: 'yt', label: 'Netflix Access' },
    { id: 11, kuota: '10 GB', masa: '14 hari', harga: 80000, beli: 77000, badge: 'yt', label: 'Netflix Access', popular: true },
    { id: 12, kuota: '20 GB', masa: '30 hari', harga: 150000, beli: 145000, badge: 'yt', label: 'Netflix Access' }
  ],
  combo: [
    { id: 13, kuota: '5 GB + YT', masa: '7 hari', harga: 50000, beli: 47500, badge: 'all', label: 'Combo', popular: true },
    { id: 14, kuota: '10 GB + YT', masa: '14 hari', harga: 90000, beli: 86000, badge: 'all', label: 'Combo' },
    { id: 15, kuota: '20 GB + YT', masa: '30 hari', harga: 170000, beli: 162000, badge: 'all', label: 'Combo' }
  ]
};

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
  display: flex;
  align-items: center;
  gap: 8px;
}
.grid-icon {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.grid-icon div {
  background: #a78bfa;
  border-radius: 1px;
}
.sidebar-brand span {
  color: #fff;
  font-size: 13px;
  font-weight: 500;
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
  text-decoration: none;
  display: block;
  transition: all 0.15s;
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
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  margin-bottom: 0;
}
.op-card {
  border: 1.5px solid #e5e7eb;
  border-radius: 10px;
  padding: 10px 6px;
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
  width: 32px;
  height: 32px;
  border-radius: 50%;
  margin: 0 auto 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 600;
}
.op-card span {
  font-size: 10px;
  color: #6b7280;
  display: block;
}
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 0;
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
.tab-row {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.tab-btn {
  padding: 6px 14px;
  border-radius: 20px;
  border: 0.5px solid #d1d5db;
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
  background: #fff;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.tab-btn:hover {
  border-color: #a78bfa;
  background: rgba(167,139,250,0.05);
}
.tab-btn.selected {
  background: #7c3aed;
  color: #fff;
  border-color: #7c3aed;
}
.paket-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.paket-card {
  border: 1.5px solid #e5e7eb;
  border-radius: 10px;
  padding: 13px 12px;
  cursor: pointer;
  background: #fff;
  transition: all 0.15s;
  position: relative;
}
.paket-card:hover {
  border-color: #a78bfa;
}
.paket-card.selected {
  border-color: #7c3aed;
  background: rgba(124,58,237,0.05);
}
.paket-card.popular::before {
  content: "Terlaris";
  position: absolute;
  top: -1px;
  right: 10px;
  background: #7c3aed;
  color: #fff;
  font-size: 9px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 0 0 6px 6px;
}
.paket-kuota {
  font-size: 18px;
  font-weight: 500;
  color: #111827;
  margin-bottom: 2px;
}
.paket-masa {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 8px;
}
.paket-harga {
  font-size: 14px;
  font-weight: 500;
  color: #7c3aed;
}
.paket-untung {
  font-size: 10px;
  color: #059669;
  margin-top: 2px;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 4px;
  margin-top: 4px;
  font-weight: 500;
}
.badge.net {
  background: #dcfce7;
  color: #166534;
}
.badge.yt {
  background: #fef9c3;
  color: #854d0e;
}
.badge.all {
  background: #ede9fe;
  color: #6d28d9;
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
  margin-top: 0;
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
.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.two-col .card {
  margin-bottom: 0;
}
@media (max-width: 768px) {
  .op-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  .paket-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .two-col {
    grid-template-columns: 1fr;
  }
}`;

export default function PaketDataAgen() {
  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  const [selectedOperator, setSelectedOperator] = useState('telkomsel');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [selectedTab, setSelectedTab] = useState('reguler');
  const [selectedPackage, setSelectedPackage] = useState(2);
  const [balance, setBalance] = useState(2450000);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token || role !== 'agen') {
      window.location.href = '/';
    }
    loadBalance();
  }, [token, role]);

  const loadBalance = async () => {
    try {
      setBalance(2450000);
    } catch (err) {
      console.error('Error loading balance:', err);
    }
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    setPhoneNumber(value);
    if (value.length > 9) {
      setCustomerName('Pelanggan Aktif');
    } else {
      setCustomerName('');
    }
  };

  const handlePackageSelect = (paketId) => {
    setSelectedPackage(paketId);
  };

  const formatRupiah = (value) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  const selectedOpData = OPERATORS.find(op => op.id === selectedOperator);
  const packagesInTab = PACKAGES[selectedTab] || [];
  const selectedPaket = packagesInTab.find(p => p.id === selectedPackage);
  const profit = selectedPaket ? selectedPaket.harga - selectedPaket.beli : 0;

  const handleSubmit = async () => {
    if (!phoneNumber || !selectedPaket) {
      alert('Mohon lengkapi semua data');
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        operator: selectedOperator,
        phone_number: phoneNumber,
        customer_name: customerName,
        paket_type: selectedTab,
        kuota: selectedPaket.kuota,
        masa: selectedPaket.masa,
        harga: selectedPaket.harga,
        beli: selectedPaket.beli,
        profit: profit,
        amount: selectedPaket.beli,
        reference: `PAKETDATA-${Date.now()}-${phoneNumber}`
      };

      const response = await apiFetch('/api/payments/create-order', {
        method: 'POST',
        body: orderData,
        token
      });

      if (response.success || response.payment_id) {
        alert('Order paket data berhasil dibuat! Silakan lanjutkan ke pembayaran.');
      } else {
        alert('Gagal membuat order');
      }
    } catch (error) {
      alert(error.message || 'Gagal membuat order');
    } finally {
      setLoading(false);
    }
  };

  const getBadgeClass = (badge) => {
    const badgeMap = { net: 'badge net', yt: 'badge yt', all: 'badge all' };
    return badgeMap[badge] || 'badge';
  };

  return (
    <>
      <Head>
        <title>Paket Data - AGEN STORE</title>
      </Head>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />

      <div className="app">
        <div className="sidebar">
          <div className="sidebar-brand">
            <div className="grid-icon">
              <div></div>
              <div></div>
              <div></div>
              <div></div>
            </div>
            <span>AGEN STORE</span>
          </div>
          <nav className="nav">
            <a href="/dashboard-agen" className="nav-item">Dashboard</a>
            <a href="/topup-agen" className="nav-item">Top Up</a>
            <a href="/withdraw-agen" className="nav-item">Tarik Tunai</a>
            <a href="/transfer-agen" className="nav-item">Transfer Bank</a>
            <a href="/pulsa-agen" className="nav-item">Pulsa</a>
            <a href="/paket-data-agen" className="nav-item active">Paket Data</a>
            <a href="/stor-agen" className="nav-item">Stor Tunai</a>
            <div className="nav-divider"></div>
            <a href="/laporan-agen" className="nav-item">Laporan</a>
          </nav>
        </div>

        <div className="main">
          <div className="topbar">
            <h1>Paket Data</h1>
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
              <div className="card-title">Nomor Tujuan</div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nomor HP</label>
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
            </div>

            <div className="card">
              <div className="card-title">Pilih Paket</div>
              <div className="tab-row">
                {TABS.map(tab => (
                  <button
                    key={tab.id}
                    className={`tab-btn ${selectedTab === tab.id ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedTab(tab.id);
                      const firstPackage = PACKAGES[tab.id]?.[0];
                      if (firstPackage) setSelectedPackage(firstPackage.id);
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="paket-grid">
                {packagesInTab.map(paket => (
                  <div
                    key={paket.id}
                    className={`paket-card ${paket.popular ? 'popular' : ''} ${selectedPackage === paket.id ? 'selected' : ''}`}
                    onClick={() => handlePackageSelect(paket.id)}
                  >
                    <div className="paket-kuota">{paket.kuota}</div>
                    <div className="paket-masa">Berlaku {paket.masa}</div>
                    <div className="paket-harga">{formatRupiah(paket.harga)}</div>
                    <div className="paket-untung">Untung {formatRupiah(paket.harga - paket.beli)}</div>
                    <div>
                      <span className={getBadgeClass(paket.badge)}>{paket.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="two-col">
              <div className="card">
                <div className="card-title">Ringkasan</div>
                <div className="info-row">
                  <span className="info-label">Operator</span>
                  <span className="info-val">{selectedOpData?.name}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Paket</span>
                  <span className="info-val">
                    {selectedPaket?.kuota} / {selectedPaket?.masa}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-label">Harga Jual</span>
                  <span className="info-val">{formatRupiah(selectedPaket?.harga || 0)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Harga Beli</span>
                  <span className="info-val">{formatRupiah(selectedPaket?.beli || 0)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Keuntungan</span>
                  <span className="info-val green">{formatRupiah(profit)}</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                <button
                  className="btn-primary"
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  {loading ? 'Memproses...' : 'Beli Paket Data'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
