require('dotenv').config();

const config = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/blacklist',
  apiKeys: (process.env.API_KEYS || 'demo_key_123').split(',').map(s => s.trim()),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  isProd: process.env.NODE_ENV === 'production',
};

module.exports = config;
