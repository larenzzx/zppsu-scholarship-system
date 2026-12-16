import { Router } from 'express';
import { login, refresh, logout, getMe, changePassword } from '../controllers/authController';
import { loginRateLimiter } from '../middlewares/rateLimiter';
import { authenticateToken } from '../middlewares/authMiddleware';

const router = Router();

router.post('/login', loginRateLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', authenticateToken, logout);
router.get('/me', authenticateToken, getMe);
// Same limiter as login: wrong current passwords count toward the 5-per-15-minutes cap
router.post('/change-password', authenticateToken, loginRateLimiter, changePassword);

export default router;
