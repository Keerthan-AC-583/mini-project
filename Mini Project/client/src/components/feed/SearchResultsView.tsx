import React from 'react';
import { SearchX, Sparkles } from 'lucide-react';
import { SmartSearchResponse } from '../../types';
import { PostCard } from './PostCard';
import { MatchBadge } from './MatchBadge';
import { RelatedPostCard } from './RelatedPostCard';

interface Props {
  query: string;
  response: SmartSearchResponse | null;
  loading: boolean;
  error: string | null;
  onPostDeleted?: (postId: string) => void;
}

/** Search results of the machine-learning search, followed by related posts. */
export const SearchResultsView: React.FC<Props> = ({ query, response, loading, error, onPostDeleted }) => {
  if (error) {
    return <div className="bg-white rounded-2xl border border-rose-200 p-6 text-center text-xs text-rose-600">{error}</div>;
  }

  if (!response) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
        {loading ? `Searching for "${query.trim()}"...` : null}
      </div>
    );
  }

  const { data: results, related, keywords, correctedQuery, meta } = response;

  return (
    <div className="space-y-4" aria-busy={loading}>
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 text-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="font-bold text-slate-900 text-sm">
            {results.length} {results.length === 1 ? 'result' : 'results'} for "{response.query}"
          </div>
          <span className="flex items-center gap-1 text-[10px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
            <Sparkles className="w-3 h-3" /> Ranked by TF-IDF
          </span>
        </div>

        {correctedQuery && (
          <p className="text-slate-600">
            Showing results for <strong className="text-slate-900">{correctedQuery}</strong> (we fixed a possible typo).
          </p>
        )}

        {keywords.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Understood as:</span>
            {keywords.map((keyword) => (
              <span key={keyword} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                {keyword}
              </span>
            ))}
          </div>
        )}

        {meta.fallback && (
          <p className="text-[11px] text-slate-500">No keyword match, so these posts contain your exact text.</p>
        )}
      </div>

      {results.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <SearchX className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-slate-600 text-xs font-semibold">No posts match "{response.query}".</p>
          <p className="text-slate-400 text-xs">Try different or fewer keywords, for example a topic like "machine learning" or "system design".</p>
        </div>
      ) : (
        results.map((post) => (
          <div key={post.id} className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 px-1 text-[11px]">
              <MatchBadge score={post.score} />
              {post.matchedTerms.length > 0 && (
                <span className="text-slate-500">
                  Matched: <span className="font-semibold text-slate-700">{post.matchedTerms.join(', ')}</span>
                </span>
              )}
            </div>
            <PostCard post={post} onPostDeleted={onPostDeleted} />
          </div>
        ))
      )}

      {related.length > 0 && (
        <section className="space-y-2.5" aria-label="Related posts">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 pt-2">
            <Sparkles className="w-4 h-4 text-brand-600" />
            Related posts you may like
          </div>
          <p className="text-xs text-slate-500 -mt-1">
            Posts with similar text to your best results, found by the same TF-IDF model.
          </p>
          {related.map((post) => (
            <RelatedPostCard key={post.id} post={post} />
          ))}
        </section>
      )}
    </div>
  );
};
