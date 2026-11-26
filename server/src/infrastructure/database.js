// MongoDB connection (ADR-002). Atlas runs as a replica set, so transactions are available.
const mongoose = require('mongoose');

async function connectDatabase({ url, dbName }) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(url, { dbName, serverSelectionTimeoutMS: 15000 });
  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectDatabase, disconnectDatabase };
