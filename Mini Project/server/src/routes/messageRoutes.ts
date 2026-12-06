import { Router } from 'express';
import { getConversations, getMessages, sendMessage } from '../controllers/messageController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/conversations', getConversations);
router.get('/:targetUserId', getMessages);
router.post('/:targetUserId', sendMessage);

export default router;
