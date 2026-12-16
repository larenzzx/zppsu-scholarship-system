import express from 'express';
import { ADMIN_OR_STAFF, authenticateToken, requireRole } from '../middlewares/authMiddleware';
import { getNetworkInfo } from '../controllers/networkController';
import { getSystemSettings, updateSystemSettings } from '../controllers/systemSettings.controller';

const router = express.Router();

// Staff read the current term and the portal QR link; only the admin changes the term
router.get('/network-info', authenticateToken, requireRole(ADMIN_OR_STAFF), getNetworkInfo);
router.get('/settings', authenticateToken, requireRole(ADMIN_OR_STAFF), getSystemSettings);
router.put('/settings', authenticateToken, requireRole(['admin']), updateSystemSettings);

export default router;
