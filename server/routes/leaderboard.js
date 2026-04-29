import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/leaderboard?period=week|month
router.get('/', (req, res) => {
  try {
    const { period = 'week' } = req.query;
    const since = new Date(Date.now() - (period === 'month' ? 30 : 7) * 86400000).toISOString();

    const leaderboard = db.prepare(`
      SELECT
        h.id, h.code, h.name, h.area, h.language,
        COUNT(r.id)                            AS report_count,
        COALESCE(rw.points, 0)                 AS points,
        COALESCE(rw.streak, 0)                 AS streak,
        COALESCE(rw.trust_score, 80)           AS trust_score,
        GROUP_CONCAT(DISTINCT r.resource_type) AS resources,
        MAX(r.reported_at)                     AS last_reported
      FROM households h
      LEFT JOIN reports r  ON r.household_id = h.id AND r.reported_at >= ?
      LEFT JOIN rewards rw ON rw.household_id = h.id
      GROUP BY h.id
      ORDER BY report_count DESC, points DESC
      LIMIT 20
    `).all(since);

    // Ripple scores
    const rippleScores = db.prepare(
      `SELECT source_household_id, COUNT(*) as ripple_score FROM ripple_events GROUP BY source_household_id`
    ).all();
    const rippleMap = {};
    rippleScores.forEach(r => { rippleMap[r.source_household_id] = r.ripple_score; });

    const enriched = leaderboard.map((h, idx) => ({
      ...h,
      rank: idx + 1,
      ripple_score: rippleMap[h.id] || 0,
      is_ripple_influencer: (rippleMap[h.id] || 0) >= 2,
    }));

    // Community totals
    const totals = db.prepare(
      `SELECT resource_type, SUM(quantity) as total FROM reports WHERE reported_at >= ? GROUP BY resource_type`
    ).all(since);

    res.json({ leaderboard: enriched, period, totals });
  } catch (err) {
    console.error('Leaderboard error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
