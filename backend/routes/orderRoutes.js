const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, runInsert, getDb, saveDatabase } = require('../db/helpers');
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

    // d) Calculate total price from database prices
    let totalPrice = 0;
    const orderItems = [];

    for (const item of items) {
      const { product_id, quantity } = item;

      if (!product_id || !quantity || quantity <= 0) {
        return res.status(400).json({ error: 'بيانات المنتج غير صحيحة (product_id, quantity مطلوبان)' });
      }

      const product = fetchOne("SELECT * FROM products WHERE id = ? AND status = 'available'", [product_id]);
      if (!product) {
        return res.status(404).json({ error: `المنتج رقم ${product_id} غير موجود أو غير متوفر` });
      }

      const itemTotal = product.price * quantity;
      totalPrice += itemTotal;
      orderItems.push({ product_id, quantity, price: product.price });
    }

    // e) Generate unique order number (MV-00001)
    const countResult = fetchOne('SELECT COUNT(*) as count FROM orders');
    const orderNumber = `MV-${String(countResult.count + 1).padStart(5, '0')}`;

    // f) Save order
    const orderId = runInsert(
      `INSERT INTO orders (order_number, customer_name, customer_phone, total_price, payment_method, distance_km, status, district, branch_id)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [orderNumber, customer_name, customer_phone, totalPrice, payment_method || 'cash', parseFloat(minDistance.toFixed(2)), district || '', nearestBranch.id]
    );

    // Save order items
    for (const item of orderItems) {
      runInsert(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, item.price]
      );
    }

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
    const { status, date, branch_id } = req.query;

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
    if (branch_id) {
      sql += ' AND o.branch_id = ?';
      params.push(parseInt(branch_id));
    }

    sql += ' ORDER BY o.id DESC';

    const orders = fetchAll(sql, params);

    // Fetch items for each order
    for (const order of orders) {
      order.items = fetchAll(
        `SELECT oi.*, p.name as product_name FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?`,
        [order.id]
      );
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
