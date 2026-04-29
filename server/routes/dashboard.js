import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/dashboard — community health overview
router.get('/', (req, res) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

    const totalHouseholds = db.prepare('SELECT COUNT(*) as c FROM households').get().c;

    const todayParticipants = db.prepare(
      `SELECT COUNT(DISTINCT household_id) as c FROM reports WHERE date(reported_at) = date('now')`
    ).get().c;

    const todayTotals = db.prepare(
      `SELECT resource_type, SUM(quantity) as total, AVG(quantity) as avg_qty, COUNT(*) as count
       FROM reports WHERE date(reported_at) = date('now') GROUP BY resource_type`
    ).all();

    const weeklyTrend = db.prepare(
      `SELECT date(reported_at) as day, resource_type, SUM(quantity) as total, COUNT(DISTINCT household_id) as participants
       FROM reports WHERE date(reported_at) >= ? GROUP BY day, resource_type ORDER BY day ASC`
    ).all(weekAgo);

    const waterData    = todayTotals.find(t => t.resource_type === 'water');
    const energyData   = todayTotals.find(t => t.resource_type === 'electricity');
    const wasteData    = todayTotals.find(t => t.resource_type === 'waste');

    const participationScore = Math.min(100, (todayParticipants / totalHouseholds) * 100);
    const waterAvg    = waterData?.avg_qty || 10;
    const waterScore  = Math.max(0, Math.min(100, 100 - ((waterAvg - 7) / 10) * 100));
    const energyAvg   = energyData?.avg_qty || 8;
    const energyScore = Math.max(0, Math.min(100, 100 - ((energyAvg - 5) / 8) * 100));
    const wasteCount  = wasteData?.count || 0;
    const wasteScore  = Math.max(0, 100 - (wasteCount / totalHouseholds) * 30);

    const healthScore = Math.round(
      (waterScore * 0.35) + (energyScore * 0.3) + (wasteScore * 0.2) + (participationScore * 0.15)
    );

    const ghostCount  = db.prepare(`SELECT COUNT(*) as c FROM ghost_flags WHERE resolved = 0`).get().c;
    const totalPoints = db.prepare('SELECT COALESCE(SUM(points), 0) as t FROM rewards').get().t;
    const urgentNudges = db.prepare(`SELECT COUNT(*) as c FROM nudges WHERE type = 'alert'`).get().c;

    res.json({
      health_score: healthScore,
      sub_scores: {
        water:  Math.round(waterScore),
        electricity: Math.round(energyScore),
        waste:  Math.round(wasteScore),
      },
      participation: {
        today: todayParticipants,
        total: totalHouseholds,
        percent: Math.round(participationScore),
      },
      today_totals: todayTotals,
      weekly_trend: weeklyTrend,
      ghost_count: ghostCount,
      total_points: totalPoints,
      urgent_nudges: urgentNudges,
      community_goal: 5000,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
