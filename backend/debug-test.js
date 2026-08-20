require('dotenv').config();
const { initDatabase, getDb, saveDatabase } = require('./db/database');

async function debugTest() {
  await initDatabase();
  const db = getDb();

  // Test 1: Direct insert
  console.log('--- Test 1: Direct db.run + exec ---');
  db.run("INSERT INTO branches (name, phone, driver_phone, latitude, longitude, status) VALUES (?, ?, ?, ?, ?, ?)", ['Test Branch', '123', '456', 24.0, 46.0, 'active']);
  const r1 = db.exec('SELECT last_insert_rowid() as id');
  console.log('exec result:', JSON.stringify(r1));
  console.log('last_insert_rowid:', r1.length > 0 ? r1[0].values[0][0] : 'EMPTY');

  // Test 2: Using helpers
  console.log('\n--- Test 2: Using helpers ---');
  const { runInsert, fetchAll, fetchOne } = require('./db/helpers');

  const catId = runInsert('INSERT INTO categories (name, order_index) VALUES (?, ?)', ['Drinks', 1]);
  console.log('Category ID:', catId);

  const catId2 = runInsert('INSERT INTO categories (name, order_index) VALUES (?, ?)', ['Food', 2]);
  console.log('Category ID2:', catId2);

  const catCount = fetchOne('SELECT COUNT(*) as count FROM categories');
  console.log('Category count:', catCount);

  const cats = fetchAll('SELECT * FROM categories ORDER BY id ASC');
  console.log('Categories:', JSON.stringify(cats));

  // Test 3: Products
  const prodId1 = runInsert('INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)', [1, 'Cola', 5.0, 'available', '']);
  console.log('Product 1 ID:', prodId1);

  const prodId2 = runInsert('INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)', [1, 'Orange', 7.5, 'available', '']);
  console.log('Product 2 ID:', prodId2);

  const prodCount = fetchOne('SELECT COUNT(*) as count FROM products');
  console.log('Product count:', prodCount);

  const prods = fetchAll('SELECT * FROM products ORDER BY id ASC');
  console.log('Products:', JSON.stringify(prods));

  // Test 4: Products for category
  const cat1Prods = fetchAll('SELECT * FROM products WHERE category_id = ?', [1]);
  console.log('Category 1 products:', JSON.stringify(cat1Prods));

  process.exit(0);
}

debugTest().catch(err => { console.error(err); process.exit(1); });
