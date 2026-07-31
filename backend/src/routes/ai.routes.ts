import { Router } from 'express';
import { summarize, translate, quickReplies, rewrite, moderate } from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/summarize', summarize);
router.post('/translate', translate);
router.post('/quick-replies', quickReplies);
router.post('/rewrite', rewrite);
router.post('/moderate', moderate);

export default router;
