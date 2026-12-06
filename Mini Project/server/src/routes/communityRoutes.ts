import { Router } from 'express';
import {
  getPosts,
  createPost,
  deletePost,
  toggleLike,
  getPostComments,
  addComment,
  toggleSavePost,
  reportPost,
  getConnections,
  sendConnectionRequest,
  respondConnectionRequest,
} from '../controllers/communityController';
import { smartSearchPosts, getRelatedForPost } from '../controllers/postSearchController';
import { authenticateToken, optionalAuth } from '../middleware/auth';

const router = Router();

// Post Feed
router.get('/', optionalAuth, getPosts);

// Machine-learning (TF-IDF) search and related posts
router.get('/search', optionalAuth, smartSearchPosts);
router.get('/:id/related', optionalAuth, getRelatedForPost);
router.post('/', authenticateToken, createPost);
router.delete('/:id', authenticateToken, deletePost);

// Likes & Comments
router.post('/:id/likes', authenticateToken, toggleLike);
router.get('/:id/comments', getPostComments);
router.post('/:id/comments', authenticateToken, addComment);
router.post('/:id/save', authenticateToken, toggleSavePost);
router.post('/:id/report', authenticateToken, reportPost);

// Network connections
router.get('/network/connections', authenticateToken, getConnections);
router.post('/network/connect', authenticateToken, sendConnectionRequest);
router.post('/network/respond/:connectionId', authenticateToken, respondConnectionRequest);

export default router;
