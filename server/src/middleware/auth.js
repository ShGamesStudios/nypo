const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const store = require('../db');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      displayName: user.displayName,
      community: user.community,
      role: user.role || 'member'
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const user = await store.findUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: 'Session expired or account not found.' });
    }

    req.user = {
      id: user.id,
      displayName: user.displayName,
      community: user.community,
      role: user.role || 'member'
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return next();

    const payload = jwt.verify(token, JWT_SECRET);
    const user = await store.findUserById(payload.sub);
    if (user) {
      req.user = {
        id: user.id,
        displayName: user.displayName,
        community: user.community,
        role: user.role || 'member'
      };
    }
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

module.exports = {
  signToken,
  requireAuth,
  optionalAuth
};
