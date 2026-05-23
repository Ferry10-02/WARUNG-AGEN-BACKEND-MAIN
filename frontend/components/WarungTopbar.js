import { useState } from 'react';
import { logout } from '../lib/api';

export default function WarungTopbar() {
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <div style={{
      background: '#fff',
      borderBottom: '0.5px solid #e5e7eb',
      padding: '10px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }}>
      <input 
        placeholder="Search.." 
        style={{
          flex: 1,
          maxWidth: 280,
          padding: '7px 12px',
          border: '0.5px solid #e5e7eb',
          borderRadius: '6px',
          fontSize: 13,
          background: '#f9fafb',
          color: '#1f2937'
        }}
      />
      <div style={{marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#6b7280'}}>
        Bahasa ▾
        <div 
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: '#f59e0b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            position: 'relative',
            transition: 'opacity .15s'
          }}
          onClick={() => setShowProfileMenu(!showProfileMenu)}
          onMouseEnter={(e) => e.target.style.opacity = '0.9'}
          onMouseLeave={(e) => e.target.style.opacity = '1'}
        >
          W
          {showProfileMenu && (
            <div style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              background: '#fff',
              border: '0.5px solid #e5e7eb',
              borderRadius: '6px',
              marginTop: '8px',
              minWidth: '150px',
              boxShadow: '0 4px 6px rgba(0,0,0,.1)',
              zIndex: 1000
            }}>
              <div style={{padding: '8px 0'}}>
                <div style={{padding: '8px 12px', fontSize: 12, color: '#6b7280', borderBottom: '0.5px solid #e5e7eb'}}>
                  Profile
                </div>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    logout();
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    textAlign: 'left',
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    fontSize: 12,
                    color: '#ef4444',
                    fontWeight: 500,
                    transition: 'background .15s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#fee2e2'}
                  onMouseLeave={(e) => e.target.style.background = 'none'}
                >
                  🚪 Keluar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
