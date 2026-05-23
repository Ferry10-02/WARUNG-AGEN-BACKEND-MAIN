import { useState } from 'react';
import { apiFetch, saveAuth, getAuth } from '../lib/api';

export default function WarungRegistrationForm() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accessToken, setAccessToken] = useState('');

  // Step 1: Data Pemilik
  const [namaDep, setNamaDepan] = useState('');
  const [namaBel, setNamaBelakang] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('laki-laki');
  const [tanggalLahir, setTanggalLahir] = useState('');

  // Step 2: Data Warung
  const [namaWarung, setNamaWarung] = useState('');
  const [alamat, setAlamat] = useState('');
  const [jenisWarung, setJenisWarung] = useState('');
  const [tahunBerdiri, setTahunBerdiri] = useState('');

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/api/auth/register/warung', {
        method: 'POST',
        body: {
          nama_depan: namaDep,
          nama_belakang: namaBel,
          email,
          password,
          jenis_kelamin: jenisKelamin,
          tanggal_lahir: tanggalLahir,
        },
      });

      // Simpan token di state dan localStorage
      setAccessToken(data.accessToken || '');
      localStorage.setItem('_temp_token', data.accessToken || '');
      setStep(2);
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat registrasi');
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = accessToken || localStorage.getItem('_temp_token');
      
      const data = await apiFetch('/api/auth/warung/complete-profile', {
        method: 'POST',
        body: {
          nama_warung: namaWarung,
          alamat,
          jenis_warung: jenisWarung,
          tahun_berdiri: tahunBerdiri,
        },
        token,
      });

      // Simpan auth setelah berhasil
      saveAuth(token, 'warung');
      localStorage.removeItem('_temp_token');
      setStep(3);
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat melengkapi profil');
    } finally {
      setLoading(false);
    }
  };

  const goToStep2 = () => {
    if (!namaDep || !namaBel || !email || !password) {
      setError('Semua field wajib diisi');
      return;
    }
    setError('');
    setStep(2);
  };

  return (
    <div className="registration-wrapper">
      <div className="registration-container">
        {/* Header */}
        <div className="reg-header">
          <i className="ti ti-user-circle"></i>
          <h1>Lengkapi Profil</h1>
        </div>

        {/* Stepper */}
        <div className="reg-stepper">
          <div className="step">
            <div className={`step-circle ${step >= 1 ? 'active' : 'inactive'}`}>
              {step > 1 ? <i className="ti ti-check"></i> : '1'}
            </div>
            <span className={`step-label ${step >= 1 ? 'active' : 'inactive'}`}>Profil</span>
          </div>
          <div className={`step-line ${step > 1 ? 'done' : ''}`}></div>
          <div className="step">
            <div className={`step-circle ${step >= 2 ? 'active' : 'inactive'}`}>
              {step > 2 ? <i className="ti ti-check"></i> : '2'}
            </div>
            <span className={`step-label ${step >= 2 ? 'active' : 'inactive'}`}>Data Usaha</span>
          </div>
        </div>

        {/* Content */}
        <div className="reg-content">
          {/* Step 1: Data Pemilik */}
          {step === 1 && (
            <form onSubmit={handleStep1Submit}>
              <p className="panel-title">Informasi Pemilik Usaha</p>
              <p className="panel-sub">Lengkapi data pemilik usaha untuk melanjutkan</p>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Nama Depan *</label>
                  <input
                    className="form-input"
                    type="text"
                    value={namaDep}
                    onChange={(e) => setNamaDepan(e.target.value)}
                    placeholder="Nama depan"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Nama Belakang *</label>
                  <input
                    className="form-input"
                    type="text"
                    value={namaBel}
                    onChange={(e) => setNamaBelakang(e.target.value)}
                    placeholder="Nama belakang"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Jenis Kelamin *</label>
                <div className="radio-group">
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="gender"
                      value="laki-laki"
                      checked={jenisKelamin === 'laki-laki'}
                      onChange={(e) => setJenisKelamin(e.target.value)}
                    />
                    Laki-laki
                  </label>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="gender"
                      value="perempuan"
                      checked={jenisKelamin === 'perempuan'}
                      onChange={(e) => setJenisKelamin(e.target.value)}
                    />
                    Perempuan
                  </label>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tanggal Lahir</label>
                  <input
                    className="form-input"
                    type="date"
                    value={tanggalLahir}
                    onChange={(e) => setTanggalLahir(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    className="form-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@domain.com"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Password *</label>
                <input
                  className="form-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kata sandi"
                  required
                />
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="reg-footer">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={goToStep2}
                  disabled={loading}
                >
                  Lanjutkan <i className="ti ti-arrow-right"></i>
                </button>
              </div>
            </form>
          )}

          {/* Step 2: Data Warung */}
          {step === 2 && (
            <form onSubmit={handleStep2Submit}>
              <p className="panel-title">Informasi Usaha</p>
              <p className="panel-sub">Lengkapi data usaha kamu untuk aktivasi fitur</p>

              <div className="form-group">
                <label className="form-label">Nama Usaha *</label>
                <input
                  className="form-input"
                  type="text"
                  value={namaWarung}
                  onChange={(e) => setNamaWarung(e.target.value)}
                  placeholder="Masukkan nama usaha..."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Alamat Usaha *</label>
                <textarea
                  className="form-textarea"
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Masukkan alamat usaha..."
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Jenis Usaha *</label>
                  <select
                    className="form-select"
                    value={jenisWarung}
                    onChange={(e) => setJenisWarung(e.target.value)}
                    required
                  >
                    <option value="">Pilih Jenis Usaha</option>
                    <option>Kuliner / Makanan & Minuman</option>
                    <option>Retail / Toko</option>
                    <option>Jasa</option>
                    <option>Pertanian</option>
                    <option>Teknologi</option>
                    <option>Lainnya</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Tahun Berdiri</label>
                  <input
                    className="form-input"
                    type="number"
                    value={tahunBerdiri}
                    onChange={(e) => setTahunBerdiri(e.target.value)}
                    placeholder="cth. 2020"
                    min="1900"
                    max={new Date().getFullYear()}
                  />
                </div>
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="reg-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setStep(1)}
                  disabled={loading}
                >
                  <i className="ti ti-arrow-left"></i> Kembali
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Memproses...' : 'Selesai'} <i className="ti ti-check"></i>
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Success */}
          {step === 3 && (
            <div className="success-box">
              <div className="success-icon">
                <i className="ti ti-circle-check"></i>
              </div>
              <p className="panel-title">Profil Berhasil Dilengkapi!</p>
              <p className="panel-sub">Data kamu sudah tersimpan. Selamat menggunakan fitur lengkap aplikasi.</p>
              <div className="reg-footer" style={{ justifyContent: 'center' }}>
                <a href="/dashboard-warung" className="btn-primary" style={{ textDecoration: 'none' }}>
                  Ke Dashboard <i className="ti ti-arrow-right"></i>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .registration-wrapper {
          max-width: 900px;
          margin: 0 auto;
          padding: 2rem 1.5rem;
        }

        .registration-container {
          background: #fff;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .reg-header {
          background: #2d2d6b;
          color: #fff;
          padding: 1rem 2rem;
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .reg-header i {
          font-size: 22px;
        }

        .reg-header h1 {
          font-size: 18px;
          font-weight: 500;
          margin: 0;
        }

        .reg-stepper {
          display: flex;
          align-items: center;
          gap: 0;
          padding: 1.5rem 2rem;
          background: #f9f9f9;
          border-bottom: 1px solid #e0e0e0;
        }

        .step {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .step-circle {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 500;
          flex-shrink: 0;
        }

        .step-circle.active,
        .step-circle.done {
          background: #2d2d6b;
          color: #fff;
        }

        .step-circle.inactive {
          background: #e0e0e0;
          color: #999;
        }

        .step-label {
          font-size: 13px;
          font-weight: 500;
        }

        .step-label.active,
        .step-label.done {
          color: #2d2d6b;
        }

        .step-label.inactive {
          color: #999;
        }

        .step-line {
          flex: 1;
          height: 1px;
          background: #e0e0e0;
          margin: 0 1rem;
        }

        .step-line.done {
          background: #2d2d6b;
        }

        .reg-content {
          padding: 2rem;
        }

        .panel-title {
          font-size: 22px;
          font-weight: 500;
          color: #1a1a1a;
          margin: 0 0 0.25rem 0;
        }

        .panel-sub {
          font-size: 14px;
          color: #666;
          margin: 0 0 2rem 0;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.25rem;
          margin-bottom: 1.25rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 1.25rem;
        }

        .form-label {
          font-size: 13px;
          font-weight: 500;
          color: #666;
        }

        .form-input,
        .form-textarea,
        .form-select {
          padding: 10px 14px;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-size: 15px;
          background: #fff;
          color: #1a1a1a;
          outline: none;
          font-family: inherit;
          transition: border-color 0.15s;
        }

        .form-input:focus,
        .form-textarea:focus,
        .form-select:focus {
          border-color: #2d2d6b;
          box-shadow: 0 0 0 2px rgba(45, 45, 107, 0.12);
        }

        .form-textarea {
          resize: vertical;
          min-height: 90px;
        }

        .form-select {
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 12px center;
          padding-right: 36px;
        }

        .radio-group {
          display: flex;
          gap: 2rem;
          margin-top: 4px;
        }

        .radio-option {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          font-size: 15px;
          color: #1a1a1a;
        }

        .radio-option input[type='radio'] {
          accent-color: #2d2d6b;
          width: 18px;
          height: 18px;
          cursor: pointer;
        }

        .error-message {
          background: #fee;
          color: #c00;
          padding: 12px;
          border-radius: 6px;
          font-size: 14px;
          margin: 1rem 0;
          border-left: 3px solid #c00;
        }

        .reg-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 2rem;
          padding-top: 1.5rem;
          border-top: 1px solid #e0e0e0;
        }

        .btn-primary,
        .btn-secondary {
          padding: 10px 28px;
          border-radius: 6px;
          font-size: 15px;
          font-weight: 500;
          cursor: pointer;
          font-family: inherit;
          transition: opacity 0.15s;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: none;
        }

        .btn-primary {
          background: #2d2d6b;
          color: #fff;
          text-decoration: none;
        }

        .btn-primary:hover:not(:disabled) {
          opacity: 0.88;
        }

        .btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .btn-secondary {
          background: transparent;
          color: #2d2d6b;
          border: 1px solid #2d2d6b;
        }

        .btn-secondary:hover:not(:disabled) {
          background: #f0f0f8;
        }

        .btn-secondary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .success-box {
          text-align: center;
          padding: 3rem 2rem;
        }

        .success-icon {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: #e1f5ee;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1.5rem;
          font-size: 36px;
          color: #0f6e56;
        }

        .success-box .panel-title {
          margin-bottom: 0.5rem;
        }

        .success-box .panel-sub {
          margin-bottom: 2rem;
        }

        @media (max-width: 768px) {
          .form-row {
            grid-template-columns: 1fr;
          }

          .reg-stepper {
            padding: 1rem 1.5rem;
          }

          .reg-content {
            padding: 1.5rem;
          }

          .radio-group {
            flex-direction: column;
            gap: 1rem;
          }
        }
      `}</style>
    </div>
  );
}
