import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/ghost-check
router.get('/', (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const allHouseholds = db.prepare('SELECT * FROM households').all();
    const reportedToday = new Set(
      db.prepare(`SELECT DISTINCT household_id FROM reports WHERE date(reported_at) = date('now')`).all().map(r => r.household_id)
    );

    // Households that usually report (4+ days in last 7) but silent today after 10 AM
    const usualReporters = db.prepare(`
      SELECT household_id, COUNT(*) as days_reported,
             AVG(CAST(strftime('%H', reported_at) AS INTEGER)) as avg_hour
      FROM reports
      WHERE date(reported_at) >= date('now', '-7 days')
      GROUP BY household_id HAVING days_reported >= 4
    `).all();

    const ghosts = [];
    const currentHour = new Date().getHours();

    usualReporters.forEach(({ household_id, days_reported, avg_hour }) => {
      if (!reportedToday.has(household_id) && currentHour >= 10) {
        const hh = allHouseholds.find(h => h.id === household_id);
        if (hh) {
          const flag = db.prepare(`SELECT * FROM ghost_flags WHERE household_id = ? AND resolved = 0`).get(household_id);
          ghosts.push({
            household_id,
            code: hh.code,
            name: hh.name,
            area: hh.area,
            consecutive_days: flag?.consecutive_days || 1,
            first_missed: flag?.first_missed || today,
            avg_report_hour: Math.round(avg_hour || 8),
            days_reported_last_week: days_reported,
          });
        }
      }
    });

    const criticalGhosts = db.prepare(`
      SELECT gf.*, h.code, h.name, h.area, h.phone
      FROM ghost_flags gf
      JOIN households h ON h.id = gf.household_id
      WHERE gf.resolved = 0
      ORDER BY gf.consecutive_days DESC
    `).all();

    res.json({
      ghost_today:    ghosts,
      ghost_critical: criticalGhosts.filter(g => g.consecutive_days >= 3),
      total_ghosts:   criticalGhosts.length,
      checked_at:     new Date().toISOString(),
    });
  } catch (err) {
    console.error('Ghost check error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ghost-check/resolve — mark a ghost as resolved
router.post('/resolve', (req, res) => {
  try {
    const { household_id } = req.body;
    db.prepare(`UPDATE ghost_flags SET resolved = 1 WHERE household_id = ? AND resolved = 0`).run(household_id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
