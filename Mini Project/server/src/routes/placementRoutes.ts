import { Router } from 'express';
import multer from 'multer';
import {
  getPlacements,
  getPlacementById,
  getPlacementAnalytics,
  importPlacements,
  verifyPlacement,
  createPlacement,
  updatePlacement,
} from '../controllers/placementController';
import { predictPlacementEligibility } from '../controllers/placementPredictorController';
import { authenticateToken, requireRoles } from '../middleware/auth';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

const router = Router();

// Public & Student accessible
router.get('/', getPlacements);
router.get('/analytics', getPlacementAnalytics);
router.get('/predict-eligibility', authenticateToken, predictPlacementEligibility);
router.post('/predict-eligibility', authenticateToken, predictPlacementEligibility);
router.get('/:id', getPlacementById);

// Admin & Placement Coordinator operations
// Add placement record (Students submit as PENDING_VERIFICATION; Coordinators/Admins can verify directly)
router.post(
  '/',
  authenticateToken,
  createPlacement
);

router.patch(
  '/:id/verify',
  authenticateToken,
  requireRoles('ADMINISTRATOR', 'PLACEMENT_COORDINATOR'),
  verifyPlacement
);

router.patch(
  '/:id',
  authenticateToken,
  requireRoles('ADMINISTRATOR', 'PLACEMENT_COORDINATOR'),
  updatePlacement
);

router.post(
  '/admin/import',
  authenticateToken,
  requireRoles('ADMINISTRATOR', 'PLACEMENT_COORDINATOR'),
  upload.single('file'),
  importPlacements
);

router.post(
  '/admin/:id/verify',
  authenticateToken,
  requireRoles('ADMINISTRATOR', 'PLACEMENT_COORDINATOR'),
  verifyPlacement
);

router.post(
  '/admin',
  authenticateToken,
  requireRoles('ADMINISTRATOR', 'PLACEMENT_COORDINATOR'),
  createPlacement
);

router.patch(
  '/admin/:id',
  authenticateToken,
  requireRoles('ADMINISTRATOR', 'PLACEMENT_COORDINATOR'),
  updatePlacement
);

export default router;
