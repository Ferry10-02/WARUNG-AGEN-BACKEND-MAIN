const db = require('./config/db');

(async () => {
  try {
    // Add foto column to users table
    try {
      await db.query('ALTER TABLE users ADD COLUMN foto VARCHAR(255) DEFAULT NULL AFTER password');
      console.log('✅ Kolom foto berhasil ditambahkan ke tabel users');
    } catch (err) {
      if (err.message.includes('Duplicate column')) {
        console.log('⚠️ Kolom foto sudah ada');
      } else {
        throw err;
      }
    }

    // Add foto_profile column to agens table
    try {
      await db.query('ALTER TABLE agens ADD COLUMN foto_profile VARCHAR(255) DEFAULT NULL');
      console.log('✅ Kolom foto_profile berhasil ditambahkan ke tabel agens');
    } catch (err) {
      if (err.message.includes('Duplicate column')) {
        console.log('⚠️ Kolom foto_profile sudah ada');
      } else {
        throw err;
      }
    }

    console.log('✅ Database migration selesai');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
})();
