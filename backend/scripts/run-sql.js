/**
 * Runs an Oracle SQL script (schema.sql, data.sql, queries.sql, ...) against
 * the FreeSQL schema configured in backend/.env.
 *
 * Usage:
 *   node scripts/run-sql.js ../sql/schema.sql
 *   node scripts/run-sql.js ../sql/constraint_tests.sql --expect-errors
 *
 * The parser understands ordinary SQL statements terminated by ";" and
 * PL/SQL blocks terminated by a line containing only "/". It deliberately
 * does NOT use SQL*Plus.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const oracledb = require('oracledb');

function stripComments(sql) {
  let out = '';
  let i = 0;
  let inStr = false;
  while (i < sql.length) {
    const ch = sql[i];
    if (inStr) {
      out += ch;
      if (ch === "'") {
        if (sql[i + 1] === "'") { out += "'"; i += 2; continue; }
        inStr = false;
      }
      i += 1;
      continue;
    }
    if (ch === "'") { inStr = true; out += ch; i += 1; continue; }
    if (ch === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && sql[i + 1] === '*') {
      i += 2;
      while (i + 1 < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function splitStatements(sql) {
  const statements = [];
  let buf = '';
  let inStr = false;
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (inStr) {
      buf += ch;
      if (ch === "'") {
        if (sql[i + 1] === "'") { buf += "'"; i += 1; continue; }
        inStr = false;
      }
      continue;
    }
    if (ch === "'") { inStr = true; buf += ch; continue; }
    if (ch === ';') {
      if (buf.trim()) statements.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) statements.push(buf.trim());
  return statements;
}

function isBlock(part) {
  const head = stripComments(part).trim();
  return /^(BEGIN|DECLARE)\b/i.test(head) || /^CREATE\s+OR\s+REPLACE\s+TRIGGER/i.test(head);
}

/**
 * A "/"-delimited chunk may contain several SQL statements followed by one
 * PL/SQL block (e.g. all tables and then a trigger). Split it accordingly.
 */
function statementsForPart(part) {
  const lines = part.split(/\r?\n/);
  let blockStart = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const t = lines[i].trim();
    if (!t || t.startsWith('--')) continue;
    if (/^(BEGIN|DECLARE)\b/i.test(t) || /^CREATE\s+OR\s+REPLACE\s+TRIGGER\b/i.test(t)) {
      blockStart = i;
      break;
    }
  }
  if (blockStart === -1) {
    return splitStatements(stripComments(part)).filter((s) => s.trim());
  }
  const prefix = lines.slice(0, blockStart).join('\n');
  const block = lines.slice(blockStart).join('\n').trim();
  const sqlStatements = prefix.trim()
    ? splitStatements(stripComments(prefix)).filter((s) => s.trim())
    : [];
  return [...sqlStatements, block];
}

function formatRows(result) {
  if (!result.rows) return '';
  const meta = result.metaData || [];
  const cols = meta.map((m) => m.name);
  const lines = [cols.join(' | '), cols.map((c) => '-'.repeat(c.length)).join('-+-')];
  for (const row of result.rows.slice(0, 40)) {
    const values = Array.isArray(row)
      ? row
      : cols.map((c) => row[c]);
    lines.push(values.map((v) => (v === null || v === undefined ? 'NULL' : String(v))).join(' | '));
  }
  if (result.rows.length > 40) lines.push(`... (${result.rows.length - 40} more rows)`);
  return lines.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  const expectErrors = args.includes('--expect-errors');
  if (!file) {
    console.error('Usage: node scripts/run-sql.js <file.sql> [--expect-errors]');
    process.exit(1);
  }

  const fullPath = path.resolve(process.cwd(), file);
  const text = fs.readFileSync(fullPath, 'utf8');
  const parts = text.split(/^\s*\/\s*$/m);

  const connection = await oracledb.getConnection({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectString: process.env.DB_CONNECT_STRING,
  });
  let ran = 0;
  let failed = 0;

  try {
    for (const part of parts) {
      const statements = statementsForPart(part);

      for (const stmt of statements) {
        const label = stripComments(stmt).trim().replace(/\s+/g, ' ').slice(0, 90);
        try {
          const result = await connection.execute(stmt, [], {
            outFormat: oracledb.OUT_FORMAT_OBJECT,
            autoCommit: false,
          });
          ran += 1;
          console.log(`OK   ${label}`);
          const rows = formatRows(result);
          if (rows) console.log(`${rows}\n`);
        } catch (err) {
          failed += 1;
          const ora = err.errorNum ? `ORA-${String(err.errorNum).padStart(5, '0')}` : 'ERROR';
          console.log(`${expectErrors ? 'EXPECTED ' : 'FAIL '}${ora}  ${label}`);
          console.log(`     ${err.message}`);
          if (!expectErrors) throw err;
        }
      }
    }
    if (!expectErrors) {
      await connection.commit();
      console.log(`\nCommitted. ${ran} statement(s) OK, ${failed} failed.`);
    } else {
      await connection.rollback();
      console.log(`\nRolled back. ${ran} succeeded, ${failed} failed as expected.`);
    }
  } finally {
    await connection.close();
  }
}

main().catch((err) => {
  console.error(`\nScript stopped: ${err.message}`);
  process.exit(1);
});
