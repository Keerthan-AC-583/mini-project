import { prisma } from '../prisma';
import { TfidfModel } from '../ml';
import { IndexedPost, toDocument } from './postDocument';
import { formatPost, FormattedPost } from '../utils/postFormatter';

/**
 * Smart (machine-learning) search over posts.
 *
 * The TF-IDF model in `src/ml` is trained on the text of every post (title, company, role,
 * post type and content). The trained model is kept in memory and is rebuilt
 *   - right after a post is created or deleted (see `invalidatePostIndex`), and
 *   - at most every 5 minutes, so posts written directly into the database are picked up too.
 */

export interface SearchedPost extends FormattedPost {
  /** Cosine similarity between 0 and 1 (higher = closer to the query / source post). */
  score: number;
  /** Keywords that explain why this post matched. */
  matchedTerms: string[];
  /** For related posts: title of the search result it is most similar to. */
  relatedTo?: string;
}

export interface SmartSearchResult {
  query: string;
  /** Set when a typo was corrected, e.g. "machne lerning" -> "machine learning". */
  correctedQuery: string | null;
  /** Keywords the model understood from the query. */
  keywords: string[];
  results: SearchedPost[];
  related: SearchedPost[];
  meta: { model: 'tfidf-cosine'; indexedPosts: number; fallback: boolean };
}

export interface SmartSearchOptions {
  limit?: number;
  relatedLimit?: number;
  postType?: string;
  viewerId?: string;
}

interface IndexState {
  model: TfidfModel;
  posts: Map<string, IndexedPost>;
  builtAt: number;
}

const INDEX_TTL_MS = 5 * 60 * 1000;

let state: IndexState | null = null;
let stale = true;
let building: Promise<IndexState> | null = null;

/** Call after a post is created, changed or deleted so the next search sees it. */
export function invalidatePostIndex(): void {
  stale = true;
}

async function loadIndex(): Promise<IndexState> {
  if (state && !stale && Date.now() - state.builtAt < INDEX_TTL_MS) return state;
  if (building) return building;

  building = (async () => {
    stale = false; // cleared before reading: a post created during the build marks the index stale again
    try {
      const rows = await prisma.post.findMany({
        select: { id: true, title: true, content: true, postType: true, companyName: true, jobRole: true },
        orderBy: { createdAt: 'desc' },
      });
      const model = new TfidfModel().fit(rows.map(toDocument));
      state = { model, posts: new Map(rows.map((row) => [row.id, row])), builtAt: Date.now() };
      return state;
    } catch (error) {
      stale = true;
      throw error;
    }
  })().finally(() => {
    building = null;
  });

  return building;
}

/** Loads posts with author / like / save state and formats them like the feed does. */
async function hydrate(ids: string[], viewerId?: string): Promise<Map<string, FormattedPost>> {
  if (ids.length === 0) return new Map();
  const rows = await prisma.post.findMany({
    where: { id: { in: ids } },
    include: {
      author: { include: { profile: true } },
      likes: viewerId ? { where: { userId: viewerId } } : false,
      savedBy: viewerId ? { where: { userId: viewerId } } : false,
      _count: { select: { comments: true, likes: true } },
    },
  });
  return new Map(rows.map((row) => [row.id, formatPost(row)]));
}

/** Plain "contains" search, used only when the model finds nothing (e.g. a query made of unknown words). */
function substringFallback(posts: Map<string, IndexedPost>, query: string, limit: number, allow?: (id: string) => boolean): string[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];
  const ids: string[] = [];
  for (const post of posts.values()) {
    if (allow && !allow(post.id)) continue;
    const haystack = `${post.title} ${post.content} ${post.companyName ?? ''} ${post.jobRole ?? ''}`.toLowerCase();
    if (haystack.includes(needle)) {
      ids.push(post.id);
      if (ids.length >= limit) break;
    }
  }
  return ids;
}

/** Ranked post ids for a query (used by the universal search). */
export async function rankPostIds(query: string, limit = 8): Promise<Array<{ id: string; score: number }>> {
  const { model } = await loadIndex();
  return model.search(query, { topK: limit }).hits.map((hit) => ({ id: hit.id, score: hit.score }));
}

export async function searchPostsSmart(query: string, options: SmartSearchOptions = {}): Promise<SmartSearchResult> {
  const { limit = 10, relatedLimit = 5, postType, viewerId } = options;
  const { model, posts } = await loadIndex();
  const allow = postType && postType !== 'ALL' ? (id: string) => posts.get(id)?.postType === postType : undefined;

  const outcome = model.search(query, { topK: limit, allow });
  let ranked = outcome.hits.map((hit) => ({ id: hit.id, score: hit.score, terms: hit.terms }));
  let fallback = false;
  if (ranked.length === 0) {
    ranked = substringFallback(posts, query, limit, allow).map((id) => ({ id, score: 0, terms: [] as string[] }));
    fallback = ranked.length > 0;
  }

  // Related posts: neighbours of the best results that are not already in the result list.
  const inResults = new Set(ranked.map((r) => r.id));
  const seeds = ranked.slice(0, 3);
  const topScore = Math.max(seeds[0]?.score ?? 0, 0.0001);
  const candidates = new Map<string, { fused: number; score: number; terms: string[]; seedId: string }>();
  if (relatedLimit > 0) {
    for (const seed of seeds) {
      const weight = seed.score > 0 ? seed.score / topScore : 1;
      for (const rel of model.related(seed.id, { topK: relatedLimit * 3, allow })) {
        if (inResults.has(rel.id)) continue;
        const entry = candidates.get(rel.id);
        if (!entry) {
          candidates.set(rel.id, { fused: weight * rel.score, score: rel.score, terms: rel.terms, seedId: seed.id });
        } else {
          entry.fused += weight * rel.score;
          if (rel.score > entry.score) Object.assign(entry, { score: rel.score, terms: rel.terms, seedId: seed.id });
        }
      }
    }
  }
  const relatedRanked = [...candidates.entries()]
    .sort((a, b) => b[1].fused - a[1].fused)
    .slice(0, relatedLimit);

  const formatted = await hydrate([...ranked.map((r) => r.id), ...relatedRanked.map(([id]) => id)], viewerId);

  const results: SearchedPost[] = [];
  for (const r of ranked) {
    const post = formatted.get(r.id);
    if (post) results.push({ ...post, score: r.score, matchedTerms: r.terms });
  }
  const related: SearchedPost[] = [];
  for (const [id, entry] of relatedRanked) {
    const post = formatted.get(id);
    if (post) related.push({ ...post, score: entry.score, matchedTerms: entry.terms, relatedTo: posts.get(entry.seedId)?.title });
  }

  return {
    query,
    correctedQuery: outcome.correctedQuery,
    keywords: outcome.queryTerms,
    results,
    related,
    meta: { model: 'tfidf-cosine', indexedPosts: model.size, fallback },
  };
}

/** Posts most similar to one post, plus the automatic topic keywords of that post. Null if the post is unknown. */
export async function getRelatedPosts(
  postId: string,
  options: { limit?: number; viewerId?: string; postType?: string } = {}
): Promise<{ topics: string[]; related: SearchedPost[] } | null> {
  const { limit = 5, viewerId, postType } = options;
  const { model, posts } = await loadIndex();
  if (!model.has(postId)) return null;

  const allow = postType && postType !== 'ALL' ? (id: string) => posts.get(id)?.postType === postType : undefined;
  const ranked = model.related(postId, { topK: limit, allow });
  const formatted = await hydrate(ranked.map((r) => r.id), viewerId);

  const related: SearchedPost[] = [];
  for (const r of ranked) {
    const post = formatted.get(r.id);
    if (post) related.push({ ...post, score: r.score, matchedTerms: r.terms });
  }
  return { topics: model.keywords(postId, 5), related };
}
