import { useEffect, useState } from 'react';
import { apiFetch, getAuth, logout } from '../lib/api';
import Head from 'next/head';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(value || 0));
};

const generateWarungQR = (warungId, warungName) => {
  const text = `Warung: ${warungName} (ID: ${warungId})`;
  const encodedText = encodeURIComponent(text);
  return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodedText}`;
};

export default function TransaksiWarung() {
  const [products, setProducts] = useState([]);
  const [warung, setWarung] = useState(null);
  const [cart, setCart] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [qrCode, setQrCode] = useState(null);
  const [transactionStatus, setTransactionStatus] = useState('');
  const [activeTab, setActiveTab] = useState('pos'); // 'pos' or 'history'
  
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
        const warungData = await apiFetch('/api/warung/me', { token });
        setWarung(warungData);
        
        const productData = await apiFetch('/api/products/warung', { token });
        setProducts(productData);

        // Load transaction history
        const txData = await apiFetch('/api/sales/warung/mydata', { token });
        setTransactions(txData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [token, role]);

  const addToCart = (product) => {
    const existing = cart.find(item => item.product_id === product.id);
    if (existing) {
      setCart(cart.map(item =>
        item.product_id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        product_id: product.id,
        nama_produk: product.nama_produk,
        harga_satuan: product.harga,
        quantity: 1,
        stok: product.stok
      }]);
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.product_id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
    } else {
      const item = cart.find(i => i.product_id === productId);
      if (item && quantity <= item.stok) {
        setCart(cart.map(item =>
          item.product_id === productId
            ? { ...item, quantity }
            : item
        ));
      }
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.quantity * item.harga_satuan), 0);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Keranjang kosong');
      return;
    }

    setTransactionStatus('Memproses...');

    try {
      // Create sale
      const saleResponse = await apiFetch('/api/sales', {
        method: 'POST',
        token,
        body: {
          warung_id: warung.id,
          items: cart,
          payment_method: paymentMethod
        }
      });

      if (paymentMethod === 'cash') {
        // Confirm cash payment immediately
        await apiFetch(`/api/sales/${saleResponse.sale_id}/confirm-cash`, {
          method: 'POST',
          token
        });
        setTransactionStatus(`✓ Transaksi #${saleResponse.sale_id} berhasil! Mengalihkan ke dashboard...`);
        
        // Reload transaction history
        const txData = await apiFetch('/api/sales/warung/mydata', { token });
        setTransactions(txData);
        
        setCart([]);
        setTimeout(() => {
          window.location.href = '/dashboard-warung';
        }, 1100);
      } else if (paymentMethod === 'qris') {
        // Generate QRIS
        const qrisResponse = await apiFetch(`/api/sales/${saleResponse.sale_id}/generate-qris`, {
          method: 'POST',
          token
        });
        setQrCode(qrisResponse);
        setTransactionStatus(`Menunggu pembayaran QRIS untuk transaksi #${saleResponse.sale_id}`);
      }
    } catch (err) {
      setTransactionStatus('Error: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div style={{padding:'20px', textAlign:'center'}}>
        <h2>Memuat kasir...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{padding:'20px'}}>
        <div style={{color:'#c00'}}>Terjadi kesalahan: {error}</div>
        <button onClick={logout}>Kembali ke login</button>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Kasir - Warung</title>
      </Head>
      <div style={{display:'flex', minHeight:'100vh', background:'#f0f2f5'}}>
        {/* Sidebar */}
        <div style={{width:'175px', background:'#1a2035', color:'#fff', display:'flex', flexDirection:'column', padding:'0'}}>
          <div style={{display:'flex', alignItems:'center', gap:'8px', padding:'16px 14px', background:'#141c2f'}}>
            <div style={{width:'22px', height:'22px', background:'#5b9cf6', borderRadius:'6px', display:'flex', alignItems:'center', justifyContent:'center'}}>
              <svg viewBox="0 0 12 12"><rect x="1" y="1" width="4" height="4" rx="1"/><rect x="7" y="1" width="4" height="4" rx="1"/><rect x="1" y="7" width="4" height="4" rx="1"/><rect x="7" y="7" width="4" height="4" rx="1"/></svg>
            </div>
            <span style={{fontSize:'13px', fontWeight:'500'}}>WARUNG</span>
          </div>

          <div style={{fontSize:'10px', color:'#8a96b0', padding:'14px 14px 6px', letterSpacing:'1px'}}>MENU</div>
          <div style={{display:'flex', alignItems:'center', gap:'9px', padding:'9px 14px', cursor:'pointer', fontSize:'13px', color:'#c2c9d9'}}>
            <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor"/></svg>
            <a href="/dashboard-warung" style={{color:'inherit', textDecoration:'none', flex:1}}>Dashboard</a>
          </div>
          <div style={{background:'rgba(91,156,246,0.15)', color:'#fff', borderLeft:'3px solid #5b9cf6', display:'flex', alignItems:'center', gap:'9px', padding:'9px 14px', cursor:'pointer', fontSize:'13px'}}>
            <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><path d="M2 4h12l-1 8H3L2 4z" stroke="currentColor" strokeWidth="1.3"/><circle cx="5.5" cy="13.5" r="1" fill="currentColor"/><circle cx="10.5" cy="13.5" r="1" fill="currentColor"/></svg>
            <span style={{flex:1}}>Kasir</span>
          </div>
        </div>

        {/* Main Content */}
        <div style={{flex:1, display:'flex', flexDirection:'column'}}>
          {/* Header */}
          <div style={{background:'#fff', padding:'0 20px', height:'54px', borderBottom:'1px solid #e8ecf0', display:'flex', alignItems:'center', justifyContent:'space-between'}}>
            <div style={{fontSize:'18px', fontWeight:'500', color:'#1a2035'}}>Kasir - {warung?.nama_warung || 'Loading'}</div>
            <button onClick={logout} style={{padding:'6px 12px', background:'#dc2626', color:'#fff', border:'none', borderRadius:'6px', cursor:'pointer', fontSize:'12px'}}>Logout</button>
          </div>

          {/* Tabs */}
          <div style={{background:'#fff', borderBottom:'1px solid #e8ecf0', display:'flex', gap:'0'}}>
            <button 
              onClick={() => setActiveTab('pos')}
              style={{
                padding:'12px 20px',
                background: activeTab === 'pos' ? '#5b9cf6' : 'transparent',
                color: activeTab === 'pos' ? '#fff' : '#555',
                border:'none',
                cursor:'pointer',
                fontSize:'14px',
                fontWeight:'500',
                borderBottom: activeTab === 'pos' ? '3px solid #5b9cf6' : 'none'
              }}
            >
              POS/Kasir
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              style={{
                padding:'12px 20px',
                background: activeTab === 'history' ? '#5b9cf6' : 'transparent',
                color: activeTab === 'history' ? '#fff' : '#555',
                border:'none',
                cursor:'pointer',
                fontSize:'14px',
                fontWeight:'500',
                borderBottom: activeTab === 'history' ? '3px solid #5b9cf6' : 'none'
              }}
            >
              Riwayat Transaksi
            </button>
          </div>

          <div style={{flex:1, display:'flex', overflow:'hidden'}}>
            {activeTab === 'pos' ? (
              <>
                {/* Product List */}
            <div style={{flex:1, padding:'18px', overflowY:'auto', borderRight:'1px solid #e8ecf0'}}>
              <div style={{fontSize:'14px', fontWeight:'600', color:'#1a2035', marginBottom:'12px'}}>Produk</div>
              <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(140px, 1fr))', gap:'10px'}}>
                {products.map(product => (
                  <div key={product.id} onClick={() => addToCart(product)} style={{
                    background:'#fff',
                    border:'1px solid #e8ecf0',
                    borderRadius:'8px',
                    padding:'12px',
                    cursor: product.stok > 0 ? 'pointer' : 'not-allowed',
                    opacity: product.stok > 0 ? 1 : 0.5,
                    transition:'all 0.2s',
                    textAlign:'center'
                  }} onMouseOver={(e) => { if (product.stok > 0) e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'; }} onMouseOut={(e) => { e.currentTarget.style.boxShadow = 'none'; }}>
                    <div style={{fontSize:'12px', fontWeight:'600', color:'#1a2035', marginBottom:'6px'}}>{product.nama_produk}</div>
                    <div style={{fontSize:'14px', fontWeight:'700', color:'#5b9cf6', marginBottom:'4px'}}>{formatCurrency(product.harga)}</div>
                    <div style={{fontSize:'11px', color: product.stok <= 5 ? '#c00' : '#060'}}>Stok: {product.stok}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cart & Payment */}
            <div style={{width:'320px', background:'#f9fafb', borderLeft:'1px solid #e8ecf0', display:'flex', flexDirection:'column', overflow:'hidden'}}>
              {/* Warung Info - Minimal */}
              <div style={{padding:'4px', borderBottom:'1px solid #e8ecf0', textAlign:'center', background:'#fff'}}>
                {warung?.foto_warung && (
                  <img src={warung.foto_warung} alt={warung.nama_warung} 
                    style={{width:'100%', height:'40px', objectFit:'cover', borderRadius:'3px', marginBottom:'3px'}} 
                  />
                )}
                <div style={{fontSize:'9px', fontWeight:'500', color:'#1a2035', marginBottom:'1px'}}>{warung?.nama_warung}</div>
                <div style={{fontSize:'7px', color:'#8a9bb5'}}>📍 {warung?.wilayah}</div>
              </div>

              {/* Cart Items */}
              <div style={{flex:1, padding:'12px', overflowY:'auto', borderBottom:'1px solid #e8ecf0'}}>
                <div style={{fontSize:'12px', fontWeight:'600', color:'#1a2035', marginBottom:'8px'}}>KERANJANG ({cart.length})</div>
                {cart.length === 0 ? (
                  <div style={{textAlign:'center', color:'#aab', fontSize:'12px', paddingTop:'20px'}}>Belum ada item</div>
                ) : (
                  cart.map(item => (
                    <div key={item.product_id} style={{background:'#fff', padding:'8px', borderRadius:'6px', marginBottom:'6px', fontSize:'12px'}}>
                      <div style={{fontWeight:'500', color:'#1a2035', marginBottom:'4px'}}>{item.nama_produk}</div>
                      <div style={{display:'flex', gap:'4px', alignItems:'center', marginBottom:'4px'}}>
                        <button onClick={() => updateQuantity(item.product_id, item.quantity - 1)} style={{padding:'2px 6px', background:'#e8ecf0', border:'none', borderRadius:'3px', cursor:'pointer', fontSize:'11px'}}>-</button>
                        <span style={{flex:1, textAlign:'center', fontWeight:'600'}}>{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.product_id, item.quantity + 1)} style={{padding:'2px 6px', background:'#e8ecf0', border:'none', borderRadius:'3px', cursor:'pointer', fontSize:'11px'}}>+</button>
                        <button onClick={() => removeFromCart(item.product_id)} style={{padding:'2px 6px', background:'#fee', color:'#c00', border:'none', borderRadius:'3px', cursor:'pointer', fontSize:'10px'}}>✕</button>
                      </div>
                      <div style={{display:'flex', justifyContent:'space-between', fontSize:'11px', color:'#8a9bb5'}}>
                        <span>{formatCurrency(item.harga_satuan)} x {item.quantity}</span>
                        <span style={{fontWeight:'600', color:'#1a2035'}}>{formatCurrency(item.quantity * item.harga_satuan)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Total & Payment */}
              <div style={{padding:'12px', borderBottom:'1px solid #e8ecf0'}}>
                <div style={{display:'flex', justifyContent:'space-between', fontSize:'13px', fontWeight:'600', color:'#1a2035', marginBottom:'8px'}}>
                  <span>Total</span>
                  <span>{formatCurrency(totalAmount)}</span>
                </div>
              </div>

              {/* Payment Method */}
              <div style={{padding:'10px', borderBottom:'1px solid #e8ecf0', background:'#fff'}}>
                <div style={{fontSize:'11px', fontWeight:'600', color:'#1a2035', marginBottom:'6px'}}>💳 Metode Bayar</div>
              </div>

              {/* Cash Option */}
              <div style={{padding:'8px', borderBottom:'1px solid #e8ecf0', background:'#fffacd', cursor:'pointer'}} 
                onClick={() => { setPaymentMethod('cash'); setQrCode(null); }}>
                <label style={{display:'flex', alignItems:'center', gap:'6px', cursor:'pointer', margin:'0'}}>
                  <input type="radio" name="payment" value="cash" checked={paymentMethod === 'cash'} onChange={(e) => { setPaymentMethod(e.target.value); setQrCode(null); }} />
                  <span style={{fontSize:'11px', fontWeight:'500', color:'#1a2035'}}>💵 Cash</span>
                </label>
              </div>

              {/* QRIS Option */}
              <div style={{padding:'8px', borderBottom:'1px solid #e8ecf0', background:'#e3f2fd', cursor:'pointer'}}
                onClick={() => setPaymentMethod('qris')}>
                <label style={{display:'flex', alignItems:'center', gap:'6px', cursor:'pointer', margin:'0'}}>
                  <input type="radio" name="payment" value="qris" checked={paymentMethod === 'qris'} onChange={(e) => setPaymentMethod(e.target.value)} />
                  <span style={{fontSize:'11px', fontWeight:'500', color:'#1a2035'}}>📱 QRIS</span>
                </label>
              </div>

              {/* QR Code - Show only for QRIS */}
              {paymentMethod === 'qris' && (
                <div style={{padding:'8px', borderBottom:'1px solid #e8ecf0', textAlign:'center', background:'#fff'}}>
                  <img src="/images/Qr.jpeg" alt="Warung QR" 
                    style={{width:'85%', height:'auto', borderRadius:'4px', margin:'0 auto'}} 
                    onError={(e) => { e.target.src = generateWarungQR(warung?.id, warung?.nama_warung); }}
                  />
                  <div style={{fontSize:'8px', color:'#8a9bb5', marginTop:'3px'}}>Scan untuk bayar</div>
                </div>
              )}

              {/* Status */}
              {transactionStatus && (
                <div style={{
                  padding:'8px 12px',
                  background: transactionStatus.includes('Error') ? '#fee' : transactionStatus.includes('✓') ? '#efe' : '#ffe',
                  color: transactionStatus.includes('Error') ? '#c00' : transactionStatus.includes('✓') ? '#060' : '#856404',
                  fontSize:'11px',
                  textAlign:'center',
                  borderBottom:'1px solid #e8ecf0'
                }}>
                  {transactionStatus}
                </div>
              )}

              {/* Checkout Button */}
              <button onClick={handleCheckout} disabled={cart.length === 0} style={{
                padding:'12px',
                background: cart.length === 0 ? '#ccc' : '#2ecc71',
                color:'#fff',
                border:'none',
                cursor: cart.length === 0 ? 'not-allowed' : 'pointer',
                fontSize:'13px',
                fontWeight:'600',
                transition:'all 0.2s'
              }} onMouseOver={(e) => { if (cart.length > 0) e.target.style.background = '#27ac63'; }} onMouseOut={(e) => { if (cart.length > 0) e.target.style.background = '#2ecc71'; }}>
                Selesaikan ({formatCurrency(totalAmount)})
              </button>
            </div>
              </>
            ) : (
              /* Transaction History */
              <div style={{flex:1, padding:'18px', overflowY:'auto'}}>
                <div style={{fontSize:'14px', fontWeight:'600', color:'#1a2035', marginBottom:'12px'}}>Riwayat Transaksi</div>
                <div style={{background:'#fff', borderRadius:'12px', overflow:'hidden'}}>
                  <table style={{width:'100%', borderCollapse:'collapse'}}>
                    <thead>
                      <tr style={{background:'#f4f6f9', borderBottom:'1px solid #e8ecf0'}}>
                        <th style={{padding:'12px 16px', textAlign:'left', fontSize:'13px', fontWeight:'600', color:'#1a2035'}}>ID</th>
                        <th style={{padding:'12px 16px', textAlign:'left', fontSize:'13px', fontWeight:'600', color:'#1a2035'}}>Waktu</th>
                        <th style={{padding:'12px 16px', textAlign:'right', fontSize:'13px', fontWeight:'600', color:'#1a2035'}}>Total</th>
                        <th style={{padding:'12px 16px', textAlign:'center', fontSize:'13px', fontWeight:'600', color:'#1a2035'}}>Metode</th>
                        <th style={{padding:'12px 16px', textAlign:'center', fontSize:'13px', fontWeight:'600', color:'#1a2035'}}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.length === 0 ? (
                        <tr>
                          <td colSpan="5" style={{padding:'20px', textAlign:'center', color:'#aab'}}>Belum ada transaksi</td>
                        </tr>
                      ) : (
                        transactions.map(tx => (
                          <tr key={tx.id} style={{borderBottom:'1px solid #e8ecf0'}}>
                            <td style={{padding:'12px 16px', fontSize:'13px', fontWeight:'500'}}>#{tx.id}</td>
                            <td style={{padding:'12px 16px', fontSize:'13px'}}>
                              {new Date(tx.created_at).toLocaleString('id-ID')}
                            </td>
                            <td style={{padding:'12px 16px', fontSize:'13px', textAlign:'right', fontWeight:'600'}}>
                              {formatCurrency(tx.total_amount)}
                            </td>
                            <td style={{padding:'12px 16px', fontSize:'12px', textAlign:'center'}}>
                              <span style={{background:'#e8e8ff', color:'#5b5bff', padding:'3px 8px', borderRadius:'4px'}}>
                                {tx.payment_method === 'cash' ? '💵 Cash' : '📱 QRIS'}
                              </span>
                            </td>
                            <td style={{padding:'12px 16px', fontSize:'12px', textAlign:'center'}}>
                              <span style={{
                                background: tx.status === 'success' ? '#d4edda' : tx.status === 'pending' ? '#fff3cd' : '#f8d7da',
                                color: tx.status === 'success' ? '#155724' : tx.status === 'pending' ? '#856404' : '#721c24',
                                padding:'4px 8px',
                                borderRadius:'4px'
                              }}>
                                {tx.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

