import { Router } from 'express';
import { getMessages, sendMessage, deleteMessage, reactToMessage, unreactMessage } from '../controllers/message.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/:chatId', getMessages);
router.post('/', sendMessage);
router.delete('/:id', deleteMessage);
router.post('/:id/react', reactToMessage);
router.post('/:id/unreact', unreactMessage);

export default router;
