import logger from './logger.js';

// Central error handler — must have 4 params for Express to recognise it
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  // Zod validation errors
  if (err.name === 'ZodError') {
    return res.status(422).json({
      error: 'Validation failed',
      details: (err.issues || err.errors || []).map(e => ({ field: e.path.join('.'), message: e.message })),
    });
  }

  // JWT errors (belt-and-suspenders)
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  // Log unexpected errors
  const status = err.status || err.statusCode || 500;
  logger.error({ err, url: req.url, method: req.method }, err.message);

  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

// Async wrapper — avoids try/catch boilerplate in every route
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
