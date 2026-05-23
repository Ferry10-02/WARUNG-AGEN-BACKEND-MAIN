const db = require('./config/db');
(async () => {
  try {
    const [rows] = await db.query('SHOW COLUMNS FROM orders');
    console.log(JSON.stringify(rows, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();
