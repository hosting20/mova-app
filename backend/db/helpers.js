const { getDb, saveDatabase } = require('../db/database');

function runQuery(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  stmt.step();
  const result = stmt.getAsObject();
  stmt.free();
  return result;
}

function runInsert(sql, params = []) {
  const db = getDb();
  db.run(sql, params);
  const result = db.exec('SELECT last_insert_rowid() as id');
  saveDatabase();
  if (result.length > 0 && result[0].values.length > 0) {
    return result[0].values[0][0];
  }
  throw new Error('Insert succeeded but failed to retrieve the new row id');
}

// Builds an "UPDATE table SET ... WHERE id = ?" statement from whichever
// allowed fields are present (not undefined) in body, runs it, and saves once.
function buildUpdate(table, id, allowedFields, body) {
  const fields = [];
  const values = [];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(body[field]);
    }
  }

  if (fields.length === 0) {
    return false;
  }

  values.push(id);
  const db = getDb();
  db.run(`UPDATE ${table} SET ${fields.join(', ')} WHERE id = ?`, values);
  saveDatabase();
  return true;
}

function fetchAll(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function fetchOne(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  if (!stmt.step()) {
    stmt.free();
    return null;
  }
  const row = stmt.getAsObject();
  stmt.free();
  return row;
}

module.exports = { runQuery, runInsert, buildUpdate, fetchAll, fetchOne, getDb, saveDatabase };
