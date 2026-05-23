import { useEffect, useState, useMemo } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import WarungLayout from '../components/WarungLayout';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(value || 0));
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export default function PesananWarung() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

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
        const orderData = await apiFetch('/api/orders/warung', { token });
        setOrders(orderData);
      } catch (err) {
        if (err.status === 401) {
          logout();
          return;
        }
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token, role]);

  // Filter and search
  const filteredOrders = useMemo(() => {
    let result = orders;

    // Filter by status
    if (filterStatus !== 'semua') {
      result = result.filter(order => order.status?.toLowerCase() === filterStatus.toLowerCase());
    }

    // Filter by search term
    if (searchTerm) {
      result = result.filter(order =>
        order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer_phone?.includes(searchTerm) ||
        order.id?.toString().includes(searchTerm)
      );
    }

    // Filter by date range
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      result = result.filter(order => {
        const orderDate = new Date(order.created_at);
        return orderDate >= start && orderDate <= end;
      });
    }

    return result;
  }, [orders, filterStatus, searchTerm, startDate, endDate]);

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, currentPage]);

  // Status counts
  const statusCounts = useMemo(() => {
    return {
      semua: orders.length,
      menunggu: orders.filter(o => o.status?.toLowerCase() === 'pending').length,
      diproses: orders.filter(o => o.status?.toLowerCase() === 'processing').length,
      selesai: orders.filter(o => o.status?.toLowerCase() === 'success').length,
      dibatalkan: orders.filter(o => o.status?.toLowerCase() === 'cancelled').length,
    };
  }, [orders]);

  const getStatusBadgeColor = (status) => {
    const s = status?.toLowerCase();
    if (s === 'pending') return { bg: '#fef3c7', color: '#92400e', label: 'Menunggu' };
    if (s === 'processing') return { bg: '#dbeafe', color: '#0284c7', label: 'Diproses' };
    if (s === 'success') return { bg: '#d1fae5', color: '#065f46', label: 'Selesai' };
    if (s === 'cancelled') return { bg: '#fee2e2', color: '#991b1b', label: 'Dibatalkan' };
    return { bg: '#f3f4f6', color: '#374151', label: status };
  };

  if (loading) {
    return (
      <WarungLayout title="Pesanan Warung">
        <div style={{ padding: '40px 20px', textAlign: 'center', color: '#6b7280' }}>
          ⏳ Memuat pesanan...
        </div>
      </WarungLayout>
    );
  }

  if (error) {
    return (
      <WarungLayout title="Pesanan Warung">
        <div style={{ padding: '40px 20px', color: '#dc2626' }}>
          ❌ Error: {error}
        </div>
      </WarungLayout>
    );
  }

  return (
    <WarungLayout title="Pesanan Warung">
      <style>{`
        .page-container { padding: 24px; background: #f5f7fa; min-height: 100vh; }
        .page-header { margin-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #1f2937; }
        .page-subtitle { font-size: 14px; color: #6b7280; margin-top: 4px; }
        
        .header-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .export-btn { background: #fff; color: #6b7280; border: 1px solid #e5e7eb; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px; }
        
        .tabs-container { background: #fff; border-bottom: 1px solid #e5e7eb; border-radius: 12px 12px 0 0; display: flex; gap: 0; }
        .tab { padding: 14px 18px; border: none; background: none; cursor: pointer; font-weight: 600; font-size: 13px; color: #9ca3af; border-bottom: 3px solid transparent; transition: all 0.2s; }
        .tab:hover { color: #7c3aed; }
        .tab.active { color: #7c3aed; border-bottom-color: #7c3aed; }
        .tab-count { background: #f3f4f6; padding: 2px 8px; border-radius: 12px; font-size: 11px; margin-left: 6px; font-weight: 700; }
        
        .filter-bar { background: #fff; padding: 16px 20px; border: 1px solid #e5e7eb; border-radius: 0 0 12px 12px; margin-bottom: 20px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
        .search-input { flex: 1; min-width: 200px; padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 13px; }
        .date-input { padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 13px; }
        .filter-btn { background: #fff; border: 1px solid #e5e7eb; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 13px; color: #6b7280; }
        
        .table-card { background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; }
        .table-wrapper { overflow-x: auto; }
        .table { width: 100%; border-collapse: collapse; }
        .table th { padding: 14px 16px; text-align: left; font-size: 11px; font-weight: 700; color: #9ca3af; background: #f9fafb; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e5e7eb; }
        .table td { padding: 14px 16px; font-size: 13px; border-bottom: 1px solid #f3f4f6; }
        .table tbody tr:hover { background: #f9fafb; }
        
        .order-id { font-weight: 600; color: #374151; }
        .customer-info { display: flex; flex-direction: column; gap: 2px; }
        .customer-name { font-weight: 600; color: #1f2937; }
        .customer-phone { font-size: 12px; color: #9ca3af; }
        .product-images { display: flex; gap: 6px; align-items: center; }
        .product-img { width: 32px; height: 32px; border-radius: 6px; background: #f3f4f6; display: flex; align-items: center; justify-content: center; font-size: 16px; }
        .product-count { font-size: 12px; color: #6b7280; background: #f3f4f6; padding: 2px 6px; border-radius: 4px; }
        .amount { font-weight: 700; color: #059669; }
        .status-badge { display: inline-block; padding: 6px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; }
        .waktu { color: #9ca3af; font-size: 12px; }
        .action-btn { background: none; border: none; cursor: pointer; color: #9ca3af; padding: 4px 8px; }
        .action-btn:hover { color: #7c3aed; }
        
        .pagination { display: flex; justify-content: flex-end; align-items: center; gap: 8px; padding: 16px; color: #6b7280; font-size: 13px; }
        .pagination-btn { width: 36px; height: 36px; border-radius: 8px; border: 1px solid #e5e7eb; background: #fff; cursor: pointer; font-weight: 600; }
        .pagination-btn.active { background: #7c3aed; color: #fff; border-color: #7c3aed; }
        .pagination-btn:hover:not(:disabled) { border-color: #7c3aed; color: #7c3aed; }
        .pagination-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>

      <div className="page-container">
        {/* Header */}
        <div className="page-header">
          <div className="page-title">Pesanan</div>
          <div className="page-subtitle">Kelola semua pesanan yang masuk di warung Anda</div>
        </div>

        {/* Header Bar */}
        <div className="header-bar">
          <div></div>
          <button className="export-btn">📥 Export</button>
        </div>

        {/* Tabs */}
        <div className="tabs-container">
          {[
            { id: 'semua', label: 'Semua' },
            { id: 'menunggu', label: 'Menunggu' },
            { id: 'diproses', label: 'Diproses' },
            { id: 'selesai', label: 'Selesai' },
            { id: 'dibatalkan', label: 'Dibatalkan' },
          ].map(tab => (
            <button
              key={tab.id}
              className={`tab ${filterStatus === tab.id ? 'active' : ''}`}
              onClick={() => { setFilterStatus(tab.id); setCurrentPage(1); }}
            >
              {tab.label}
              <span className="tab-count">{statusCounts[tab.id]}</span>
            </button>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="filter-bar">
          <input
            type="text"
            placeholder="Cari pesanan..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="search-input"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }}
            className="date-input"
          />
          <span style={{ color: '#d1d5db' }}>-</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }}
            className="date-input"
          />
          <button className="filter-btn">⚙️ Filter</button>
        </div>

        {/* Table */}
        <div className="table-card">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID Pesanan</th>
                  <th>Pelanggan</th>
                  <th>Produk</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Waktu</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.length > 0 ? (
                  paginatedOrders.map((order, i) => {
                    const badgeColor = getStatusBadgeColor(order.status);
                    return (
                      <tr key={i}>
                        <td className="order-id">#{order.id?.toString().padStart(4, '0') || 'INV-0001'}</td>
                        <td>
                          <div className="customer-info">
                            <div className="customer-name">{order.customer_name || 'Pelanggan'}</div>
                            <div className="customer-phone">{order.customer_phone || '081234567890'}</div>
                          </div>
                        </td>
                        <td>
                          <div className="product-images">
                            {[...Array(Math.min(2, 3))].map((_, idx) => (
                              <div key={idx} className="product-img">📦</div>
                            ))}
                            {order.item_count > 2 && (
                              <div className="product-count">+{order.item_count - 2}</div>
                            )}
                          </div>
                        </td>
                        <td className="amount">{formatCurrency(order.total_amount || 0)}</td>
                        <td>
                          <span className="status-badge" style={{ background: badgeColor.bg, color: badgeColor.color }}>
                            {badgeColor.label}
                          </span>
                        </td>
                        <td className="waktu">{formatDate(order.created_at)}</td>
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
                      📭 Tidak ada pesanan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {paginatedOrders.length > 0 && (
            <div className="pagination">
              <span>Menampilkan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredOrders.length)} dari {filteredOrders.length} pesanan</span>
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
