import { Router } from 'express';
import { startCallLog, updateCallLog, getCallHistory } from '../controllers/call.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', startCallLog);
router.put('/:id', updateCallLog);
router.get('/history', getCallHistory);

export default router;
