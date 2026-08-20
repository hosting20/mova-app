require('dotenv').config();
const http = require('http');
const { initDatabase } = require('./db/database');
const app = require('./server');

let server;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 5050,
      path,
      method,
      headers: { 'Content-Type': 'application/json', 'Content-Length': data ? Buffer.byteLength(data) : 0 }
    };
    const req = http.request(options, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve({ status: res.statusCode, body: JSON.parse(d) }); } catch { resolve({ status: res.statusCode, body: d }); } });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  let pass = 0, fail = 0;
  function ok(label, cond) { if (cond) { pass++; console.log(`  PASS: ${label}`); } else { fail++; console.log(`  FAIL: ${label}`); } }

  console.log('\n=== Health Check ===');
  let r = await request('GET', '/api/health');
  ok('Health 200', r.status === 200);

  console.log('\n=== Branches ===');
  r = await request('POST', '/api/branches', { name: 'فرع الرياض', phone: '0500000001', driver_phone: '0500000011', latitude: 24.7136, longitude: 46.6753 });
  console.log('  Response:', JSON.stringify(r.body));
  ok('Create branch 201', r.status === 201);
  ok('Branch id = 1', r.body && r.body.id === 1);

  r = await request('POST', '/api/branches', { name: 'فرع جدة', phone: '0500000002', driver_phone: '0500000012', latitude: 21.4858, longitude: 39.1925 });
  ok('Create branch 2', r.status === 201);

  r = await request('POST', '/api/branches', { name: 'فرع الدمام', phone: '0500000003', driver_phone: '0500000013', latitude: 26.4207, longitude: 50.0888 });
  ok('Create branch 3', r.status === 201);

  r = await request('GET', '/api/branches');
  ok('Get branches 200', r.status === 200);
  ok('3 branches', r.body && r.body.length === 3);

  r = await request('PUT', '/api/branches/2', { status: 'disabled' });
  ok('Update branch 200', r.status === 200);
  ok('Status disabled', r.body && r.body.status === 'disabled');
  await request('PUT', '/api/branches/2', { status: 'active' });

  console.log('\n=== Categories & Products ===');
  r = await request('POST', '/api/categories', { name: 'مشروبات', order_index: 1 });
  ok('Create category 201', r.status === 201);

  r = await request('POST', '/api/categories', { name: 'وجبات', order_index: 2 });
  ok('Create category 2', r.status === 201);

  r = await request('POST', '/api/products', { category_id: 1, name: 'كولا', price: 5.00 });
  ok('Create product 201', r.status === 201);

  r = await request('POST', '/api/products', { category_id: 1, name: 'عصير برتقال', price: 7.50 });
  ok('Create product 2', r.status === 201);

  r = await request('POST', '/api/products', { category_id: 2, name: 'وجبة دجاج', price: 25.00 });
  ok('Create product 3', r.status === 201);

  r = await request('GET', '/api/categories');
  ok('Get categories 200', r.status === 200);
  ok('2 categories', r.body && r.body.length === 2);
  ok('Category has products', r.body && r.body[0].products && r.body[0].products.length === 2);

  r = await request('GET', '/api/products');
  ok('Get products 200', r.status === 200);
  ok('3 products', r.body && r.body.length === 3);

  console.log('\n=== Orders (Geo-Routing) ===');
  r = await request('POST', '/api/orders', {
    customer_name: 'أحمد محمد', customer_phone: '0555555555',
    district: 'حي النزهة', payment_method: 'cash',
    customer_lat: 24.7200, customer_lon: 46.6800,
    items: [{ product_id: 1, quantity: 2 }, { product_id: 3, quantity: 1 }]
  });
  console.log('  Order response:', JSON.stringify(r.body, null, 2));
  ok('Create order 201', r.status === 201);
  ok('Order MV-00001', r.body && r.body.order && r.body.order.order_number === 'MV-00001');
  ok('Routed to الرياض', r.body && r.body.order && r.body.order.branch.name === 'فرع الرياض');
  ok('Total 35', r.body && r.body.order && r.body.order.total_price === 35);

  r = await request('POST', '/api/orders', {
    customer_name: 'سارة علي', customer_phone: '0566666666',
    district: 'حي الحمراء', payment_method: 'card',
    customer_lat: 21.4900, customer_lon: 39.1800,
    items: [{ product_id: 2, quantity: 3 }]
  });
  ok('Create order 2', r.status === 201);
  ok('Routed to جدة', r.body && r.body.order && r.body.order.branch.name === 'فرع جدة');
  ok('Total 22.50', r.body && r.body.order && r.body.order.total_price === 22.5);

  r = await request('GET', '/api/orders');
  ok('Get orders 200', r.status === 200);
  ok('2 orders', r.body && r.body.length === 2);

  r = await request('GET', '/api/orders?status=pending');
  ok('Filter pending', r.status === 200 && r.body.length === 2);

  r = await request('GET', '/api/orders/1');
  ok('Get order 1', r.status === 200);
  ok('Has items', r.body && r.body.items && r.body.items.length === 2);

  r = await request('PUT', '/api/orders/1/status', { status: 'delivered' });
  ok('Update status 200', r.status === 200);
  ok('Status delivered', r.body && r.body.order && r.body.order.status === 'delivered');

  r = await request('PUT', '/api/orders/2/status', { status: 'invalid_status' });
  ok('Invalid status 400', r.status === 400);

  console.log('\n=== Validation ===');
  r = await request('POST', '/api/orders', {});
  ok('Missing fields 400', r.status === 400);

  r = await request('POST', '/api/products', {});
  ok('Missing product fields 400', r.status === 400);

  console.log(`\n========================================`);
  console.log(`  Results: ${pass} passed, ${fail} failed`);
  console.log(`========================================\n`);

  server.close();
  process.exit(fail > 0 ? 1 : 0);
}

async function main() {
  process.env.PORT = 5050;
  await initDatabase();
  server = app.listen(5050, () => {
    console.log('Test server running on port 5050');
    runTests().catch(err => { console.error(err); server.close(); process.exit(1); });
  });
}

main();
