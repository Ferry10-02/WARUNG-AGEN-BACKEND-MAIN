import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import WarungLayout from '../components/WarungLayout';
import { apiFetch, getAuth } from '../lib/api';

export default function ProfilWarung() {
  const router = useRouter();
  const [warung, setWarung] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [stats, setStats] = useState(null);

  const [formData, setFormData] = useState({
    nama_warung: '',
    deskripsi: '',
    alamat: '',
    no_hp: '',
    telepon: '',
    jam_buka: '',
    jam_tutup: '',
    jenis_warung: '',
    wilayah: '',
    foto_warung: ''
  });

  useEffect(() => {
    fetchWarungData();
  }, []);

  const fetchWarungData = async () => {
    try {
      setLoading(true);
      const auth = getAuth();
      if (!auth) {
        router.push('/');
        return;
      }

      const response = await apiFetch('/api/warung/me', {
        method: 'GET',
        token: auth.token
      });

      if (response) {
        setWarung(response);
        setFormData({
          nama_warung: response.nama_warung || '',
          deskripsi: response.deskripsi || '',
          alamat: response.alamat || '',
          no_hp: response.no_hp || '',
          telepon: response.telepon || response.no_hp || '',
          jam_buka: response.jam_buka || '',
          jam_tutup: response.jam_tutup || '',
          jenis_warung: response.jenis_warung || '',
          wilayah: response.wilayah || '',
          foto_warung: response.foto_warung || ''
        });
        setPhotoPreview(response.foto_warung || null);
      }

      setError(null);

      // Fetch dashboard stats - but don't let it block the page if it fails
      try {
        const statsRes = await apiFetch('/api/warung/dashboard-stats', {
          method: 'GET',
          token: auth.token
        });
        if (statsRes) {
          setStats(statsRes);
        }
      } catch (statsErr) {
        console.log('Stats not available:', statsErr.message);
        // Don't set error - just skip stats loading
      }
    } catch (err) {
      setError('Gagal memuat data profil: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
        setFormData(prev => ({
          ...prev,
          foto_warung: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const auth = getAuth();

      const response = await apiFetch('/api/warung/me', {
        method: 'PUT',
        body: formData,
        token: auth.token
      });

      if (response) {
        setWarung(response);
        setEditMode(false);
        alert('✅ Profil berhasil diperbarui!');
      } else {
        alert('❌ Gagal memperbarui profil');
      }
    } catch (err) {
      alert('Error: ' + err.message);
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <WarungLayout>
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      </WarungLayout>
    );
  }

  return (
    <WarungLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-slate-900">Profil Toko</h1>
              <p className="text-slate-600 mt-2">Kelola informasi dan pengaturan toko Anda</p>
            </div>
            {!editMode && (
              <button
                onClick={() => setEditMode(true)}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold"
              >
                ✏️ Edit Profil
              </button>
            )}
          </div>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Profile Card */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl shadow-lg p-8">
                {/* Photo Section */}
                <div className="mb-8 text-center">
                  <div className="relative inline-block">
                    <div className="w-40 h-40 mx-auto rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-purple-100 border-4 border-blue-500 shadow-lg">
                      {photoPreview ? (
                        <img src={photoPreview} alt="Foto Toko" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-5xl">🏪</div>
                      )}
                    </div>
                    {editMode && (
                      <label className="absolute bottom-0 right-0 bg-blue-600 text-white rounded-full p-2 cursor-pointer hover:bg-blue-700 transition">
                        📷
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                  {editMode && (
                    <p className="text-sm text-slate-500 mt-3">Klik kamera untuk mengubah foto</p>
                  )}
                </div>

                {/* Form Section */}
                <div className="space-y-6">
                  {/* Nama Warung */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      📝 Nama Warung
                    </label>
                    {editMode ? (
                      <input
                        type="text"
                        name="nama_warung"
                        value={formData.nama_warung}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        placeholder="Masukkan nama warung"
                      />
                    ) : (
                      <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900 font-medium">
                        {formData.nama_warung || '-'}
                      </p>
                    )}
                  </div>

                  {/* Deskripsi */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      📄 Deskripsi Toko
                    </label>
                    {editMode ? (
                      <textarea
                        name="deskripsi"
                        value={formData.deskripsi}
                        onChange={handleInputChange}
                        rows="4"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        placeholder="Masukkan deskripsi toko Anda"
                      />
                    ) : (
                      <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900 whitespace-pre-wrap">
                        {formData.deskripsi || '-'}
                      </p>
                    )}
                  </div>

                  {/* Alamat */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      📍 Alamat
                    </label>
                    {editMode ? (
                      <textarea
                        name="alamat"
                        value={formData.alamat}
                        onChange={handleInputChange}
                        rows="3"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        placeholder="Masukkan alamat lengkap"
                      />
                    ) : (
                      <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900">
                        {formData.alamat || '-'}
                      </p>
                    )}
                  </div>

                  {/* Telepon & Wilayah */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        📱 Telepon / No. HP
                      </label>
                      {editMode ? (
                        <input
                          type="tel"
                          name="no_hp"
                          value={formData.no_hp}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                          placeholder="628xxxxxxxxxx"
                        />
                      ) : (
                        <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900">
                          {formData.no_hp ? (
                            <a href={`https://wa.me/${formData.no_hp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                              {formData.no_hp}
                            </a>
                          ) : '-'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        📍 Wilayah
                      </label>
                      {editMode ? (
                        <input
                          type="text"
                          name="wilayah"
                          value={formData.wilayah}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                          placeholder="Contoh: Kelapa Gading, Jakarta"
                        />
                      ) : (
                        <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900">
                          {formData.wilayah || '-'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Jam Buka & Tutup */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        🕐 Jam Buka
                      </label>
                      {editMode ? (
                        <input
                          type="time"
                          name="jam_buka"
                          value={formData.jam_buka}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        />
                      ) : (
                        <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900">
                          {formData.jam_buka || '-'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        🕐 Jam Tutup
                      </label>
                      {editMode ? (
                        <input
                          type="time"
                          name="jam_tutup"
                          value={formData.jam_tutup}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        />
                      ) : (
                        <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900">
                          {formData.jam_tutup || '-'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Jenis Warung */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      🏷️ Jenis Warung
                    </label>
                    {editMode ? (
                      <select
                        name="jenis_warung"
                        value={formData.jenis_warung}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      >
                        <option value="">Pilih Jenis Warung</option>
                        <option value="makanan">🍜 Makanan</option>
                        <option value="minuman">🥤 Minuman</option>
                        <option value="fashion">👕 Fashion</option>
                        <option value="elektronik">📱 Elektronik</option>
                        <option value="kebutuhan-sehari-hari">🛒 Kebutuhan Sehari-hari</option>
                        <option value="lainnya">🏪 Lainnya</option>
                      </select>
                    ) : (
                      <p className="px-4 py-3 bg-slate-50 rounded-lg text-slate-900 capitalize">
                        {formData.jenis_warung || '-'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                {editMode && (
                  <div className="flex gap-4 mt-8 pt-8 border-t border-slate-200">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold disabled:opacity-50"
                    >
                      {saving ? '⏳ Menyimpan...' : '✅ Simpan Perubahan'}
                    </button>
                    <button
                      onClick={() => {
                        setEditMode(false);
                        setFormData({
                          nama_warung: warung?.nama_warung || '',
                          deskripsi: warung?.deskripsi || '',
                          alamat: warung?.alamat || '',
                          no_hp: warung?.no_hp || '',
                          telepon: warung?.telepon || warung?.no_hp || '',
                          jam_buka: warung?.jam_buka || '',
                          jam_tutup: warung?.jam_tutup || '',
                          jenis_warung: warung?.jenis_warung || '',
                          wilayah: warung?.wilayah || '',
                          foto_warung: warung?.foto_warung || ''
                        });
                        setPhotoPreview(warung?.foto_warung || null);
                      }}
                      disabled={saving}
                      className="flex-1 px-6 py-3 bg-slate-400 text-white rounded-lg hover:bg-slate-500 transition font-semibold disabled:opacity-50"
                    >
                      ❌ Batal
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Stats Sidebar */}
            <div className="lg:col-span-1">
              {/* Status Card */}
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-2xl shadow-lg p-6 mb-6">
                <div className="text-center">
                  <div className="text-5xl mb-3">✅</div>
                  <p className="text-blue-100 mb-2">Status Toko</p>
                  <p className="text-2xl font-bold">{warung?.status === 'aktif' ? 'AKTIF' : 'NONAKTIF'}</p>
                </div>
              </div>

              {/* Stats Cards */}
              {stats && (
                <>
                  <div className="bg-white rounded-2xl shadow-lg p-6 mb-4 border-l-4 border-green-500">
                    <p className="text-slate-600 text-sm mb-2">📊 Total Pesanan</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.total_orders || 0}</p>
                  </div>

                  <div className="bg-white rounded-2xl shadow-lg p-6 mb-4 border-l-4 border-orange-500">
                    <p className="text-slate-600 text-sm mb-2">⏳ Pesanan Menunggu</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.pending_orders || 0}</p>
                  </div>

                  <div className="bg-white rounded-2xl shadow-lg p-6 mb-4 border-l-4 border-purple-500">
                    <p className="text-slate-600 text-sm mb-2">💰 Total Pendapatan</p>
                    <p className="text-2xl font-bold text-slate-900">
                      Rp {(stats.total_revenue || 0).toLocaleString('id-ID')}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl shadow-lg p-6 mb-4 border-l-4 border-pink-500">
                    <p className="text-slate-600 text-sm mb-2">👥 Total Pelanggan</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.total_customers || 0}</p>
                  </div>

                  <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-cyan-500">
                    <p className="text-slate-600 text-sm mb-2">📦 Total Produk</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.total_products || 0}</p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        div {
          animation: fadeIn 0.3s ease-in-out;
        }
      `}</style>
    </WarungLayout>
  );
}
