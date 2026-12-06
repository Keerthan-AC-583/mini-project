import { Router } from 'express';
import {
  getMentors,
  requestMentorship,
  getMyMentorshipRequests,
  updateMentorshipStatus,
} from '../controllers/mentorshipController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/mentors', getMentors);
router.post('/request', authenticateToken, requestMentorship);
router.get('/my-requests', authenticateToken, getMyMentorshipRequests);
router.patch('/:id/status', authenticateToken, updateMentorshipStatus);

export default router;
