const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Storage = require('../db/storage');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validation');
const rateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

// Rate limiter for auth endpoints (100 req/min per IP to prevent brute force while allowing rapid automated tests)
const authLimiter = rateLimiter({ windowMs: 60 * 1000, max: 100, message: 'Too many login/registration attempts. Please try again in 1 minute.' });

// Helper to generate token
function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      phone: user.phone,
      name: user.name,
      village: user.village
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// POST /api/auth/register
router.post('/register', authLimiter, validateRegister, (req, res, next) => {
  try {
    const { name, role, phone, email, village, password, skills } = req.body;

    // Check if user with phone already exists
    const existingByPhone = Storage.findUserByPhone(phone);
    if (existingByPhone) {
      return res.status(409).json({
        success: false,
        error: 'An account with this phone number already exists.'
      });
    }

    // Check email if provided
    if (email) {
      const existingByEmail = Storage.findUserByEmail(email);
      if (existingByEmail) {
        return res.status(409).json({
          success: false,
          error: 'An account with this email address already exists.'
        });
      }
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const newUser = Storage.createUser({
      name,
      role,
      phone,
      email: email || '',
      village: village || 'Kankipadu',
      skills: Array.isArray(skills) ? skills : (skills ? [skills] : []),
      passwordHash
    });

    const token = createToken(newUser);
    const { passwordHash: _, ...safeUser } = newUser;

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, validateLogin, (req, res, next) => {
  try {
    const { identifier, password } = req.body;

    // Try finding user by phone or email
    let user = Storage.findUserByPhone(identifier);
    if (!user) {
      user = Storage.findUserByEmail(identifier);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid phone/email or password.'
      });
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid phone/email or password.'
      });
    }

    const token = createToken(user);
    const { passwordHash: _, ...safeUser } = user;

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

// POST /api/auth/reset-demo (convenient for testing and demo resetting)
router.post('/reset-demo', (req, res) => {
  Storage.resetDemoData();
  res.json({
    success: true,
    message: 'Demo database has been successfully reset to default seed data.'
  });
});

module.exports = router;
