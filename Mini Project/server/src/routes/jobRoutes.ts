import { Router } from 'express';
import {
  getJobs,
  getJobById,
  createJob,
  requestReferral,
  getJobApplications,
  updateApplicationStatus,
} from '../controllers/jobController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/', getJobs);
router.get('/:id', getJobById);
router.post('/', authenticateToken, createJob);
router.post('/:id/referral-request', authenticateToken, requestReferral);
router.get('/:id/applications', authenticateToken, getJobApplications);
router.patch('/applications/:appId', authenticateToken, updateApplicationStatus);

export default router;
