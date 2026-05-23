const jwt = require('jsonwebtoken');

const secret = process.env.TOKEN_SECRET || 'change_me_secret';

module.exports = (req, res, next) => {
  const header = req.headers.authorization || req.headers.Authorization;
  const token = header && header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Authorization token required' });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};
