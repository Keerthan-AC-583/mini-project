import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { SearchedPost } from '../../types';
import { RelatedPostCard } from './RelatedPostCard';

interface State {
  loading: boolean;
  error: string | null;
  topics: string[];
  posts: SearchedPost[];
}

/** "Related posts" drawer of a post: neighbours found by TF-IDF text similarity (GET /api/posts/:id/related). */
export const RelatedPosts: React.FC<{ postId: string }> = ({ postId }) => {
  const [state, setState] = useState<State>({ loading: true, error: null, topics: [], posts: [] });

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, error: null, topics: [], posts: [] });
    api
      .get(`/posts/${postId}/related`, { params: { limit: 4 } })
      .then((res) => {
        if (!cancelled) setState({ loading: false, error: null, topics: res.data.topics ?? [], posts: res.data.data ?? [] });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({ loading: false, error: err?.response?.data?.error || 'Could not load related posts.', topics: [], posts: [] });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [postId]);

  return (
    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5" aria-label="Related posts">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
        <Sparkles className="w-4 h-4 text-brand-600" />
        Related posts
        <span className="font-normal text-[10px] text-slate-400">found by TF-IDF text similarity</span>
      </div>

      {state.topics.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-400">Topics in this post:</span>
          {state.topics.map((topic) => (
            <span key={topic} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
              {topic}
            </span>
          ))}
        </div>
      )}

      {state.loading ? (
        <p className="text-xs text-slate-400">Finding related posts...</p>
      ) : state.error ? (
        <p className="text-xs text-rose-600">{state.error}</p>
      ) : state.posts.length === 0 ? (
        <p className="text-xs text-slate-500 italic">No closely related posts yet. More will appear as seniors add posts.</p>
      ) : (
        state.posts.map((post) => <RelatedPostCard key={post.id} post={post} />)
      )}
    </div>
  );
};
