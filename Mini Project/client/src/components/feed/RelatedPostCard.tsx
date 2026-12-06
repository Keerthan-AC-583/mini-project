import React, { useState } from 'react';
import { SearchedPost } from '../../types';
import { MatchBadge } from './MatchBadge';
import { postTypeLabel } from './postTypeLabels';

const SNIPPET_LENGTH = 170;

/** Compact card that describes a related post: type, title, description, why it is related, author. */
export const RelatedPostCard: React.FC<{ post: SearchedPost }> = ({ post }) => {
  const [expanded, setExpanded] = useState(false);
  const isLong = post.content.length > SNIPPET_LENGTH;
  const text = expanded || !isLong ? post.content : `${post.content.slice(0, SNIPPET_LENGTH).trimEnd()}...`;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-2" data-testid="related-post">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wide text-brand-600">{postTypeLabel(post.postType)}</div>
          <h4 className="font-bold text-slate-900 text-sm leading-snug">{post.title}</h4>
        </div>
        <MatchBadge score={post.score} kind="related" />
      </div>

      <p className="text-slate-600 leading-relaxed whitespace-pre-line">{text}</p>
      {isLong && (
        <button type="button" onClick={() => setExpanded(!expanded)} className="text-brand-600 font-semibold hover:underline">
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}

      {post.matchedTerms.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-400">Related because:</span>
          {post.matchedTerms.map((term) => (
            <span key={term} className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-medium">
              {term}
            </span>
          ))}
        </div>
      )}

      <div className="text-[11px] text-slate-500">
        By {post.author.fullName}
        {post.author.headline ? ` · ${post.author.headline}` : ''}
        {post.relatedTo ? ` · similar to "${post.relatedTo}"` : ''}
      </div>
    </article>
  );
};
