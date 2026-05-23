const db = require('./config/db');

(async () => {
  const [cols] = await db.query(`
    SELECT COLUMN_NAME 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME='products' AND TABLE_SCHEMA='warung_agen'
    ORDER BY ORDINAL_POSITION
  `);
  
  const columnNames = cols.map(c => c.COLUMN_NAME);
  console.log('\n📊 Database columns in products table:');
  columnNames.forEach((col, i) => {
    console.log(`  ${i + 1}. ${col}`);
  });
  
  console.log('\n🔍 Missing columns (expected but not found):');
  const expectedCols = ['id', 'agen_id', 'warung_id', 'nama_produk', 'harga', 'stok', 'deskripsi', 'kategori_id', 'barcode', 'created_at', 'updated_at'];
  const missing = expectedCols.filter(c => !columnNames.includes(c));
  if (missing.length > 0) {
    missing.forEach(col => console.log(`  ❌ ${col}`));
  } else {
    console.log('  ✅ All expected columns exist');
  }
  
  process.exit(0);
})().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
