import express from 'express';
const router = express.Router();
import { checkHealth } from '../controllers/healthController';
import applicationRoutes from './applicationRoutes';
import locationRoutes from './locationRoutes';

import authRoutes from './authRoutes';
import auditRoutes from './auditRoutes';
import reportRoutes from './reportRoutes';
import staffRoutes from './staffRoutes';
import decisionSupportRoutes from './decisionSupport.routes';
import systemRoutes from './systemRoutes';
import applicantFileRoutes from './applicantFiles.routes';
import scholarshipProgramRoutes from './scholarshipProgram.routes';
import generatedListRoutes from './generatedList.routes';

// Health check route
router.get('/health', checkHealth);

// Auth routes
router.use('/auth', authRoutes);

// Application routes
router.use('/applications', applicationRoutes);

// Location routes
router.use('/locations', locationRoutes);

// Audit routes
router.use('/audit', auditRoutes);

// Report routes
router.use('/reports', reportRoutes);

// Staff routes
router.use('/staff', staffRoutes);

// Decision Support routes
router.use('/decision-support', decisionSupportRoutes);

// Scholarship program routes (admin only)
router.use('/scholarship-programs', scholarshipProgramRoutes);

// Generated decision support lists (admin only)
router.use('/generated-lists', generatedListRoutes);

// System / Network utility routes
router.use('/system', systemRoutes);

// Applicant documents and signatures (admin only, replaces the public /uploads folder)
router.use('/files', applicantFileRoutes);

export default router;
