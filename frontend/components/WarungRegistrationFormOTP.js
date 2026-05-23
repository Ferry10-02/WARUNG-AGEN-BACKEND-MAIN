import { useState } from 'react';
import { apiFetch, saveAuth } from '../lib/api';
import Image from 'next/image';

export default function WarungRegistrationFormOTP() {
  const [step, setStep] = useState(1); // 1: Register, 2: OTP Verify, 3: Profile, 4: Success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [userId, setUserId] = useState('');

  // Step 1: Basic Info
  const [namaDep, setNamaDepan] = useState('');
  const [namaBel, setNamaBelakang] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Step 2: OTP Verification
  const [otp, setOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);

  // Step 3: Profile Details
  const [jeniKelamin, setJenisKelamin] = useState('laki-laki');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [namaWarung, setNamaWarung] = useState('');
  const [alamat, setAlamat] = useState('');
  const [jenisWarung, setJenisWarung] = useState('');
  const [tahunBerdiri, setTahunBerdiri] = useState('');

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/api/auth/register/warung/otp', {
        method: 'POST',
        body: {
          nama_depan: namaDep,
          nama_belakang: namaBel,
          email,
          password,
        },
      });

      setUserId(data.userId);
      setOtpTimer(300); // 5 minutes
      setStep(2);
      startOtpTimer();
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat registrasi');
    } finally {
      setLoading(false);
    }
  };

  const startOtpTimer = () => {
    let timeLeft = 300;
    const interval = setInterval(() => {
      timeLeft--;
      setOtpTimer(timeLeft);
      if (timeLeft <= 0) {
        clearInterval(interval);
        setError('OTP sudah expired, silakan kirim ulang');
      }
    }, 1000);
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiFetch('/api/auth/verify-otp', {
        method: 'POST',
        body: {
          email,
          otp,
        },
      });

      setAccessToken(data.accessToken);
      localStorage.setItem('_temp_token', data.accessToken);
      setStep(3);
    } catch (err) {
      setError(err.message || 'OTP tidak valid');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setLoading(true);

    try {
      await apiFetch('/api/auth/resend-otp', {
        method: 'POST',
        body: { email },
      });

      setOtp('');
      setOtpTimer(300);
      startOtpTimer();
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal mengirim ulang OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleStep3Submit = async (e) => {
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
          jenis_kelamin: jeniKelamin,
          tanggal_lahir: tanggalLahir,
        },
        token,
      });

      saveAuth(token, 'warung');
      localStorage.removeItem('_temp_token');
      setStep(4);
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat melengkapi profil');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="registration-wrapper">
      <div className="registration-container">
        {/* Logo Area */}
        <div className="logo-area-header">
          <Image 
            src="/images/logo-platform.svg" 
            alt="Platform Distribusi" 
            width={32} 
            height={32}
            priority
          />
          <span className="logo-text-header">Platform Distribusi</span>
        </div>

        {/* Header */}
        <div className="reg-header">
          <i className="ti ti-store"></i>
          <h1>Lengkapi Profil</h1>
        </div>

        {/* Stepper */}
        <div className="reg-stepper">
          <div className="step">
            <div className={`step-circle ${step >= 1 ? 'active' : 'inactive'}`}>
              {step > 1 ? <i className="ti ti-check"></i> : '1'}
            </div>
            <span className={`step-label ${step >= 1 ? 'active' : 'inactive'}`}>Daftar</span>
          </div>
          <div className={`step-line ${step > 1 ? 'done' : ''}`}></div>
          <div className="step">
            <div className={`step-circle ${step >= 2 ? 'active' : 'inactive'}`}>
              {step > 2 ? <i className="ti ti-check"></i> : '2'}
            </div>
            <span className={`step-label ${step >= 2 ? 'active' : 'inactive'}`}>Verifikasi</span>
          </div>
          <div className={`step-line ${step > 2 ? 'done' : ''}`}></div>
          <div className="step">
            <div className={`step-circle ${step >= 3 ? 'active' : 'inactive'}`}>
              {step > 3 ? <i className="ti ti-check"></i> : '3'}
            </div>
            <span className={`step-label ${step >= 3 ? 'active' : 'inactive'}`}>Profil</span>
          </div>
        </div>

        {/* Content */}
        <div className="reg-content">
          {/* Step 1: Register */}
          {step === 1 && (
            <form onSubmit={handleStep1Submit}>
              <p className="panel-title">Daftar Warung</p>
              <p className="panel-sub">Buat akun warung dengan email Anda</p>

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

              <div className="form-group">
                <label className="form-label">Password *</label>
                <input
                  className="form-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kata sandi (minimal 6 karakter)"
                  minLength="6"
                  required
                />
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="reg-footer">
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                >
                  Lanjutkan <i className="ti ti-arrow-right"></i>
                </button>
              </div>
            </form>
          )}

          {/* Step 2: OTP Verification */}
          {step === 2 && (
            <form onSubmit={handleOtpSubmit}>
              <p className="panel-title">Verifikasi Email</p>
              <p className="panel-sub">Kode OTP telah dikirim ke {email}</p>

              <div className="otp-info">
                <p>Masukkan kode OTP 6 digit yang telah kami kirimkan</p>
              </div>

              <div className="form-group">
                <label className="form-label">Kode OTP *</label>
                <input
                  className="form-input otp-input"
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength="6"
                  required
                  style={{ fontSize: '24px', letterSpacing: '8px', textAlign: 'center' }}
                />
              </div>

              <div className="otp-timer">
                {otpTimer > 0 ? (
                  <p>⏱️ Kode berlaku {formatTime(otpTimer)}</p>
                ) : (
                  <p className="expired">OTP sudah expired</p>
                )}
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="reg-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleResendOtp}
                  disabled={loading || otpTimer === 0}
                >
                  Kirim Ulang
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading || otp.length !== 6}
                >
                  Verifikasi <i className="ti ti-check"></i>
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Complete Profile */}
          {step === 3 && (
            <form onSubmit={handleStep3Submit}>
              <p className="panel-title">Informasi Lengkap</p>
              <p className="panel-sub">Lengkapi data profil Anda untuk aktivasi fitur</p>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Jenis Kelamin *</label>
                  <div className="radio-group">
                    <label className="radio-option">
                      <input
                        type="radio"
                        name="gender"
                        value="laki-laki"
                        checked={jeniKelamin === 'laki-laki'}
                        onChange={(e) => setJenisKelamin(e.target.value)}
                      />
                      Laki-laki
                    </label>
                    <label className="radio-option">
                      <input
                        type="radio"
                        name="gender"
                        value="perempuan"
                        checked={jeniKelamin === 'perempuan'}
                        onChange={(e) => setJenisKelamin(e.target.value)}
                      />
                      Perempuan
                    </label>
                  </div>
                </div>
              </div>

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
                <label className="form-label">Nama Warung *</label>
                <input
                  className="form-input"
                  type="text"
                  value={namaWarung}
                  onChange={(e) => setNamaWarung(e.target.value)}
                  placeholder="Nama warung..."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Alamat Warung *</label>
                <textarea
                  className="form-textarea"
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Alamat lengkap..."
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
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Memproses...' : 'Selesai'} <i className="ti ti-check"></i>
                </button>
              </div>
            </form>
          )}

          {/* Step 4: Success */}
          {step === 4 && (
            <div className="success-box">
              <div className="success-icon">
                <i className="ti ti-circle-check"></i>
              </div>
              <p className="panel-title">Registrasi Berhasil!</p>
              <p className="panel-sub">Profil Anda telah terdaftar. Menunggu persetujuan dari admin sebelum dapat login.</p>
              <div className="reg-footer" style={{ justifyContent: 'center' }}>
                <a href="/" className="btn-primary" style={{ textDecoration: 'none' }}>
                  Kembali ke Login <i className="ti ti-arrow-right"></i>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .logo-area-header {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 1rem 2rem;
          border-bottom: 1px solid #f0f0f0;
        }

        .logo-area-header img {
          width: 32px;
          height: 32px;
          flex-shrink: 0;
        }

        .logo-text-header {
          font-size: 14px;
          font-weight: 500;
          color: #1a2057;
        }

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
          overflow-x: auto;
        }

        .step {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: max-content;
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
          white-space: nowrap;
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
          min-width: 30px;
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

        .otp-info {
          background: #f0f0f8;
          padding: 1rem;
          border-radius: 6px;
          margin-bottom: 1.5rem;
          text-align: center;
          color: #666;
          font-size: 14px;
        }

        .otp-timer {
          text-align: center;
          margin: 1rem 0;
          font-size: 13px;
          color: #666;
        }

        .otp-timer .expired {
          color: #c00;
          font-weight: 600;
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
            padding: 1rem;
            gap: 0;
          }

          .step-line {
            margin: 0 0.5rem;
            min-width: 15px;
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
