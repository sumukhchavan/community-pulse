import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';
import { ReportSchema } from '../schemas/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import logger from '../middleware/logger.js';

const router = express.Router();

// POST /api/report — log a resource usage (validated)
router.post('/', asyncHandler(async (req, res) => {
  // Zod parse — throws ZodError caught by global errorHandler → 422
  const data = ReportSchema.parse({
    ...req.body,
    quantity: Number(req.body.quantity),
  });

  const { household_id, resource_type, quantity, channel, notes } = data;
  const unit = data.unit || { water: 'Litres', electricity: 'kWh', waste: 'kg' }[resource_type];

  const id = uuidv4();
  db.prepare(`
    INSERT INTO reports (id, household_id, resource_type, quantity, unit, channel, notes, reported_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `).run(id, household_id, resource_type, quantity, unit, channel, notes || null);

  // Award points, update streak & trust score
  const existing = db.prepare('SELECT * FROM rewards WHERE household_id = ?').get(household_id);
  const todayStr  = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const newStreak = existing?.last_report === yesterday ? (existing.streak || 0) + 1 : 1;
  const newTrust  = Math.min(100, (existing?.trust_score || 80) + 1);
  const newPoints = (existing?.points || 0) + 2;

  if (existing) {
    db.prepare('UPDATE rewards SET points=?, streak=?, trust_score=?, last_report=? WHERE household_id=?')
      .run(newPoints, newStreak, newTrust, todayStr, household_id);
  } else {
    db.prepare('INSERT INTO rewards (id, household_id, points, streak, trust_score, last_report) VALUES (?,?,?,?,?,?)')
      .run(uuidv4(), household_id, 2, 1, 81, todayStr);
  }

  // Clear ghost flag
  db.prepare('UPDATE ghost_flags SET resolved=1 WHERE household_id=? AND resolved=0').run(household_id);

  logger.info({ household_id, resource_type, quantity, channel }, 'Report logged');

  const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
  res.status(201).json({
    success: true, report,
    points_earned: 2, streak: newStreak, trust_score: newTrust,
    message: `✅ Logged! +2 Points. Streak: ${newStreak} days 🔥`,
  });
}));

// GET /api/report/:householdId — last 50 reports
router.get('/:householdId', asyncHandler(async (req, res) => {
  const reports = db.prepare(
    'SELECT * FROM reports WHERE household_id = ? ORDER BY reported_at DESC LIMIT 50'
  ).all(req.params.householdId);
  res.json(reports);
}));

export default router;
