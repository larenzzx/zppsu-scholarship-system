import express from 'express';
import { ADMIN_OR_STAFF, authenticateToken, requireRole } from '../middlewares/authMiddleware';
import { getApplicantFile } from '../controllers/applicantFiles.controller';

const router = express.Router();

router.get('/:ref/:name', authenticateToken, requireRole(ADMIN_OR_STAFF), getApplicantFile);

export default router;
