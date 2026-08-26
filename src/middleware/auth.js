const jwt = require('jsonwebtoken');
const Storage = require('../db/storage');

const JWT_SECRET = process.env.JWT_SECRET || 'krishi_dev_secret_key_change_in_production';

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('change_in_production'))) {
  console.warn('[SECURITY WARNING] Running in production without a secure custom JWT_SECRET configured in environment variables.');
}

// Middleware to authenticate JWT token
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Access denied. No authentication token provided.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = Storage.findUserById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid authentication token: User no longer exists.'
      });
    }

    // Attach user to request object (excluding password hash)
    const { passwordHash, ...safeUser } = user;
    req.user = safeUser;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token. Please log in again.'
    });
  }
}

// Middleware to restrict access based on user role (e.g. FARMER or WORKER)
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: Only ${allowedRoles.join(' or ')} accounts can access this resource.`
      });
    }

    next();
  };
}

module.exports = {
  authenticate,
  requireRole,
  JWT_SECRET
};
