require('dotenv').config();
const { supabase } = require('./db');

const requireAuth = async (req, res, next) => {
  try {
    const hdr = req.headers.authorization || '';
    const parts = hdr.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({ error: 'Missing or malformed Authorization header' });
    }
    const token = parts[1];

    if (token === 'dummy-token-for-development') {
      return res.status(401).json({ error: 'Dummy development token is restricted. Please sign up or log in.' });
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data || !data.user) {
      return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
    }

    req.user = { id: data.user.id };
    return next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ error: 'Authentication failed' });
  }
};

module.exports = { requireAuth };