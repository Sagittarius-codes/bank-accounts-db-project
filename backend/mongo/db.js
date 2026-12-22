const { MongoClient } = require('mongodb');

let client = null;
let db = null;

async function initMongo() {
  if (db) return db;

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
  const dbName = process.env.MONGODB_DB || 'pakbank';

  client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  db = client.db(dbName);
  await db.command({ ping: 1 });

  return db;
}

function getDb() {
  if (!db) throw new Error('MongoDB has not been initialised.');
  return db;
}

async function closeMongo() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

module.exports = { initMongo, getDb, closeMongo };
