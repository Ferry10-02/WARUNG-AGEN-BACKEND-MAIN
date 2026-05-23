const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');
const transporter = require('../config/mailer');
const { generateOTP, getOTPExpiry, isOTPExpired, sendOTPEmail } = require('../utils/otp');

const SALT_ROUNDS = 10;

exports.registerUser = async ({ nama, email, password, role }) => {
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    const error = new Error('Email sudah terdaftar');
    error.status = 400;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const [result] = await userRepository.createUser({ nama, email, password: hashedPassword, role });
  const userId = result.insertId;

  await userRepository.createWallet(userId);

  if (role === 'warung') {
    await userRepository.createWarung(userId);
  } else if (role === 'agen') {
    await userRepository.createAgen(userId, nama);
  }

  return { id: userId, role };
};

exports.registerWarungStep1 = async (payload) => {
  const { email, password, nama_depan, nama_belakang } = payload;
  
  console.log('[registerWarungStep1] Starting registration for email:', email);
  
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    const error = new Error('Email sudah terdaftar');
    error.status = 400;
    throw error;
  }

  // Generate OTP
  const otp = generateOTP();
  const otpExpired = getOTPExpiry();
  console.log('[registerWarungStep1] Generated OTP:', otp, 'Expires at:', otpExpired);

  // Hash password
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // Create user with OTP (not verified yet)
  const userData = {
    nama: `${nama_depan} ${nama_belakang}`,
    email,
    password: hashedPassword,
    role: 'warung',
    nama_depan,
    nama_belakang,
    otp_code: otp,
    otp_expired: otpExpired,
    email_verified: 0
  };

  console.log('[registerWarungStep1] Creating user in database...');
  const [result] = await userRepository.createUser(userData);
  const userId = result.insertId;
  console.log('[registerWarungStep1] User created with ID:', userId);

  // Send OTP to email
  console.log('[registerWarungStep1] Sending OTP email to:', email);
  try {
    await sendOTPEmail(transporter, email, otp);
    console.log('[registerWarungStep1] OTP email sent successfully');
  } catch (emailErr) {
    console.error('[registerWarungStep1] Error sending OTP email:', emailErr);
    throw emailErr;
  }

  return { userId, email, message: 'OTP telah dikirim ke email Anda' };
};

exports.registerAgenStep1 = async (payload) => {
  const { email, password, nama_depan, nama_belakang } = payload;
  
  console.log('[registerAgenStep1] Starting registration for email:', email);
  
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    const error = new Error('Email sudah terdaftar');
    error.status = 400;
    throw error;
  }

  // Generate OTP
  const otp = generateOTP();
  const otpExpired = getOTPExpiry();
  console.log('[registerAgenStep1] Generated OTP:', otp, 'Expires at:', otpExpired);

  // Hash password
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // Create user with OTP (not verified yet)
  const userData = {
    nama: `${nama_depan} ${nama_belakang}`,
    email,
    password: hashedPassword,
    role: 'agen',
    nama_depan,
    nama_belakang,
    otp_code: otp,
    otp_expired: otpExpired,
    email_verified: 0
  };

  console.log('[registerAgenStep1] Creating user in database...');
  const [result] = await userRepository.createUser(userData);
  const userId = result.insertId;
  console.log('[registerAgenStep1] User created with ID:', userId);

  // Send OTP to email
  console.log('[registerAgenStep1] Sending OTP email to:', email);
  try {
    await sendOTPEmail(transporter, email, otp);
    console.log('[registerAgenStep1] OTP email sent successfully');
  } catch (emailErr) {
    console.error('[registerAgenStep1] Error sending OTP email:', emailErr);
    throw emailErr;
  }

  return { userId, email, message: 'OTP telah dikirim ke email Anda' };
};

exports.verifyWarungOTP = async (email, otp) => {
  const user = await userRepository.findByEmail(email);
  
  if (!user) {
    const error = new Error('Email tidak terdaftar');
    error.status = 404;
    throw error;
  }

  if (user.role !== 'warung') {
    const error = new Error('User bukan tipe warung');
    error.status = 400;
    throw error;
  }

  if (!user.otp_code) {
    const error = new Error('Tidak ada OTP yang diminta');
    error.status = 400;
    throw error;
  }

  if (isOTPExpired(user.otp_expired)) {
    const error = new Error('OTP sudah expired, silakan daftar ulang');
    error.status = 400;
    throw error;
  }

  if (user.otp_code !== otp) {
    const error = new Error('OTP tidak sesuai');
    error.status = 400;
    throw error;
  }

  // Mark email as verified and clear OTP
  await userRepository.verifyUserEmail(user.id);
  
  // Create wallet and initial warung record
  await userRepository.createWallet(user.id);
  await userRepository.createWarung(user.id);

  return { userId: user.id, email, message: 'Email terverifikasi' };
};

exports.verifyAgenOTP = async (email, otp) => {
  const user = await userRepository.findByEmail(email);
  
  if (!user) {
    const error = new Error('Email tidak terdaftar');
    error.status = 404;
    throw error;
  }

  if (user.role !== 'agen') {
    const error = new Error('User bukan tipe agen');
    error.status = 400;
    throw error;
  }

  if (!user.otp_code) {
    const error = new Error('Tidak ada OTP yang diminta');
    error.status = 400;
    throw error;
  }

  if (isOTPExpired(user.otp_expired)) {
    const error = new Error('OTP sudah expired, silakan daftar ulang');
    error.status = 400;
    throw error;
  }

  if (user.otp_code !== otp) {
    const error = new Error('OTP tidak sesuai');
    error.status = 400;
    throw error;
  }

  // Mark email as verified and clear OTP
  await userRepository.verifyUserEmail(user.id);
  
  // Create wallet and initial agen record
  await userRepository.createWallet(user.id);
  await userRepository.createAgen(user.id);

  return { userId: user.id, email, message: 'Email terverifikasi' };
};

exports.registerWarung = async (payload) => {
  const { nama_depan, nama_belakang, email, password, jenis_kelamin, tanggal_lahir } = payload;
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    const error = new Error('Email sudah terdaftar');
    error.status = 400;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const userData = {
    nama: `${nama_depan} ${nama_belakang}`,
    email,
    password: hashedPassword,
    role: 'warung',
    nama_depan,
    nama_belakang,
    jenis_kelamin,
    tanggal_lahir
  };
  
  const [result] = await userRepository.createUser(userData);
  const userId = result.insertId;

  await userRepository.createWallet(userId);
  await userRepository.createWarung(userId);
  
  return { userId, email };
};

exports.completeWarungProfile = async (userId, payload) => {
  const { nama_warung, alamat, jenis_warung, tahun_berdiri } = payload;
  
  const warung = await userRepository.findWarungByUserId(userId);
  if (!warung) {
    const error = new Error('Warung tidak ditemukan');
    error.status = 404;
    throw error;
  }

  await userRepository.updateWarungProfile(userId, {
    nama_warung,
    alamat,
    jenis_warung,
    tahun_berdiri
  });
  
  return { success: true, message: 'Profil warung berhasil dilengkapi' };
};

exports.registerAgen = async (payload) => {
  const { nama_depan, nama_belakang, email, password, jenis_kelamin, tanggal_lahir } = payload;
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    const error = new Error('Email sudah terdaftar');
    error.status = 400;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const userData = {
    nama: `${nama_depan} ${nama_belakang}`,
    email,
    password: hashedPassword,
    role: 'agen',
    nama_depan,
    nama_belakang,
    jenis_kelamin,
    tanggal_lahir
  };
  
  const [result] = await userRepository.createUser(userData);
  const userId = result.insertId;

  await userRepository.createWallet(userId);
  await userRepository.createAgen(userId);
  
  return { userId, email };
};

exports.completeAgenProfile = async (userId, payload) => {
  const { nama_agen, alamat, no_telp } = payload;
  
  const agen = await userRepository.findAgenByUserId(userId);
  if (!agen) {
    const error = new Error('Agen tidak ditemukan');
    error.status = 404;
    throw error;
  }

  await userRepository.updateAgenProfile(userId, {
    nama_agen,
    alamat,
    no_telp
  });
  
  return { success: true, message: 'Profil agen berhasil dilengkapi' };
};

exports.authenticate = async (email, password) => {
  const user = await userRepository.findByEmail(email);
  if (!user) {
    const error = new Error('Email atau password salah');
    error.status = 401;
    throw error;
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    const error = new Error('Email atau password salah');
    error.status = 401;
    throw error;
  }

  return user;
};

exports.findUserById = async (id) => {
  const user = await userRepository.findById(id);
  if (!user) {
    const error = new Error('User tidak ditemukan');
    error.status = 404;
    throw error;
  }
  return user;
};

exports.getWarungStatus = async (userId) => {
  const status = await userRepository.findWarungStatus(userId);
  if (!status) {
    const error = new Error('Warung tidak ditemukan');
    error.status = 404;
    throw error;
  }
  return status;
};

exports.resendOTP = async (email) => {
  const user = await userRepository.findByEmail(email);
  
  if (!user) {
    const error = new Error('Email tidak terdaftar');
    error.status = 404;
    throw error;
  }

  if (user.email_verified === 1) {
    const error = new Error('Email sudah terverifikasi');
    error.status = 400;
    throw error;
  }

  // Generate new OTP
  const otp = generateOTP();
  const otpExpired = getOTPExpiry();

  // Update OTP in database
  await userRepository.resendOTP(user.id, otp, otpExpired);

  // Send OTP to email
  await sendOTPEmail(transporter, email, otp);

  return { message: 'OTP baru telah dikirim ke email Anda' };
};
