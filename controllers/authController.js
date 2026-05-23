const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const authService = require('../services/authService');

const accessTokenSecret = process.env.TOKEN_SECRET || 'change_me_secret';
const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET || 'change_me_refresh_secret';
const refreshTokens = new Set();

exports.register = async (req, res, next) => {
  try {
    const { nama, email, password, role } = req.body;
    const user = await authService.registerUser({ nama, email, password, role });
    const accessToken = jwt.sign({ id: user.id, role: user.role }, accessTokenSecret, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ id: user.id, role: user.role }, refreshTokenSecret, { expiresIn: '30d' });
    refreshTokens.add(refreshToken);

    res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
    res.status(201).json({ accessToken, role: user.role, message: 'Register berhasil' });
  } catch (err) {
    next(err);
  }
};

exports.registerWarung = async (req, res, next) => {
  try {
    const warung = await authService.registerWarung(req.body);
    const accessToken = jwt.sign({ id: warung.userId, role: 'warung' }, accessTokenSecret, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ id: warung.userId, role: 'warung' }, refreshTokenSecret, { expiresIn: '30d' });
    refreshTokens.add(refreshToken);

    res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
    res.status(201).json({ accessToken, role: 'warung', message: 'Pendaftaran warung berhasil, menunggu verifikasi admin.' });
  } catch (err) {
    next(err);
  }
};

exports.registerAgen = async (req, res, next) => {
  try {
    const agen = await authService.registerAgen(req.body);
    const accessToken = jwt.sign({ id: agen.userId, role: 'agen' }, accessTokenSecret, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ id: agen.userId, role: 'agen' }, refreshTokenSecret, { expiresIn: '30d' });
    refreshTokens.add(refreshToken);

    res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
    res.status(201).json({ accessToken, role: 'agen', message: 'Pendaftaran agen berhasil, mohon lengkapi profil.' });
  } catch (err) {
    next(err);
  }
};

// OTP Registration Flow
exports.registerWarungStep1 = async (req, res, next) => {
  try {
    const result = await authService.registerWarungStep1(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

exports.registerAgenStep1 = async (req, res, next) => {
  try {
    const result = await authService.registerAgenStep1(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

exports.verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email dan OTP harus diisi' });
    }

    // Try warung first, then agen
    let result;
    try {
      result = await authService.verifyWarungOTP(email, otp);
      var role = 'warung';
    } catch (err) {
      // If warung verification fails, try agen
      result = await authService.verifyAgenOTP(email, otp);
      role = 'agen';
    }
    
    // Generate token after OTP verification
    const accessToken = jwt.sign({ id: result.userId, role }, accessTokenSecret, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ id: result.userId, role }, refreshTokenSecret, { expiresIn: '30d' });
    refreshTokens.add(refreshToken);

    res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
    res.status(200).json({ 
      accessToken, 
      userId: result.userId,
      email: result.email,
      role,
      message: result.message 
    });
  } catch (err) {
    next(err);
  }
};

exports.resendOTP = async (req, res, next) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email harus diisi' });
    }

    const result = await authService.resendOTP(email);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await authService.authenticate(email, password);

    const accessToken = jwt.sign({ id: user.id, role: user.role }, accessTokenSecret, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ id: user.id, role: user.role }, refreshTokenSecret, { expiresIn: '30d' });
    refreshTokens.add(refreshToken);

    res.cookie('refreshToken', refreshToken, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
    res.json({ accessToken, role: user.role, user: { id: user.id, nama: user.nama, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
};

exports.refreshToken = (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken || !refreshTokens.has(refreshToken)) {
    return res.status(403).json({ message: 'Refresh token tidak valid' });
  }

  try {
    const payload = jwt.verify(refreshToken, refreshTokenSecret);
    const accessToken = jwt.sign({ id: payload.id, role: payload.role }, accessTokenSecret, { expiresIn: '15m' });
    res.json({ accessToken });
  } catch (err) {
    return res.status(403).json({ message: 'Refresh token expired' });
  }
};

exports.logout = (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) refreshTokens.delete(refreshToken);
  res.clearCookie('refreshToken');
  res.json({ message: 'Logout sukses' });
};

exports.profile = async (req, res, next) => {
  try {
    const user = await authService.findUserById(req.user.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

exports.getWarungStatus = async (req, res, next) => {
  try {
    const status = await authService.getWarungStatus(req.params.userId);
    res.json(status);
  } catch (err) {
    next(err);
  }
};

exports.completeWarungProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await authService.completeWarungProfile(userId, req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.completeAgenProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await authService.completeAgenProfile(userId, req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
};
