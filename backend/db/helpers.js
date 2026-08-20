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
  // Fallback: get max id
  const max = db.exec('SELECT MAX(id) as id FROM (SELECT id FROM sqlite_master)');
  return null;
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

module.exports = { runQuery, runInsert, fetchAll, fetchOne, getDb, saveDatabase };
