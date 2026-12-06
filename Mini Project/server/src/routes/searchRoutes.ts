import { Router } from 'express';
import { universalSearch } from '../controllers/searchController';

const router = Router();

router.get('/', universalSearch);

export default router;
