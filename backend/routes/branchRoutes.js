const express = require('express');
const router = express.Router();
const { fetchAll, fetchOne, runInsert, buildUpdate } = require('../db/helpers');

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
    const branchId = parseInt(req.params.id);
    const { name, latitude, longitude } = req.body;

    const existing = fetchOne('SELECT id FROM branches WHERE id = ?', [branchId]);
    if (!existing) {
      return res.status(404).json({ error: 'الفرع غير موجود' });
    }

    if (name !== undefined && !name) {
      return res.status(400).json({ error: 'اسم الفرع مطلوب' });
    }
    if ((latitude !== undefined && latitude == null) || (longitude !== undefined && longitude == null)) {
      return res.status(400).json({ error: 'خط العرض وخط الطول مطلوبان' });
    }

    const updated = buildUpdate(
      'branches', branchId,
      ['name', 'phone', 'driver_phone', 'latitude', 'longitude', 'status'],
      req.body
    );
    if (!updated) {
      return res.status(400).json({ error: 'لا توجد حقول للتحديث' });
    }

    const branch = fetchOne('SELECT * FROM branches WHERE id = ?', [branchId]);
    res.json(branch);
  } catch (err) {
    console.error('Error updating branch:', err);
    res.status(500).json({ error: 'فشل في تحديث الفرع' });
  }
});

module.exports = router;
