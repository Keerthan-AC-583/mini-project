import React from 'react';

export const Background3D: React.FC<{ variant?: 'light' | 'dark' | 'mesh' }> = ({ variant = 'light' }) => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {/* Animated Orbs */}
      <div
        className="orb orb-blue"
        style={{ width: 500, height: 500, top: '-10%', left: '-10%', animationDelay: '0s' }}
      />
      <div
        className="orb orb-indigo"
        style={{ width: 400, height: 400, top: '30%', right: '-8%', animationDelay: '-5s' }}
      />
      <div
        className="orb orb-emerald"
        style={{ width: 300, height: 300, bottom: '5%', left: '20%', animationDelay: '-8s' }}
      />
      <div
        className="orb orb-amber"
        style={{ width: 250, height: 250, top: '60%', right: '25%', animationDelay: '-12s' }}
      />

      {/* Dot Grid Overlay */}
      <div className="absolute inset-0 dot-grid opacity-40" />

      {/* Top gradient fade */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-slate-50 to-transparent dark:from-slate-950 dark:to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-50 to-transparent dark:from-slate-950 dark:to-transparent" />
    </div>
  );
};

export default Background3D;
