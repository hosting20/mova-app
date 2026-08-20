const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, runInsert, getDb, saveDatabase } = require('../db/helpers');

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
    const { id } = req.params;
    const { category_id, name, price, status, description } = req.body;

    const existing = fetchOne('SELECT id FROM products WHERE id = ?', [parseInt(id)]);
    if (!existing) {
      return res.status(404).json({ error: 'المنتج غير موجود' });
    }

    const fields = [];
    const values = [];

    if (category_id !== undefined) { fields.push('category_id = ?'); values.push(category_id); }
    if (name !== undefined) { fields.push('name = ?'); values.push(name); }
    if (price !== undefined) { fields.push('price = ?'); values.push(price); }
    if (status !== undefined) { fields.push('status = ?'); values.push(status); }
    if (description !== undefined) { fields.push('description = ?'); values.push(description); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'لا توجد حقول للتحديث' });
    }

    values.push(parseInt(id));
    getDb().run(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values);
    saveDatabase();

    const product = fetchOne('SELECT * FROM products WHERE id = ?', [parseInt(id)]);
    res.json(product);
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: 'فشل في تحديث المنتج' });
  }
});

module.exports = router;
