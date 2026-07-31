import { Router } from 'express';
import { getChats, createChat, getChatDetails, joinGroupByInvite, clearChat, deleteChat } from '../controllers/chat.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getChats);
router.post('/', createChat);
router.post('/join', joinGroupByInvite);
router.get('/:id', getChatDetails);
router.delete('/:id/clear', clearChat);
router.delete('/:id', deleteChat);

export default router;
