import express from 'express';
import db from '../db.js';
const router = express.Router();

// GET /api/ivr/menu — returns IVR menu structure
router.get('/menu', (_req, res) => {
  res.json({
    welcome: 'Welcome to SahaSanchay. Press 1 for Water, 2 for Electricity, 3 for Waste.',
    options: [
      { key: '1', resource: 'water',       prompt: 'Enter your water usage in buckets, then press #' },
      { key: '2', resource: 'electricity', prompt: 'Enter hours of electricity used, then press #' },
      { key: '3', resource: 'waste',       prompt: 'Enter number of waste bags, then press #' },
    ],
  });
});

// POST /api/ivr/log — simulate an IVR call log
router.post('/log', (req, res) => {
  try {
    const { household_id, resource_type, quantity } = req.body;
    if (!household_id || !resource_type || quantity == null)
      return res.status(400).json({ error: 'Missing fields' });

    const units = { water: 'buckets', electricity: 'hours', waste: 'bags' };
    db.prepare(
      `INSERT INTO reports (id, household_id, resource_type, quantity, unit, channel, reported_at)
       VALUES (?, ?, ?, ?, ?, 'ivr', datetime('now'))`
    ).run(crypto.randomUUID(), household_id, resource_type, quantity, units[resource_type] || 'units');

    res.json({ success: true, message: `✅ IVR log received: ${quantity} ${units[resource_type]}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
