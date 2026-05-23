import { useState, useEffect } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import Head from 'next/head';

export default function TopUpAgen() {
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  useEffect(() => {
    if (!token || role !== 'agen') {
      window.location.href = '/';
    }
  }, [token, role]);

  const services = [
    { id: 'qris', name: 'QRIS', icon: '⚡', color: '#FF6B35', logo: null },
    { id: 'transfer', name: 'Transfer', icon: '🏦', color: '#004B87', logo: null },
    { id: 'ovo', name: 'OVO', icon: '💜', color: '#8B3B8B', logo: '/images/payment-methods/ovo.png' },
    { id: 'gopay', name: 'GoPay', icon: '🟢', color: '#4AB566', logo: '/images/payment-methods/gopay.png' },
    { id: 'dana', name: 'DANA', icon: '💰', color: '#3B82F6', logo: null },
    { id: 'linkaja', name: 'LinkAja', icon: '📱', color: '#E31837', logo: null }
  ];

  const favorites = ['qris', 'gopay'];

  const handleSelectService = (serviceId) => {
    setSelectedMethod(serviceId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMethod) return;
    
    setLoading(true);
    setMessage('');
    
    try {
      const result = await apiFetch('/api/wallet/topup', {
        method: 'POST',
        token,
        body: { amount: Number(amount), payment_method: selectedMethod }
      });
      setSuccess(true);
      setMessage('Top Up berhasil! ID: ' + result.reference);
      setAmount('');
      setTimeout(() => window.location.href = '/dashboard-agen', 2000);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Top Up - AGEN STORE</title>
      </Head>
      <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f7fa' }}>
        <div style={{ width: 200, background: '#1a2035', color: '#fff', padding: '20px', position: 'fixed', height: '100vh', left: 0, overflowY: 'auto' }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>📱 AGEN STORE</div>
          <nav>
            <a href="/dashboard-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8, fontSize: 13 }}>Dashboard</a>
            <a href="/topup-agen" style={{ display: 'block', padding: '10px 0', color: '#4f7cff', textDecoration: 'none', marginBottom: 8, fontWeight: 500, fontSize: 13 }}>Top Up</a>
            <a href="/withdraw-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8, fontSize: 13 }}>Tarik Tunai</a>
            <a href="/transfer-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8, fontSize: 13 }}>Transfer Bank</a>
            <a href="/pulsa-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8, fontSize: 13 }}>Pulsa</a>
            <a href="/paket-data-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8, fontSize: 13 }}>Paket Data</a>
            <a href="/stor-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8, fontSize: 13 }}>Stor Tunai</a>
            <hr style={{ borderColor: 'rgba(255,255,255,.1)', margin: '20px 0' }} />
            <a href="/laporan-agen" style={{ display: 'block', padding: '10px 0', color: '#aaa', textDecoration: 'none', marginBottom: 8, fontSize: 13 }}>Laporan</a>
          </nav>
        </div>

        <div style={{ marginLeft: 200, flex: 1, padding: 30 }}>
          <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 30, color: '#1f2937' }}>Top Up Saldo</h1>
          
          {!selectedMethod ? (
            <>
              {/* SEMUA LAYANAN */}
              <div style={{ marginBottom: 40 }}>
                <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: '#1f2937' }}>Semua Layanan</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 15 }}>
                  {services.map((service) => (
                    <div
                      key={service.id}
                      onClick={() => handleSelectService(service.id)}
                      style={{
                        background: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: 12,
                        padding: 20,
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all .2s',
                        boxShadow: '0 1px 2px rgba(0,0,0,.05)',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,.1)';
                        e.currentTarget.style.transform = 'translateY(-4px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,.05)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }}
                    >
                      <div style={{ fontSize: 40, marginBottom: 10, minHeight: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {service.logo ? (
                          <img src={service.logo} alt={service.name} style={{ maxWidth: '80%', maxHeight: '60px', objectFit: 'contain' }} />
                        ) : (
                          service.icon
                        )}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#1f2937' }}>{service.name}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* MY FAVORITE */}
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: '#1f2937' }}>My Favorite</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 15 }}>
                  {services.filter(s => favorites.includes(s.id)).map((service) => (
                    <div
                      key={service.id}
                      onClick={() => handleSelectService(service.id)}
                      style={{
                        background: '#fff',
                        border: '2px solid ' + service.color,
                        borderRadius: 12,
                        padding: 20,
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all .2s',
                        boxShadow: '0 2px 8px rgba(0,0,0,.08)',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,.15)';
                        e.currentTarget.style.transform = 'translateY(-4px)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,.08)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }}
                    >
                      <div style={{ fontSize: 40, marginBottom: 10, minHeight: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {service.logo ? (
                          <img src={service.logo} alt={service.name} style={{ maxWidth: '80%', maxHeight: '60px', objectFit: 'contain' }} />
                        ) : (
                          service.icon
                        )}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: service.color }}>⭐ {service.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div style={{ maxWidth: 400 }}>
              <button 
                onClick={() => setSelectedMethod(null)}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: '#4f7cff', 
                  cursor: 'pointer', 
                  fontSize: 14, 
                  marginBottom: 20,
                  padding: 0,
                  fontWeight: 500
                }}
              >
                ← Kembali
              </button>
              
              <div style={{ background: '#fff', padding: 30, borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,.1)' }}>
                <div style={{ textAlign: 'center', marginBottom: 30 }}>
                  <div style={{ fontSize: 60, marginBottom: 10, minHeight: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {services.find(s => s.id === selectedMethod)?.logo ? (
                      <img src={services.find(s => s.id === selectedMethod)?.logo} alt={services.find(s => s.id === selectedMethod)?.name} style={{ maxWidth: '100%', maxHeight: '80px', objectFit: 'contain' }} />
                    ) : (
                      services.find(s => s.id === selectedMethod)?.icon
                    )}
                  </div>
                  <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1f2937' }}>
                    Top Up via {services.find(s => s.id === selectedMethod)?.name}
                  </h2>
                </div>

                <form onSubmit={handleSubmit}>
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ display: 'block', marginBottom: 10, fontWeight: 500, color: '#1f2937', fontSize: 14 }}>
                      Masukkan Nominal
                    </label>
                    <input 
                      type="number" 
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Rp 100.000"
                      required
                      autoFocus
                      style={{ 
                        width: '100%', 
                        padding: '12px 14px', 
                        border: '1px solid #e5e7eb', 
                        borderRadius: 8, 
                        fontSize: 16,
                        outline: 'none'
                      }}
                    />
                  </div>

                  {message && (
                    <div style={{ 
                      color: success ? '#10b981' : '#ef4444', 
                      marginBottom: 15, 
                      padding: 12, 
                      background: success ? '#d1fae5' : '#fee2e2', 
                      borderRadius: 8,
                      fontSize: 13
                    }}>
                      {message}
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={loading || !amount}
                    style={{ 
                      width: '100%', 
                      padding: '14px 20px', 
                      background: '#4f7cff', 
                      color: '#fff', 
                      border: 'none', 
                      borderRadius: 8, 
                      cursor: 'pointer', 
                      fontWeight: 600,
                      fontSize: 15,
                      opacity: loading || !amount ? 0.6 : 1,
                      transition: 'opacity .2s'
                    }}
                  >
                    {loading ? '⏳ Memproses...' : 'Lanjutkan'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
