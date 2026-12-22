require('dotenv').config();
const app = require('./app');
const { initPool, closePool } = require('./db');
const { initMongo, closeMongo } = require('./mongo/db');
const { availability } = require('./runtime');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await initPool();
    availability.oracle = true;
    console.log('Oracle FreeSQL Thin-mode connection pool created.');
  } catch (err) {
    console.warn(`Oracle source unavailable: ${err.message}`);
  }

  try {
    await initMongo();
    availability.mongo = true;
    console.log('MongoDB source connected.');
  } catch (err) {
    console.warn(`MongoDB source unavailable: ${err.message}`);
  }

  if (!availability.oracle && !availability.mongo) {
    console.error('Neither Oracle nor MongoDB is available - check backend/.env.');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Bank Accounts API listening on http://localhost:${PORT}`);
    console.log(
      `  Oracle: ${availability.oracle ? 'available' : 'not configured'} | MongoDB: ${availability.mongo ? 'available' : 'unavailable'}`
    );
  });
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing database connections...`);
  try {
    await Promise.allSettled([closePool(), closeMongo()]);
    process.exit(0);
  } catch (err) {
    console.error('Error closing connections:', err.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
