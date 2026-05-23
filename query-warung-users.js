const db = require('./config/db');

async function getWarungUsers() {
  try {
    const [users] = await db.query('SELECT id, name, email, role FROM users WHERE role = ? LIMIT 5', ['warung']);
    console.log('Warung Users:');
    console.log(JSON.stringify(users, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

getWarungUsers();
