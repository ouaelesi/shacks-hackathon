const mongoose = require('mongoose');
const { mongoUri } = require('./config');

async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri, { autoIndex: true });
  console.log('[DB] connected:', mongoUri);
}

module.exports = connectDB;
