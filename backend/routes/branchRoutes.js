const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, runInsert, runQuery } = require('../db/helpers');

// ========================================
// GET /api/branches - Get all branches
// ========================================
router.get('/', (req, res) => {
  try {
    const branches = fetchAll('SELECT * FROM branches ORDER BY id ASC');
    res.json(branches);
  } catch (err) {
    console.error('Error fetching branches:', err);
    res.status(500).json({ error: 'فشل في جلب الفروع' });
  }
});

// ========================================
// POST /api/branches - Add a new branch
// ========================================
router.post('/', (req, res) => {
  try {
    const { name, phone, driver_phone, latitude, longitude, status } = req.body;

    if (!name || latitude == null || longitude == null) {
      return res.status(400).json({ error: 'الاسم، خط العرض، وخط الطول مطلوبة' });
    }

    const id = runInsert(
      `INSERT INTO branches (name, phone, driver_phone, latitude, longitude, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [name, phone || '', driver_phone || '', latitude, longitude, status || 'active']
    );

    const branch = fetchOne('SELECT * FROM branches WHERE id = ?', [id]);
    res.status(201).json(branch);
  } catch (err) {
    console.error('Error adding branch:', err);
    res.status(500).json({ error: 'فشل في إضافة الفرع' });
  }
});

// ========================================
// PUT /api/branches/:id - Update a branch
// ========================================
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, driver_phone, latitude, longitude, status } = req.body;

    const existing = fetchOne('SELECT id FROM branches WHERE id = ?', [parseInt(id)]);
    if (!existing) {
      return res.status(404).json({ error: 'الفرع غير موجود' });
    }

    const fields = [];
    const values = [];

    if (name !== undefined) { fields.push('name = ?'); values.push(name); }
    if (phone !== undefined) { fields.push('phone = ?'); values.push(phone); }
    if (driver_phone !== undefined) { fields.push('driver_phone = ?'); values.push(driver_phone); }
    if (latitude !== undefined) { fields.push('latitude = ?'); values.push(latitude); }
    if (longitude !== undefined) { fields.push('longitude = ?'); values.push(longitude); }
    if (status !== undefined) { fields.push('status = ?'); values.push(status); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'لا توجد حقول للتحديث' });
    }

    values.push(parseInt(id));
    const { getDb, saveDatabase } = require('../db/database');
    getDb().run(`UPDATE branches SET ${fields.join(', ')} WHERE id = ?`, values);
    saveDatabase();

    const branch = fetchOne('SELECT * FROM branches WHERE id = ?', [parseInt(id)]);
    res.json(branch);
  } catch (err) {
    console.error('Error updating branch:', err);
    res.status(500).json({ error: 'فشل في تحديث الفرع' });
  }
});

module.exports = router;
