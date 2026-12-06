import { Router } from 'express';
import {
  getRoadmaps,
  getSemesterRoadmap,
  updateTopicProgress,
  getStudentProgressSummary,
} from '../controllers/roadmapController';
import { authenticateToken, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/', optionalAuth, getRoadmaps);
router.get('/progress/summary', authenticateToken, getStudentProgressSummary);
router.get('/semester/:semester', optionalAuth, getSemesterRoadmap);
router.patch('/progress', authenticateToken, updateTopicProgress);

export default router;
