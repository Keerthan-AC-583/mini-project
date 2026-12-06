import React from 'react';

export const PostSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/60 p-5 shadow-sm animate-pulse space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/3" />
          <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
        <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded w-full" />
        <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded w-5/6" />
      </div>
      <div className="h-10 bg-slate-100 dark:bg-slate-700/40 rounded-lg" />
    </div>
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/60 p-5 shadow-sm animate-pulse space-y-3">
      <div className="flex items-start justify-between">
        <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
        <div className="w-16 h-6 rounded-full bg-slate-100 dark:bg-slate-700" />
      </div>
      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3" />
      <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded w-1/2" />
      <div className="pt-2 flex gap-1.5">
        <div className="h-6 w-16 bg-slate-100 dark:bg-slate-700/50 rounded-md" />
        <div className="h-6 w-20 bg-slate-100 dark:bg-slate-700/50 rounded-md" />
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/60 overflow-hidden shadow-sm animate-pulse">
      <div className="h-12 bg-slate-100 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700" />
      <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="p-4 flex items-center justify-between gap-4">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/4" />
            <div className="h-4 bg-slate-100 dark:bg-slate-700/60 rounded w-1/5" />
            <div className="h-4 bg-slate-100 dark:bg-slate-700/60 rounded w-1/6" />
            <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-full w-20" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
      <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-1/4" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-44 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6" />
        <div className="h-44 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6" />
        <div className="h-44 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6" />
      </div>
      <div className="h-80 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700" />
    </div>
  );
};
