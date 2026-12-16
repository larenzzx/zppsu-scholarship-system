import { Router } from 'express';
import { authenticateToken, requireRole } from '../middlewares/authMiddleware';
import { createProgram, listPrograms, updateProgram } from '../controllers/scholarshipProgram.controller';

const router = Router();

router.use(authenticateToken);
router.use(requireRole(['admin']));

// No DELETE: programs are deactivated (isActive=false) so saved lists keep their program.
router.get('/', listPrograms);
router.post('/', createProgram);
router.patch('/:id', updateProgram);

export default router;
