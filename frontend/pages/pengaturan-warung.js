import { useEffect, useState } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import WarungLayout from '../components/WarungLayout';

export default function PengaturanWarung() {
  const [warung, setWarung] = useState(null);
  const [wallet, setWallet] = useState({ saldo_utama: 0 });
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalTransactions: 0,
    totalProducts: 0,
    activeCustomers: 0,
  });
  const [settings, setSettings] = useState({
    email_notif: true,
    notif_pesanan: true,
    notif_pembayaran: true,
    notif_produk: false,
    two_factor_enabled: false,
    profil_publik: true,
    tampilkan_lokasi: true,
    tampilkan_jam_operasional: true,
  });
  const [saved, setSaved] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  useEffect(() => {
    if (!token || role !== 'warung') {
      window.location.href = '/';
      return;
    }
    
    loadData();
  }, [token, role]);

  const loadData = async () => {
    try {
      const [warungData, walletData, settingsData, salesData, customersData] = await Promise.all([
        apiFetch('/api/warung/me', { token }).catch(() => null),
        apiFetch('/api/wallet', { token }).catch(() => ({ saldo_utama: 0 })),
        apiFetch('/api/warung/settings', { token }).catch(() => null),
        apiFetch('/api/sales/warung/mysummary', { token }).catch(() => ({ total_transaksi: 0, total_revenue: 0 })),
        apiFetch('/api/customers/stats', { token }).catch(() => ({ pelanggan_aktif: 0 })),
      ]);

      setWarung(warungData);
      setWallet(walletData);
      
      if (settingsData) {
        setSettings({
          email_notif: settingsData.email_notif ?? true,
          notif_pesanan: settingsData.notif_pesanan ?? true,
          notif_pembayaran: settingsData.notif_pembayaran ?? true,
          notif_produk: settingsData.notif_produk ?? false,
          two_factor_enabled: settingsData.two_factor_enabled ?? false,
          profil_publik: settingsData.profil_publik ?? true,
          tampilkan_lokasi: settingsData.tampilkan_lokasi ?? true,
          tampilkan_jam_operasional: settingsData.tampilkan_jam_operasional ?? true,
        });
      }

      setStats({
        totalRevenue: salesData.total_revenue || 0,
        totalTransactions: salesData.total_transaksi || 0,
        totalProducts: 0,
        activeCustomers: customersData.pelanggan_aktif || 0,
      });
    } catch (err) {
      console.log('Error loading data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setSaved('');
  };

  const handleSave = async () => {
    setSaved('Menyimpan...');
    try {
      await apiFetch('/api/warung/settings', {
        method: 'PUT',
        token,
        body: settings,
      });
      setSaved('✅ Pengaturan berhasil disimpan');
      setTimeout(() => setSaved(''), 3000);
    } catch (err) {
      setSaved('❌ ' + err.message);
    }
  };

  if (loading) {
    return (
      <WarungLayout title="Pengaturan Warung">
        <div className="container">
          <div className="card card-padding">
            <h2>Memuat pengaturan...</h2>
          </div>
        </div>
      </WarungLayout>
    );
  }

  return (
    <WarungLayout title="Pengaturan Warung">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'20px'}}>
        <div className="content-title">⚙️ Pengaturan Warung</div>
        <div className="breadcrumb">Dashboard <span>›</span> <span className="active">Pengaturan</span></div>
      </div>

      <div className="card card-padding" style={{maxWidth: '800px'}}>
        {saved && (
          <div style={{
            padding: '12px',
            background: saved.includes('✅') ? '#d1fae5' : '#fee2e2',
            color: saved.includes('✅') ? '#065f46' : '#991b1b',
            borderRadius: '6px',
            marginBottom: '20px',
            fontSize: '13px',
            fontWeight: '500'
          }}>
            {saved}
          </div>
        )}

        {/* NOTIFIKASI */}
        <div style={{marginBottom: '30px'}}>
          <h3 style={{fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px'}}>
            🔔 Notifikasi
          </h3>
          
          <div style={{display: 'grid', gap: '12px'}}>
            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.email_notif}
                onChange={(e) => handleChange('email_notif', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
              />
              <div>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>📧 Notifikasi Email</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Terima notifikasi penting via email</div>
              </div>
            </label>

            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.notif_pesanan}
                onChange={(e) => handleChange('notif_pesanan', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
                disabled={!settings.email_notif}
              />
              <div style={{opacity: settings.email_notif ? 1 : 0.5}}>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>📦 Notifikasi Pesanan Baru</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Dapatkan alert saat ada pesanan baru</div>
              </div>
            </label>

            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.notif_pembayaran}
                onChange={(e) => handleChange('notif_pembayaran', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
                disabled={!settings.email_notif}
              />
              <div style={{opacity: settings.email_notif ? 1 : 0.5}}>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>💳 Notifikasi Pembayaran</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Notifikasi konfirmasi pembayaran</div>
              </div>
            </label>

            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.notif_produk}
                onChange={(e) => handleChange('notif_produk', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
                disabled={!settings.email_notif}
              />
              <div style={{opacity: settings.email_notif ? 1 : 0.5}}>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>📦 Update Produk</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Notifikasi update produk dan stok</div>
              </div>
            </label>
          </div>
        </div>

        <hr style={{margin: '20px 0', border: 'none', borderTop: '1px solid #e5e7eb'}} />

        {/* KEAMANAN */}
        <div style={{marginBottom: '30px'}}>
          <h3 style={{fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px'}}>
            🔒 Keamanan Akun
          </h3>
          
          <div style={{display: 'grid', gap: '12px'}}>
            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.two_factor_enabled}
                onChange={(e) => handleChange('two_factor_enabled', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
              />
              <div>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>🔐 Two-Factor Authentication</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Tingkatkan keamanan dengan 2FA</div>
              </div>
            </label>

            <div style={{padding: '12px', background: '#fef3c7', borderRadius: '6px', fontSize: '12px', color: '#92400e', border: '1px solid #fcd34d'}}>
              ⚠️ Untuk keamanan maksimal, gunakan password yang kuat dan ubah secara berkala.
            </div>
          </div>
        </div>

        <hr style={{margin: '20px 0', border: 'none', borderTop: '1px solid #e5e7eb'}} />

        {/* PRIVASI */}
        <div style={{marginBottom: '30px'}}>
          <h3 style={{fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px'}}>
            👁️ Pengaturan Privasi
          </h3>
          
          <div style={{display: 'grid', gap: '12px'}}>
            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.profil_publik}
                onChange={(e) => handleChange('profil_publik', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
              />
              <div>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>🌐 Profil Publik</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Izinkan orang melihat profil warung Anda</div>
              </div>
            </label>

            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.tampilkan_lokasi}
                onChange={(e) => handleChange('tampilkan_lokasi', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
              />
              <div>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>📍 Tampilkan Lokasi</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Tampilkan lokasi warung di peta</div>
              </div>
            </label>

            <label style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: '#f9fafb', borderRadius: '6px', cursor: 'pointer', transition: 'all .15s'}}
              onMouseEnter={(e) => e.target.style.background = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.background = '#f9fafb'}>
              <input
                type="checkbox"
                checked={settings.tampilkan_jam_operasional}
                onChange={(e) => handleChange('tampilkan_jam_operasional', e.target.checked)}
                style={{width: '18px', height: '18px', cursor: 'pointer'}}
              />
              <div>
                <div style={{fontSize: '13px', fontWeight: '500', color: '#1f2937'}}>⏰ Jam Operasional</div>
                <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>Tampilkan jam buka-tutup warung</div>
              </div>
            </label>

            <div style={{padding: '12px', background: '#dbeafe', borderRadius: '6px', fontSize: '12px', color: '#1e40af', border: '1px solid #93c5fd'}}>
              ℹ️ Pengaturan privasi mempengaruhi informasi yang ditampilkan di profil publik warung Anda.
            </div>
          </div>
        </div>

        {/* Tombol Simpan */}
        <div style={{display: 'flex', gap: '10px', paddingTop: '20px', borderTop: '1px solid #e5e7eb'}}>
          <button
            onClick={handleSave}
            style={{
              padding: '10px 24px',
              background: '#3b82f6',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '500',
              transition: 'all .15s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#2563eb'}
            onMouseLeave={(e) => e.target.style.background = '#3b82f6'}
          >
            💾 Simpan Pengaturan
          </button>

          <button
            onClick={() => window.location.href = '/dashboard-warung'}
            style={{
              padding: '10px 24px',
              background: '#f3f4f6',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '500',
              transition: 'all .15s'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#e5e7eb';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = '#f3f4f6';
            }}
          >
            ← Kembali
          </button>
        </div>
      </div>
    </WarungLayout>
  );
}
