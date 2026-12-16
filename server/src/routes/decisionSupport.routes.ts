import { Router } from 'express';
import multer from 'multer';
import { authenticateToken, requireRole } from '../middlewares/authMiddleware';
import {
  uploadOfficialRecords,
  getUploadHistory,
  getUploadRecords,
  deleteUploadRecord,
  getFlaggedApplications
} from '../controllers/decisionSupport.controller';
import {
  queryCriteriaList,
  exportCustomCriteriaList
} from '../controllers/criteriaList.controller';

const router = Router();
const upload = multer({ dest: 'uploads/' });

router.use(authenticateToken);
router.use(requireRole(['admin']));

router.post('/upload', upload.single('file'), uploadOfficialRecords);
router.get('/history', getUploadHistory);
router.get('/uploads/:id/records', getUploadRecords);
router.delete('/uploads/:id', deleteUploadRecord);
router.get('/flags', getFlaggedApplications);

// Multi-Criteria Applicant List Builder & Custom Export Endpoints
router.post('/criteria-list', queryCriteriaList);
router.post('/criteria-list/export', exportCustomCriteriaList);

export default router;
