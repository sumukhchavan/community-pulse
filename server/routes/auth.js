import express from 'express';
import bcrypt from 'bcrypt';
import db from '../db.js';
import { signToken } from '../middleware/auth.js';
import { LoginSchema } from '../schemas/index.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authLimiter } from '../middleware/security.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const { username, password } = LoginSchema.parse(req.body);

  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
  if (!admin) return res.status(401).json({ error: 'Invalid credentials.' });

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials.' });

  const token = signToken({ id: admin.id, username: admin.username, role: admin.role });
  res.json({ token, role: admin.role, username: admin.username, expiresIn: '8h' });
}));

// POST /api/auth/verify — lightweight token check
router.post('/verify', asyncHandler(async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ valid: false });
  try {
    const { default: jwt } = await import('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'sahasanchay-dev-secret-change-in-production';
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET);
    res.json({ valid: true, user: { username: decoded.username, role: decoded.role } });
  } catch {
    res.status(401).json({ valid: false });
  }
}));

export default router;
