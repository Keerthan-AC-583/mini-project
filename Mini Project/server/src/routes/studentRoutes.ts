import { Router } from 'express';
import {
  getStudents,
  getStudentById,
  getStudentByUsername,
  updateStudentProfile,
  addProject,
  updateProject,
  deleteProject,
  addExperience,
  updateExperience,
  deleteExperience,
  addCertification,
  updateCertification,
  deleteCertification,
  addAchievement,
  updateAchievement,
  deleteAchievement,
  addPublication,
  updatePublication,
  deletePublication,
  endorseSkill,
  removeEndorsement,
} from '../controllers/studentController';
import { authenticateToken, optionalAuth } from '../middleware/auth';

const router = Router();

// Directory & public profile
router.get('/', optionalAuth, getStudents);
router.get('/username/:username', optionalAuth, getStudentByUsername);
router.get('/:id', optionalAuth, getStudentById);

// Core profile
router.patch('/:id', authenticateToken, updateStudentProfile);

// Projects
router.post('/:id/projects', authenticateToken, addProject);
router.patch('/:id/projects/:projectId', authenticateToken, updateProject);
router.delete('/:id/projects/:projectId', authenticateToken, deleteProject);

// Experience
router.post('/:id/experience', authenticateToken, addExperience);
router.patch('/:id/experience/:expId', authenticateToken, updateExperience);
router.delete('/:id/experience/:expId', authenticateToken, deleteExperience);

// Certifications
router.post('/:id/certifications', authenticateToken, addCertification);
router.patch('/:id/certifications/:certId', authenticateToken, updateCertification);
router.delete('/:id/certifications/:certId', authenticateToken, deleteCertification);

// Achievements
router.post('/:id/achievements', authenticateToken, addAchievement);
router.patch('/:id/achievements/:achId', authenticateToken, updateAchievement);
router.delete('/:id/achievements/:achId', authenticateToken, deleteAchievement);

// Publications
router.post('/:id/publications', authenticateToken, addPublication);
router.patch('/:id/publications/:pubId', authenticateToken, updatePublication);
router.delete('/:id/publications/:pubId', authenticateToken, deletePublication);

// Skill endorsements
router.post('/:id/endorse', authenticateToken, endorseSkill);
router.delete('/:id/endorse', authenticateToken, removeEndorsement);

export default router;
