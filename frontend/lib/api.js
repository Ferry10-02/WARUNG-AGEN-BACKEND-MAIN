const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const createApiHeaders = (token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

// Auto-refresh token jika expired
async function refreshAccessToken() {
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include'
    });

    if (!res.ok) {
      // Refresh token juga expired - redirect ke login
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      window.location.href = '/';
      return null;
    }

    const data = await res.json();
    if (data.accessToken) {
      localStorage.setItem('token', data.accessToken);
      return data.accessToken;
    }
    return null;
  } catch (err) {
    console.error('Failed to refresh token:', err);
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    window.location.href = '/';
    return null;
  }
}

export async function apiFetch(path, { method = 'GET', body, token, timeout = 15000 } = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    let currentToken = token;
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: createApiHeaders(currentToken),
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'include',
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    
    // Jika token expired (401), coba refresh dan retry
    if (res.status === 401 && data.message?.includes('Invalid or expired token')) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        // Retry request dengan token baru
        const retryRes = await fetch(`${API_URL}${path}`, {
          method,
          headers: createApiHeaders(newToken),
          body: body ? JSON.stringify(body) : undefined,
          credentials: 'include',
          signal: controller.signal,
        });
        
        const retryData = await retryRes.json().catch(() => ({}));
        if (!retryRes.ok) {
          const error = new Error(retryData.message || 'Terjadi kesalahan jaringan');
          error.status = retryRes.status;
          error.response = retryData;
          throw error;
        }
        return retryData;
      }
      throw new Error('Session expired, silakan login kembali');
    }
    
    if (!res.ok) {
      const error = new Error(data.message || 'Terjadi kesalahan jaringan');
      error.status = res.status;
      error.response = data;
      throw error;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutError = new Error('Waktu tunggu API habis, coba refresh halaman');
      timeoutError.status = 408;
      throw timeoutError;
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const saveAuth = (token, role, nama) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
    localStorage.setItem('nama', nama);
  }
};

export const getAuth = () => {
  if (typeof window === 'undefined') return null;

  return {
    token: localStorage.getItem('token'),
    role: localStorage.getItem('role'),
    nama: localStorage.getItem('nama'),
  };
};
export const logout = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  window.location.href = '/';
};
