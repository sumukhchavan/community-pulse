import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// --- Helmet: secure HTTP headers ---
export const helmetMiddleware = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

// --- General API rate limit: 100 req / 15 min per IP ---
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please try again later.' },
});

// --- Strict limiter for auth endpoints: 10 req / 15 min ---
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts — please wait 15 minutes.' },
});

// --- Twilio webhook limiter: 200 req / 15 min (Twilio can be chatty) ---
export const twilioLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
