import { useState } from 'react';
import { apiFetch, saveAuth } from '../lib/api';
import AgenRegistrationFormOTP from '../components/AgenRegistrationFormOTP';
import WarungRegistrationFormOTP from '../components/WarungRegistrationFormOTP';
import RegisterAccountTypeSelector from '../components/RegisterAccountTypeSelector';

export default function RegisterPage() {
  const [accountType, setAccountType] = useState(''); // '' | 'agen' | 'warung'

  // Jika belum pilih tipe akun
  if (!accountType) {
    return <RegisterAccountTypeSelector onSelectType={setAccountType} />;
  }

  // Jika daftar sebagai Agen (OTP-based registration)
  if (accountType === 'agen') {
    return (
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => setAccountType('')}
          style={{
            position: 'absolute',
            top: '1rem',
            left: '1rem',
            background: 'none',
            border: 'none',
            color: '#2d2d6b',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            zIndex: 10,
          }}
        >
          ← Kembali
        </button>
        <AgenRegistrationFormOTP />
      </div>
    );
  }

  // Jika daftar sebagai Warung (OTP-based registration)
  if (accountType === 'warung') {
    return (
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => setAccountType('')}
          style={{
            position: 'absolute',
            top: '1rem',
            left: '1rem',
            background: 'none',
            border: 'none',
            color: '#2d2d6b',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            zIndex: 10,
          }}
        >
          ← Kembali
        </button>
        <WarungRegistrationFormOTP />
      </div>
    );
  }
}



