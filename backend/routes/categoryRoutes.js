const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, runInsert, getDb, saveDatabase } = require('../db/helpers');

// ========================================
// GET /api/categories - Get all categories with products
// ========================================
router.get('/', (req, res) => {
  try {
    const categories = fetchAll('SELECT * FROM categories ORDER BY order_index ASC, id ASC');

    categories.forEach(cat => {
      cat.products = fetchAll('SELECT * FROM products WHERE category_id = ? ORDER BY id ASC', [cat.id]);
    });

    res.json(categories);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'فشل في جلب التصنيفات' });
  }
});

// ========================================
// POST /api/categories - Add a new category
// ========================================
router.post('/', (req, res) => {
  try {
    const { name, order_index } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'اسم التصنيف مطلوب' });
    }

    const id = runInsert(
      'INSERT INTO categories (name, order_index) VALUES (?, ?)',
      [name, order_index || 0]
    );

    const category = fetchOne('SELECT * FROM categories WHERE id = ?', [id]);
    res.status(201).json(category);
  } catch (err) {
    console.error('Error adding category:', err);
    res.status(500).json({ error: 'فشل في إضافة التصنيف' });
  }
});

// ========================================
// PUT /api/categories/:id - Update a category
// ========================================
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, order_index } = req.body;

    const existing = fetchOne('SELECT id FROM categories WHERE id = ?', [parseInt(id)]);
    if (!existing) {
      return res.status(404).json({ error: 'التصنيف غير موجود' });
    }

    const fields = [];
    const values = [];

    if (name !== undefined) { fields.push('name = ?'); values.push(name); }
    if (order_index !== undefined) { fields.push('order_index = ?'); values.push(order_index); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'لا توجد حقول للتحديث' });
    }

    values.push(parseInt(id));
    getDb().run(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values);
    saveDatabase();

    const category = fetchOne('SELECT * FROM categories WHERE id = ?', [parseInt(id)]);
    res.json(category);
  } catch (err) {
    console.error('Error updating category:', err);
    res.status(500).json({ error: 'فشل في تحديث التصنيف' });
  }
});

module.exports = router;
