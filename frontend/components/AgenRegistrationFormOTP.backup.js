import { useState, useEffect } from 'react';
import { apiFetch, saveAuth } from '../lib/api';
import { useRouter } from 'next/router';
import Image from 'next/image';

export default function AgenRegistrationFormOTP() {
  const router = useRouter();
  const [step, setStep] = useState(1); // 1: Personal Info, 2: OTP Verification, 3: Agen Profile
  const [formData, setFormData] = useState({
    nama_depan: '',
    nama_belakang: '',
    jenis_kelamin: '',
    tanggal_lahir: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [otp, setOtp] = useState('');
  const [token, setToken] = useState(''); // Token untuk persistence antar step
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [otpTimer, setOtpTimer] = useState(300); // 5 menit
  const [canResend, setCanResend] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);

  // Step 3: Agen Profile
  const [agenData, setAgenData] = useState({
    nama_agen: '',
    alamat: '',
    no_telp: '',
  });

  // OTP Timer
  useEffect(() => {
    if (step === 2 && otpTimer > 0) {
      const timer = setTimeout(() => setOtpTimer(otpTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
    if (otpTimer === 0 && step === 2) {
      setError('OTP telah kadaluarsa. Silakan minta kode baru.');
    }
  }, [otpTimer, step]);

  // Resend Timer
  useEffect(() => {
    if (!canResend && resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
    if (resendTimer === 0) {
      setCanResend(true);
    }
  }, [resendTimer, canResend]);

  // Load token from localStorage when component mounts
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleAgenDataChange = (e) => {
    const { name, value } = e.target;
    setAgenData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  // Step 1: Register
  const handleStep1 = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.nama_depan || !formData.nama_belakang || !formData.jenis_kelamin || !formData.tanggal_lahir) {
      setError('Semua field data personal harus diisi');
      setLoading(false);
      return;
    }

    if (!formData.email) {
      setError('Email harus diisi');
      setLoading(false);
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      setError('Password minimal 6 karakter');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirm_password) {
      setError('Password tidak cocok');
      setLoading(false);
      return;
    }

    try {
      const response = await apiFetch('/api/auth/register/agen/step1', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nama_depan: formData.nama_depan,
          nama_belakang: formData.nama_belakang,
          jenis_kelamin: formData.jenis_kelamin,
          tanggal_lahir: formData.tanggal_lahir,
          email: formData.email,
          password: formData.password,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Gagal mendaftar');
      }

      const data = await response.json();
      
      // Save token to localStorage
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setOtpTimer(300);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!otp) {
      setError('Kode OTP harus diisi');
      setLoading(false);
      return;
    }

    if (otp.length !== 6) {
      setError('Kode OTP harus 6 digit');
      setLoading(false);
      return;
    }

    try {
      const response = await apiFetch('/api/auth/register/agen/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          otp: otp,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Kode OTP tidak valid');
      }

      const data = await response.json();
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOTP = async () => {
    setError('');
    setLoading(true);
    setCanResend(false);
    setResendTimer(60);

    try {
      const response = await apiFetch('/api/auth/register/agen/step1', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nama_depan: formData.nama_depan,
          nama_belakang: formData.nama_belakang,
          jenis_kelamin: formData.jenis_kelamin,
          tanggal_lahir: formData.tanggal_lahir,
          email: formData.email,
          password: formData.password,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Gagal mengirim ulang OTP');
      }

      const data = await response.json();
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setOtpTimer(300);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Complete Profile
  const handleCompleteProfile = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!agenData.nama_agen || !agenData.alamat || !agenData.no_telp) {
      setError('Semua field profil agen harus diisi');
      setLoading(false);
      return;
    }

    try {
      const response = await apiFetch('/api/auth/agen/complete-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          nama_agen: agenData.nama_agen,
          alamat: agenData.alamat,
          no_telp: agenData.no_telp,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Gagal melengkapi profil');
      }

      const data = await response.json();
      
      // Save auth
      saveAuth(data.token, data.user);
      setSuccess(true);

      // Redirect ke dashboard agen setelah 2 detik
      setTimeout(() => {
        router.push('/dashboard-agen');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // STEP 1: Personal Information & Email
  if (step === 1) {
    return (
      <div className="container">
        <div className="card card-padding" style={{ maxWidth: 620, margin: '0 auto' }}>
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

          <div className="progress-header">
            <h1 className="page-title">Daftar Sebagai Agen</h1>
            <p className="progress-text">Step 1 dari 3: Data Personal</p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleStep1}>
            <div className="form-row">
              <div className="form-group">
                <label>Nama Depan *</label>
                <input
                  type="text"
                  name="nama_depan"
                  value={formData.nama_depan}
                  onChange={handleInputChange}
                  placeholder="Contoh: Ahmad"
                  required
                />
              </div>
              <div className="form-group">
                <label>Nama Belakang *</label>
                <input
                  type="text"
                  name="nama_belakang"
                  value={formData.nama_belakang}
                  onChange={handleInputChange}
                  placeholder="Contoh: Wijaya"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Jenis Kelamin *</label>
                <select
                  name="jenis_kelamin"
                  value={formData.jenis_kelamin}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">-- Pilih --</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
              <div className="form-group">
                <label>Tanggal Lahir *</label>
                <input
                  type="date"
                  name="tanggal_lahir"
                  value={formData.tanggal_lahir}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="email@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label>Password *</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Minimal 6 karakter"
                required
              />
            </div>

            <div className="form-group">
              <label>Konfirmasi Password *</label>
              <input
                type="password"
                name="confirm_password"
                value={formData.confirm_password}
                onChange={handleInputChange}
                placeholder="Konfirmasi password"
                required
              />
            </div>

            <div className="button-group">
              <button
                type="submit"
                disabled={loading}
                className="primary"
              >
                {loading ? 'Memproses...' : 'Lanjut ke Verifikasi OTP'}
              </button>
            </div>
          </form>

          <style jsx>{`
            .logo-area-header {
              display: flex;
              align-items: center;
              gap: 8px;
              margin-bottom: 1.5rem;
              padding-bottom: 1rem;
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

            .progress-header {
              margin-bottom: 2rem;
            }

            .progress-text {
              font-size: 13px;
              color: #666;
              margin: 0.5rem 0 0 0;
            }

            .form-row {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 1rem;
            }

            .form-group {
              margin-bottom: 1rem;
            }

            .form-group label {
              display: block;
              font-size: 14px;
              font-weight: 500;
              margin-bottom: 0.5rem;
              color: #1a1a1a;
            }

            .form-group input,
            .form-group select {
              width: 100%;
              padding: 0.75rem;
              border: 1px solid #ddd;
              border-radius: 4px;
              font-size: 14px;
              font-family: inherit;
              transition: border-color 0.3s;
            }

            .form-group input:focus,
            .form-group select:focus {
              outline: none;
              border-color: #2d2d6b;
              background: #f9f9fb;
            }

            .error-message {
              background: #fee;
              color: #c33;
              padding: 0.75rem 1rem;
              border-radius: 4px;
              margin-bottom: 1.5rem;
              font-size: 14px;
            }

            .button-group {
              display: flex;
              gap: 1rem;
              margin-top: 1.5rem;
            }

            .button-group button {
              flex: 1;
              padding: 0.75rem 1.5rem;
              border: none;
              border-radius: 4px;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              transition: all 0.3s;
            }

            .button-group .primary {
              background: #2d2d6b;
              color: white;
            }

            .button-group .primary:hover:not(:disabled) {
              background: #1a1a45;
              transform: translateY(-1px);
            }

            .button-group .primary:disabled {
              background: #999;
              cursor: not-allowed;
            }

            @media (max-width: 768px) {
              .form-row {
                grid-template-columns: 1fr;
              }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // STEP 2: OTP Verification
  if (step === 2) {
    const minutes = Math.floor(otpTimer / 60);
    const seconds = otpTimer % 60;
    const isExpired = otpTimer === 0;

    return (
      <div className="container">
        <div className="card card-padding" style={{ maxWidth: 620, margin: '0 auto' }}>
          <div className="progress-header">
            <h1 className="page-title">Verifikasi Email</h1>
            <p className="progress-text">Step 2 dari 3: Masukkan Kode OTP</p>
          </div>

          <div className="info-box">
            <p>Kami telah mengirimkan kode OTP ke email <strong>{formData.email}</strong></p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleVerifyOTP}>
            <div className="form-group">
              <label>Kode OTP (6 Digit) *</label>
              <input
                type="text"
                maxLength="6"
                inputMode="numeric"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, ''));
                  setError('');
                }}
                placeholder="000000"
                disabled={isExpired}
                className="otp-input"
                required
              />
            </div>

            <div className="timer-info">
              {isExpired ? (
                <span className="expired">Kode OTP telah kadaluarsa</span>
              ) : (
                <span className="timer">
                  Kode berlaku dalam {minutes}:{seconds.toString().padStart(2, '0')}
                </span>
              )}
            </div>

            <div className="button-group">
              <button
                type="submit"
                disabled={loading || isExpired}
                className="primary"
              >
                {loading ? 'Memverifikasi...' : 'Verifikasi OTP'}
              </button>
            </div>
          </form>

          <div className="resend-section">
            <p>Tidak menerima kode?</p>
            <button
              type="button"
              disabled={!canResend || loading}
              onClick={handleResendOTP}
              className="resend-button"
            >
              {canResend
                ? 'Kirim Ulang Kode'
                : `Kirim Ulang dalam ${resendTimer}s`}
            </button>
          </div>

          <style jsx>{`
            .progress-header {
              margin-bottom: 2rem;
            }

            .progress-text {
              font-size: 13px;
              color: #666;
              margin: 0.5rem 0 0 0;
            }

            .info-box {
              background: #f0f4ff;
              border: 1px solid #d0deff;
              border-radius: 4px;
              padding: 1rem;
              margin-bottom: 1.5rem;
              font-size: 14px;
              color: #333;
            }

            .info-box p {
              margin: 0;
            }

            .form-group {
              margin-bottom: 1rem;
            }

            .form-group label {
              display: block;
              font-size: 14px;
              font-weight: 500;
              margin-bottom: 0.5rem;
              color: #1a1a1a;
            }

            .form-group input {
              width: 100%;
              padding: 0.75rem;
              border: 2px solid #ddd;
              border-radius: 4px;
              font-size: 28px;
              letter-spacing: 0.5em;
              text-align: center;
              font-family: monospace;
              font-weight: bold;
              transition: border-color 0.3s;
            }

            .form-group input:focus {
              outline: none;
              border-color: #2d2d6b;
              background: #f9f9fb;
            }

            .form-group input:disabled {
              background: #f5f5f5;
              color: #999;
            }

            .timer-info {
              text-align: center;
              font-size: 13px;
              margin-bottom: 1.5rem;
            }

            .timer {
              color: #2d2d6b;
              font-weight: 600;
            }

            .expired {
              color: #c33;
              font-weight: 600;
            }

            .error-message {
              background: #fee;
              color: #c33;
              padding: 0.75rem 1rem;
              border-radius: 4px;
              margin-bottom: 1.5rem;
              font-size: 14px;
            }

            .button-group {
              display: flex;
              gap: 1rem;
              margin-bottom: 1.5rem;
            }

            .button-group button {
              flex: 1;
              padding: 0.75rem 1.5rem;
              border: none;
              border-radius: 4px;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              transition: all 0.3s;
            }

            .button-group .primary {
              background: #2d2d6b;
              color: white;
            }

            .button-group .primary:hover:not(:disabled) {
              background: #1a1a45;
              transform: translateY(-1px);
            }

            .button-group .primary:disabled {
              background: #999;
              cursor: not-allowed;
            }

            .resend-section {
              text-align: center;
              border-top: 1px solid #ddd;
              padding-top: 1.5rem;
            }

            .resend-section p {
              font-size: 14px;
              color: #666;
              margin: 0 0 0.75rem 0;
            }

            .resend-button {
              background: none;
              border: none;
              color: #2d2d6b;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              text-decoration: underline;
              padding: 0;
              transition: color 0.3s;
            }

            .resend-button:hover:not(:disabled) {
              color: #1a1a45;
            }

            .resend-button:disabled {
              color: #999;
              cursor: not-allowed;
              text-decoration: none;
            }
          `}</style>
        </div>
      </div>
    );
  }

  // STEP 3: Complete Agen Profile
  if (step === 3) {
    if (success) {
      return (
        <div className="container">
          <div className="card card-padding" style={{ maxWidth: 620, margin: '0 auto' }}>
            <div className="success-container">
              <div className="success-icon">✓</div>
              <h1>Registrasi Berhasil!</h1>
              <p>Data profil agen Anda telah tersimpan.</p>
              <p className="subtitle">Mengarahkan ke dashboard...</p>
            </div>

            <style jsx>{`
              .success-container {
                text-align: center;
                padding: 2rem 0;
              }

              .success-icon {
                width: 60px;
                height: 60px;
                background: #2d2d6b;
                color: white;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 36px;
                margin: 0 auto 1.5rem;
                font-weight: bold;
              }

              .success-container h1 {
                margin: 0 0 0.5rem 0;
                color: #2d2d6b;
              }

              .success-container p {
                margin: 0.5rem 0;
                font-size: 14px;
                color: #666;
              }

              .success-container .subtitle {
                color: #999;
                font-size: 13px;
                font-style: italic;
              }
            `}</style>
          </div>
        </div>
      );
    }

    return (
      <div className="container">
        <div className="card card-padding" style={{ maxWidth: 620, margin: '0 auto' }}>
          <div className="progress-header">
            <h1 className="page-title">Lengkapi Profil Agen</h1>
            <p className="progress-text">Step 3 dari 3: Data Agen</p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleCompleteProfile}>
            <div className="form-group">
              <label>Nama Agen *</label>
              <input
                type="text"
                name="nama_agen"
                value={agenData.nama_agen}
                onChange={handleAgenDataChange}
                placeholder="Contoh: Agen Maju Jaya"
                required
              />
            </div>

            <div className="form-group">
              <label>Alamat *</label>
              <textarea
                name="alamat"
                value={agenData.alamat}
                onChange={handleAgenDataChange}
                placeholder="Jalan, Nomor, Kelurahan, Kecamatan, Kota"
                rows="3"
                required
              ></textarea>
            </div>

            <div className="form-group">
              <label>No. Telepon *</label>
              <input
                type="tel"
                name="no_telp"
                value={agenData.no_telp}
                onChange={handleAgenDataChange}
                placeholder="08xxxxxxxxxx"
                required
              />
            </div>

            <div className="button-group">
              <button
                type="submit"
                disabled={loading}
                className="primary"
              >
                {loading ? 'Menyimpan...' : 'Selesaikan Registrasi'}
              </button>
            </div>
          </form>

          <style jsx>{`
            .progress-header {
              margin-bottom: 2rem;
            }

            .progress-text {
              font-size: 13px;
              color: #666;
              margin: 0.5rem 0 0 0;
            }

            .form-group {
              margin-bottom: 1rem;
            }

            .form-group label {
              display: block;
              font-size: 14px;
              font-weight: 500;
              margin-bottom: 0.5rem;
              color: #1a1a1a;
            }

            .form-group input,
            .form-group textarea {
              width: 100%;
              padding: 0.75rem;
              border: 1px solid #ddd;
              border-radius: 4px;
              font-size: 14px;
              font-family: inherit;
              transition: border-color 0.3s;
              box-sizing: border-box;
            }

            .form-group input:focus,
            .form-group textarea:focus {
              outline: none;
              border-color: #2d2d6b;
              background: #f9f9fb;
            }

            .error-message {
              background: #fee;
              color: #c33;
              padding: 0.75rem 1rem;
              border-radius: 4px;
              margin-bottom: 1.5rem;
              font-size: 14px;
            }

            .button-group {
              display: flex;
              gap: 1rem;
              margin-top: 1.5rem;
            }

            .button-group button {
              flex: 1;
              padding: 0.75rem 1.5rem;
              border: none;
              border-radius: 4px;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              transition: all 0.3s;
            }

            .button-group .primary {
              background: #2d2d6b;
              color: white;
            }

            .button-group .primary:hover:not(:disabled) {
              background: #1a1a45;
              transform: translateY(-1px);
            }

            .button-group .primary:disabled {
              background: #999;
              cursor: not-allowed;
            }
          `}</style>
        </div>
      </div>
    );
  }
}
