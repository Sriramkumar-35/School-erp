import { Router } from 'express';
import { login, getMe } from '../controllers/auth.controller.js';
import { loginSchema } from '../validators/auth.validator.js';
import validate from '../../../middleware/validate.js';
import { authenticate } from '../../../middleware/auth.js';
import loginLimiter from '../../../middleware/rateLimiter.js';

const router = Router();

// POST /api/v1/auth/login - Rate limited and validated
router.post('/login', loginLimiter, validate(loginSchema), login);

// GET /api/v1/auth/me - Protected route
router.get('/me', authenticate, getMe);

export default router;
