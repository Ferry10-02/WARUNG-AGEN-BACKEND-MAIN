import { useEffect, useState } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import Head from 'next/head';
import WarungLayout from '../components/WarungLayout';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(value || 0));
};

export default function ProdukWarung() {
  const [products, setProducts] = useState([]);
  const [warung, setWarung] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ nama_produk: '', harga: '', stok: '' });
  const [formStatus, setFormStatus] = useState('');
  const auth = getAuth();
  const token = auth?.token;
  const role = auth?.role;

  useEffect(() => {
    if (!token || role !== 'warung') {
      window.location.href = '/';
      return;
    }

    const load = async () => {
      try {
        // Load warung data first
        const warungData = await apiFetch('/api/warung/me', { token });
        setWarung(warungData);
        
        // Load products
        const data = await apiFetch('/api/products/warung', { token });
        setProducts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token, role]);

  const handleAddClick = () => {
    setEditingId(null);
    setFormData({ nama_produk: '', harga: '', stok: '' });
    setFormStatus('');
    setShowModal(true);
  };

  const handleEditClick = (product) => {
    setEditingId(product.id);
    setFormData({
      nama_produk: product.nama_produk,
      harga: product.harga,
      stok: product.stok
    });
    setFormStatus('');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ nama_produk: '', harga: '', stok: '' });
  };

  const handleFormChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    
    // Check if warung has agent
    if (!editingId && !warung?.agen_id) {
      setFormStatus('⚠️ Warung belum terhubung ke Agen. Hubungi admin untuk menugaskan agen.');
      return;
    }
    
    setFormStatus('Menyimpan...');

    try {
      if (editingId) {
        // Edit existing product
        await apiFetch(`/api/products/${editingId}`, {
          method: 'PUT',
          token,
          body: {
            nama_produk: formData.nama_produk,
            harga: Number(formData.harga),
            stok: Number(formData.stok)
          }
        });
        setFormStatus('Produk berhasil diupdate');
      } else {
        // Add new product
        await apiFetch('/api/products', {
          method: 'POST',
          token,
          body: {
            nama_produk: formData.nama_produk,
            harga: Number(formData.harga),
            stok: Number(formData.stok)
          }
        });
        setFormStatus('Produk berhasil ditambahkan');
      }

      // Reload products
      const data = await apiFetch('/api/products/warung', { token });
      setProducts(data);

      // Close modal after 1 second
      setTimeout(() => {
        handleCloseModal();
      }, 1000);
    } catch (err) {
      setFormStatus('Error: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Yakin ingin menghapus produk ini?')) return;

    try {
      await apiFetch(`/api/products/${id}`, {
        method: 'DELETE',
        token
      });
      setProducts(products.filter(p => p.id !== id));
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="card card-padding">
          <h2>Memuat produk...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="card card-padding">
          <div className="notice">Terjadi kesalahan: {error}</div>
          <div style={{ marginTop: 18 }}>
            <button onClick={logout}>Kembali ke login</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <WarungLayout title="Daftar Produk - Warung">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'20px'}}>
        <h1 style={{fontSize: '24px', fontWeight: '600', color: '#1f2937'}}>Daftar Produk</h1>
        <button 
          onClick={handleAddClick} 
          disabled={!warung?.agen_id}
          title={!warung?.agen_id ? "Warung harus terhubung ke agen terlebih dahulu" : ""}
          style={{
            padding:'10px 16px',
            background: warung?.agen_id ? '#5b9cf6' : '#d1d5db',
            color:'#fff',
            border:'none',
            borderRadius:'6px',
            cursor: warung?.agen_id ? 'pointer' : 'not-allowed',
            fontSize:'13px',
            fontWeight:'500',
            opacity: warung?.agen_id ? 1 : 0.6
          }}
        >+ Tambah Produk</button>
      </div>

      {!warung?.agen_id && (
        <div style={{
          background: '#fef3c7',
          border: '1px solid #fcd34d',
          borderRadius: '8px',
          padding: '12px 16px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <span style={{fontSize: '18px'}}>⚠️</span>
          <div>
            <div style={{fontWeight: '600', color: '#b45309'}}>Warung belum terhubung ke Agen</div>
            <div style={{fontSize: '12px', color: '#92400e', marginTop: '4px'}}>
              Hubungi admin untuk menugaskan agen ke warung Anda agar dapat menambahkan produk.
            </div>
          </div>
        </div>
      )}

      <div style={{background:'#fff', borderRadius:'8px', overflow:'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.1)'}}>
        <table style={{width:'100%', borderCollapse:'collapse'}}>
          <thead>
            <tr style={{background:'#f3f4f6', borderBottom:'1px solid #e5e7eb'}}>
              <th style={{padding:'12px 16px', textAlign:'left', fontSize:'13px', fontWeight:'600', color:'#374151'}}>ID</th>
              <th style={{padding:'12px 16px', textAlign:'left', fontSize:'13px', fontWeight:'600', color:'#374151'}}>Nama Produk</th>
              <th style={{padding:'12px 16px', textAlign:'right', fontSize:'13px', fontWeight:'600', color:'#374151'}}>Harga</th>
              <th style={{padding:'12px 16px', textAlign:'center', fontSize:'13px', fontWeight:'600', color:'#374151'}}>Stok</th>
              <th style={{padding:'12px 16px', textAlign:'center', fontSize:'13px', fontWeight:'600', color:'#374151'}}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td colSpan="5" style={{padding:'32px 16px', textAlign:'center', color:'#9ca3af', fontSize: '14px'}}>Belum ada produk</td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id} style={{borderBottom:'1px solid #e5e7eb', '&:hover': {background: '#f9fafb'}}}>
                  <td style={{padding:'12px 16px', fontSize:'13px', color: '#374151'}}>{product.id}</td>
                  <td style={{padding:'12px 16px', fontSize:'13px', color: '#374151'}}>{product.nama_produk}</td>
                  <td style={{padding:'12px 16px', fontSize:'13px', textAlign:'right', color: '#374151'}}>{formatCurrency(product.harga)}</td>
                  <td style={{padding:'12px 16px', fontSize:'13px', textAlign:'center'}}>
                    <span style={{
                      background: product.stok <= 5 ? '#fee2e2' : '#dcfce7',
                      color: product.stok <= 5 ? '#991b1b' : '#166534',
                      padding:'4px 8px',
                      borderRadius:'6px',
                      fontSize:'12px',
                      fontWeight: '500'
                    }}>{product.stok}</span>
                  </td>
                  <td style={{padding:'12px 16px', fontSize:'13px', textAlign:'center', display:'flex', gap:'6px', justifyContent:'center'}}>
                    <button onClick={() => handleEditClick(product)} style={{
                      padding:'6px 12px',
                      background:'#7c6af7',
                      color:'#fff',
                      border:'none',
                      borderRadius:'4px',
                      cursor:'pointer',
                      fontSize:'12px',
                      fontWeight: '500'
                    }}>Edit</button>
                    <button onClick={() => handleDelete(product.id)} style={{
                      padding:'6px 12px',
                      background:'#ef4444',
                      color:'#fff',
                      border:'none',
                      borderRadius:'4px',
                      cursor:'pointer',
                      fontSize:'12px',
                      fontWeight: '500'
                    }}>Hapus</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{
          position:'fixed',
          top:0,
          left:0,
          right:0,
          bottom:0,
          background:'rgba(0,0,0,0.5)',
          display:'flex',
          alignItems:'center',
          justifyContent:'center',
          zIndex:1000
        }}>
          <div style={{
            background:'#fff',
            borderRadius:'8px',
            padding:'24px',
            width:'90%',
            maxWidth:'420px',
            boxShadow:'0 20px 25px rgba(0,0,0,0.15)'
          }}>
            <div style={{
              fontSize:'16px',
              fontWeight:'600',
              color:'#1f2937',
              marginBottom:'16px',
              display:'flex',
              justifyContent:'space-between',
              alignItems:'center'
            }}>
              {editingId ? 'Edit Produk' : 'Tambah Produk Baru'}
              <button onClick={handleCloseModal} style={{
                background:'none',
                border:'none',
                fontSize:'24px',
                cursor:'pointer',
                color:'#d1d5db'
              }}>×</button>
            </div>

            <form onSubmit={handleFormSubmit} style={{display:'flex', flexDirection:'column', gap:'14px'}}>
              <div>
                <label style={{display:'block', fontSize:'13px', fontWeight:'500', color:'#374151', marginBottom:'6px'}}>Nama Produk</label>
                <input
                  type="text"
                  name="nama_produk"
                  value={formData.nama_produk}
                  onChange={handleFormChange}
                  required
                  style={{
                    width:'100%',
                    padding:'8px 12px',
                    border:'1px solid #d1d5db',
                    borderRadius:'6px',
                    fontSize:'13px',
                    fontFamily:'inherit'
                  }}
                />
              </div>

              <div>
                <label style={{display:'block', fontSize:'13px', fontWeight:'500', color:'#374151', marginBottom:'6px'}}>Harga</label>
                <input
                  type="number"
                  name="harga"
                  value={formData.harga}
                  onChange={handleFormChange}
                  required
                  style={{
                    width:'100%',
                    padding:'8px 12px',
                    border:'1px solid #d1d5db',
                    borderRadius:'6px',
                    fontSize:'13px',
                    fontFamily:'inherit'
                  }}
                />
              </div>

              <div>
                <label style={{display:'block', fontSize:'13px', fontWeight:'500', color:'#374151', marginBottom:'6px'}}>Stok</label>
                <input
                  type="number"
                  name="stok"
                  value={formData.stok}
                  onChange={handleFormChange}
                  required
                  style={{
                    width:'100%',
                    padding:'8px 12px',
                    border:'1px solid #d1d5db',
                    borderRadius:'6px',
                    fontSize:'13px',
                    fontFamily:'inherit'
                  }}
                />
              </div>

              {formStatus && (
                <div style={{
                  padding:'10px 12px',
                  background: formStatus.includes('Error') ? '#fee2e2' : formStatus.includes('⚠️') ? '#fef3c7' : '#dcfce7',
                  color: formStatus.includes('Error') ? '#991b1b' : formStatus.includes('⚠️') ? '#b45309' : '#166534',
                  borderRadius:'6px',
                  fontSize:'12px',
                  textAlign:'center',
                  border: formStatus.includes('Error') ? '1px solid #fecaca' : formStatus.includes('⚠️') ? '1px solid #fcd34d' : '1px solid #bbf7d0'
                }}>
                  {formStatus}
                </div>
              )}

              <div style={{display:'flex', gap:'10px', marginTop:'4px'}}>
                <button type="submit" style={{
                  flex:1,
                  padding:'10px',
                  background:'#5b9cf6',
                  color:'#fff',
                  border:'none',
                  borderRadius:'6px',
                  cursor:'pointer',
                  fontSize:'13px',
                  fontWeight:'500'
                }}>
                  {editingId ? 'Simpan Perubahan' : 'Tambah Produk'}
                </button>
                <button type="button" onClick={handleCloseModal} style={{
                  flex:1,
                  padding:'10px',
                  background:'#e5e7eb',
                  color:'#374151',
                  border:'none',
                  borderRadius:'6px',
                  cursor:'pointer',
                  fontSize:'13px',
                  fontWeight:'500'
                }}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WarungLayout>
  );
}
