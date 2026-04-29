import express from 'express';
import db from '../db.js';

const router = express.Router();
let seasonalCache = { ts: 0, data: null };

// GET /api/seasonal
router.get('/', async (req, res) => {
  try {
    if (Date.now() - seasonalCache.ts < 3600000 && seasonalCache.data) {
      return res.json(seasonalCache.data);
    }

    const notes = db.prepare('SELECT * FROM seasonal_notes ORDER BY month').all();
    const currentMonth = new Date().getMonth() + 1;

    const calendar = Array.from({ length: 12 }, (_, i) => {
      const monthNotes = notes.filter(n => n.month === i + 1);
      const maxRisk = monthNotes.reduce((m, n) => Math.max(m, n.risk_level), 1);
      return {
        month: i + 1,
        month_name: new Date(2024, i, 1).toLocaleString('en', { month: 'short' }),
        risk_level: maxRisk,
        notes: monthNotes,
      };
    });

    const currentMonthData = calendar.find(c => c.month === currentMonth);
    let aiInsight = null;

    if (process.env.ANTHROPIC_API_KEY && currentMonthData?.risk_level >= 3) {
      try {
        const { default: Anthropic } = await import('@anthropic-ai/sdk');
        const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
        const msg = await client.messages.create({
          model: 'claude-sonnet-4-5',
          max_tokens: 200,
          messages: [{
            role: 'user',
            content: `An informal settlement in India is in month ${currentMonth}. Historical data shows risk level ${currentMonthData.risk_level}/5.
Notes: ${currentMonthData.notes.map(n => n.note).join('; ')}
Write 2 short sentences: a proactive warning for the community leader. Be specific, actionable, warm. Start with emoji.`,
          }],
        });
        aiInsight = msg.content[0].text;
      } catch (_) {}
    }

    if (!aiInsight && currentMonthData?.risk_level >= 3) {
      const res0 = currentMonthData.notes[0];
      aiInsight = `⚠️ This month historically shows high ${res0?.resource_type || 'resource'} stress. ${res0?.note || 'Prepare your household now.'}`;
    }

    const data = { calendar, current_month: currentMonth, ai_insight: aiInsight, last_updated: new Date().toISOString() };
    seasonalCache = { ts: Date.now(), data };
    res.json(data);
  } catch (err) {
    console.error('Seasonal error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
