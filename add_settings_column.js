const db = require('./config/db');

(async () => {
  try {
    // Add settings column to users table
    try {
      await db.query('ALTER TABLE users ADD COLUMN settings JSON DEFAULT NULL');
      console.log('✅ Kolom settings berhasil ditambahkan ke tabel users');
    } catch (err) {
      if (err.message.includes('Duplicate column')) {
        console.log('⚠️ Kolom settings sudah ada');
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
