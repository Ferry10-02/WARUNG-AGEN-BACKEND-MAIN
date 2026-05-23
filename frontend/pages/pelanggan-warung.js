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
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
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

export default function PelangganWarung() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [filterCategory, setFilterCategory] = useState('semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);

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
        // Fetch real customer data from API
        const response = await apiFetch('/api/customers', {
          method: 'GET',
          token: token,
        });
        
        const customers = response.data.map(c => ({
          id: c.id,
          name: c.nama_pelanggan,
          phone: c.no_telp || '-',
          total_transactions: c.total_transaksi || 0,
          total_spent: c.total_belanja || 0,
          last_transaction: c.transaksi_terakhir,
          status: c.status,
          join_date: c.tanggal_bergabung,
        }));
        
        setCustomers(customers);
      } catch (err) {
        if (err.status === 401) {
          logout();
          return;
        }
        setError(err.message || 'Gagal memuat data pelanggan');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token, role]);

  // Filter and search
  const filteredCustomers = useMemo(() => {
    let result = customers;

    // Filter by status
    if (filterStatus !== 'semua') {
      result = result.filter(c => c.status === filterStatus);
    }

    // Search by name or phone
    if (searchTerm) {
      result = result.filter(c =>
        c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone?.includes(searchTerm)
      );
    }

    return result;
  }, [customers, filterStatus, searchTerm]);

  // Pagination
  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredCustomers.slice(start, start + itemsPerPage);
  }, [filteredCustomers, currentPage]);

  // Status counts
  const statusCounts = useMemo(() => {
    return {
      semua: customers.length,
      aktif: customers.filter(c => c.status === 'aktif').length,
      loyal: customers.filter(c => c.total_transactions >= 10).length,
      baru: customers.filter(c => c.status === 'baru').length,
    };
  }, [customers]);

  const getStatusBadge = (status) => {
    if (status === 'aktif') return { bg: '#d1fae5', color: '#065f46', label: '✓ Aktif' };
    if (status === 'baru') return { bg: '#dbeafe', color: '#0284c7', label: '✦ Baru' };
    return { bg: '#fee2e2', color: '#991b1b', label: '✗ Tidak Aktif' };
  };

  if (loading) {
    return (
      <WarungLayout title="Pelanggan Warung">
        <div style={{ padding: '40px 20px', textAlign: 'center', color: '#6b7280' }}>
          ⏳ Memuat pelanggan...
        </div>
      </WarungLayout>
    );
  }

  if (error) {
    return (
      <WarungLayout title="Pelanggan Warung">
        <div style={{ padding: '40px 20px', color: '#dc2626' }}>
          ❌ Error: {error}
        </div>
      </WarungLayout>
    );
  }

  return (
    <WarungLayout title="Pelanggan Warung">
      <style>{`
        .page-container { padding: 24px; background: #f5f7fa; min-height: 100vh; }
        .page-header { margin-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #1f2937; }
        .page-subtitle { font-size: 14px; color: #6b7280; margin-top: 4px; }
        
        .header-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .add-btn { background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%); color: #fff; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 700; font-size: 13px; }
        
        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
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
        
        .customer-cell { display: flex; align-items: center; gap: 12px; }
        .avatar { width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 14px; flex-shrink: 0; }
        .customer-info { display: flex; flex-direction: column; gap: 2px; }
        .customer-name { font-weight: 600; color: #1f2937; }
        .customer-date { font-size: 12px; color: #9ca3af; }
        
        .contact-cell { display: flex; align-items: center; gap: 8px; }
        .whatsapp-link { width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #25d366; text-decoration: none; font-size: 16px; }
        .phone { color: #6b7280; }
        
        .amount { font-weight: 700; color: #0284c7; }
        .last-tx { color: #9ca3af; font-size: 12px; }
        .status-badge { display: inline-block; padding: 6px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; }
        
        .action-btn { background: none; border: none; cursor: pointer; color: #9ca3af; padding: 4px 8px; }
        .action-btn:hover { color: #7c3aed; }
        
        .pagination { display: flex; justify-content: flex-end; align-items: center; gap: 8px; padding: 16px; color: #6b7280; font-size: 13px; }
        .pagination-btn { width: 36px; height: 36px; border-radius: 8px; border: 1px solid #e5e7eb; background: #fff; cursor: pointer; font-weight: 600; }
        .pagination-btn.active { background: #7c3aed; color: #fff; border-color: #7c3aed; }
        .pagination-btn:hover:not(:disabled) { border-color: #7c3aed; color: #7c3aed; }
        .pagination-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        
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
          <div className="page-title">Pelanggan</div>
          <div className="page-subtitle">Kelola semua pelanggan warung Anda</div>
        </div>

        {/* Header Bar */}
        <div className="header-bar">
          <div></div>
          <button className="add-btn" onClick={() => setShowAddModal(true)}>+ Tambah Pelanggan</button>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Total Pelanggan</div>
                <div className="stat-value">{statusCounts.semua}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #e9d5ff 0%, #d8b4fe 100%)' }}>👥</div>
            </div>
            <div className="stat-detail">Semua pelanggan</div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Pelanggan Aktif</div>
                <div className="stat-value">{statusCounts.aktif}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' }}>✓</div>
            </div>
            <div className="stat-detail">Transaksi dalam 30 hari</div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Pelanggan Loyal</div>
                <div className="stat-value">{statusCounts.loyal}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde047 100%)' }}>👑</div>
            </div>
            <div className="stat-detail">Sering bertransaksi</div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div>
                <div className="stat-label">Pelanggan Baru</div>
                <div className="stat-value">{statusCounts.baru}</div>
              </div>
              <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)' }}>👤</div>
            </div>
            <div className="stat-detail">Bulan ini</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="filter-bar">
          <input
            type="text"
            placeholder="Cari nama atau nomor HP..."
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
            <option value="baru">Baru</option>
            <option value="tidak_aktif">Tidak Aktif</option>
          </select>
          <select className="select-input">
            <option>Semua Kategori</option>
            <option>Premium</option>
            <option>Regular</option>
          </select>
          <button className="filter-btn">⚙️ Filter</button>
        </div>

        {/* Table */}
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Kontak</th>
                <th>Total Transaksi</th>
                <th>Total Belanja</th>
                <th>Terakhir Belanja</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCustomers.length > 0 ? (
                paginatedCustomers.map((customer, i) => {
                  const badgeColor = getStatusBadge(customer.status);
                  const avatarColor = getAvatarColor(i);
                  return (
                    <tr key={customer.id}>
                      <td>
                        <div className="customer-cell">
                          <div className="avatar" style={{ background: avatarColor.bg, color: avatarColor.text }}>
                            {getInitials(customer.name)}
                          </div>
                          <div className="customer-info">
                            <div className="customer-name">{customer.name}</div>
                            <div className="customer-date">Pelanggan sejak {formatDate(customer.join_date)}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="contact-cell">
                          <a href={`https://wa.me/${customer.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="whatsapp-link" title="Chat WhatsApp">
                            💬
                          </a>
                          <span className="phone">{customer.phone}</span>
                        </div>
                      </td>
                      <td>{customer.total_transactions}</td>
                      <td className="amount">{formatCurrency(customer.total_spent)}</td>
                      <td className="last-tx">{customer.last_transaction ? formatDate(customer.last_transaction) : '-'}</td>
                      <td>
                        <span className="status-badge" style={{ background: badgeColor.bg, color: badgeColor.color }}>
                          {badgeColor.label}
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
                    👥 Tidak ada pelanggan
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {paginatedCustomers.length > 0 && (
            <div className="pagination">
              <span>Menampilkan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredCustomers.length)} dari {filteredCustomers.length} pelanggan</span>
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
