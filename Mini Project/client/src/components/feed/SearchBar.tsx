import React from 'react';
import { Search, X, Loader2, Sparkles } from 'lucide-react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  loading?: boolean;
}

export const SearchBar: React.FC<Props> = ({ value, onChange, loading = false }) => (
  <div className="relative">
    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
    <input
      type="text"
      role="searchbox"
      aria-label="Search posts"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Search posts, e.g. machine learning internship, system design, SQL joins..."
      className="w-full pl-10 pr-24 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 shadow-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
    />
    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
      {loading ? (
        <Loader2 className="w-4 h-4 text-brand-600 animate-spin" aria-label="Searching" />
      ) : (
        <span
          title="Results are ranked by a TF-IDF machine learning model"
          className="hidden sm:flex items-center gap-1 text-[10px] font-bold text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded"
        >
          <Sparkles className="w-3 h-3" /> ML
        </span>
      )}
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange('')} className="text-slate-400 hover:text-slate-700">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  </div>
);
