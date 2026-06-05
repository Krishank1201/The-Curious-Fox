require('dotenv').config();
const { supabase } = require('./db');

// TEMPORARY: Bypass for development - REPLACE WITH REAL AUTH BEFORE PRODUCTION
const requireAuth = async (req, res, next) => {
  // Hardcoded test user UUID (from Supabase)
  req.user = { id: '299bb111-832d-40a1-a3dc-2f854a22e70c' };
  next();
};

// Original auth (commented for now)
/*
const requireAuth = async (req, res, next) => {
  try {
    const hdr = req.headers.authorization || '';
    const parts = hdr.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({ error: 'Missing or malformed Authorization header' });
    }
    const token = parts[1];

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data || !data.user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = { id: data.user.id };
    return next();
  } catch (err) {
    console.error('Auth error', err);
    return res.status(500).json({ error: 'Authentication failed' });
  }
};
*/

module.exports = { requireAuth };