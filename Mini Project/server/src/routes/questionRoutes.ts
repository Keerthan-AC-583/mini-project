import { Router } from 'express';
import {
  getInterviewQuestions,
  addInterviewQuestion,
  upvoteQuestion,
} from '../controllers/interviewQuestionController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/', getInterviewQuestions);
router.post('/', authenticateToken, addInterviewQuestion);
router.post('/:id/upvote', upvoteQuestion);

export default router;
