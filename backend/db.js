const oracledb = require('oracledb');

// Thin mode is the default in node-oracledb v6+ (no Oracle Instant Client required).
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.autoCommit = false;

let pool = null;

function validateEnv() {
  const required = ['DB_USER', 'DB_PASSWORD', 'DB_CONNECT_STRING'];
  const missing = required.filter((k) => !process.env[k] || !process.env[k].trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
      'Copy backend/.env.example to backend/.env and fill in your Oracle FreeSQL credentials.'
    );
  }
}

async function initPool() {
  if (pool) return pool;
  validateEnv();

  pool = await oracledb.createPool({
    user: process.env.DB_USER.trim(),
    password: process.env.DB_PASSWORD,
    connectString: process.env.DB_CONNECT_STRING.trim(),
    poolMin: 1,
    poolMax: 4,
    poolIncrement: 1,
    poolTimeout: 60,
    queueTimeout: 15000,
    // FreeSQL uses server-side TLS (tcps://); Thin mode handles TLS natively.
  });

  return pool;
}

function getPool() {
  if (!pool) {
    const err = new Error(
      'Oracle FreeSQL is not configured on this server. Add DB_USER, DB_PASSWORD and DB_CONNECT_STRING to backend/.env.'
    );
    err.errorNum = 12541; // TNS: no listener - mapped to HTTP 503 by the API
    throw err;
  }
  return pool;
}

async function closePool() {
  if (pool) {
    await pool.close(10);
    pool = null;
  }
}

/**
 * Execute a parameterized SELECT query and return rows with lowercase keys
 * for predictable JSON consumption by the React frontend.
 */
async function query(sql, binds = {}) {
  const connection = await getPool().getConnection();
  try {
    const result = await connection.execute(sql, binds, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
    });
    const rows = (result.rows || []).map((row) => {
      const normalized = {};
      for (const [key, value] of Object.entries(row)) {
        normalized[key.toLowerCase()] = value;
      }
      return normalized;
    });
    return rows;
  } finally {
    await connection.close();
  }
}

module.exports = {
  initPool,
  closePool,
  getPool,
  query,
  oracledb,
};
