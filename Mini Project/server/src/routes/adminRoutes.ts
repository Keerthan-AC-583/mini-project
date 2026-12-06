import { Router } from 'express';
import {
  getAuditLogs,
  getPendingVerifications,
  getReports,
  resolveReport,
  getCollegeConfig,
  updateCollegeConfig,
} from '../controllers/adminController';
import { authenticateToken, requireRoles } from '../middleware/auth';
import { dataFileSync } from '../services/dataFileSyncService';

const router = Router();

// Gated strictly for Placement Coordinator and Administrator
router.use(authenticateToken, requireRoles('ADMINISTRATOR', 'PLACEMENT_COORDINATOR'));

router.get('/audit-logs', getAuditLogs);
router.get('/pending-verifications', getPendingVerifications);
router.get('/reports', getReports);
router.post('/reports/:id/resolve', resolveReport);
router.get('/college-config', getCollegeConfig);
router.patch('/college-config', updateCollegeConfig);

// Manual trigger to sync database records to dataset CSV/JSON files
router.post('/sync-dataset', async (_req, res, next) => {
  try {
    const result = await dataFileSync.reconcileDatasetWithDb();
    res.json({ success: true, message: 'Dataset files synchronized with database', data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
