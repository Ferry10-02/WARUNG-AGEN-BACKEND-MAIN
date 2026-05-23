const mysql = require('mysql2/promise');

async function getOTP() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'warung_agen'
  });

  try {
    const [rows] = await connection.execute(
      "SELECT otp_code FROM warungs WHERE email = ?",
      ['test@warung.com']
    );
    
    if (rows.length > 0) {
      console.log('OTP Code found:', rows[0].otp_code);
      console.log('Full row data:', rows[0]);
    } else {
      console.log('No record found for email: test@warung.com');
      
      // Try to get all records to see what's in the table
      console.log('\n--- Attempting to list all warungs records ---');
      const [allRows] = await connection.execute("SELECT * FROM warungs LIMIT 10");
      console.log('All records (limited to 10):');
      console.log(allRows);
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

getOTP();
