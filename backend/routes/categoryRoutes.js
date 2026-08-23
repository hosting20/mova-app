const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, runInsert, buildUpdate } = require('../db/helpers');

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
    const categoryId = parseInt(req.params.id);
    const { name } = req.body;

    const existing = fetchOne('SELECT id FROM categories WHERE id = ?', [categoryId]);
    if (!existing) {
      return res.status(404).json({ error: 'التصنيف غير موجود' });
    }

    if (name !== undefined && !name) {
      return res.status(400).json({ error: 'اسم التصنيف مطلوب' });
    }

    const updated = buildUpdate('categories', categoryId, ['name', 'order_index'], req.body);
    if (!updated) {
      return res.status(400).json({ error: 'لا توجد حقول للتحديث' });
    }

    const category = fetchOne('SELECT * FROM categories WHERE id = ?', [categoryId]);
    res.json(category);
  } catch (err) {
    console.error('Error updating category:', err);
    res.status(500).json({ error: 'فشل في تحديث التصنيف' });
  }
});

module.exports = router;
