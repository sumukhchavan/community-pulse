import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { twilioLimiter } from '../middleware/security.js';
import logger from '../middleware/logger.js';

const router = express.Router();

// ── SMS Webhook: POST /api/webhooks/twilio/sms ─────────────────────────────
// Twilio sends URL-encoded body: { From, Body, To }
router.post('/sms', twilioLimiter, asyncHandler(async (req, res) => {
  const from = req.body.From || '';
  const body = (req.body.Body || '').trim().toUpperCase();

  logger.info({ from, body }, 'Twilio SMS received');

  // Find household by phone number
  const household = db.prepare('SELECT * FROM households WHERE phone = ?').get(from);

  const twimlHeader = 'Content-Type: text/xml';
  const twiml = (msg) => `<?xml version="1.0" encoding="UTF-8"?>
<MessagingResponse><Message>${msg}</Message></MessagingResponse>`;

  if (!household) {
    return res.set('Content-Type', 'text/xml').send(twiml(
      'Your number is not registered. Contact your area organiser to register.'
    ));
  }

  // Parse "WATER 30", "ELEC 2.5", "WASTE 1"
  const match = body.match(/^(WATER|ELEC|ELECTRICITY|WASTE|GARBAGE)\s+(\d+(?:\.\d+)?)$/);
  if (!match) {
    return res.set('Content-Type', 'text/xml').send(twiml(
      'Format: WATER [litres], ELEC [kWh], or WASTE [kg]. Example: WATER 30'
    ));
  }

  const resourceMap = { WATER: 'water', ELEC: 'electricity', ELECTRICITY: 'electricity', WASTE: 'waste', GARBAGE: 'waste' };
  const unitMap = { water: 'Litres', electricity: 'kWh', waste: 'kg' };
  const resource = resourceMap[match[1]];
  const quantity = parseFloat(match[2]);
  const unit = unitMap[resource];

  // Insert report
  const reportId = uuidv4();
  db.prepare(`
    INSERT INTO reports (id, household_id, resource_type, quantity, unit, channel)
    VALUES (?, ?, ?, ?, ?, 'sms')
  `).run(reportId, household.id, resource, quantity, unit);

  // Update rewards streak
  db.prepare(`
    INSERT INTO rewards (id, household_id, points, streak, last_report)
    VALUES (?, ?, 10, 1, datetime('now'))
    ON CONFLICT(household_id) DO UPDATE SET
      points    = points + 10,
      streak    = streak + 1,
      last_report = datetime('now')
  `).run(uuidv4(), household.id);

  logger.info({ household: household.code, resource, quantity }, 'SMS report logged');

  res.set('Content-Type', 'text/xml').send(twiml(
    `✅ Logged ${quantity} ${unit} of ${resource} for ${household.name}. Keep it up! Reply WATER, ELEC, or WASTE to report more.`
  ));
}));

// ── Voice Webhook: POST /api/webhooks/twilio/voice ─────────────────────────
// Twilio hits this when someone calls the toll-free number
router.post('/voice', twilioLimiter, (req, res) => {
  const from = req.body.From || '';
  logger.info({ from }, 'Twilio voice call received');

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="woman" language="en-IN">
    Welcome to SahaSanchay Community Resource Tracker.
    Press 1 to report Water usage.
    Press 2 to report Electricity usage.
    Press 3 to report Waste.
    Press 9 to hear your current streak.
  </Say>
  <Gather numDigits="1" action="/api/webhooks/twilio/voice/collect" method="POST" timeout="10">
    <Say voice="woman" language="en-IN">Please press a key now.</Say>
  </Gather>
  <Say voice="woman">We did not receive your input. Goodbye.</Say>
</Response>`;

  res.set('Content-Type', 'text/xml').send(twiml);
});

// ── Voice Collect: POST /api/webhooks/twilio/voice/collect ─────────────────
// Handles DTMF keypad input after the menu
router.post('/voice/collect', twilioLimiter, asyncHandler(async (req, res) => {
  const digit = req.body.Digits;
  const from  = req.body.From || '';

  const household = db.prepare('SELECT * FROM households WHERE phone = ?').get(from);

  const say = (msg, gather = false) => {
    const gatherTag = gather
      ? `<Gather numDigits="3" action="/api/webhooks/twilio/voice/amount?resource=${gather}&from=${encodeURIComponent(from)}" method="POST" timeout="10"><Say voice="woman" language="en-IN">${msg}</Say></Gather>`
      : `<Say voice="woman" language="en-IN">${msg}</Say>`;
    return `<?xml version="1.0" encoding="UTF-8"?><Response>${gatherTag}</Response>`;
  };

  if (!household) {
    return res.set('Content-Type', 'text/xml').send(say('Your number is not registered. Please contact your area organiser.'));
  }

  const menuMap = { '1': 'water', '2': 'electricity', '3': 'waste' };

  if (digit === '9') {
    const reward = db.prepare('SELECT streak, points FROM rewards WHERE household_id = ?').get(household.id);
    const msg = reward
      ? `${household.name}, your current streak is ${reward.streak} days and you have ${reward.points} points. Great work!`
      : `${household.name}, you have no reports yet. Start reporting to build your streak!`;
    return res.set('Content-Type', 'text/xml').send(say(msg));
  }

  const resource = menuMap[digit];
  if (!resource) {
    return res.set('Content-Type', 'text/xml').send(say('Invalid option. Please call back and press 1, 2, 3, or 9.'));
  }

  const unitMap = { water: 'litres', electricity: 'kilowatt hours', waste: 'kilograms' };
  res.set('Content-Type', 'text/xml').send(
    say(`You selected ${resource}. Please enter the amount in ${unitMap[resource]} using your keypad, then press hash.`, resource)
  );
}));

// ── Voice Amount: POST /api/webhooks/twilio/voice/amount ───────────────────
router.post('/voice/amount', twilioLimiter, asyncHandler(async (req, res) => {
  const { resource, from } = req.query;
  const digits = req.body.Digits || '';
  const quantity = parseFloat(digits);

  const say = (msg) => `<?xml version="1.0" encoding="UTF-8"?><Response><Say voice="woman" language="en-IN">${msg}</Say></Response>`;

  if (!resource || isNaN(quantity) || quantity <= 0) {
    return res.set('Content-Type', 'text/xml').send(say('Invalid amount. Please call back and try again.'));
  }

  const household = db.prepare('SELECT * FROM households WHERE phone = ?').get(decodeURIComponent(from));
  if (!household) return res.set('Content-Type', 'text/xml').send(say('Number not found. Goodbye.'));

  const unitMap = { water: 'Litres', electricity: 'kWh', waste: 'kg' };
  const unit = unitMap[resource] || resource;

  db.prepare(`INSERT INTO reports (id, household_id, resource_type, quantity, unit, channel) VALUES (?, ?, ?, ?, ?, 'ivr')`)
    .run(uuidv4(), household.id, resource, quantity, unit);

  db.prepare(`
    INSERT INTO rewards (id, household_id, points, streak, last_report)
    VALUES (?, ?, 10, 1, datetime('now'))
    ON CONFLICT(household_id) DO UPDATE SET points = points + 10, streak = streak + 1, last_report = datetime('now')
  `).run(uuidv4(), household.id);

  logger.info({ household: household.code, resource, quantity }, 'IVR report logged');

  res.set('Content-Type', 'text/xml').send(
    say(`Thank you ${household.name}. We recorded ${quantity} ${unit} of ${resource}. Have a great day!`)
  );
}));

export default router;
