import express from 'express';
import { submitApplication, getApplications, getDashboardStats, getApplicationById, updateApplicationStatus, verifyDocument } from '../controllers/applicationController';
import { acceptApplicationSubmission } from '../middlewares/applicationSubmission';
import { ADMIN_OR_STAFF, authenticateToken, requireRole } from '../middlewares/authMiddleware';
import { getApplicationHistory } from '../controllers/applicationHistory.controller';
import { getApplicationStatus, getPrintableApplication } from '../controllers/printableApplication.controller';
import { printableRateLimiter } from '../middlewares/rateLimiter';

const router = express.Router();

// Review routes: admin and staff (office assistants review, verify, approve and reject)
router.get('/stats', authenticateToken, requireRole(ADMIN_OR_STAFF), getDashboardStats);
router.get('/', authenticateToken, requireRole(ADMIN_OR_STAFF), getApplications);
router.patch('/:id/status', authenticateToken, requireRole(ADMIN_OR_STAFF), updateApplicationStatus);
router.patch('/:id/verify-document', authenticateToken, requireRole(ADMIN_OR_STAFF), verifyDocument);
router.get('/:id/history', authenticateToken, requireRole(ADMIN_OR_STAFF), getApplicationHistory);

// Public submission, status check and printing; the last two need the reference number AND birthdate
router.post('/status', printableRateLimiter, getApplicationStatus);
router.post('/printable', printableRateLimiter, getPrintableApplication);
router.post('/', acceptApplicationSubmission, submitApplication);

// Full record for the review page (declared after static routes to avoid param collision)
router.get('/:id', authenticateToken, requireRole(ADMIN_OR_STAFF), getApplicationById);

export default router;
