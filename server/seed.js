import db from './db.js';
import { v4 as uuidv4 } from 'uuid';

const AREAS = [
  'North Chawl (उत्तर चाल)', 'South Slum (दक्षिण झोपडपट्टी)',
  'East Colony (पूर्व कॉलनी)', 'West Block (पश्चिम ब्लॉक)',
  'Central Zone (मध्य क्षेत्र)',
];

const FAMILIES = [
  { code: 'FAM001', name: 'Sharma Family (शर्मा परिवार)', area: AREAS[0], language: 'hi', phone: '+919800000001' },
  { code: 'FAM002', name: 'Devi Family (देवी परिवार)',   area: AREAS[1], language: 'hi', phone: '+919800000002' },
  { code: 'FAM003', name: 'Patel Family (पटेल परिवार)',  area: AREAS[2], language: 'en', phone: '+919800000003' },
  { code: 'FAM004', name: 'Rajan Family (राजन परिवार)',  area: AREAS[3], language: 'ta', phone: '+919800000004' },
  { code: 'FAM005', name: 'Bai Family (बाई परिवार)',     area: AREAS[4], language: 'mr', phone: '+919800000005' },
  { code: 'FAM006', name: 'Kumar Family (कुमार परिवार)', area: AREAS[0], language: 'te', phone: '+919800000006' },
  { code: 'FAM007', name: 'Lakshmi Family (लक्ष्मी परिवार)', area: AREAS[1], language: 'ta', phone: '+919800000007' },
  { code: 'FAM008', name: 'Singh Family (सिंह परिवार)',  area: AREAS[2], language: 'hi', phone: '+919800000008' },
  { code: 'FAM009', name: 'Nair Family (नायर परिवार)',   area: AREAS[3], language: 'en', phone: '+919800000009' },
  { code: 'FAM010', name: 'Rao Family (राव परिवार)',     area: AREAS[4], language: 'te', phone: '+919800000010' },
];

console.log('🌱 Seeding SahaSanchay database...');

// Clear all tables
db.exec(`
  DELETE FROM ripple_events;
  DELETE FROM ghost_flags;
  DELETE FROM rewards;
  DELETE FROM nudges;
  DELETE FROM reports;
  DELETE FROM seasonal_notes;
  DELETE FROM households;
`);

// Insert households
const insertHousehold = db.prepare(
  `INSERT INTO households (id, code, name, area, language, phone) VALUES (?, ?, ?, ?, ?, ?)`
);
const familyIds = {};
FAMILIES.forEach(f => {
  const id = uuidv4();
  familyIds[f.code] = id;
  insertHousehold.run(id, f.code, f.name, f.area, f.language, f.phone);
});

// Seed 30 days of reports
const insertReport = db.prepare(`
  INSERT INTO reports (id, household_id, resource_type, quantity, unit, channel, reported_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const UNITS = { water: 'buckets', electricity: 'hours', waste: 'bags' };
const CHANNELS = ['ivr', 'sms', 'manual'];
const today = new Date();
let reportCount = 0;

for (let day = 30; day >= 0; day--) {
  const date = new Date(today);
  date.setDate(date.getDate() - day);
  const dateStr = date.toISOString().slice(0, 10);

  FAMILIES.forEach((fam, idx) => {
    // Ghost: FAM003 silent last 4 days, FAM007 silent last 2
    if (fam.code === 'FAM003' && day < 4) return;
    if (fam.code === 'FAM007' && day < 2) return;
    if (Math.random() > 0.88 && day > 0) return;

    ['water', 'electricity', 'waste'].forEach(resource => {
      if (Math.random() > 0.75) return;
      let qty;
      if (resource === 'water')       qty = +(7 + Math.random() * 8).toFixed(1);
      else if (resource === 'electricity') qty = +(5 + Math.random() * 6).toFixed(1);
      else                            qty = +(1 + Math.random() * 3).toFixed(1);

      const channel = CHANNELS[Math.floor(Math.random() * CHANNELS.length)];
      const reportTime = `${dateStr}T0${7 + Math.floor(Math.random() * 4)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`;
      insertReport.run(uuidv4(), familyIds[fam.code], resource, qty, UNITS[resource], channel, reportTime);
      reportCount++;
    });
  });
}

// Ghost flags
const insertGhost = db.prepare(
  `INSERT INTO ghost_flags (id, household_id, consecutive_days, first_missed, resolved) VALUES (?, ?, ?, ?, ?)`
);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
insertGhost.run(uuidv4(), familyIds['FAM003'], 4, daysAgo(4), 0);
insertGhost.run(uuidv4(), familyIds['FAM007'], 2, daysAgo(2), 0);

// Rewards (points from report count)
const insertReward = db.prepare(
  `INSERT INTO rewards (id, household_id, points, streak, trust_score, last_report) VALUES (?, ?, ?, ?, ?, ?)`
);
FAMILIES.forEach((fam, idx) => {
  const streak = fam.code === 'FAM003' || fam.code === 'FAM007' ? 0 : 5 + Math.floor(Math.random() * 25);
  const trust  = fam.code === 'FAM003' || fam.code === 'FAM007' ? 40 + Math.floor(Math.random() * 20) : 75 + Math.floor(Math.random() * 25);
  const points = streak * 10 + Math.floor(Math.random() * 50);
  insertReward.run(uuidv4(), familyIds[fam.code], points, streak, trust, daysAgo(fam.code === 'FAM003' ? 4 : fam.code === 'FAM007' ? 2 : 0));
});

// Nudges
const nudgesData = [
  { type: 'tip',    area: AREAS[0], message: 'Collect rooftop rainwater today — monsoon season starts next week!', resource: 'water',       icon: '💧', action: 'Prepare water containers', reward_pts: 8  },
  { type: 'praise', area: AREAS[1], message: 'South Slum reduced water use by 30% this week. Amazing effort!',    resource: 'water',       icon: '🏆', action: null, reward_pts: 0  },
  { type: 'alert',  area: AREAS[2], message: 'Power cuts expected 6–9 PM today. Charge devices early!',           resource: 'electricity', icon: '⚡', action: 'Charge devices now', reward_pts: 5  },
  { type: 'tip',    area: AREAS[3], message: 'Sort organic waste from plastic — it becomes compost in 2 weeks.',  resource: 'waste',       icon: '🗑️', action: 'Sort waste into 2 bins', reward_pts: 5  },
  { type: 'praise', area: AREAS[4], message: 'Central Zone logged resources 7 days in a row! 🔥 Streak champion.',resource: null,          icon: '🔥', action: null, reward_pts: 0  },
  { type: 'tip',    area: AREAS[0], message: 'Share your solar lamp with a neighbor tonight — earn 10 points!',   resource: 'electricity', icon: '🌙', action: 'Share solar lamp', reward_pts: 10 },
];
const insertNudge = db.prepare(
  `INSERT INTO nudges (id, type, area, message, resource, icon, action, reward_pts, language) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
nudgesData.forEach(n => insertNudge.run(uuidv4(), n.type, n.area, n.message, n.resource || null, n.icon, n.action || null, n.reward_pts, 'en'));

// Ripple events
const insertRipple = db.prepare(`
  INSERT INTO ripple_events (id, source_household_id, influenced_household_id, resource_type, source_reduction, influenced_reduction, days_lag)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
[
  ['FAM001', 'FAM002', 'water',       25, 18, 2],
  ['FAM001', 'FAM008', 'water',       25, 22, 3],
  ['FAM006', 'FAM010', 'electricity', 30, 15, 1],
  ['FAM005', 'FAM002', 'waste',       40, 28, 3],
].forEach(([src, inf, res, sr, ir, lag]) => {
  if (familyIds[src] && familyIds[inf])
    insertRipple.run(uuidv4(), familyIds[src], familyIds[inf], res, sr, ir, lag);
});

// Seasonal notes (India-centric)
const seasonal = [
  { month: 1,  resource_type: 'water',       risk_level: 2, note: 'Winter — low water stress, good time to repair pipes' },
  { month: 3,  resource_type: 'water',       risk_level: 3, note: 'Pre-summer — fill storage tanks now' },
  { month: 4,  resource_type: 'electricity', risk_level: 4, note: 'Peak summer heat — fan/cooler demand spikes' },
  { month: 5,  resource_type: 'water',       risk_level: 5, note: 'Critical pre-monsoon drought — ration water strictly' },
  { month: 6,  resource_type: 'water',       risk_level: 4, note: 'Monsoon begins — collect and store rooftop runoff' },
  { month: 7,  resource_type: 'waste',       risk_level: 3, note: 'Monsoon flooding risk — keep drains clear of waste' },
  { month: 10, resource_type: 'water',       risk_level: 3, note: 'Post-monsoon — check water quality before use' },
  { month: 11, resource_type: 'electricity', risk_level: 3, note: 'Festival season — energy demand rises significantly' },
  { month: 12, resource_type: 'water',       risk_level: 2, note: 'Winter — good time to repair taps and pipelines' },
];
const insertSeasonal = db.prepare(
  `INSERT INTO seasonal_notes (id, month, resource_type, risk_level, note) VALUES (?, ?, ?, ?, ?)`
);
seasonal.forEach(s => insertSeasonal.run(uuidv4(), s.month, s.resource_type, s.risk_level, s.note));

console.log(`✅ Seeded ${FAMILIES.length} households, ${reportCount} reports`);
console.log('✅ Ghost flags, nudges, rewards, ripple events, seasonal notes ready');
console.log('🚀 Run: npm run dev');
