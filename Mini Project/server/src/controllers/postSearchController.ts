import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { searchPostsSmart, getRelatedPosts } from '../services/postSearchService';

const POST_TYPES = [
  'PLACEMENT_EXPERIENCE',
  'INTERNSHIP_EXPERIENCE',
  'PROJECT_SHOWCASE',
  'CODING_MILESTONE',
  'ACADEMIC_NOTES',
  'CAREER_ADVICE',
  'GENERAL',
  'CAMPUS_ANNOUNCEMENT',
];

const readInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

const readPostType = (value: unknown): string | undefined | null => {
  if (value === undefined || value === '' || value === 'ALL') return undefined;
  return typeof value === 'string' && POST_TYPES.includes(value) ? value : null;
};

/**
 * GET /api/posts/search?q=machine learning&limit=10&relatedLimit=5&postType=ALL
 * Machine-learning search: posts ranked by TF-IDF cosine similarity to the query, plus related posts.
 */
export const smartSearchPosts = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) {
      res.status(400).json({ success: false, error: 'Search text must be at least 2 characters' });
      return;
    }
    if (q.length > 200) {
      res.status(400).json({ success: false, error: 'Search text must be at most 200 characters' });
      return;
    }
    const postType = readPostType(req.query.postType);
    if (postType === null) {
      res.status(400).json({ success: false, error: 'Unknown post type' });
      return;
    }

    const result = await searchPostsSmart(q, {
      limit: readInt(req.query.limit, 1, 30, 10),
      relatedLimit: readInt(req.query.relatedLimit, 0, 10, 5),
      postType,
      viewerId: req.user?.userId,
    });

    res.json({
      success: true,
      query: result.query,
      correctedQuery: result.correctedQuery,
      keywords: result.keywords,
      total: result.results.length,
      data: result.results,
      related: result.related,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/posts/:id/related?limit=5  - posts with similar text, plus the post's automatic topic keywords. */
export const getRelatedForPost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await getRelatedPosts(req.params.id, {
      limit: readInt(req.query.limit, 1, 20, 5),
      viewerId: req.user?.userId,
    });
    if (!result) {
      res.status(404).json({ success: false, error: 'Post not found' });
      return;
    }
    res.json({ success: true, postId: req.params.id, topics: result.topics, data: result.related });
  } catch (error) {
    next(error);
  }
};
