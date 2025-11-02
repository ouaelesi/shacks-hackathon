const { apiKeys } = require('../config');

function apiKeyAuth(req, res, next) {
  const key = req.headers['x-api-key'] || req.query.api_key;
  if (!key || !apiKeys.includes(key)) {
    return res.status(401).json({ error: 'Unauthorized: invalid or missing API key' });
  }
  return next();
}

module.exports = apiKeyAuth;
