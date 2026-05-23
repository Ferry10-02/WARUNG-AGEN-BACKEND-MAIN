const db = require('./config/db');

async function checkWarung() {
  try {
    // Get all warungs with their users
    const [warungs] = await db.query(`
      SELECT u.email, u.password, w.nama_warung, w.id, u.id as userId, u.role
      FROM users u
      JOIN warungs w ON u.id = w.user_id
      LIMIT 5
    `);

    console.log('Available Warung Accounts:');
    console.log('=========================');
    warungs.forEach((w, i) => {
      console.log(`${i + 1}. Email: ${w.email}`);
      console.log(`   Warung: ${w.nama_warung}`);
      console.log(`   Role: ${w.role}`);
      console.log('');
    });

    // Also check customers
    const [customers] = await db.query(`
      SELECT id, warung_id, nama_pelanggan, no_telp, status, total_transaksi, total_belanja
      FROM customers
      LIMIT 5
    `);

    console.log('\nAvailable Customers:');
    console.log('====================');
    if (customers.length > 0) {
      customers.forEach((c, i) => {
        console.log(`${i + 1}. ${c.nama_pelanggan} (${c.no_telp}) - Status: ${c.status}`);
      });
    } else {
      console.log('No customers found');
    }

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit(0);
  }
}

checkWarung();
