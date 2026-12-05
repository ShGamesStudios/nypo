const express = require('express');
const bcrypt = require('bcryptjs');
const store = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');
const { validateRegisterInput, cleanString } = require('../services/validation');

const router = express.Router();

const DEMO_EMAILS = new Set([
  'aarav@campus.edu',
  'priya@colony.org',
  'rohan@school.edu'
]);

function publicAuthUser(user) {
  return {
    id: user.id,
    displayName: user.displayName,
    community: user.community,
    role: user.role || 'member'
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const { valid, errors, data } = validateRegisterInput(req.body || {});
    if (!valid) {
      return res.status(400).json({ error: 'Please fix the form errors.', errors });
    }

    const existing = await store.findUserByEmail(data.email);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        errors: { email: 'Email is already registered.' }
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await store.createUser({
      email: data.email,
      passwordHash,
      displayName: data.displayName,
      community: data.community
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: publicAuthUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = cleanString(req.body?.email || '', 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await store.findUserByEmail(email);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({ token, user: publicAuthUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.post('/demo', async (req, res, next) => {
  try {
    if (store.mode !== 'local' && process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Demo login is disabled in production.' });
    }
    const email = cleanString(req.body?.email || 'aarav@campus.edu', 120).toLowerCase();
    if (!DEMO_EMAILS.has(email)) {
      return res.status(400).json({ error: 'Unknown demo account.' });
    }
    const user = await store.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'Demo account is not seeded.' });
    }
    const token = signToken(user);
    return res.json({ token, user: publicAuthUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
