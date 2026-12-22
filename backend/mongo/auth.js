const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const COOKIE_NAME = 'pakbank_token';

function secret() {
  return process.env.JWT_SECRET || 'pakbank-dev-secret-change-me';
}

function signUser(user, personName) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      personId: user.personId,
      branchId: user.branchId ?? null,
      customerNo: user.customerNo ?? null,
      employeeNo: user.employeeNo ?? null,
      name: personName,
    },
    secret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  };
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token =
    req.cookies?.[COOKIE_NAME] || (header.startsWith('Bearer ') ? header.slice(7) : null);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required', message: 'Please sign in first.' });
  }

  try {
    req.user = jwt.verify(token, secret());
    return next();
  } catch {
    return res.status(401).json({
      error: 'Session expired or invalid',
      message: 'Please sign in again.',
    });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `This action requires one of these roles: ${roles.join(', ')}.`,
      });
    }
    return next();
  };
}

module.exports = {
  COOKIE_NAME,
  hashPassword: (plain) => bcrypt.hash(plain, 10),
  verifyPassword: (plain, hash) => bcrypt.compare(plain, hash),
  signUser,
  cookieOptions,
  requireAuth,
  requireRole,
};
