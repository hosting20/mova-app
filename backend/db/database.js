const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'mova.db');

let db;

function seedData() {
  console.log('Seeding initial data...');

  // Branches
  db.run(`INSERT INTO branches (name, phone, driver_phone, latitude, longitude, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['فرع الرياض', '0500000001', '0500000011', 24.7136, 46.6753, 'active']);
  db.run(`INSERT INTO branches (name, phone, driver_phone, latitude, longitude, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['فرع جدة', '0500000002', '0500000012', 21.4858, 39.1925, 'active']);
  db.run(`INSERT INTO branches (name, phone, driver_phone, latitude, longitude, status) VALUES (?, ?, ?, ?, ?, ?)`,
    ['فرع الدمام', '0500000003', '0500000013', 26.3927, 49.9777, 'active']);

  // Categories
  db.run(`INSERT INTO categories (name, order_index) VALUES (?, ?)`, ['البرجر', 1]);
  db.run(`INSERT INTO categories (name, order_index) VALUES (?, ?)`, ['المشروبات', 2]);
  db.run(`INSERT INTO categories (name, order_index) VALUES (?, ?)`, ['المقبلات', 3]);

  // Products - Burgers
  db.run(`INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)`,
    [1, 'برجر كلاسيكي', 15, 'available', 'برجر لحم مع جبنة وخضار']);
  db.run(`INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)`,
    [1, 'برجر دبل تشيز', 20, 'available', 'برجر مزدوج مع جبنة']);

  // Products - Drinks
  db.run(`INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)`,
    [2, 'بيبسي', 5, 'available', 'مشروب غازي بيبسي']);
  db.run(`INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)`,
    [2, 'عصير برتقال', 7, 'available', 'عصير برتقال طازج']);

  // Products - Sides
  db.run(`INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)`,
    [3, 'أرز بني', 8, 'available', 'أرز مع صلصة الصويا']);
  db.run(`INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)`,
    [3, 'سلطة خضراء', 6, 'available', 'سلطة طازجة']);

  saveDatabase();
  console.log('Seed data inserted successfully');
}

async function initDatabase() {
  const SQL = await initSqlJs();

  // Load existing DB or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON;');

  // ========================================
  // Create Tables
  // ========================================

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      order_index INTEGER DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'available',
      description TEXT DEFAULT '',
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      driver_phone TEXT DEFAULT '',
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'active'
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      total_price REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      distance_km REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      district TEXT DEFAULT '',
      branch_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  // Save after creating tables
  saveDatabase();

  // Seed data if database is empty
  const result = db.exec('SELECT COUNT(*) as count FROM branches');
  const branchCount = result[0]?.values[0][0] || 0;
  if (branchCount === 0) {
    seedData();
  }

  console.log('Database initialized successfully');
  return db;
}

function saveDatabase() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function getDb() {
  return db;
}

module.exports = { initDatabase, getDb, saveDatabase };
