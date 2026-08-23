const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, getDb, saveDatabase } = require('../db/helpers');
const { calculateDistance } = require('../utils/distance');

// ========================================
// POST /api/orders - Create a new order (smart geo-routing)
// ========================================
router.post('/', (req, res) => {
  try {
    const { customer_name, customer_phone, district, payment_method, items, customer_lat, customer_lon } = req.body;

    if (!customer_name || !customer_phone) {
      return res.status(400).json({ error: 'اسم العميل ورقم الجوال مطلوبان' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'يجب إضافة منتج واحد على الأقل' });
    }

    if (customer_lat == null || customer_lon == null) {
      return res.status(400).json({ error: 'إحداثيات موقع العميل مطلوبة (customer_lat, customer_lon)' });
    }

    // a) Get all active branches
    const activeBranches = fetchAll("SELECT * FROM branches WHERE status = 'active'");
    if (activeBranches.length === 0) {
      return res.status(404).json({ error: 'لا توجد فروع نشطة حالياً' });
    }

    // b) & c) Find closest branch using Haversine
    let nearestBranch = null;
    let minDistance = Infinity;

    activeBranches.forEach(branch => {
      const dist = calculateDistance(customer_lat, customer_lon, branch.latitude, branch.longitude);
      if (dist < minDistance) {
        minDistance = dist;
        nearestBranch = branch;
      }
    });

    if (!nearestBranch) {
      return res.status(500).json({ error: 'فشل في تحديد الفرع الأقرب' });
    }

    // d) Validate items and look up all product prices in a single query
    for (const item of items) {
      const { product_id, quantity } = item;
      if (!product_id || !quantity || quantity <= 0) {
        return res.status(400).json({ error: 'بيانات المنتج غير صحيحة (product_id, quantity مطلوبان)' });
      }
    }

    const productIds = items.map(i => i.product_id);
    const placeholders = productIds.map(() => '?').join(',');
    const foundProducts = fetchAll(
      `SELECT * FROM products WHERE id IN (${placeholders}) AND status = 'available'`,
      productIds
    );
    const productById = new Map(foundProducts.map(p => [p.id, p]));

    let totalPrice = 0;
    const orderItems = [];
    for (const item of items) {
      const product = productById.get(item.product_id);
      if (!product) {
        return res.status(404).json({ error: `المنتج رقم ${item.product_id} غير موجود أو غير متوفر` });
      }
      const itemTotal = product.price * item.quantity;
      totalPrice += itemTotal;
      orderItems.push({ product_id: item.product_id, quantity: item.quantity, price: product.price });
    }

    // e) Generate order number from the next auto-increment id (avoids a full
    // table scan and stays correct regardless of deleted rows)
    const maxIdRow = fetchOne('SELECT MAX(id) as maxId FROM orders');
    const nextId = (maxIdRow.maxId || 0) + 1;
    const orderNumber = `MV-${String(nextId).padStart(5, '0')}`;

    // f) Save order + items in one batch, persisting to disk only once
    const db = getDb();
    db.run(
      `INSERT INTO orders (order_number, customer_name, customer_phone, total_price, payment_method, distance_km, status, district, branch_id)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [orderNumber, customer_name, customer_phone, totalPrice, payment_method || 'cash', parseFloat(minDistance.toFixed(2)), district || '', nearestBranch.id]
    );
    const orderIdResult = db.exec('SELECT last_insert_rowid() as id');
    const orderId = orderIdResult[0].values[0][0];

    for (const item of orderItems) {
      db.run(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, item.price]
      );
    }
    saveDatabase();

    // g) Return success response
    res.status(201).json({
      message: 'تم إنشاء الطلب بنجاح',
      order: {
        id: orderId,
        order_number: orderNumber,
        customer_name,
        customer_phone,
        district: district || '',
        payment_method: payment_method || 'cash',
        total_price: totalPrice,
        distance_km: parseFloat(minDistance.toFixed(2)),
        status: 'pending',
        branch: {
          id: nearestBranch.id,
          name: nearestBranch.name,
          phone: nearestBranch.phone,
          latitude: nearestBranch.latitude,
          longitude: nearestBranch.longitude
        },
        items: orderItems
      }
    });
  } catch (err) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'فشل في إنشاء الطلب' });
  }
});

// ========================================
// GET /api/orders - Get all orders (with optional filters)
// ========================================
router.get('/', (req, res) => {
  try {
    const { status, date, branch_id, from, to } = req.query;

    let sql = `
      SELECT o.*, b.name as branch_name
      FROM orders o
      LEFT JOIN branches b ON o.branch_id = b.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      sql += ' AND o.status = ?';
      params.push(status);
    }
    if (date) {
      sql += ' AND DATE(o.created_at) = ?';
      params.push(date);
    }
    if (from) {
      sql += ' AND DATE(o.created_at) >= ?';
      params.push(from);
    }
    if (to) {
      sql += ' AND DATE(o.created_at) <= ?';
      params.push(to);
    }
    if (branch_id) {
      const branchIdNum = parseInt(branch_id, 10);
      if (!Number.isNaN(branchIdNum)) {
        sql += ' AND o.branch_id = ?';
        params.push(branchIdNum);
      }
    }

    sql += ' ORDER BY o.id DESC';

    const orders = fetchAll(sql, params);

    // Fetch items for all orders in a single query instead of one per order
    if (orders.length > 0) {
      const orderIds = orders.map(o => o.id);
      const placeholders = orderIds.map(() => '?').join(',');
      const allItems = fetchAll(
        `SELECT oi.*, p.name as product_name FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id IN (${placeholders})`,
        orderIds
      );

      const itemsByOrderId = new Map();
      for (const item of allItems) {
        if (!itemsByOrderId.has(item.order_id)) itemsByOrderId.set(item.order_id, []);
        itemsByOrderId.get(item.order_id).push(item);
      }
      for (const order of orders) {
        order.items = itemsByOrderId.get(order.id) || [];
      }
    }

    res.json(orders);
  } catch (err) {
    console.error('Error fetching orders:', err);
    res.status(500).json({ error: 'فشل في جلب الطلبات' });
  }
});

// ========================================
// GET /api/orders/:id - Get single order
// ========================================
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const order = fetchOne(
      'SELECT o.*, b.name as branch_name, b.phone as branch_phone FROM orders o LEFT JOIN branches b ON o.branch_id = b.id WHERE o.id = ?',
      [parseInt(id)]
    );

    if (!order) {
      return res.status(404).json({ error: 'الطلب غير موجود' });
    }

    order.items = fetchAll(
      'SELECT oi.*, p.name as product_name FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?',
      [order.id]
    );

    res.json(order);
  } catch (err) {
    console.error('Error fetching order:', err);
    res.status(500).json({ error: 'فشل في جلب الطلب' });
  }
});

// ========================================
// PUT /api/orders/:id/status - Update order status
// ========================================
router.put('/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'حالة غير صحيحة', valid_statuses: validStatuses });
    }

    const existing = fetchOne('SELECT id FROM orders WHERE id = ?', [parseInt(id)]);
    if (!existing) {
      return res.status(404).json({ error: 'الطلب غير موجود' });
    }

    getDb().run('UPDATE orders SET status = ? WHERE id = ?', [status, parseInt(id)]);
    saveDatabase();

    const order = fetchOne(
      'SELECT o.*, b.name as branch_name FROM orders o LEFT JOIN branches b ON o.branch_id = b.id WHERE o.id = ?',
      [parseInt(id)]
    );

    res.json({ message: 'تم تحديث حالة الطلب بنجاح', order });
  } catch (err) {
    console.error('Error updating order status:', err);
    res.status(500).json({ error: 'فشل في تحديث حالة الطلب' });
  }
});

module.exports = router;
