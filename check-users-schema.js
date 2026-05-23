const db = require('./config/db');

async function getUsersSchema() {
  try {
    const [columns] = await db.query('DESCRIBE users');
    console.log('Users Table Schema:');
    console.log(JSON.stringify(columns, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

getUsersSchema();
