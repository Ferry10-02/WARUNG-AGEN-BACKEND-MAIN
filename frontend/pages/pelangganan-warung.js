import { useEffect, useState, useMemo } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import WarungLayout from '../components/WarungLayout';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(value || 0));
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const getInitials = (name) => {
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'P';
};

const getAvatarColor = (index) => {
  const colors = [
    { bg: '#a78bfa', text: '#fff' },  // purple
    { bg: '#4ade80', text: '#fff' },  // green
    { bg: '#fb923c', text: '#fff' },  // orange
    { bg: '#60a5fa', text: '#fff' },  // blue
    { bg: '#f472b6', text: '#fff' },  // pink
    { bg: '#fbbf24', text: '#fff' },  // amber
    { bg: '#22d3ee', text: '#fff' },  // cyan
    { bg: '#f87171', text: '#fff' },  // red
  ];
  return colors[index % colors.length];
};

export default function PelanggananWarung() {
  const [pelangganan, setPelangganan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [filterKategori, setFilterKategori] = useState('semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [stats, setStats] = useState({});

  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;
  const itemsPerPage = 10;

  useEffect(() => {
    if (!token || role !== 'warung') {
      window.location.href = '/';
      return;
    }

    const load = async () => {
      try {
        // Fetch pelangganan data from API
        const response = await apiFetch('/api/pelangganan', {
          method: 'GET',
          token: token,
        });
        
        const pelanggananList = response.data.map(p => ({
          id: p.id,
          kode: p.kode_pelangganan || '-',
          nama: p.nama,
          telepon: p.telepon || '-',
          email: p.email || '-',
          alamat: p.alamat || '-',
          kategori: p.kategori || 'baru',
          total_transaksi: p.total_transaksi || 0,
          total_belanja: p.total_belanja || 0,
          status: p.status || 'aktif',
          created_at: p.created_at,
        }));
        
        setPelangganan(pelanggananList);

        // Fetch stats
        const statsResponse = await apiFetch('/api/pelangganan/stats', {
          method: 'GET',
          token: token,
        });
        setStats(statsResponse.data);
      } catch (err) {
        if (err.status === 401) {
          logout();
          return;
        }
        setError(err.message || 'Gagal memuat data pelangganan');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token, role]);

  // Filter and search
  const filteredPelangganan = useMemo(() => {
    let result = pelangganan;

    // Filter by status
    if (filterStatus !== 'semua') {
      result = result.filter(p => p.status === filterStatus);
    }

    // Filter by kategori
    if (filterKategori !== 'semua') {
      result = result.filter(p => p.kategori === filterKategori);
    }

    // Search by nama or kode
    if (searchTerm) {
      result = result.filter(p =>
        p.nama?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.kode?.includes(searchTerm) ||
        p.telepon?.includes(searchTerm)
      );
    }

    return result;
  }, [pelangganan, filterStatus, filterKategori, searchTerm]);

  // Pagination
  const totalPages = Math.ceil(filteredPelangganan.length / itemsPerPage);
  const paginatedPelangganan = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredPelangganan.slice(start, start + itemsPerPage);
  }, [filteredPelangganan, currentPage]);

  const getStatusBadge = (status) => {
    if (status === 'aktif') return { bg: '#d1fae5', color: '#065f46', label: '✓ Aktif' };
    return { bg: '#fee2e2', color: '#991b1b', label: '✗ Tidak Aktif' };
  };

  const getKategoriBadge = (kategori) => {
    const badges = {
      baru: { bg: '#dbeafe', color: '#0284c7', label: '🆕 Baru' },
      aktif: { bg: '#dcfce7', color: '#065f46', label: '✓ Aktif' },
      loyal: { bg: '#fef3c7', color: '#92400e', label: '👑 Loyal' },
    };
    return badges[kategori] || { bg: '#f3f4f6', color: '#6b7280', label: kategori };
  };

  if (loading) {
    return (
      <WarungLayout title="Pelangganan Warung">
        <div style={{ padding: '40px 20px', textAlign: 'center', color: '#6b7280' }}>
          ⏳ Memuat pelangganan...
        </div>
      </WarungLayout>
    );
  }

  if (error) {
    return (
      <WarungLayout title="Pelangganan Warung">
        <div style={{ padding: '40px 20px', color: '#dc2626' }}>
          ❌ Error: {error}
        </div>
      </WarungLayout>
    );
  }

  return (
    <WarungLayout title="Pelangganan Warung">
      <style>{`
        .page-container { padding: 24px; background: #f5f7fa; min-height: 100vh; }
        .page-header { margin-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #1f2937; }
        .page-subtitle { font-size: 14px; color: #6b7280; margin-top: 4px; }
        
        .header-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .add-btn { background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%); color: #fff; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 700; font-size: 13px; }
        
        .stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin-bottom: 24px; }
        .stat-card { background: #fff; border-radius: 12px; padding: 20px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        .stat-header { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 8px; }
        .stat-icon { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
        .stat-label { font-size: 12px; color: #9ca3af; margin-bottom: 4px; font-weight: 600; }
        .stat-value { font-size: 24px; font-weight: 700; color: #1f2937; }
        .stat-detail { font-size: 12px; color: #9ca3af; margin-top: 4px; }
        
        .filter-bar { background: #fff; padding: 16px 20px; border-radius: 12px; display: flex; gap: 12px; align-items: center; margin-bottom: 20px; flex-wrap: wrap; border: 1px solid #e5e7eb; }
        .search-input { flex: 1; min-width: 200px; padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 13px; }
        .select-input { padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 13px; background: #fff; cursor: pointer; }
        .filter-btn { background: #fff; border: 1px solid #e5e7eb; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px; color: #6b7280; }
        
        .table-card { background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; }
        .table { width: 100%; border-collapse: collapse; }
        .table th { padding: 14px 16px; text-align: left; font-size: 11px; font-weight: 700; color: #9ca3af; background: #f9fafb; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e5e7eb; }
        .table td { padding: 14px 16px; font-size: 13px; border-bottom: 1px solid #f3f4f6; }
        .table tbody tr:hover { background: #f9fafb; }
        
        .pelangganan-cell { display: flex; align-items: center; gap: 12px; }
        .avatar { width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 14px; flex-shrink: 0; }
        .pelangganan-info { display: flex; flex-direction: column; gap: 2px; }
        .pelangganan-name { font-weight: 600; color: #1f2937; }
        .pelangganan-kode { font-size: 12px; color: #9ca3af; }
        
        .contact-cell { display: flex; align-items: center; gap: 8px; }
        .whatsapp-link { width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #25d366; text-decoration: none; font-size: 16px; }
        .phone { color: #6b7280; }
        
        .amount { font-weight: 700; color: #0284c7; }
        .status-badge { display: inline-block; padding: 6px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; }
        .kategori-badge { display: inline-block; padding: 6px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; }
        
        .action-btn { background: none; border: none; cursor: pointer; color: #9ca3af; padding: 4px 8px; }
        .action-btn:hover { color: #7c3aed; }
        
        .pagination { display: flex; justify-content: flex-end; align-items: center; gap: 8px; padding: 16px; color: #6b7280; font-size: 13px; }
        .pagination-btn { width: 36px; height: 36px; border-radius: 8px; border: 1px solid #e5e7eb; background: #fff; cursor: pointer; font-weight: 600; }
        .pagination-btn.active { background: #7c3aed; color: #fff; border-color: #7c3aed; }
        .pagination-btn:hover:not(:disabled) { border-color: #7c3aed; color: #7c3aed; }
        .pagination-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        
        @media (max-width: 1200px) {
          .stats-grid { grid-template-columns: repeat(3, 1fr); }
        }
        @media (max-width: 1024px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 768px) {
          .stats-grid { grid-template-columns: 1fr; }
          .filter-bar { flex-direction: column; align-items: flex-start; }
          .search-input { width: 100%; }
        }
      `}</style>

      <div className="page-container">
        {/* Header */}
        <div className="page-header">
          <div className="page-title">Pelangganan</div>
          <div className="page-subtitle">Kelola semua pelangganan warung Anda</div>
        </div>

        {/* Header Bar */}
        <div className="header-bar">
          <div></div>
          <button className="add-btn" onClick={() => setShowAddModal(true)}>+ Tambah Pelangganan</button>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Total Pelangganan</div>
                <div className="stat-value">{stats.total_pelangganan || 0}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #e9d5ff 0%, #d8b4fe 100%)' }}>👥</div>
            </div>
            <div className="stat-detail">Semua pelangganan</div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Pelangganan Aktif</div>
                <div className="stat-value">{stats.pelangganan_aktif || 0}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' }}>✓</div>
            </div>
            <div className="stat-detail">Langganan aktif</div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Tidak Aktif</div>
                <div className="stat-value">{stats.pelangganan_tidak_aktif || 0}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)' }}>✕</div>
            </div>
            <div className="stat-detail">Langganan nonaktif</div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Total Belanja</div>
                <div className="stat-value" style={{ fontSize: '18px' }}>{formatCurrency(stats.total_nilai_pelangganan)}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)' }}>💰</div>
            </div>
            <div className="stat-detail">Nilai transaksi</div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Rata-Rata Belanja</div>
                <div className="stat-value" style={{ fontSize: '18px' }}>{formatCurrency(stats.rata_rata_belanja)}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde047 100%)' }}>📊</div>
            </div>
            <div className="stat-detail">Per pelangganan</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="filter-bar">
          <input
            type="text"
            placeholder="Cari nama, kode, atau nomor HP..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="search-input"
          />
          <select
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
            className="select-input"
          >
            <option value="semua">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="tidak_aktif">Tidak Aktif</option>
          </select>
          <select
            value={filterKategori}
            onChange={(e) => { setFilterKategori(e.target.value); setCurrentPage(1); }}
            className="select-input"
          >
            <option value="semua">Semua Kategori</option>
            <option value="baru">Baru</option>
            <option value="aktif">Aktif</option>
            <option value="loyal">Loyal</option>
          </select>
          <button className="filter-btn">⚙️ Filter</button>
        </div>

        {/* Table */}
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>Pelangganan</th>
                <th>Kontak</th>
                <th>Kategori</th>
                <th>Total Transaksi</th>
                <th>Total Belanja</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paginatedPelangganan.length > 0 ? (
                paginatedPelangganan.map((item, i) => {
                  const statusBadge = getStatusBadge(item.status);
                  const kategoriBadge = getKategoriBadge(item.kategori);
                  const avatarColor = getAvatarColor(i);
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="pelangganan-cell">
                          <div className="avatar" style={{ background: avatarColor.bg, color: avatarColor.text }}>
                            {getInitials(item.nama)}
                          </div>
                          <div className="pelangganan-info">
                            <div className="pelangganan-name">{item.nama}</div>
                            <div className="pelangganan-kode">Kode: {item.kode}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="contact-cell">
                          {item.telepon !== '-' && (
                            <a href={`https://wa.me/${item.telepon.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="whatsapp-link" title="Chat WhatsApp">
                              💬
                            </a>
                          )}
                          <span className="phone">{item.telepon}</span>
                        </div>
                      </td>
                      <td>
                        <span className="kategori-badge" style={{ background: kategoriBadge.bg, color: kategoriBadge.color }}>
                          {kategoriBadge.label}
                        </span>
                      </td>
                      <td>{item.total_transaksi}</td>
                      <td className="amount">{formatCurrency(item.total_belanja)}</td>
                      <td>
                        <span className="status-badge" style={{ background: statusBadge.bg, color: statusBadge.color }}>
                          {statusBadge.label}
                        </span>
                      </td>
                      <td>
                        <button className="action-btn" title="View">👁️</button>
                        <button className="action-btn" title="More">⋮</button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
                    📋 Tidak ada pelangganan
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {paginatedPelangganan.length > 0 && (
            <div className="pagination">
              <span>Menampilkan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredPelangganan.length)} dari {filteredPelangganan.length} pelangganan</span>
              <button
                className="pagination-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
              >
                ◄
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = currentPage > 3 ? currentPage - 2 + i : i + 1;
                if (pageNum > totalPages) return null;
                return (
                  <button
                    key={pageNum}
                    className={`pagination-btn ${currentPage === pageNum ? 'active' : ''}`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              {totalPages > 5 && currentPage < totalPages - 2 && <span>...</span>}
              {totalPages > 5 && currentPage < totalPages - 1 && (
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(totalPages)}
                >
                  {totalPages}
                </button>
              )}
              <button
                className="pagination-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                ►
              </button>
            </div>
          )}
        </div>
      </div>
    </WarungLayout>
  );
}
