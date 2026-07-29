const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ── Validation helpers ──────────────────────────────────────────
const validateRegister = (name, email, password) => {
  const errors = [];

  // Name: must start with letter, only letters and spaces, 2-50 chars
  if (!name || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters');
  } else if (name.trim().length > 50) {
    errors.push('Name must be less than 50 characters');
  } else if (!/^[A-Za-z][A-Za-z\s]*$/.test(name.trim())) {
    errors.push('Name must start with a letter and contain only letters and spaces');
  }

  // Email: standard email regex
  if (!email || !email.trim()) {
    errors.push('Email is required');
  } else if (!/^[^\s@]+@(gmail|yahoo|hotmail|outlook|icloud|protonmail|aol|live|msn|ymail|googlemail|rocketmail|zoho|tutanota|hey|fastmail|me|mac)(\.com|\.net|\.org|\.co\.uk|\.in|\.io|\.np)$/i.test(email.trim())) {
    errors.push('Please use a valid email provider (e.g. Gmail, Yahoo, Outlook)');
  }

  // Password: min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
  if (!password) {
    errors.push('Password is required');
  } else if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  } else if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  } else if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  } else if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  } else if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&*)');
  }

  return errors;
};

// ── Register ────────────────────────────────────────────────────
const register = async (req, res) => {
  const { name, email, password } = req.body;
  console.log('Register attempt:', email);

  // Validate inputs
  const errors = validateRegister(name, email, password);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0], errors });
  }

  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1', [email.trim().toLowerCase()]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3) RETURNING id, name, email, currency`,
      [name.trim(), email.trim().toLowerCase(), hashedPassword]
    );

    const user = result.rows[0];
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('Register success:', email);
    res.status(201).json({ token, user });

  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ── Login ───────────────────────────────────────────────────────
const login = async (req, res) => {
  const { email, password } = req.body;
  console.log('Login attempt:', email);

  // Basic login validation
  if (!email || !email.trim()) {
    return res.status(400).json({ error: 'Email is required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  try {
    console.log('Querying database...');
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );
    console.log('Query done, rows:', result.rows.length);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    console.log('Password match:', isMatch);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...safeUser } = user;
    console.log('Login success:', email);
    res.json({ token, user: safeUser });

  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

// ── Get current user ────────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, currency, created_at FROM users WHERE id = $1',
      [req.userId]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('GetMe error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { register, login, getMe };
