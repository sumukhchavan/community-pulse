import express from 'express';
import db from '../db.js';

const router = express.Router();

router.get('/', (req, res) => {
  try {
    const events = db.prepare(`
      SELECT re.*,
             hs.code AS source_code, hs.area AS source_area,
             hi.code AS influenced_code
      FROM ripple_events re
      JOIN households hs ON hs.id = re.source_household_id
      JOIN households hi ON hi.id = re.influenced_household_id
    `).all();

    const influencers = db.prepare(`
      SELECT source_household_id AS id, COUNT(*) AS ripple_score, h.code, h.name, h.area
      FROM ripple_events
      JOIN households h ON h.id = source_household_id
      GROUP BY source_household_id ORDER BY ripple_score DESC LIMIT 5
    `).all();

    res.json({ events, influencers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
