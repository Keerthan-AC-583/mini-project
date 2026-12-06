import { Router } from 'express';
import {
  getCompanies,
  getCompanyById,
  getCompanyCategories,
  getJobRoles,
  getJobRoleById,
} from '../controllers/companyController';

const router = Router();

router.get('/', getCompanies);
router.get('/categories', getCompanyCategories);
router.get('/job-roles', getJobRoles);
router.get('/job-roles/:id', getJobRoleById);
router.get('/:id', getCompanyById);

export default router;
