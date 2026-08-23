const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, runInsert, buildUpdate } = require('../db/helpers');

// ========================================
// GET /api/products - Get all products
// ========================================
router.get('/', (req, res) => {
  try {
    const products = fetchAll(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.id ASC
    `);
    res.json(products);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'فشل في جلب المنتجات' });
  }
});

// ========================================
// POST /api/products - Add a new product
// ========================================
router.post('/', (req, res) => {
  try {
    const { category_id, name, price, status, description } = req.body;

    if (!category_id || !name || price == null) {
      return res.status(400).json({ error: 'التصنيف، الاسم، والسعر مطلوبة' });
    }

    const category = fetchOne('SELECT id FROM categories WHERE id = ?', [category_id]);
    if (!category) {
      return res.status(400).json({ error: 'التصنيف المحدد غير موجود' });
    }

    const id = runInsert(
      `INSERT INTO products (category_id, name, price, status, description) VALUES (?, ?, ?, ?, ?)`,
      [category_id, name, price, status || 'available', description || '']
    );

    const product = fetchOne('SELECT * FROM products WHERE id = ?', [id]);
    res.status(201).json(product);
  } catch (err) {
    console.error('Error adding product:', err);
    res.status(500).json({ error: 'فشل في إضافة المنتج' });
  }
});

// ========================================
// PUT /api/products/:id - Update a product
// ========================================
router.put('/:id', (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    const { category_id, name, price } = req.body;

    const existing = fetchOne('SELECT id FROM products WHERE id = ?', [productId]);
    if (!existing) {
      return res.status(404).json({ error: 'المنتج غير موجود' });
    }

    if (name !== undefined && !name) {
      return res.status(400).json({ error: 'اسم المنتج مطلوب' });
    }
    if (price !== undefined && price == null) {
      return res.status(400).json({ error: 'سعر المنتج مطلوب' });
    }
    if (category_id !== undefined) {
      if (!category_id) {
        return res.status(400).json({ error: 'التصنيف مطلوب' });
      }
      const category = fetchOne('SELECT id FROM categories WHERE id = ?', [category_id]);
      if (!category) {
        return res.status(400).json({ error: 'التصنيف المحدد غير موجود' });
      }
    }

    const updated = buildUpdate(
      'products', productId,
      ['category_id', 'name', 'price', 'status', 'description'],
      req.body
    );
    if (!updated) {
      return res.status(400).json({ error: 'لا توجد حقول للتحديث' });
    }

    const product = fetchOne('SELECT * FROM products WHERE id = ?', [productId]);
    res.json(product);
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: 'فشل في تحديث المنتج' });
  }
});

module.exports = router;
