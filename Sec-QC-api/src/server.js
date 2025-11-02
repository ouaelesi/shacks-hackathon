const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const config = require('./config');
const connectDB = require('./db');
const mountSwagger = require('./swagger');
const apiKeyAuth = require('./middleware/apikey');
const errorHandler = require('./middleware/error');

// routes
const baseRoutes = require('./routes/index');
const lookupRoutes = require('./routes/lookup');
const reportsRoutes = require('./routes/reports');
const blacklistRoutes = require("./routes/blacklist")

async function main() {
  await connectDB();

  const app = express();

  // security & parsing
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(config.isProd ? 'combined' : 'dev'));

  // rate limiter
  app.use('/v1/', rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true }));

  // health & docs (docs are public to help devs during hackathon)
  app.use(baseRoutes);
  mountSwagger(app);

  // protect API with simple API key
  app.use('/v1', apiKeyAuth);

  // versioned routes
  app.use('/v1/lookup', lookupRoutes);
  app.use('/v1/report', reportsRoutes);
  // app.js
// ...
app.use("/v1/blacklist", blacklistRoutes);
// ...


  // errors
  app.use(errorHandler);

  app.listen(config.port, () => {
    console.log(`[API] listening on http://localhost:${config.port}`);
    console.log(`[Docs] Swagger UI at http://localhost:${config.port}/docs`);
  });
}

main().catch((e) => {
  console.error('Fatal boot error:', e);
  process.exit(1);
});
