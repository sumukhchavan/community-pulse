import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';

const router = express.Router();

// Cache nudges for the day
let nudgeCache = { date: null, nudges: [] };

// GET /api/nudges
router.get('/', async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    if (nudgeCache.date === today && nudgeCache.nudges.length > 0) {
      return res.json({ nudges: nudgeCache.nudges, cached: true, date: today });
    }

    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const weeklyStats = db.prepare(
      `SELECT resource_type, AVG(quantity) as avg_qty FROM reports WHERE date(reported_at) >= ? GROUP BY resource_type ORDER BY avg_qty DESC`
    ).all(weekAgo);
    const worstResource = weeklyStats[0]?.resource_type || 'water';

    // Try to generate AI nudges via Claude if API key present
    let aiNudges = [];
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const { default: Anthropic } = await import('@anthropic-ai/sdk');
        const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

        // Get weather from Open-Meteo (free, no key needed)
        let weatherCtx = 'hot and dry';
        try {
          const { default: axios } = await import('axios');
          const lat = process.env.WEATHER_LAT || '19.0760';
          const lon = process.env.WEATHER_LON || '72.8777';
          const w = await axios.get(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`,
            { timeout: 3000 }
          );
          const cw = w.data.current_weather;
          weatherCtx = `${cw.temperature}°C, wind ${cw.windspeed} km/h`;
        } catch (_) {}

        const month = new Date().getMonth() + 1;
        const season = month >= 6 && month <= 9 ? 'Monsoon' : month >= 3 && month <= 5 ? 'Summer' : month >= 10 && month <= 11 ? 'Post-Monsoon' : 'Winter';

        const msg = await client.messages.create({
          model: 'claude-sonnet-4-5',
          max_tokens: 600,
          messages: [{
            role: 'user',
            content: `You are a community resource advisor for informal settlements in India.
Generate exactly 3 actionable, culturally warm nudges in English.
Context: worst resource = ${worstResource}, weather = ${weatherCtx}, season = ${season}.
Each nudge must have: { type ("alert"|"tip"|"praise"), message (max 90 chars), resource ("water"|"electricity"|"waste"|null), icon (emoji), action (short verb phrase, max 30 chars), reward_pts (2-10) }
Return valid JSON array only. No explanation.`
          }],
        });

        const text = msg.content[0].text;
        const match = text.match(/\[[\s\S]*\]/);
        if (match) aiNudges = JSON.parse(match[0]);
      } catch (aiErr) {
        console.warn('Claude nudge generation failed, using DB fallback:', aiErr.message);
      }
    }

    // Fallback: pull from seeded nudges DB
    let nudges = aiNudges.length > 0 ? aiNudges : db.prepare(
      `SELECT type, area, message, resource, icon, action, reward_pts FROM nudges ORDER BY RANDOM() LIMIT 5`
    ).all();

    // Hard fallback
    if (nudges.length === 0) {
      nudges = [
        { type: 'tip',    message: '💧 Fill your water containers before 8 AM — supply pressure is highest then.', resource: 'water',       icon: '💧', action: 'Fill water containers', reward_pts: 5 },
        { type: 'tip',    message: '⚡ Unplug chargers when not in use — saves 10% electricity monthly.',           resource: 'electricity', icon: '⚡', action: 'Unplug idle chargers',   reward_pts: 5 },
        { type: 'praise', message: '🏆 Amazing — your community logged resources 5 days in a row!',                resource: null,          icon: '🏆', action: null,                      reward_pts: 0 },
      ];
    }

    nudgeCache = { date: today, nudges };
    res.json({ nudges, cached: false, date: today, worst_resource: worstResource });
  } catch (err) {
    console.error('Nudges error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/nudges — admin broadcast a custom nudge
router.post('/', (req, res) => {
  try {
    const { type = 'tip', area, message, resource, icon = '📢', action, reward_pts = 0 } = req.body;
    if (!message) return res.status(400).json({ error: 'message required' });

    const id = uuidv4();
    db.prepare(
      `INSERT INTO nudges (id, type, area, message, resource, icon, action, reward_pts) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, type, area || null, message, resource || null, icon, action || null, reward_pts);

    nudgeCache = { date: null, nudges: [] }; // invalidate cache
    res.status(201).json({ success: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
