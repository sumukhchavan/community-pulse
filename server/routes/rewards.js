import express from 'express';
import db from '../db.js';

const router = express.Router();

// GET /api/rewards — top households by points
router.get('/', (req, res) => {
  try {
    const rewards = db.prepare(`
      SELECT h.id, h.code, h.name, h.area,
             rw.points, rw.streak, rw.trust_score, rw.last_report
      FROM rewards rw
      JOIN households h ON h.id = rw.household_id
      ORDER BY rw.points DESC
    `).all();

    const totalPoints = rewards.reduce((s, r) => s + r.points, 0);
    const milestones = [
      { threshold: 1000, label: '🥉 Community Bronze',  achieved: totalPoints >= 1000 },
      { threshold: 2500, label: '🥈 Community Silver',  achieved: totalPoints >= 2500 },
      { threshold: 5000, label: '🥇 Community Gold',    achieved: totalPoints >= 5000 },
      { threshold: 10000, label: '💎 Community Diamond', achieved: totalPoints >= 10000 },
    ];

    const nextMilestone = milestones.find(m => !m.achieved) || milestones[milestones.length - 1];

    res.json({ rewards, total_points: totalPoints, milestones, next_milestone: nextMilestone });
  } catch (err) {
    console.error('Rewards error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
