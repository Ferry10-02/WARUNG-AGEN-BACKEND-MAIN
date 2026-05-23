import { logout } from '../lib/api';

export default function AgenSidebar() {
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
        <div style={{width: 28, height: 28, background: '#4f7cff', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700}}>A</div>
        AGEN STORE
      </div>

      <div style={{padding: '14px 16px 4px', fontSize: 10, color: 'rgba(255,255,255,.4)', letterSpacing: '.05em', textTransform: 'uppercase'}}>Menu</div>
      
      <a href="/dashboard-agen" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="1.5">
          <rect x="1" y="1" width="6" height="6" rx="1"/>
          <rect x="9" y="1" width="6" height="6" rx="1"/>
          <rect x="1" y="9" width="6" height="6" rx="1"/>
          <rect x="9" y="9" width="6" height="6" rx="1"/>
        </svg>
        Dashboard
      </a>

      <a href="/topup-agen" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <circle cx="8" cy="5" r="3"/>
          <path d="M2 13c0-3 2.7-5 6-5s6 2 6 5"/>
        </svg>
        Top Up
      </a>

      <a href="/withdraw-agen" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <rect x="1" y="3" width="14" height="10" rx="1.5"/>
          <path d="M1 7h14"/>
        </svg>
        Tarik Tunai
      </a>

      <a href="/pulsa-agen" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <rect x="5" y="1" width="6" height="14" rx="1"/>
          <path d="M5 4H3a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2M11 4h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/>
        </svg>
        Pulsa
      </a>

      <a href="/paket-data-agen" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <path d="M2 12a6 6 0 0 1 12 0"/>
          <path d="M5 9a3 3 0 0 1 6 0"/>
          <circle cx="8" cy="12" r="1"/>
        </svg>
        Paket Data
      </a>

      <a href="/stor-agen" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
        <svg style={{width: 16, height: 16, opacity: .7}} viewBox="0 0 16 16" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.5">
          <rect x="1" y="4" width="14" height="9" rx="1.5"/>
          <path d="M5 4V3a3 3 0 0 1 6 0v1"/>
        </svg>
        Stor Tunai
      </a>

      <div style={{padding: '14px 16px 4px', fontSize: 10, color: 'rgba(255,255,255,.4)', letterSpacing: '.05em', textTransform: 'uppercase'}}>Report</div>
      
      <a href="/laporan-agen" style={{display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,.7)', cursor: 'pointer', textDecoration: 'none', transition: 'background .15s'}} onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,.07)'} onMouseLeave={(e) => e.target.style.background = 'transparent'}>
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
