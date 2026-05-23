import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function RegisterAccountTypeSelector({ onSelectType }) {
  const [selectedType, setSelectedType] = useState(null);

  const handleSelect = (type) => {
    setSelectedType(type);
    if (onSelectType) {
      onSelectType(type);
    }
  };

  return (
    <div className="page-container">
      <div className="card">
        <div className="logo-area">
          <Image 
            src="/images/logo-platform.svg" 
            alt="Platform Distribusi" 
            width={40} 
            height={40}
            priority
          />
          <span className="logo-name">Platform Distribusi</span>
        </div>

        <h1 className="page-title">Pilih Tipe Akun</h1>
        <p className="subtitle">Pilih tipe akun yang ingin Anda buat untuk memulai.</p>

        <div className="options">
          <div
            className={`option-btn ${selectedType === 'agen' ? 'selected' : ''}`}
            id="opt-agen"
            onClick={() => handleSelect('agen')}
          >
            <div className="option-icon-large icon-agen-large"></div>
            <span className="option-label">Daftar sebagai Agen</span>
            <span className="option-desc">Kelola penjualan dan distribusi produk</span>
          </div>

          <div
            className={`option-btn ${selectedType === 'warung' ? 'selected' : ''}`}
            id="opt-warung"
            onClick={() => handleSelect('warung')}
          >
            <div className="option-icon-large icon-warung-large"></div>
            <span className="option-label">Daftar sebagai Warung</span>
            <span className="option-desc">Lengkapi profil dengan verifikasi email</span>
          </div>
        </div>

        <div className="divider"></div>

        <Link href="/" className="back-link">
          ← Kembali ke Login
        </Link>
      </div>

      <style jsx>{`
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        .page-container {
          min-height: 420px;
          background: #1a2057;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem 1rem;
          border-radius: var(--border-radius-lg, 16px);
          min-height: 100vh;
        }

        .card {
          background: #ffffff;
          border-radius: 16px;
          padding: clamp(1.25rem, 5vw, 2rem) clamp(1rem, 5vw, 2.5rem);
          width: 100%;
          max-width: 560px;
          box-shadow: 0 8px 32px rgba(10, 20, 80, 0.18);
        }

        .logo-area {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 1.25rem;
        }

        .logo-area img {
          width: 40px;
          height: 40px;
          flex-shrink: 0;
        }

        .logo-name {
          font-size: 14px;
          font-weight: 500;
          color: #1a2057;
        }

        .page-title {
          font-size: clamp(18px, 4vw, 22px);
          font-weight: 500;
          color: #1a2057;
          margin-bottom: 5px;
        }

        .subtitle {
          font-size: clamp(12px, 3vw, 14px);
          color: #6b7280;
          margin-bottom: 1.5rem;
          line-height: 1.5;
        }

        .options {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 12px;
          margin-bottom: 1.5rem;
        }

        .option-btn {
          background: #f4f6ff;
          border: 1.5px solid #c7ceee;
          border-radius: 12px;
          padding: clamp(1rem, 4vw, 1.25rem) clamp(0.75rem, 3vw, 1rem);
          cursor: pointer;
          text-align: center;
          transition: border-color 0.18s, background 0.18s, transform 0.12s;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          -webkit-tap-highlight-color: transparent;
        }

        .option-btn:hover,
        .option-btn:active {
          border-color: #3b4fc8;
          background: #eaedfa;
          transform: translateY(-2px);
        }

        .option-btn.selected {
          border-color: #1a2057;
          background: #e6eaff;
        }

        .option-icon {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          flex-shrink: 0;
        }

        .icon-agen {
          background: #dde3fa;
          color: #1a2057;
        }

        .icon-warung {
          background: #d6f5ea;
          color: #0a6640;
        }

        .option-icon-large {
          width: 100px;
          height: 100px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1rem;
        }

        .icon-agen-large {
          background: #dde3fa;
        }

        .icon-warung-large {
          background: #d6f5ea;
        }

        .option-label {
          font-size: clamp(13px, 3.5vw, 15px);
          font-weight: 500;
          color: #1a2057;
        }

        .option-desc {
          font-size: clamp(11px, 2.5vw, 12px);
          color: #6b7280;
          line-height: 1.4;
        }

        .divider {
          height: 0.5px;
          background: #e5e7eb;
          margin: 1.25rem 0;
        }

        .back-link {
          display: block;
          text-align: center;
          font-size: clamp(12px, 3vw, 13px);
          color: #3b4fc8;
          text-decoration: none;
          cursor: pointer;
          padding: 4px 0;
          transition: text-decoration 0.2s;
        }

        .back-link:hover {
          text-decoration: underline;
        }

        @media (max-width: 360px) {
          .options {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
