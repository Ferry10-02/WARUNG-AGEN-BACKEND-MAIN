const db = require('./config/db');

(async () => {
  try {
    // Add settings columns to warungs table
    const columns = [
      'email_notif',
      'notif_pesanan',
      'notif_pembayaran',
      'notif_produk',
      'two_factor_enabled',
      'profil_publik',
      'tampilkan_lokasi',
      'tampilkan_jam_operasional'
    ];

    for (const col of columns) {
      try {
        await db.query(`ALTER TABLE warungs ADD COLUMN ${col} BOOLEAN DEFAULT true`);
        console.log(`✅ Kolom ${col} ditambahkan`);
      } catch (err) {
        if (err.message.includes('Duplicate column')) {
          console.log(`⚠️ Kolom ${col} sudah ada`);
        } else {
          throw err;
        }
      }
    }

    console.log('✅ Database settings migration selesai');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
})();
