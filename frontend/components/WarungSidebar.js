import { logout } from '../lib/api';

export default function WarungSidebar() {
  return (
    <div className="sidebar" style={{
      width: 200,
      minWidth: 200,
      background: '#1a2035',
      color: '#fff',
      padding: 0,
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      height: '100vh',
      left: 0,
      overflowY: 'auto'
    }}>
      <style>{`
        .sidebar { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.2) transparent; }
        .sidebar::-webkit-scrollbar { width: 6px; }
        .sidebar::-webkit-scrollbar-track { background: transparent; }
        .sidebar::-webkit-scrollbar-thumb { background: rgba(255,255,255,.2); border-radius: 3px; }
      `}</style>
      
      <div style={{padding: '18px 16px', fontSize: 15, fontWeight: 500, color: '#fff', borderBottom: '0.5px solid rgba(255,255,255,.1)', display: 'flex', alignItems: 'center', gap: 8}}>
        <div style={{width: 28, height: 28, background: '#f59e0b', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700}}>W</div>
        WARUNG
      </div>

      <div style={{padding: '14px 16px 4px', fontSize: 10, color: 'rgba(255,255,255,.4)', letterSpacing: '.05em', textTransform: 'uppercase'}}>Menu</div>
      
      <a href="/dashboard-warung" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="1.5">
          <rect x="1" y="1" width="6" height="6" rx="1"/>
          <rect x="9" y="1" width="6" height="6" rx="1"/>
          <rect x="1" y="9" width="6" height="6" rx="1"/>
          <rect x="9" y="9" width="6" height="6" rx="1"/>
        </svg>
        Dashboard
      </a>

      <a href="/produk-warung" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <path d="M3 2h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"/>
          <path d="M5 7h6M5 10h4" strokeLinecap="round"/>
        </svg>
        Produk
      </a>

      <a href="/transaksi-warung" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <path d="M2 4h12l-1 8H3L2 4z"/>
          <circle cx="5.5" cy="13.5" r="1"/>
          <circle cx="10.5" cy="13.5" r="1"/>
        </svg>
        Transaksi
      </a>

      <div style={{padding: '14px 16px 4px', fontSize: 10, color: 'rgba(255,255,255,.4)', letterSpacing: '.05em', textTransform: 'uppercase'}}>Report</div>
      
      <a href="/laporan-warung" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <path d="M2 2h12v12H2z"/>
          <path d="M5 9l2 2 4-4"/>
        </svg>
        Laporan
      </a>

      <div style={{marginTop: 'auto', padding: '14px 16px', borderTop: '0.5px solid rgba(255,255,255,.1)'}}>
        <button
          onClick={logout}
          style={{
            width: '100%',
            padding: '8px 12px',
            background: '#ef4444',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: '500',
            transition: 'opacity .15s'
          }}
          onMouseEnter={(e) => e.target.style.opacity = '0.9'}
          onMouseLeave={(e) => e.target.style.opacity = '1'}
        >
          🚪 Keluar
        </button>
      </div>
    </div>
  );
}
