import React from 'react';

type Kind = 'search' | 'related';
type Tone = 'strong' | 'good' | 'weak' | 'neutral';

/** Turns a TF-IDF cosine similarity (0..1) into a label people understand. */
export function describeMatch(score: number, kind: Kind = 'search'): { label: string; tone: Tone } {
  if (kind === 'search') {
    if (score <= 0) return { label: 'Text match', tone: 'neutral' };
    if (score >= 0.4) return { label: 'Strong match', tone: 'strong' };
    if (score >= 0.15) return { label: 'Good match', tone: 'good' };
    return { label: 'Possible match', tone: 'weak' };
  }
  // Post-to-post similarities are naturally lower than query-to-post ones
  if (score >= 0.12) return { label: 'Closely related', tone: 'strong' };
  if (score >= 0.06) return { label: 'Related', tone: 'good' };
  return { label: 'Loosely related', tone: 'weak' };
}

const TONES: Record<Tone, string> = {
  strong: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  good: 'bg-brand-50 text-brand-700 border-brand-200',
  weak: 'bg-amber-50 text-amber-700 border-amber-200',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const MatchBadge: React.FC<{ score: number; kind?: Kind }> = ({ score, kind = 'search' }) => {
  const { label, tone } = describeMatch(score, kind);
  const percent = kind === 'search' && score > 0 ? ` · ${Math.round(score * 100)}%` : '';
  return (
    <span
      title={`TF-IDF cosine similarity: ${score.toFixed(3)}`}
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${TONES[tone]}`}
    >
      {label}
      {percent}
    </span>
  );
};
