import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';
import pinoHttp from 'pino-http';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app  = express();
const PORT = process.env.PORT || 3001;

// ── 1. Security & Logging Middleware (first) ───────────────────────────────
import { helmetMiddleware, generalLimiter } from './middleware/security.js';
import logger from './middleware/logger.js';

app.use(helmetMiddleware);
app.use(pinoHttp({ logger }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // needed for Twilio webhooks
app.use(generalLimiter);

// ── 2. Routes ──────────────────────────────────────────────────────────────
import dashboardRouter  from './routes/dashboard.js';
import reportRouter     from './routes/report.js';
import nudgesRouter     from './routes/nudges.js';
import leaderboardRouter from './routes/leaderboard.js';
import ghostRouter      from './routes/ghost.js';
import seasonalRouter   from './routes/seasonal.js';
import ivrRouter        from './routes/ivr.js';
import rippleRouter     from './routes/ripple.js';
import rewardsRouter    from './routes/rewards.js';
import voiceParseRouter from './routes/voice-parse.js';
import authRouter       from './routes/auth.js';
import twilioRouter     from './routes/twilio.js';
import { requireAdmin } from './middleware/auth.js';

// Public routes
app.use('/api/auth',           authRouter);
app.use('/api/dashboard',      dashboardRouter);
app.use('/api/report',         reportRouter);
app.use('/api/nudges',         nudgesRouter);
app.use('/api/leaderboard',    leaderboardRouter);
app.use('/api/seasonal',       seasonalRouter);
app.use('/api/ripple',         rippleRouter);
app.use('/api/rewards',        rewardsRouter);
app.use('/api/voice-parse',    voiceParseRouter);
app.use('/api/ivr',            ivrRouter);
app.use('/api/webhooks/twilio', twilioRouter);

// Admin-only routes
app.use('/api/ghost-check',    requireAdmin, ghostRouter);

// Health check
app.get('/api/health', (_req, res) => res.json({
  status: 'ok', app: 'SahaSanchay',
  version: '2.0.0', ts: new Date().toISOString(),
  node: process.version,
}));

// Serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (_req, res) => res.sendFile(path.join(__dirname, '../dist/index.html')));
}

// ── 3. Global Error Handler (must be last) ─────────────────────────────────
import { errorHandler } from './middleware/errorHandler.js';
app.use(errorHandler);

// ── 4. Start ───────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`🌱 SahaSanchay API v2.0 running → http://localhost:${PORT}`);
  logger.info(`   Admin login: POST /api/auth/login  { username: "admin", password: "admin123" }`);
  logger.info(`   Twilio SMS:  POST /api/webhooks/twilio/sms`);
  logger.info(`   Twilio Voice: POST /api/webhooks/twilio/voice`);
});
