import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'sahasanchay-dev-secret-change-in-production';

// Middleware — attach decoded user to req.user or reject with 401
export const requireAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Provide a Bearer token.' });
  }
  const token = auth.slice(7);
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return res.status(401).json({ error: 'Token expired. Please log in again.' });
    return res.status(401).json({ error: 'Invalid token.' });
  }
};

// Middleware — require admin role on top of valid JWT
export const requireAdmin = (req, res, next) => {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
    next();
  });
};

// Utility — sign a token
export const signToken = (payload, expiresIn = '8h') =>
  jwt.sign(payload, JWT_SECRET, { expiresIn });
