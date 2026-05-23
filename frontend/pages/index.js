import { useEffect, useState } from 'react';
import { apiFetch, saveAuth, getAuth, logout } from '../lib/api';
import Image from 'next/image';
import Link from 'next/link';

export default function LoginPage() {
  const [accountType, setAccountType] = useState('warung'); // 'warung' | 'agen'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const auth = getAuth();
    if (!auth?.token || !auth?.role) return;

    const validateToken = async () => {
      try {
        await apiFetch('/api/auth/profile', { token: auth.token });
        window.location.href = auth.role === 'warung' ? '/dashboard-warung' : '/dashboard-agen';
      } catch (err) {
        logout();
      }
    };

    validateToken();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { 
          email, 
          password,
        },
      });

      saveAuth(
  data.accessToken,
  data.role,
  data.nama
);
      window.location.href = data.role === 'warung' ? '/dashboard-warung' : '/dashboard-agen';
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isWarung = accountType === 'warung';

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Logo Area */}
        <div className="logo-area">
          <Image 
            src="/images/logo-platform.svg" 
            alt="Platform Distribusi" 
            width={28} 
            height={28}
            priority
          />
          <span className="logo-name">Platform Distribusi</span>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab ${isWarung ? 'active' : ''}`}
            onClick={() => setAccountType('warung')}
            type="button"
          >
            <i className="ti ti-home" aria-hidden="true"></i> Warung
          </button>
          <button
            className={`tab ${!isWarung ? 'active' : ''}`}
            onClick={() => setAccountType('agen')}
            type="button"
          >
            <i className="ti ti-building-store" aria-hidden="true"></i> Agen
          </button>
        </div>

        {/* Badge */}
        <div className={`badge ${isWarung ? 'badge-warung' : 'badge-agen'}`}>
          <i className={`ti ${isWarung ? 'ti-home' : 'ti-building-store'}`} style={{ fontSize: '13px' }}></i>
          Login sebagai {isWarung ? 'Warung' : 'Agen'}
        </div>

        {/* Title & Subtitle */}
        <h1 className="login-title">Selamat Datang!</h1>
        <p className="login-subtitle">
          {isWarung 
            ? 'Masuk untuk mengelola warung, pesanan, produk, dan dompet Anda.'
            : 'Masuk untuk mengelola penjualan, distribusi, dan jaringan warung Anda.'}
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Email Field */}
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <div className="field-wrap">
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contoh@gmail.com"
                required
                autoComplete="email"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <div className="field-wrap">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="toggle-pw"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Tampilkan password"
              >
                <i className={`ti ${showPassword ? 'ti-eye-off' : 'ti-eye'}`}></i>
              </button>
            </div>
            <Link href="/forgot-password" className="forgot-link">
              Lupa password?
            </Link>
          </div>

          {/* Error Message */}
          {error && <div className="error-message">{error}</div>}

          {/* Login Button */}
          <button 
            type="submit" 
            className="btn-login"
            disabled={loading}
          >
            {loading ? 'Memproses...' : `Masuk sebagai ${isWarung ? 'Warung' : 'Agen'}`}
          </button>
        </form>

        {/* Divider */}
        <div className="divider">atau</div>

        {/* Register Link */}
        <div className="register-row">
          Belum punya akun? <Link href="/register" className="register-link">Daftar Baru</Link>
        </div>
      </div>

      <style jsx>{`
        .login-page {
          min-height: 100vh;
          background: #1a2057;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem 1rem;
        }

        .login-card {
          background: #fff;
          border-radius: 16px;
          padding: clamp(1.5rem, 5vw, 2.25rem) clamp(1.25rem, 5vw, 2.5rem);
          width: 100%;
          max-width: 480px;
          box-shadow: 0 8px 32px rgba(10, 20, 80, 0.18);
        }

        .logo-area {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 1.5rem;
        }

        .logo-area img {
          width: 28px;
          height: 28px;
          flex-shrink: 0;
        }

        .logo-name {
          font-size: 14px;
          font-weight: 500;
          color: #1a2057;
        }

        .tabs {
          display: flex;
          background: #f1f3fb;
          border-radius: 10px;
          padding: 4px;
          margin-bottom: 1.75rem;
          gap: 4px;
        }

        .tab {
          flex: 1;
          padding: 0.55rem 0;
          border: none;
          border-radius: 7px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.18s, color 0.18s;
          background: transparent;
          color: #6b7280;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          -webkit-tap-highlight-color: transparent;
        }

        .tab.active {
          background: #1a2057;
          color: #fff;
          box-shadow: 0 2px 8px rgba(26, 32, 87, 0.18);
        }

        .tab i {
          font-size: 16px;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 500;
          padding: 3px 10px;
          border-radius: 20px;
          margin-bottom: 1rem;
        }

        .badge-warung {
          background: #d6f5ea;
          color: #0a6640;
        }

        .badge-agen {
          background: #dde3fa;
          color: #1a2057;
        }

        .login-title {
          font-size: clamp(20px, 4vw, 22px);
          font-weight: 500;
          color: #1a2057;
          margin-bottom: 5px;
        }

        .login-subtitle {
          font-size: clamp(12px, 3vw, 13px);
          color: #6b7280;
          margin-bottom: 1.5rem;
          line-height: 1.5;
        }

        .form-field {
          margin-bottom: 1rem;
        }

        .form-field label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          color: #374151;
          margin-bottom: 5px;
        }

        .field-wrap {
          position: relative;
        }

        .form-field input {
          width: 100%;
          padding: 0.65rem 2.5rem 0.65rem 0.85rem;
          border: 1.5px solid #d1d5db;
          border-radius: 8px;
          font-size: 14px;
          color: #111827;
          background: #f8f9ff;
          outline: none;
          transition: border-color 0.18s, background 0.18s;
          -webkit-appearance: none;
          font-family: inherit;
        }

        .form-field input:focus {
          border-color: #1a2057;
          background: #fff;
          box-shadow: 0 0 0 3px rgba(26, 32, 87, 0.09);
        }

        .toggle-pw {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: #9ca3af;
          font-size: 17px;
          padding: 0;
          display: flex;
          align-items: center;
          transition: color 0.18s;
        }

        .toggle-pw:hover {
          color: #1a2057;
        }

        .forgot-link {
          display: block;
          text-align: right;
          font-size: 12px;
          color: #3b4fc8;
          text-decoration: none;
          margin-top: 4px;
          cursor: pointer;
          transition: text-decoration 0.18s;
        }

        .forgot-link:hover {
          text-decoration: underline;
        }

        .error-message {
          background: #fee;
          color: #c00;
          padding: 12px;
          border-radius: 6px;
          font-size: 13px;
          margin: 1rem 0;
          border-left: 3px solid #c00;
        }

        .btn-login {
          width: 100%;
          margin-top: 1.25rem;
          padding: 0.72rem;
          border: none;
          border-radius: 8px;
          background: #1a2057;
          color: #fff;
          font-size: 15px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.18s, transform 0.1s;
          -webkit-tap-highlight-color: transparent;
          font-family: inherit;
        }

        .btn-login:hover:not(:disabled) {
          background: #252e7a;
        }

        .btn-login:active:not(:disabled) {
          transform: scale(0.98);
        }

        .btn-login:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .divider {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 1.25rem 0;
          color: #d1d5db;
          font-size: 12px;
        }

        .divider::before,
        .divider::after {
          content: '';
          flex: 1;
          height: 0.5px;
          background: #e5e7eb;
        }

        .register-row {
          text-align: center;
          font-size: 13px;
          color: #6b7280;
        }

        .register-link {
          color: #3b4fc8;
          text-decoration: none;
          font-weight: 500;
          cursor: pointer;
          transition: text-decoration 0.18s;
        }

        .register-link:hover {
          text-decoration: underline;
        }

        @media (max-width: 360px) {
          .login-card {
            padding: 1.25rem 1rem;
          }

          .tabs {
            margin-bottom: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
}
