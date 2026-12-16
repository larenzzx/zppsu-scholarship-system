import { Router } from 'express';
import { authenticateToken, requireRole } from '../middlewares/authMiddleware';
import {
  createGeneratedList,
  deleteGeneratedList,
  exportGeneratedList,
  finalizeGeneratedList,
  getGeneratedList,
  listGeneratedLists,
  updateEntryDecision,
} from '../controllers/generatedList.controller';

const router = Router();

router.use(authenticateToken);
router.use(requireRole(['admin']));

router.get('/', listGeneratedLists);
router.post('/', createGeneratedList);
router.get('/:id', getGeneratedList);
router.get('/:id/export', exportGeneratedList);
router.patch('/:id/entries/:entryId', updateEntryDecision);
router.post('/:id/finalize', finalizeGeneratedList);
router.delete('/:id', deleteGeneratedList);

export default router;
