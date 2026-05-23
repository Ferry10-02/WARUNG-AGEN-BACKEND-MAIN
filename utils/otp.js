// Generate random 6-digit OTP
exports.generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Set OTP expiry to 5 minutes from now
exports.getOTPExpiry = () => {
  return new Date(Date.now() + 5 * 60 * 1000);
};

// Check if OTP is expired
exports.isOTPExpired = (expiredAt) => {
  return new Date() > new Date(expiredAt);
};

// Send OTP via email
exports.sendOTPEmail = async (transporter, email, otp) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"WARUNG AGEN" <noreply@waruangen.com>',
      to: email,
      subject: 'Kode OTP Verifikasi Registrasi',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; background: #f5f5f5; }
              .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 2rem; border-radius: 8px; }
              .header { text-align: center; margin-bottom: 2rem; border-bottom: 2px solid #2d2d6b; padding-bottom: 1rem; }
              .header h1 { color: #2d2d6b; margin: 0; }
              .content { text-align: center; }
              .otp-box { background: #f0f0f8; border: 2px solid #2d2d6b; border-radius: 8px; padding: 2rem; margin: 2rem 0; }
              .otp-box h2 { margin: 0 0 1rem 0; color: #666; font-size: 14px; text-transform: uppercase; }
              .otp-box .otp-code { font-size: 48px; font-weight: bold; color: #2d2d6b; letter-spacing: 8px; margin: 1rem 0; font-family: monospace; }
              .info { color: #666; font-size: 14px; margin: 1rem 0; }
              .footer { text-align: center; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #ddd; color: #999; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>WARUNG AGEN</h1>
              </div>
              <div class="content">
                <p>Halo,</p>
                <p>Terima kasih telah mendaftar di WARUNG AGEN. Gunakan kode OTP berikut untuk memverifikasi email Anda:</p>
                <div class="otp-box">
                  <h2>Kode OTP Anda</h2>
                  <div class="otp-code">${otp}</div>
                </div>
                <div class="info">
                  <p><strong>⏰ Kode ini berlaku selama 5 menit</strong></p>
                  <p>Jangan bagikan kode ini kepada siapapun. Tim kami tidak akan pernah meminta kode OTP Anda.</p>
                </div>
              </div>
              <div class="footer">
                <p>© 2026 WARUNG AGEN. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `
    });
    return { success: true };
  } catch (err) {
    console.error('Error sending OTP email:', err);
    throw new Error('Gagal mengirim email OTP');
  }
};
