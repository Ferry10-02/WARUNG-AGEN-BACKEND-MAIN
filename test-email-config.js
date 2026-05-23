require('dotenv').config();
const transporter = require('./config/mailer');

console.log('🔍 Testing Email Configuration...\n');
console.log('Environment Variables:');
console.log('- GMAIL_USER:', process.env.GMAIL_USER ? '✓ Set' : '✗ Not set');
console.log('- GMAIL_PASSWORD:', process.env.GMAIL_PASSWORD ? '✓ Set' : '✗ Not set');
console.log('');

// Test connection
transporter.verify((error, success) => {
  if (error) {
    console.log('❌ Email Configuration Error:');
    console.log(error.message);
    console.log('\n💡 Kemungkinan masalah:');
    console.log('1. GMAIL_USER atau GMAIL_PASSWORD tidak benar');
    console.log('2. Gmail App Password tidak valid');
    console.log('3. Firewall/ISP memblokir koneksi SMTP');
    process.exit(1);
  } else {
    console.log('✅ Email Service Ready!');
    console.log('   Status:', success);
    
    // Test sending email
    console.log('\n📧 Sending test email...');
    transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: process.env.GMAIL_USER, // Send to self for testing
      subject: 'Test OTP Email',
      html: `
        <html>
          <body style="font-family: Arial; text-align: center; padding: 2rem;">
            <h1>Test Email Berhasil!</h1>
            <p>Jika Anda menerima email ini, maka konfigurasi Gmail sudah benar.</p>
            <div style="background: #f0f0f8; border: 2px solid #2d2d6b; padding: 2rem; margin: 1rem 0; border-radius: 8px;">
              <h2 style="color: #2d2d6b; margin: 0;">123456</h2>
            </div>
            <p style="color: #666; font-size: 14px;">Ini adalah contoh OTP code.</p>
          </body>
        </html>
      `
    }, (err, info) => {
      if (err) {
        console.log('❌ Test email failed:', err.message);
        process.exit(1);
      } else {
        console.log('✅ Test email sent successfully!');
        console.log('   Response:', info.response);
        console.log('\n✨ Email configuration is working correctly!');
        process.exit(0);
      }
    });
  }
});
