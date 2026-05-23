import { useState, useEffect } from 'react';
import { getAuth } from '../lib/api';

export default function Debug() {
  const [auth, setAuth] = useState(null);
  const [apiTest, setApiTest] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const authData = getAuth();
    setAuth(authData);
  }, []);

  const testApiCall = async () => {
    setLoading(true);
    try {
      const token = auth?.token;
      console.log('Testing with token:', token);
      console.log('Token prefix:', token?.substring(0, 50) + '...');
      
      const response = await fetch('http://localhost:3000/api/warung/me', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : 'NO_TOKEN',
        },
      });

      const data = await response.json();
      setApiTest({
        status: response.status,
        statusText: response.statusText,
        data,
        headers: {
          'Authorization': token ? `Bearer ${token.substring(0, 50)}...` : 'NO_TOKEN',
        },
      });
    } catch (err) {
      setApiTest({
        error: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>🔍 Debug Page</h1>

      <h2>📦 Auth Data (localStorage)</h2>
      <pre style={{ background: '#f0f0f0', padding: '10px', borderRadius: '5px' }}>
        {JSON.stringify(auth, null, 2)}
      </pre>

      {auth?.token && (
        <div>
          <h3>Token Details:</h3>
          <ul>
            <li><strong>Token length:</strong> {auth.token.length}</li>
            <li><strong>Token prefix:</strong> {auth.token.substring(0, 50)}...</li>
            <li><strong>Role stored:</strong> {auth.role}</li>
          </ul>
        </div>
      )}

      <button
        onClick={testApiCall}
        disabled={loading}
        style={{
          padding: '10px 20px',
          background: '#2ecc71',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer',
        }}
      >
        {loading ? '⏳ Testing...' : '🧪 Test API Call /api/warung/me'}
      </button>

      {apiTest && (
        <div>
          <h2>📊 API Response</h2>
          <pre style={{ background: '#f0f0f0', padding: '10px', borderRadius: '5px' }}>
            {JSON.stringify(apiTest, null, 2)}
          </pre>
        </div>
      )}

      <p style={{ marginTop: '20px' }}>
        <a href="/">← Back to home</a>
      </p>
    </div>
  );
}
